"use client";

import * as React from "react";
import type { ConfiguracionEmpresa, Sucursal, Usuario } from "@/lib/types";

interface SesionContextValue {
  usuario: Usuario;
  /** null si aún no se registró el nombre de la empresa (no debería pasar tras el primer registro). */
  empresa: ConfiguracionEmpresa | null;
  /** null = viendo "todas las sucursales" (solo el supervisor puede quedar así). */
  sucursalActiva: Sucursal | null;
  sucursalActivaId: string | null;
  /** Sucursales que puede elegir en el switcher: todas para supervisor (sin depender de que
   * usuario_sucursales tenga cada una asignada), solo las suyas para el resto. */
  sucursalesDisponibles: Sucursal[];
  /** Solo el supervisor puede alternar entre una sucursal puntual y "todas". */
  puedeVerTodasLasSucursales: boolean;
  setSucursalActivaId: (id: string | null) => void;
}

const SesionContext = React.createContext<SesionContextValue | null>(null);

interface SessionProviderProps {
  usuario: Usuario;
  sucursales: Sucursal[];
  empresa: ConfiguracionEmpresa | null;
  children: React.ReactNode;
}

/** Sesión real: `usuario`, `sucursales` y `empresa` se obtienen server-side (ver (dashboard)/layout.tsx). */
export function SessionProvider({ usuario, sucursales, empresa, children }: SessionProviderProps) {
  const esSupervisor = usuario.rol === "supervisor";

  const sucursalesDisponibles = React.useMemo(
    () => (esSupervisor ? sucursales : sucursales.filter((s) => usuario.sucursalIds.includes(s.id))),
    [esSupervisor, sucursales, usuario.sucursalIds]
  );

  // Supervisor arranca viendo "todas" (null); admin/almacenista quedan fijos
  // en su única sucursal (además ya restringido a nivel de RLS).
  const [sucursalActivaId, setSucursalActivaId] = React.useState<string | null>(
    esSupervisor ? null : (sucursalesDisponibles[0]?.id ?? null)
  );

  // `useState` solo usa este valor en el primer render: si más adelante
  // cambia a qué sucursal(es) pertenece el usuario (p. ej. un supervisor lo
  // reasigna a otra sucursal), sin este efecto se quedaría atorado viendo la
  // sucursal vieja aunque el resto de la app (formularios, RLS) ya trabaje
  // con la nueva — filtrando listas completas a "no hay nada que mostrar".
  React.useEffect(() => {
    if (esSupervisor) return;
    setSucursalActivaId((actual) =>
      sucursalesDisponibles.some((s) => s.id === actual) ? actual : (sucursalesDisponibles[0]?.id ?? null)
    );
  }, [esSupervisor, sucursalesDisponibles]);

  const sucursalActiva = sucursalActivaId
    ? (sucursalesDisponibles.find((s) => s.id === sucursalActivaId) ?? null)
    : null;

  const value: SesionContextValue = {
    usuario,
    empresa,
    sucursalActiva,
    sucursalActivaId,
    sucursalesDisponibles,
    puedeVerTodasLasSucursales: esSupervisor,
    setSucursalActivaId,
  };

  return <SesionContext.Provider value={value}>{children}</SesionContext.Provider>;
}

export function useSesion() {
  const ctx = React.useContext(SesionContext);
  if (!ctx) throw new Error("useSesion debe usarse dentro de <SessionProvider>");
  return ctx;
}
