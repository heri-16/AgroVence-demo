import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { EntradasClient } from "@/components/entradas/entradas-client";
import { getLotes, getMovimientos, getProductos, getUsuarioActual } from "@/lib/supabase/queries";
import { tienePermiso } from "@/lib/permisos";

export const metadata: Metadata = { title: "Entradas — AgroVence" };

export default async function EntradasPage() {
  const usuario = await getUsuarioActual();
  if (!usuario) redirect("/login");
  if (!tienePermiso(usuario, "ver_entradas")) redirect("/dashboard");

  const [lotes, productos, movimientos] = await Promise.all([
    getLotes(),
    getProductos(),
    getMovimientos(),
  ]);
  const entradas = movimientos.filter((m) => m.tipo === "entrada");

  return <EntradasClient lotes={lotes} productos={productos} movimientosIniciales={entradas} />;
}
