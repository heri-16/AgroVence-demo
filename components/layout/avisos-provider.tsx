"use client";

import * as React from "react";
import { createClient } from "@/lib/supabase/client";
import type { Aviso } from "@/lib/types";

interface AvisosContextValue {
  avisos: Aviso[];
  toggleLeido: (id: string) => void;
  marcarTodosLeidos: () => void;
  eliminar: (id: string) => void;
  eliminarTodos: () => void;
}

const AvisosContext = React.createContext<AvisosContextValue | null>(null);

/**
 * Avisos dirigidos al usuario (confirmación de envío de reporte, o edición/
 * eliminación importante si es supervisor) — cargados una vez desde
 * Supabase, mismo patrón que NotificacionesProvider pero en una tabla
 * separada (ver supabase/schema.sql: public.avisos).
 */
export function AvisosProvider({
  avisosIniciales,
  children,
}: {
  avisosIniciales: Aviso[];
  children: React.ReactNode;
}) {
  const [avisos, setAvisos] = React.useState(avisosIniciales);

  // Mismo motivo que en NotificacionesProvider: este provider no se
  // remonta al navegar, así que necesita re-sincronizar cuando el realtime
  // (ver realtime-provider.tsx) trae props nuevas del servidor.
  React.useEffect(() => {
    setAvisos(avisosIniciales);
  }, [avisosIniciales]);

  function toggleLeido(id: string) {
    const actual = avisos.find((a) => a.id === id);
    if (!actual) return;
    const leido = !actual.leido;
    setAvisos((prev) => prev.map((a) => (a.id === id ? { ...a, leido } : a)));
    const supabase = createClient();
    void supabase.from("avisos").update({ leido }).eq("id", id);
  }

  function marcarTodosLeidos() {
    const idsNoLeidos = avisos.filter((a) => !a.leido).map((a) => a.id);
    if (idsNoLeidos.length === 0) return;
    setAvisos((prev) => prev.map((a) => ({ ...a, leido: true })));
    const supabase = createClient();
    void supabase.from("avisos").update({ leido: true }).in("id", idsNoLeidos);
  }

  function eliminar(id: string) {
    setAvisos((prev) => prev.filter((a) => a.id !== id));
    const supabase = createClient();
    void supabase.from("avisos").delete().eq("id", id);
  }

  function eliminarTodos() {
    const ids = avisos.map((a) => a.id);
    if (ids.length === 0) return;
    setAvisos([]);
    const supabase = createClient();
    void supabase.from("avisos").delete().in("id", ids);
  }

  return (
    <AvisosContext.Provider
      value={{ avisos, toggleLeido, marcarTodosLeidos, eliminar, eliminarTodos }}
    >
      {children}
    </AvisosContext.Provider>
  );
}

export function useAvisos() {
  const ctx = React.useContext(AvisosContext);
  if (!ctx) throw new Error("useAvisos debe usarse dentro de <AvisosProvider>");
  return ctx;
}
