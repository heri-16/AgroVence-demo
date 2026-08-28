"use client";

import { ChevronDown, ChevronUp, ChevronsUpDown } from "lucide-react";

import { TableHead } from "@/components/ui/table";
import { cn } from "@/lib/utils";

export type SortDir = "asc" | "desc";
export interface SortState<K extends string> {
  key: K;
  dir: SortDir;
}

/** Alterna la dirección de orden al hacer clic en la misma columna, o empieza en "asc" en una nueva. */
export function toggleSort<K extends string>(prev: SortState<K> | null, key: K): SortState<K> {
  if (prev?.key === key) return { key, dir: prev.dir === "asc" ? "desc" : "asc" };
  return { key, dir: "asc" };
}

interface SortableTableHeadProps<K extends string> {
  label: string;
  sortKey: K;
  sort: SortState<K> | null;
  onSort: (key: K) => void;
  className?: string;
  /** Encabezado sobre fondo oscuro (ver MovimientoTable): texto blanco en vez del color por defecto. */
  light?: boolean;
}

/** Encabezado de tabla clicable para ordenar; muestra un ícono de dirección cuando está activo. */
export function SortableTableHead<K extends string>({
  label,
  sortKey,
  sort,
  onSort,
  className,
  light = false,
}: SortableTableHeadProps<K>) {
  const active = sort?.key === sortKey;
  const Icon = active ? (sort!.dir === "asc" ? ChevronUp : ChevronDown) : ChevronsUpDown;

  return (
    <TableHead className={className}>
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={cn(
          "-mx-1.5 inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 transition-colors",
          light ? "text-white hover:bg-white/10" : "hover:bg-muted",
          !light && (active ? "font-semibold text-foreground" : "text-foreground"),
          light && "font-semibold"
        )}
      >
        {label}
        <Icon className={cn("size-3.5", active ? "opacity-100" : "opacity-40")} />
      </button>
    </TableHead>
  );
}
