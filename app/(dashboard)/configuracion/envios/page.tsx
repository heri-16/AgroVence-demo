import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { EnviosClient } from "@/components/envios/envios-client";
import { getConfiguracionEnvios, getConfiguracionSmtp, getUsuarioActual } from "@/lib/supabase/queries";
import { tienePermiso } from "@/lib/permisos";

export const metadata: Metadata = { title: "Configuración de envíos — AgroVence" };

export default async function ConfiguracionEnviosPage() {
  const usuario = await getUsuarioActual();
  if (!usuario) redirect("/login");
  if (!tienePermiso(usuario, "gestionar_envios")) redirect("/configuracion/seguridad");

  const [configuracionEnvios, configuracionSmtp] = await Promise.all([
    getConfiguracionEnvios(),
    getConfiguracionSmtp(),
  ]);
  return (
    <EnviosClient configuracionInicial={configuracionEnvios} smtpInicial={configuracionSmtp} />
  );
}
