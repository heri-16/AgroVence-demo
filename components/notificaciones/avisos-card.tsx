"use client";

import * as React from "react";
import { CheckCheck, CircleAlert, CircleCheck, Info, Trash2 } from "lucide-react";
import { formatDistanceToNow, parseISO } from "date-fns";
import { es } from "date-fns/locale";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { useAvisos } from "@/components/layout/avisos-provider";
import { cn } from "@/lib/utils";

const ICONO_NIVEL = { info: Info, exito: CircleCheck, error: CircleAlert } as const;
const COLOR_NIVEL = {
  info: "text-muted-foreground",
  exito: "text-emerald-600 dark:text-emerald-400",
  error: "text-red-600 dark:text-red-400",
} as const;

/** Avisos dirigidos al usuario: confirmación de envío de reporte, o edición/eliminación importante (supervisor). */
export function AvisosCard() {
  const { avisos, toggleLeido, marcarTodosLeidos, eliminar, eliminarTodos } = useAvisos();
  const sinLeer = avisos.filter((a) => !a.leido).length;
  const [confirmarVaciar, setConfirmarVaciar] = React.useState(false);

  if (avisos.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Avisos</CardTitle>
          <div className="flex gap-1">
            {sinLeer > 0 && (
              <Button variant="ghost" size="sm" onClick={marcarTodosLeidos}>
                <CheckCheck /> Marcar todos como leídos
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={() => setConfirmarVaciar(true)}>
              <Trash2 /> Vaciar
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-1">
        {avisos.map((a) => {
          const Icono = ICONO_NIVEL[a.nivel];
          return (
            <div
              key={a.id}
              className={cn(
                "group flex w-full items-start gap-2.5 rounded-lg px-2 py-2 transition-colors hover:bg-muted/60",
                !a.leido && "bg-muted/40"
              )}
            >
              <button
                type="button"
                onClick={() => toggleLeido(a.id)}
                className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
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
              <Button
                variant="ghost"
                size="icon-sm"
                className="shrink-0 text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-destructive"
                onClick={() => eliminar(a.id)}
                aria-label="Eliminar aviso"
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          );
        })}
      </CardContent>

      <ConfirmDialog
        open={confirmarVaciar}
        onOpenChange={setConfirmarVaciar}
        title="¿Borrar todos los avisos?"
        description="Se eliminarán todos los avisos de forma permanente. Esta acción no se puede deshacer."
        confirmLabel="Vaciar avisos"
        destructive
        onConfirm={() => {
          eliminarTodos();
          setConfirmarVaciar(false);
        }}
      />
    </Card>
  );
}
