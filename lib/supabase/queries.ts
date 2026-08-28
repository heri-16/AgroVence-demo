// Funciones de lectura server-side. Se usan desde Server Components (page.tsx)
// para obtener los datos reales de Supabase y pasarlos como props a los
// Client Components. No hay datos locales: si Supabase no responde, estas
// funciones lanzan y Next.js muestra el error boundary correspondiente.

import { createClient } from "@/lib/supabase/server";
import {
  mapAuditoria,
  mapAviso,
  mapConfiguracionAlerta,
  mapConfiguracionEmpresa,
  mapConfiguracionEnvio,
  mapConfiguracionSmtp,
  mapLote,
  mapMovimiento,
  mapNotificacion,
  mapProducto,
  mapSucursal,
  mapUsuario,
} from "@/lib/supabase/mappers";
import type {
  Auditoria,
  Aviso,
  ConfiguracionAlerta,
  ConfiguracionEmpresa,
  ConfiguracionEnvio,
  ConfiguracionSmtp,
  Lote,
  Movimiento,
  Notificacion,
  Producto,
  Sucursal,
  Usuario,
} from "@/lib/types";
import type { Database } from "@/lib/supabase/database.types";

// El cliente se tipa a mano en database.types.ts (sin relaciones de FK), así que
// los `select("*, tabla(columna)")` embebidos se tipan aquí explícitamente.
type UsuarioConSucursales = Database["public"]["Tables"]["usuarios"]["Row"] & {
  usuario_sucursales: { sucursal_id: string }[];
};
type LoteConProducto = Database["public"]["Tables"]["lotes"]["Row"] & {
  productos: { nombre: string } | null;
};
type MovimientoConNombres = Database["public"]["Tables"]["movimientos"]["Row"] & {
  productos: { nombre: string } | null;
  lotes: { lote: string } | null;
  usuarios: { nombre: string } | null;
};
type NotificacionConNombres = Database["public"]["Tables"]["notificaciones"]["Row"] & {
  productos: { nombre: string } | null;
  lotes: { lote: string } | null;
};

function falla(contexto: string, error: { message: string }): never {
  throw new Error(`Supabase (${contexto}): ${error.message}`);
}

/** Datos de la empresa (fila única), o null si el primer usuario aún no se registra. */
export async function getConfiguracionEmpresa(): Promise<ConfiguracionEmpresa | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("configuracion_empresa").select("*").maybeSingle();
  if (error) falla("configuracion_empresa", error);
  return data ? mapConfiguracionEmpresa(data) : null;
}

export async function getSucursales(): Promise<Sucursal[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("sucursales").select("*").order("nombre");
  if (error) falla("sucursales", error);
  return (data ?? []).map(mapSucursal);
}

export async function getUsuarios(): Promise<Usuario[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("usuarios")
    .select("*, usuario_sucursales(sucursal_id)")
    .order("nombre");
  if (error) falla("usuarios", error);
  return ((data ?? []) as UsuarioConSucursales[]).map((row) =>
    mapUsuario(
      row,
      (row.usuario_sucursales ?? []).map((us) => us.sucursal_id)
    )
  );
}

export async function getProductos(): Promise<Producto[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("productos").select("*").order("nombre");
  if (error) falla("productos", error);
  return (data ?? []).map(mapProducto);
}

export async function getLotes(): Promise<Lote[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lotes")
    .select("*, productos(nombre)")
    .order("fecha_caducidad");
  if (error) falla("lotes", error);
  return ((data ?? []) as LoteConProducto[]).map((row) => mapLote(row, row.productos?.nombre ?? ""));
}

export async function getMovimientos(): Promise<Movimiento[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("movimientos")
    .select("*, productos(nombre), lotes(lote), usuarios(nombre)")
    .order("fecha", { ascending: false });
  if (error) falla("movimientos", error);
  return ((data ?? []) as MovimientoConNombres[]).map((row) =>
    mapMovimiento(
      row,
      row.productos?.nombre ?? "",
      row.lotes?.lote ?? "",
      row.usuarios?.nombre ?? ""
    )
  );
}

export async function getConfiguracionAlertas(): Promise<ConfiguracionAlerta[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("configuracion_alertas").select("*").order("orden");
  if (error) falla("configuracion_alertas", error);
  return (data ?? []).map(mapConfiguracionAlerta);
}

export async function getConfiguracionEnvios(): Promise<ConfiguracionEnvio[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("configuracion_envios")
    .select("*")
    .order("nombre");
  if (error) falla("configuracion_envios", error);
  return (data ?? []).map(mapConfiguracionEnvio);
}

/** Cuenta de Gmail (SMTP), o null si aún no se ha configurado. */
export async function getConfiguracionSmtp(): Promise<ConfiguracionSmtp | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("configuracion_smtp").select("*").maybeSingle();
  if (error) falla("configuracion_smtp", error);
  return data ? mapConfiguracionSmtp(data) : null;
}

export async function getNotificaciones(): Promise<Notificacion[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notificaciones")
    .select("*, productos(nombre), lotes(lote)")
    .order("fecha", { ascending: false });
  if (error) falla("notificaciones", error);
  return ((data ?? []) as NotificacionConNombres[]).map((row) =>
    mapNotificacion(row, row.productos?.nombre ?? "", row.lotes?.lote ?? "")
  );
}

/** Perfil del usuario autenticado (o null si no hay sesión). */
export async function getUsuarioActual(): Promise<Usuario | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("usuarios")
    .select("*, usuario_sucursales(sucursal_id)")
    .eq("id", user.id)
    .maybeSingle();
  if (error) falla("usuario_actual", error);
  if (!data) return null;
  const fila = data as UsuarioConSucursales;

  return mapUsuario(
    fila,
    (fila.usuario_sucursales ?? []).map((us) => us.sucursal_id)
  );
}

/** Bitácora de auditoría (exclusiva de supervisor, ver RLS). Las 200 más recientes. */
export async function getAuditoria(): Promise<Auditoria[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("auditoria")
    .select("*")
    .order("fecha", { ascending: false })
    .limit(200);
  if (error) falla("auditoria", error);
  return (data ?? []).map(mapAuditoria);
}

/** Avisos dirigidos al usuario autenticado (confirmación de envío, auditoría). */
export async function getAvisos(): Promise<Aviso[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("avisos").select("*").order("fecha", { ascending: false });
  if (error) falla("avisos", error);
  return (data ?? []).map(mapAviso);
}
