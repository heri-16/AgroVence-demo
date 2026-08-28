import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ImpresionConfigForm } from "@/components/configuracion/impresion-config-form";
import { getUsuarioActual } from "@/lib/supabase/queries";
import { tienePermiso } from "@/lib/permisos";

export const metadata: Metadata = { title: "Configuración de impresión — AgroVence" };

export default async function ConfiguracionImpresionPage() {
  const usuario = await getUsuarioActual();
  if (!usuario) redirect("/login");
  if (!tienePermiso(usuario, "gestionar_impresion")) redirect("/configuracion/seguridad");

  return <ImpresionConfigForm />;
}
