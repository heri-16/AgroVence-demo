"use client";

import * as React from "react";
import type { Sucursal } from "@/lib/types";

const SucursalesContext = React.createContext<Sucursal[] | null>(null);

/** Lista completa de sucursales (fetched server-side), disponible en toda la app. */
export function SucursalesProvider({
  sucursales,
  children,
}: {
  sucursales: Sucursal[];
  children: React.ReactNode;
}) {
  return <SucursalesContext.Provider value={sucursales}>{children}</SucursalesContext.Provider>;
}

export function useSucursales(): Sucursal[] {
  const ctx = React.useContext(SucursalesContext);
  if (!ctx) throw new Error("useSucursales debe usarse dentro de <SucursalesProvider>");
  return ctx;
}

export function useSucursalNombre(sucursalId: string): string {
  const sucursales = useSucursales();
  return sucursales.find((s) => s.id === sucursalId)?.nombre ?? "—";
}
