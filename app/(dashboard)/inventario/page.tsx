import type { Metadata } from "next";
import { InventarioClient } from "@/components/inventario/inventario-client";
import { getConfiguracionAlertas, getLotes, getProductos } from "@/lib/supabase/queries";
import { getProductosConAlerta } from "@/lib/selectors";

export const metadata: Metadata = { title: "Inventario — AgroVence" };

interface InventarioPageProps {
  searchParams: Promise<{ color?: string }>;
}

export default async function InventarioPage({ searchParams }: InventarioPageProps) {
  const { color } = await searchParams;
  const [lotes, productos, configuracionAlertas] = await Promise.all([
    getLotes(),
    getProductos(),
    getConfiguracionAlertas(),
  ]);
  const lotesConAlerta = getProductosConAlerta(lotes, productos, configuracionAlertas);

  return <InventarioClient lotesConAlerta={lotesConAlerta} initialColor={color} />;
}
