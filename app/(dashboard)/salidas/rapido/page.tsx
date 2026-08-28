import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { EscaneoRapidoClient } from "@/components/salidas/escaneo-rapido-client";
import { getLotes, getMovimientos, getUsuarioActual } from "@/lib/supabase/queries";
import { tienePermiso } from "@/lib/permisos";

export const metadata: Metadata = { title: "Salida rápida por código — AgroVence" };

export default async function EscaneoRapidoPage() {
  const usuario = await getUsuarioActual();
  if (!usuario) redirect("/login");
  // Esta pantalla registra salidas automáticamente al escanear, sin
  // formulario: requiere el permiso de mutar, no solo el de ver.
  if (!tienePermiso(usuario, "crear_salidas")) redirect("/salidas");

  const [lotes, movimientos] = await Promise.all([getLotes(), getMovimientos()]);
  const salidas = movimientos.filter((m) => m.tipo === "salida");

  return <EscaneoRapidoClient lotes={lotes} salidasIniciales={salidas} />;
}
