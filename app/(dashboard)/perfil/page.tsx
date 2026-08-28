import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PerfilClient } from "@/components/perfil/perfil-client";
import { getUsuarioActual, getSucursales } from "@/lib/supabase/queries";

export const metadata: Metadata = { title: "Mi perfil — AgroVence" };

export default async function PerfilPage() {
  const [usuario, sucursales] = await Promise.all([getUsuarioActual(), getSucursales()]);
  if (!usuario) redirect("/login");

  return <PerfilClient usuario={usuario} sucursales={sucursales} />;
}
