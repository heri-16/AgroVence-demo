"use client";

import Link from "next/link";
import { ArrowDownToLine, ArrowUpFromLine, History } from "lucide-react";
import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import type { Movimiento } from "@/lib/types";
import { useSucursalNombre } from "@/components/layout/sucursales-provider";
import { cn } from "@/lib/utils";

function MovimientoRow({ m, esUltimo }: { m: Movimiento; esUltimo: boolean }) {
  const esEntrada = m.tipo === "entrada";
  const sucursalNombre = useSucursalNombre(m.sucursalId);
  return (
    <div className="relative flex gap-3 pb-4 last:pb-0">
      {!esUltimo && (
        <span className="absolute top-8 left-4 h-[calc(100%-1.75rem)] w-px -translate-x-1/2 bg-border" />
      )}
      <div
        className={cn(
          "z-10 flex size-8 shrink-0 items-center justify-center rounded-full ring-4 ring-card",
          esEntrada
            ? "bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400"
            : "bg-orange-100 text-orange-600 dark:bg-orange-500/15 dark:text-orange-400"
        )}
      >
        {esEntrada ? <ArrowDownToLine className="size-4" /> : <ArrowUpFromLine className="size-4" />}
      </div>
      <div className="flex min-w-0 flex-1 items-center gap-3 rounded-lg px-2 py-1.5 -mx-2 transition-colors hover:bg-muted/50">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{m.productoNombre}</p>
          <p className="truncate text-xs text-muted-foreground">
            {esEntrada ? "Entrada" : "Salida"} de {m.cantidad} {m.unidadMedida} · {sucursalNombre}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-xs text-muted-foreground">
            {format(parseISO(m.fecha), "d MMM, HH:mm", { locale: es })}
          </p>
          <p className="text-xs text-muted-foreground">{m.folio}</p>
        </div>
      </div>
    </div>
  );
}

interface RecentMovementsProps {
  movimientos: Movimiento[];
}

export function RecentMovements({ movimientos }: RecentMovementsProps) {
  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <History className="size-4" />
          </div>
          <CardTitle className="text-base">Últimos movimientos</CardTitle>
        </div>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/entradas">Ver todo</Link>
        </Button>
      </CardHeader>
      <CardContent>
        {movimientos.length === 0 ? (
          <EmptyState
            icon={History}
            title="Sin movimientos recientes"
            description="Las entradas y salidas de inventario aparecerán aquí."
          />
        ) : (
          movimientos.map((m, i) => (
            <MovimientoRow key={m.id} m={m} esUltimo={i === movimientos.length - 1} />
          ))
        )}
      </CardContent>
    </Card>
  );
}
