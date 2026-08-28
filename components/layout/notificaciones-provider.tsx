"use client";

import * as React from "react";
import { createClient } from "@/lib/supabase/client";
import type { Notificacion } from "@/lib/types";

interface NotificacionesContextValue {
  notificaciones: Notificacion[];
  toggleLeida: (id: string) => void;
  marcarTodasLeidas: () => void;
  eliminar: (id: string) => void;
  eliminarTodas: () => void;
}

const NotificacionesContext = React.createContext<NotificacionesContextValue | null>(null);

/** Notificaciones cargadas una vez desde Supabase; las mutaciones se persisten y reflejan aquí. */
export function NotificacionesProvider({
  notificacionesIniciales,
  children,
}: {
  notificacionesIniciales: Notificacion[];
  children: React.ReactNode;
}) {
  const [notificaciones, setNotificaciones] = React.useState(notificacionesIniciales);

  // El layout ((dashboard)/layout.tsx) vive por encima de cada página y no
  // se vuelve a montar al navegar, así que sin este efecto el realtime
  // (ver realtime-provider.tsx) refrescaría los datos del servidor pero
  // este provider seguiría mostrando la lista con la que arrancó.
  React.useEffect(() => {
    setNotificaciones(notificacionesIniciales);
  }, [notificacionesIniciales]);

  function toggleLeida(id: string) {
    const actual = notificaciones.find((n) => n.id === id);
    if (!actual) return;
    const leida = !actual.leida;
    setNotificaciones((prev) => prev.map((n) => (n.id === id ? { ...n, leida } : n)));
    const supabase = createClient();
    void supabase.from("notificaciones").update({ leida }).eq("id", id);
  }

  function marcarTodasLeidas() {
    const idsNoLeidos = notificaciones.filter((n) => !n.leida).map((n) => n.id);
    if (idsNoLeidos.length === 0) return;
    setNotificaciones((prev) => prev.map((n) => ({ ...n, leida: true })));
    const supabase = createClient();
    void supabase.from("notificaciones").update({ leida: true }).in("id", idsNoLeidos);
  }

  function eliminar(id: string) {
    setNotificaciones((prev) => prev.filter((n) => n.id !== id));
    const supabase = createClient();
    void supabase.from("notificaciones").delete().eq("id", id);
  }

  function eliminarTodas() {
    const ids = notificaciones.map((n) => n.id);
    if (ids.length === 0) return;
    setNotificaciones([]);
    const supabase = createClient();
    void supabase.from("notificaciones").delete().in("id", ids);
  }

  return (
    <NotificacionesContext.Provider
      value={{ notificaciones, toggleLeida, marcarTodasLeidas, eliminar, eliminarTodas }}
    >
      {children}
    </NotificacionesContext.Provider>
  );
}

export function useNotificaciones() {
  const ctx = React.useContext(NotificacionesContext);
  if (!ctx) throw new Error("useNotificaciones debe usarse dentro de <NotificacionesProvider>");
  return ctx;
}
