import type { Metadata } from "next";
import { ReportesClient } from "@/components/reportes/reportes-client";
import { getConfiguracionAlertas, getLotes, getProductos } from "@/lib/supabase/queries";
import { getProductosConAlerta } from "@/lib/selectors";

export const metadata: Metadata = { title: "Reportes — AgroVence" };

interface ReportesPageProps {
  searchParams: Promise<{ color?: string }>;
}

export default async function ReportesPage({ searchParams }: ReportesPageProps) {
  const { color } = await searchParams;
  const [lotes, productos, configuracionAlertas] = await Promise.all([
    getLotes(),
    getProductos(),
    getConfiguracionAlertas(),
  ]);
  const lotesConAlerta = getProductosConAlerta(lotes, productos, configuracionAlertas);

  return <ReportesClient lotesConAlerta={lotesConAlerta} initialColor={color} />;
}
