import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SalidasClient } from "@/components/salidas/salidas-client";
import { getLotes, getMovimientos, getProductos, getUsuarioActual } from "@/lib/supabase/queries";
import { tienePermiso } from "@/lib/permisos";

export const metadata: Metadata = { title: "Salidas — AgroVence" };

export default async function SalidasPage() {
  const usuario = await getUsuarioActual();
  if (!usuario) redirect("/login");
  if (!tienePermiso(usuario, "ver_salidas")) redirect("/dashboard");

  const [lotes, productos, movimientos] = await Promise.all([
    getLotes(),
    getProductos(),
    getMovimientos(),
  ]);
  const salidas = movimientos.filter((m) => m.tipo === "salida");

  return <SalidasClient lotes={lotes} productos={productos} movimientosIniciales={salidas} />;
}
