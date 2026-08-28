"use client";

import Link from "next/link";
import { Bell, CheckCheck, CircleAlert, CircleCheck, Info } from "lucide-react";
import { formatDistanceToNow, parseISO } from "date-fns";
import { es } from "date-fns/locale";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { AlertDot } from "@/components/shared/alert-badge";
import { useNotificaciones } from "@/components/layout/notificaciones-provider";
import { useAvisos } from "@/components/layout/avisos-provider";
import { cn } from "@/lib/utils";
import type { Aviso, Notificacion } from "@/lib/types";

const LIMITE = 6;

type Item =
  | { tipo: "alerta"; fecha: string; leido: boolean; data: Notificacion }
  | { tipo: "aviso"; fecha: string; leido: boolean; data: Aviso };

const ICONO_NIVEL = { info: Info, exito: CircleCheck, error: CircleAlert } as const;
const COLOR_NIVEL = {
  info: "text-muted-foreground",
  exito: "text-emerald-600 dark:text-emerald-400",
  error: "text-red-600 dark:text-red-400",
} as const;

/** Panel pequeño con lo más reciente (alertas de producto + avisos) — no navega a una página aparte. */
export function NotificationsPopover() {
  const { notificaciones, toggleLeida, marcarTodasLeidas } = useNotificaciones();
  const { avisos, toggleLeido, marcarTodosLeidos } = useAvisos();

  const items: Item[] = [
    ...notificaciones.map((n): Item => ({ tipo: "alerta", fecha: n.fecha, leido: n.leida, data: n })),
    ...avisos.map((a): Item => ({ tipo: "aviso", fecha: a.fecha, leido: a.leido, data: a })),
  ].sort((a, b) => b.fecha.localeCompare(a.fecha));

  const sinLeer = items.filter((i) => !i.leido).length;
  const recientes = items.slice(0, LIMITE);

  function marcarTodo() {
    marcarTodasLeidas();
    marcarTodosLeidos();
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label="Notificaciones">
          <Bell className="size-4" />
          {sinLeer > 0 && (
            <span className="absolute right-1.5 top-1.5 flex size-2 rounded-full bg-red-500" />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between px-3 pt-3">
          <PopoverTitle>Notificaciones</PopoverTitle>
          {sinLeer > 0 && (
            <button
              type="button"
              onClick={marcarTodo}
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <CheckCheck className="size-3.5" /> Marcar leídas
            </button>
          )}
        </div>
        <div className="max-h-80 overflow-y-auto px-1.5 py-2">
          {recientes.length === 0 ? (
            <p className="px-2 py-6 text-center text-sm text-muted-foreground">
              Sin notificaciones
            </p>
          ) : (
            recientes.map((item) => {
              if (item.tipo === "alerta") {
                const n = item.data;
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => toggleLeida(n.id)}
                    className={cn(
                      "flex w-full items-start gap-2.5 rounded-lg px-2 py-2 text-left transition-colors hover:bg-muted/60",
                      !n.leida && "bg-muted/40"
                    )}
                  >
                    <AlertDot color={n.colorNuevo} className="mt-1.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm leading-snug">{n.mensaje}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {formatDistanceToNow(parseISO(n.fecha), { addSuffix: true, locale: es })}
                      </p>
                    </div>
                    {!n.leida && <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />}
                  </button>
                );
              }
              const a = item.data;
              const Icono = ICONO_NIVEL[a.nivel];
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => toggleLeido(a.id)}
                  className={cn(
                    "flex w-full items-start gap-2.5 rounded-lg px-2 py-2 text-left transition-colors hover:bg-muted/60",
                    !a.leido && "bg-muted/40"
                  )}
                >
                  <Icono className={cn("mt-0.5 size-4 shrink-0", COLOR_NIVEL[a.nivel])} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium leading-snug">{a.titulo}</p>
                    <p className="text-sm leading-snug text-muted-foreground">{a.mensaje}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {formatDistanceToNow(parseISO(a.fecha), { addSuffix: true, locale: es })}
                    </p>
                  </div>
                  {!a.leido && <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />}
                </button>
              );
            })
          )}
        </div>
        {items.length > LIMITE && (
          <div className="border-t p-1.5">
            <Button variant="ghost" size="sm" className="w-full" asChild>
              <Link href="/notificaciones">Ver todas</Link>
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
