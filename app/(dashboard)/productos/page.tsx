import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ProductosClient } from "@/components/productos/productos-client";
import { getConfiguracionAlertas, getLotes, getProductos, getUsuarioActual } from "@/lib/supabase/queries";
import { getProductosConAlerta } from "@/lib/selectors";
import { tienePermiso } from "@/lib/permisos";

export const metadata: Metadata = { title: "Catálogo de productos — AgroVence" };

export default async function ProductosPage() {
  const usuario = await getUsuarioActual();
  if (!usuario) redirect("/login");
  if (!tienePermiso(usuario, "ver_productos")) redirect("/dashboard");

  const [productos, lotes, configuracionAlertas] = await Promise.all([
    getProductos(),
    getLotes(),
    getConfiguracionAlertas(),
  ]);
  const lotesConAlerta = getProductosConAlerta(lotes, productos, configuracionAlertas);

  return <ProductosClient productosIniciales={productos} lotesConAlerta={lotesConAlerta} />;
}
