import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Rol } from "@/lib/types";

interface CreateBody {
  nombre: string;
  email: string;
  password: string;
  rol: Rol;
  sucursalIds: string[];
  permisos: string[];
}

export async function POST(request: Request) {
  // 1) Confirma que quien llama está autenticado y puede administrar usuarios
  //    (RLS también lo exige para escrituras, pero aquí se valida antes de
  //    usar el service_role). Supervisor y admin son los roles con permiso.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const { data: perfil } = await supabase.from("usuarios").select("rol, nombre").eq("id", user.id).single();
  if (perfil?.rol !== "admin" && perfil?.rol !== "supervisor") {
    return NextResponse.json(
      { error: "Solo un administrador o supervisor puede crear usuarios" },
      { status: 403 }
    );
  }

  const body = (await request.json()) as CreateBody;
  if (!body.email || !body.nombre || !body.password || body.sucursalIds.length === 0) {
    return NextResponse.json({ error: "Faltan datos requeridos" }, { status: 400 });
  }
  if (body.password.length < 6) {
    return NextResponse.json({ error: "La contraseña debe tener al menos 6 caracteres" }, { status: 400 });
  }

  // El formulario ya oculta estas opciones para un admin, pero se revalida
  // aquí porque la petición se puede armar a mano: un admin nunca crea un
  // supervisor ni asigna sucursales fuera de las suyas.
  if (perfil.rol === "admin") {
    if (body.rol === "supervisor") {
      return NextResponse.json(
        { error: "Un administrador no puede crear un supervisor" },
        { status: 403 }
      );
    }
    const { data: misSucursales } = await supabase
      .from("usuario_sucursales")
      .select("sucursal_id")
      .eq("usuario_id", user.id);
    const idsPermitidos = new Set((misSucursales ?? []).map((s) => s.sucursal_id));
    if (body.sucursalIds.some((id) => !idsPermitidos.has(id))) {
      return NextResponse.json(
        { error: "Solo puedes crear usuarios en tu propia sucursal" },
        { status: 403 }
      );
    }
  }

  // 2) Crea la cuenta de autenticación con el service_role, con el correo sin
  //    confirmar. El trigger handle_new_user (ver supabase/schema.sql) crea la
  //    fila en `usuarios` y la primera sucursal en `usuario_sucursales` a
  //    partir de estos metadatos.
  const admin = createAdminClient();
  const { data: creado, error } = await admin.auth.admin.createUser({
    email: body.email,
    password: body.password,
    email_confirm: false,
    user_metadata: { nombre: body.nombre, rol: body.rol, sucursal_id: body.sucursalIds[0] },
  });

  if (error || !creado.user) {
    return NextResponse.json({ error: error?.message ?? "No se pudo crear el usuario" }, { status: 400 });
  }

  // Auditoría del alta: a diferencia del resto de las tablas (que audita el
  // trigger genérico registrar_auditoria() con auth.uid() como actor), esta
  // ruta usa el cliente de service role para crear al usuario — ahí
  // auth.uid() no refleja a quien hizo la petición, así que se audita aquí
  // mismo, explícito, con el admin/supervisor que ya se validó arriba.
  await admin.from("auditoria").insert({
    usuario_id: user.id,
    usuario_nombre: perfil.nombre,
    accion: "crear",
    tabla: "usuarios",
    registro_id: creado.user.id,
    descripcion: `${perfil.nombre} creó al usuario ${body.nombre} (${body.email})`,
  });

  // 3) Si se asignó más de una sucursal, agrega el resto (la primera ya la
  //    dejó el trigger).
  if (body.sucursalIds.length > 1) {
    const filas = body.sucursalIds
      .slice(1)
      .map((sucursalId) => ({ usuario_id: creado.user!.id, sucursal_id: sucursalId }));
    await admin.from("usuario_sucursales").insert(filas);
  }

  // 4) Guarda los permisos granulares (el trigger no los conoce).
  if (body.permisos.length > 0) {
    await admin.from("usuarios").update({ permisos: body.permisos }).eq("id", creado.user.id);
  }

  // 5) Envía el correo de confirmación (plantilla "Confirm signup" en
  //    Supabase configurada para incluir {{ .Token }}: un código de 6
  //    dígitos que el usuario captura en /login la primera vez que entra.
  await supabase.auth.resend({ type: "signup", email: body.email });

  return NextResponse.json({ id: creado.user.id });
}
