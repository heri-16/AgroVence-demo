import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AlertasClient } from "@/components/alertas/alertas-client";
import { getConfiguracionAlertas, getUsuarioActual } from "@/lib/supabase/queries";
import { tienePermiso } from "@/lib/permisos";

export const metadata: Metadata = { title: "Configuración de alertas — AgroVence" };

export default async function ConfiguracionAlertasPage() {
  const usuario = await getUsuarioActual();
  if (!usuario) redirect("/login");
  if (!tienePermiso(usuario, "gestionar_alertas")) redirect("/configuracion/seguridad");

  const configuracionAlertas = await getConfiguracionAlertas();
  return <AlertasClient configuracionInicial={configuracionAlertas} />;
}
