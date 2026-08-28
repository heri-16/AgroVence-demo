import { redirect } from "next/navigation";

import { getUsuarioActual } from "@/lib/supabase/queries";
import { tienePermiso } from "@/lib/permisos";

/** /configuracion no tiene contenido propio: redirige al primer tab que el usuario puede ver. */
export default async function ConfiguracionPage() {
  const usuario = await getUsuarioActual();
  if (!usuario) redirect("/login");

  if (tienePermiso(usuario, "gestionar_alertas")) redirect("/configuracion/alertas");
  if (tienePermiso(usuario, "gestionar_envios")) redirect("/configuracion/envios");
  if (tienePermiso(usuario, "gestionar_impresion")) redirect("/configuracion/impresion");
  redirect("/configuracion/seguridad");
}
