"use client";

import Link from "next/link";
import { formatDistanceToNow, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { BellOff, Check, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { AlertDot } from "@/components/shared/alert-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { useSucursales } from "@/components/layout/sucursales-provider";
import { getSucursalNombre } from "@/lib/selectors";
import { cn } from "@/lib/utils";
import type { Notificacion } from "@/lib/types";

interface NotificacionListProps {
  notificaciones: Notificacion[];
  onToggleLeida: (id: string) => void;
  onEliminar: (id: string) => void;
  hayFiltrosActivos: boolean;
}

export function NotificacionList({
  notificaciones,
  onToggleLeida,
  onEliminar,
  hayFiltrosActivos,
}: NotificacionListProps) {
  const sucursales = useSucursales();
  if (notificaciones.length === 0) {
    return (
      <EmptyState
        icon={BellOff}
        title={hayFiltrosActivos ? "Sin resultados" : "No hay notificaciones"}
        description={
          hayFiltrosActivos
            ? "No encontramos notificaciones con los filtros aplicados."
            : "Aquí aparecerán los cambios de nivel de alerta de tus productos."
        }
      />
    );
  }

  return (
    <div className="flex flex-col divide-y rounded-xl border bg-card shadow-xs">
      {notificaciones.map((n) => (
        <div
          key={n.id}
          className={cn(
            "flex items-start gap-3 px-4 py-3 transition-colors hover:bg-muted/40",
            !n.leida && "bg-primary/[0.03]"
          )}
        >
          <AlertDot color={n.colorNuevo} className="mt-1.5 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className={cn("text-sm leading-snug", !n.leida && "font-medium")}>{n.mensaje}</p>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
              <Link href={`/productos/${n.productoId}`} className="hover:underline">
                Ver producto
              </Link>
              <span>·</span>
              <span>{getSucursalNombre(n.sucursalId, sucursales)}</span>
              <span>·</span>
              <span>{formatDistanceToNow(parseISO(n.fecha), { addSuffix: true, locale: es })}</span>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Button variant="ghost" size="sm" className="text-xs" onClick={() => onToggleLeida(n.id)}>
              {n.leida ? (
                "Marcar no leída"
              ) : (
                <>
                  <Check className="size-3.5" /> Marcar leída
                </>
              )}
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              className="text-muted-foreground hover:text-destructive"
              onClick={() => onEliminar(n.id)}
              aria-label="Eliminar notificación"
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}
