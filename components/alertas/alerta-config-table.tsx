"use client";

import { ArrowDown, ArrowUp, MoreHorizontal, Pencil, SlidersHorizontal, Trash2 } from "lucide-react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AlertBadge } from "@/components/shared/alert-badge";
import { EmptyState } from "@/components/shared/empty-state";
import type { ConfiguracionAlerta } from "@/lib/types";

interface AlertaConfigTableProps {
  configuraciones: ConfiguracionAlerta[];
  onEdit: (config: ConfiguracionAlerta) => void;
  onDelete: (config: ConfiguracionAlerta) => void;
  onToggleActiva: (config: ConfiguracionAlerta) => void;
  onMove: (config: ConfiguracionAlerta, direction: "up" | "down") => void;
}

function rangoLabel(diasMin: number, diasMax: number | null) {
  if (diasMax === null) return `Desde ${diasMin} días`;
  if (diasMin === diasMax) return `${diasMin} días`;
  return `${diasMin} – ${diasMax} días`;
}

export function AlertaConfigTable({
  configuraciones,
  onEdit,
  onDelete,
  onToggleActiva,
  onMove,
}: AlertaConfigTableProps) {
  if (configuraciones.length === 0) {
    return (
      <EmptyState
        icon={SlidersHorizontal}
        title="Sin rangos configurados"
        description="Crea al menos un rango por cada color de alerta para que el sistema pueda clasificar tus productos."
      />
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border bg-card shadow-xs">
      <Table>
        <TableHeader>
          <TableRow className="border-b-0 hover:bg-transparent" style={{ backgroundColor: "#1B6E3F" }}>
            <TableHead className="w-16 font-semibold text-white">Orden</TableHead>
            <TableHead className="font-semibold text-white">Alerta</TableHead>
            <TableHead className="font-semibold text-white">Rango</TableHead>
            <TableHead className="font-semibold text-white">Descripción</TableHead>
            <TableHead className="font-semibold text-white">Activa</TableHead>
            <TableHead className="w-10" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {configuraciones.map((c, i) => (
            <TableRow key={c.id} className="relative transition-shadow hover:z-10 hover:shadow-md">
              <TableCell>
                <div className="flex flex-col">
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    disabled={i === 0}
                    onClick={() => onMove(c, "up")}
                  >
                    <ArrowUp className="size-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    disabled={i === configuraciones.length - 1}
                    onClick={() => onMove(c, "down")}
                  >
                    <ArrowDown className="size-3.5" />
                  </Button>
                </div>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  <AlertBadge color={c.color} />
                  <span className="font-medium">{c.nombre}</span>
                </div>
              </TableCell>
              <TableCell className="text-muted-foreground">
                {rangoLabel(c.diasMin, c.diasMax)}
              </TableCell>
              <TableCell className="max-w-xs truncate text-muted-foreground">
                {c.descripcion || "—"}
              </TableCell>
              <TableCell>
                <Switch checked={c.activa} onCheckedChange={() => onToggleActiva(c)} />
              </TableCell>
              <TableCell>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon-sm">
                      <MoreHorizontal className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => onEdit(c)}>
                      <Pencil /> Editar
                    </DropdownMenuItem>
                    <DropdownMenuItem variant="destructive" onClick={() => onDelete(c)}>
                      <Trash2 /> Eliminar
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
