import type { Metadata } from "next";
import { UsuariosClient } from "@/components/usuarios/usuarios-client";
import { getUsuarios } from "@/lib/supabase/queries";

export const metadata: Metadata = { title: "Usuarios y roles — AgroVence" };

export default async function UsuariosPage() {
  const usuarios = await getUsuarios();
  return <UsuariosClient usuariosIniciales={usuarios} />;
}
