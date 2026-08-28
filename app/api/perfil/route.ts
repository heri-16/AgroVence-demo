import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

interface PatchBody {
  nombre?: string;
  avatarUrl?: string | null;
}

/**
 * Actualiza el nombre y/o la foto de perfil del usuario autenticado sobre su
 * propia fila. Usa service_role porque la política RLS `usuarios_write` solo
 * permite escribir a admin/supervisor (ver supabase/schema.sql) — un
 * almacenista no podría editar ni su propio nombre/avatar con un update
 * directo desde el cliente. Por eso este route handler valida la sesión
 * primero y solo toca nombre/avatar_url, nunca rol/permisos/sucursales.
 */
export async function PATCH(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const body = (await request.json()) as PatchBody;
  const cambios: { nombre?: string; avatar_url?: string | null } = {};

  if (body.nombre !== undefined) {
    const nombre = body.nombre.trim();
    if (!nombre || nombre.length < 2) {
      return NextResponse.json({ error: "Ingresa un nombre válido" }, { status: 400 });
    }
    cambios.nombre = nombre;
  }

  if (body.avatarUrl !== undefined) {
    cambios.avatar_url = body.avatarUrl;
  }

  if (Object.keys(cambios).length === 0) {
    return NextResponse.json({ error: "Nada que actualizar" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { error } = await admin.from("usuarios").update(cambios).eq("id", user.id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
