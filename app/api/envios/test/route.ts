import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { createClient } from "@/lib/supabase/server";
import { FRECUENCIA_LABELS, DIA_SEMANA_LABELS } from "@/lib/constants";
import type { DiaSemana, FrecuenciaEnvio } from "@/lib/types";

interface TestBody {
  nombre: string;
  destinatarios: string[];
  frecuencia: FrecuenciaEnvio;
  diaSemana?: DiaSemana;
  diaMes?: number;
  hora: string;
}

function describirProgramacion(body: TestBody): string {
  if (body.frecuencia === "semanal" || body.frecuencia === "quincenal") {
    const dia = body.diaSemana !== undefined ? DIA_SEMANA_LABELS[body.diaSemana] : "—";
    return `${FRECUENCIA_LABELS[body.frecuencia]}, los ${dia} a las ${body.hora}`;
  }
  if (body.frecuencia === "mensual") {
    return `${FRECUENCIA_LABELS[body.frecuencia]}, el día ${body.diaMes ?? "—"} a las ${body.hora}`;
  }
  return `${FRECUENCIA_LABELS[body.frecuencia]} a las ${body.hora}`;
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const { data: smtp, error: smtpError } = await supabase
    .from("configuracion_smtp")
    .select("host, puerto, usuario, clave")
    .maybeSingle();
  if (smtpError) return NextResponse.json({ error: smtpError.message }, { status: 500 });
  if (!smtp || !smtp.usuario || !smtp.clave) {
    return NextResponse.json(
      {
        error:
          "No has configurado tu cuenta de Gmail. Ve a Configuración de envíos y agrega tu correo y clave de aplicación.",
      },
      { status: 400 }
    );
  }

  const body = (await request.json()) as TestBody;
  const destinatarios = body.destinatarios?.filter(Boolean) ?? [];
  if (!body.nombre || destinatarios.length === 0) {
    return NextResponse.json({ error: "Faltan datos requeridos" }, { status: 400 });
  }

  const transporter = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.puerto,
    secure: smtp.puerto === 465,
    auth: { user: smtp.usuario, pass: smtp.clave },
  });

  try {
    await transporter.sendMail({
      from: smtp.usuario,
      to: destinatarios,
      subject: `[Prueba] Envío automático — ${body.nombre}`,
      html: `
        <p>Este es un correo de prueba de AgroVence para el envío automático <strong>${body.nombre}</strong>.</p>
        <p>Programación: ${describirProgramacion(body)}.</p>
        <p>Si recibiste este correo, la configuración de Gmail y destinatarios funciona correctamente.</p>
      `,
    });
  } catch (err) {
    const mensaje = err instanceof Error ? err.message : "No se pudo enviar el correo";
    return NextResponse.json({ error: mensaje }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
