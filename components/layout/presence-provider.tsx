"use client";

import * as React from "react";
import { createClient } from "@/lib/supabase/client";
import { useSesion } from "@/components/layout/session-provider";

const PresenceContext = React.createContext<Set<string>>(new Set());

/**
 * Presencia en tiempo real: qué usuarios tienen la app abierta ahora mismo
 * (distinto de `usuario.activo`, que es si la cuenta está habilitada o no).
 * Usa un canal de Supabase Realtime Presence compartido por toda la empresa;
 * la `key` de cada track() es el propio id de usuario, así que las llaves del
 * estado de presencia ya son directamente los ids conectados.
 */
export function PresenceProvider({ children }: { children: React.ReactNode }) {
  const { usuario } = useSesion();
  const [usuariosConectados, setUsuariosConectados] = React.useState<Set<string>>(new Set());

  React.useEffect(() => {
    const supabase = createClient();
    const channel = supabase.channel("agrovence-presencia", {
      config: { presence: { key: usuario.id } },
    });

    function sincronizar() {
      setUsuariosConectados(new Set(Object.keys(channel.presenceState())));
    }

    channel
      .on("presence", { event: "sync" }, sincronizar)
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({ en_linea_desde: new Date().toISOString() });
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [usuario.id]);

  return <PresenceContext.Provider value={usuariosConectados}>{children}</PresenceContext.Provider>;
}

export function useUsuariosConectados() {
  return React.useContext(PresenceContext);
}
