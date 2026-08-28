import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { format } from "date-fns";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  mapConfiguracionEnvio,
  mapLote,
  mapProducto,
  mapSucursal,
  mapConfiguracionAlerta,
} from "@/lib/supabase/mappers";
import { getProductosConAlerta, getProductosConResumen } from "@/lib/selectors";
import { productosToReporteFilas, productosToStockBajoFilas, REPORTE_HEADERS, STOCK_BAJO_HEADERS } from "@/lib/export-reporte";
import { agregarHojaReporte, crearWorkbookVacio } from "@/lib/reporte-excel";
import { calcularProximoEnvio } from "@/lib/envios";

/**
 * Disparada por pg_cron + pg_net cada 15 minutos (ver el bloque
 * "Envío automático de reportes programados" en supabase/schema.sql):
 * revisa configuracion_envios por filas vencidas (activo y proximo_envio en
 * el pasado), arma y manda el reporte, y avisa al dueño del envío del
 * resultado. Usa el cliente de service role porque no hay "usuario actual"
 * — cruza las configuraciones de todos los usuarios en una sola corrida.
 */
export async function POST(request: Request) {
  const secreto = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization");
  if (!secreto || auth !== `Bearer ${secreto}`) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const admin = createAdminClient();

  const { data: enviosVencidos, error: enviosError } = await admin
    .from("configuracion_envios")
    .select("*")
    .eq("activo", true)
    .lte("proximo_envio", new Date().toISOString());
  if (enviosError) {
    return NextResponse.json({ error: enviosError.message }, { status: 500 });
  }
  if (!enviosVencidos || enviosVencidos.length === 0) {
    return NextResponse.json({ enviados: 0 });
  }

  const { data: smtp } = await admin
    .from("configuracion_smtp")
    .select("host, puerto, usuario, clave")
    .maybeSingle();
  if (!smtp || !smtp.usuario || !smtp.clave) {
    // Sin cuenta de Gmail configurada no hay con qué mandar nada: se avisa a
    // cada dueño y se sale, sin tocar proximo_envio (para que no se pierda
    // el intento — lo reintentará la siguiente corrida del cron).
    await admin.from("avisos").insert(
      enviosVencidos.map((e) => ({
        usuario_id: e.usuario_id,
        tipo: "envio_reporte" as const,
        nivel: "error" as const,
        titulo: "No se pudo enviar el reporte",
        mensaje: `"${e.nombre}" no se envió: falta configurar la cuenta de Gmail en Configuración de envíos.`,
        entidad_tabla: "configuracion_envios",
        entidad_id: e.id,
      }))
    );
    return NextResponse.json({ error: "Falta configurar configuracion_smtp" }, { status: 400 });
  }

  const [{ data: lotesRaw }, { data: productosRaw }, { data: sucursalesRaw }, { data: alertasRaw }] =
    await Promise.all([
      admin.from("lotes").select("*"),
      admin.from("productos").select("*"),
      admin.from("sucursales").select("*"),
      admin.from("configuracion_alertas").select("*"),
    ]);

  const productos = (productosRaw ?? []).map(mapProducto);
  const productoPorId = new Map(productos.map((p) => [p.id, p]));
  const lotes = (lotesRaw ?? []).map((row) => mapLote(row, productoPorId.get(row.producto_id)?.nombre ?? ""));
  const sucursales = (sucursalesRaw ?? []).map(mapSucursal);
  const configuracionAlertas = (alertasRaw ?? []).map(mapConfiguracionAlerta);
  const lotesConAlerta = getProductosConAlerta(lotes, productos, configuracionAlertas);

  const transporter = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.puerto,
    secure: smtp.puerto === 465,
    auth: { user: smtp.usuario, pass: smtp.clave },
  });

  let enviados = 0;

  for (const envioRaw of enviosVencidos) {
    const envio = mapConfiguracionEnvio(envioRaw);
    const destinatarios = envio.destinatarios.filter(Boolean);

    try {
      if (destinatarios.length === 0) throw new Error("Sin destinatarios configurados");

      const lotesPorSucursal = lotesConAlerta.filter(
        (l) => envio.sucursalIds.length === 0 || envio.sucursalIds.includes(l.sucursalId)
      );

      const workbook = await crearWorkbookVacio();
      const partes: string[] = [];

      if (envio.incluirColores.length > 0) {
        const items = lotesPorSucursal.filter((l) => envio.incluirColores.includes(l.color));
        agregarHojaReporte(workbook, "Reporte", REPORTE_HEADERS, productosToReporteFilas(items, sucursales));
        partes.push(`${items.length} lote${items.length === 1 ? "" : "s"} por caducidad`);
      }

      if (envio.incluirStockBajo) {
        const resumen = getProductosConResumen(productos, lotesPorSucursal);
        const filasStockBajo = productosToStockBajoFilas(resumen);
        agregarHojaReporte(workbook, "Stock bajo", STOCK_BAJO_HEADERS, filasStockBajo);
        partes.push(`${filasStockBajo.length} producto${filasStockBajo.length === 1 ? "" : "s"} con stock bajo`);
      }

      const buffer = await workbook.xlsx.writeBuffer();
      const nombreArchivo = `agrovence-reporte-${format(new Date(), "yyyy-MM-dd")}.xlsx`;

      await transporter.sendMail({
        from: smtp.usuario,
        to: destinatarios,
        subject: `Reporte automático — ${envio.nombre}`,
        html: `<p>Adjunto el reporte de inventario programado <strong>${envio.nombre}</strong>.</p><p>${partes.join(" · ")}.</p>`,
        attachments: [
          {
            filename: nombreArchivo,
            content: Buffer.from(buffer),
            contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          },
        ],
      });

      const ahora = new Date();
      await admin
        .from("configuracion_envios")
        .update({
          ultimo_envio: ahora.toISOString(),
          proximo_envio: calcularProximoEnvio(envio, ahora),
        })
        .eq("id", envio.id);

      await admin.from("avisos").insert({
        usuario_id: envioRaw.usuario_id,
        tipo: "envio_reporte",
        nivel: "exito",
        titulo: "Reporte enviado",
        mensaje: `"${envio.nombre}" se envió correctamente a ${destinatarios.length} destinatario${destinatarios.length === 1 ? "" : "s"}.`,
        entidad_tabla: "configuracion_envios",
        entidad_id: envio.id,
      });

      enviados++;
    } catch (err) {
      const mensaje = err instanceof Error ? err.message : "No se pudo enviar el correo";
      await admin.from("avisos").insert({
        usuario_id: envioRaw.usuario_id,
        tipo: "envio_reporte",
        nivel: "error",
        titulo: "No se pudo enviar el reporte",
        mensaje: `"${envio.nombre}" falló: ${mensaje}`,
        entidad_tabla: "configuracion_envios",
        entidad_id: envio.id,
      });
    }
  }

  return NextResponse.json({ enviados, total: enviosVencidos.length });
}
