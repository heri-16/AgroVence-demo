"use client";

import * as React from "react";
import { Bell, CheckCheck, Trash2 } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { NotificacionFilters } from "@/components/notificaciones/notificacion-filters";
import { NotificacionList } from "@/components/notificaciones/notificacion-list";
import { AvisosCard } from "@/components/notificaciones/avisos-card";
import { useNotificaciones } from "@/components/layout/notificaciones-provider";
import { filtrarNotificaciones } from "@/lib/selectors";
import type { FiltrosNotificacion } from "@/lib/types";

export function NotificacionesClient() {
  const { notificaciones, toggleLeida, marcarTodasLeidas, eliminar, eliminarTodas } = useNotificaciones();
  const [filtros, setFiltros] = React.useState<FiltrosNotificacion>({});
  const [confirmarVaciar, setConfirmarVaciar] = React.useState(false);

  const filtradas = React.useMemo(
    () => filtrarNotificaciones(notificaciones, filtros),
    [notificaciones, filtros]
  );
  const noLeidas = notificaciones.filter((n) => !n.leida).length;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Notificaciones"
        description="Cambios de nivel de alerta detectados en tu inventario."
        icon={Bell}
        actions={
          (noLeidas > 0 || notificaciones.length > 0) && (
            <div className="flex gap-2">
              {noLeidas > 0 && (
                <Button variant="outline" onClick={marcarTodasLeidas}>
                  <CheckCheck /> Marcar todas como leídas
                </Button>
              )}
              {notificaciones.length > 0 && (
                <Button variant="outline" onClick={() => setConfirmarVaciar(true)}>
                  <Trash2 /> Borrar historial
                </Button>
              )}
            </div>
          )
        }
      />

      <div className="flex items-center gap-2">
        <p className="text-sm text-muted-foreground">
          {filtradas.length} notificaci{filtradas.length === 1 ? "ón" : "ones"}
        </p>
        {noLeidas > 0 && (
          <Badge variant="secondary" className="gap-1">
            {noLeidas} sin leer
          </Badge>
        )}
      </div>

      <AvisosCard />

      <NotificacionFilters filtros={filtros} onChange={setFiltros} />

      <NotificacionList
        notificaciones={filtradas}
        onToggleLeida={toggleLeida}
        onEliminar={eliminar}
        hayFiltrosActivos={Object.keys(filtros).length > 0}
      />

      <ConfirmDialog
        open={confirmarVaciar}
        onOpenChange={setConfirmarVaciar}
        title="¿Borrar todo el historial de notificaciones?"
        description="Se eliminarán todas las notificaciones de forma permanente. Esta acción no se puede deshacer."
        confirmLabel="Borrar historial"
        destructive
        onConfirm={() => {
          eliminarTodas();
          setConfirmarVaciar(false);
        }}
      />
    </div>
  );
}
