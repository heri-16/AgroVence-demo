import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ProductoDetail } from "@/components/productos/producto-detail";
import { getConfiguracionAlertas, getLotes, getProductos, getUsuarioActual } from "@/lib/supabase/queries";
import { getLotesDeProducto, getProductosConAlerta } from "@/lib/selectors";
import { tienePermiso } from "@/lib/permisos";

export const metadata: Metadata = { title: "Detalle de producto — AgroVence" };

interface ProductoDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function ProductoDetailPage({ params }: ProductoDetailPageProps) {
  const usuario = await getUsuarioActual();
  if (!usuario) redirect("/login");
  if (!tienePermiso(usuario, "ver_productos")) redirect("/dashboard");

  const { id } = await params;
  const [productos, lotes, configuracionAlertas] = await Promise.all([
    getProductos(),
    getLotes(),
    getConfiguracionAlertas(),
  ]);

  const producto = productos.find((p) => p.id === id);
  if (!producto) notFound();

  const lotesConAlerta = getProductosConAlerta(lotes, productos, configuracionAlertas);
  const lotesDelProducto = getLotesDeProducto(producto.id, lotesConAlerta);

  return <ProductoDetail producto={producto} lotes={lotesDelProducto} />;
}
