import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuditoriaClient } from "@/components/auditoria/auditoria-client";
import { getAuditoria, getUsuarioActual, getUsuarios } from "@/lib/supabase/queries";

export const metadata: Metadata = { title: "Auditoría — AgroVence" };

export default async function AuditoriaPage() {
  const usuario = await getUsuarioActual();
  if (!usuario) redirect("/login");
  // Exclusivo del rol supervisor: no es un permiso delegable a admin (ver nav-config.ts).
  if (usuario.rol !== "supervisor") redirect("/dashboard");

  const [auditoria, usuarios] = await Promise.all([getAuditoria(), getUsuarios()]);

  return <AuditoriaClient auditoriaInicial={auditoria} usuarios={usuarios} />;
}
