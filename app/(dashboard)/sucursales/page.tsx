import type { Metadata } from "next";
import { SucursalesClient } from "@/components/sucursales/sucursales-client";
import { getLotes, getSucursales } from "@/lib/supabase/queries";

export const metadata: Metadata = { title: "Sucursales — AgroVence" };

export default async function SucursalesPage() {
  const [sucursales, lotes] = await Promise.all([getSucursales(), getLotes()]);
  const lotesPorSucursal = lotes.reduce<Record<string, number>>((acc, l) => {
    acc[l.sucursalId] = (acc[l.sucursalId] ?? 0) + 1;
    return acc;
  }, {});

  return <SucursalesClient sucursalesIniciales={sucursales} lotesPorSucursal={lotesPorSucursal} />;
}
