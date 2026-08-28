import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SeguridadClient } from "@/components/configuracion/seguridad-client";
import { getUsuarioActual } from "@/lib/supabase/queries";

export const metadata: Metadata = { title: "Seguridad — AgroVence" };

export default async function ConfiguracionSeguridadPage() {
  const usuario = await getUsuarioActual();
  if (!usuario) redirect("/login");

  return <SeguridadClient email={usuario.email} />;
}
