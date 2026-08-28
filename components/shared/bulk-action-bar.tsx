"use client";

import { Pencil, Trash2, X } from "lucide-react";

import { Button } from "@/components/ui/button";

interface BulkActionBarProps {
  count: number;
  onEdit?: () => void;
  onDelete: () => void;
  onClear: () => void;
}

/** Barra de acciones en lote: aparece sobre la tabla cuando hay filas seleccionadas. */
export function BulkActionBar({ count, onEdit, onDelete, onClear }: BulkActionBarProps) {
  if (count === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-muted/40 px-4 py-2.5">
      <span className="text-sm font-medium">
        {count} seleccionado{count === 1 ? "" : "s"}
      </span>
      <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
        {onEdit && (
          <Button type="button" variant="outline" size="sm" onClick={onEdit} disabled={count !== 1}>
            <Pencil /> Editar
          </Button>
        )}
        <Button type="button" variant="destructive" size="sm" onClick={onDelete}>
          <Trash2 /> Eliminar
        </Button>
        <Button type="button" variant="ghost" size="icon-sm" onClick={onClear} aria-label="Limpiar selección">
          <X className="size-4" />
        </Button>
      </div>
    </div>
  );
}
