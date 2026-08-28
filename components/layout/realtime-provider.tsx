"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

/**
 * Tablas operativas sincronizadas en tiempo real. Deben estar agregadas a la
 * publicación `supabase_realtime` en Supabase — ver supabase/patch-018-realtime.sql.
 * `configuracion_smtp` se excluye a propósito ahí (contiene una contraseña).
 */
const TABLAS_REALTIME = [
  "productos",
  "lotes",
  "movimientos",
  "usuarios",
  "usuario_sucursales",
  "sucursales",
  "configuracion_alertas",
  "configuracion_envios",
  "configuracion_empresa",
  "notificaciones",
  "avisos",
  "auditoria",
] as const;

/**
 * Un solo canal de Realtime para toda la app: cualquier cambio en las tablas
 * operativas (hecho desde este dispositivo u otro) dispara `router.refresh()`,
 * que vuelve a pedir los datos server-side de la página actual sin perder el
 * estado de la UI. Con debounce corto para no refrescar de más si llegan
 * varios cambios juntos (ej. una importación de Excel). RLS sigue aplicando:
 * cada usuario solo recibe eventos de filas que ya podría leer.
 */
export function RealtimeProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  React.useEffect(() => {
    const supabase = createClient();
    const channel = supabase.channel("agrovence-realtime");

    let timeout: ReturnType<typeof setTimeout> | null = null;
    function refrescar() {
      if (timeout) clearTimeout(timeout);
      timeout = setTimeout(() => router.refresh(), 400);
    }

    for (const tabla of TABLAS_REALTIME) {
      channel.on("postgres_changes", { event: "*", schema: "public", table: tabla }, refrescar);
    }

    channel.subscribe();

    return () => {
      if (timeout) clearTimeout(timeout);
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <>{children}</>;
}
