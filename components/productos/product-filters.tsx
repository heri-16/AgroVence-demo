"use client";

import { Search, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { FiltrosProducto } from "@/lib/types";

interface ProductFiltersProps {
  filtros: FiltrosProducto;
  onChange: (filtros: FiltrosProducto) => void;
  categorias: string[];
}

export function ProductFilters({ filtros, onChange, categorias }: ProductFiltersProps) {
  const hayFiltros = !!(filtros.busqueda || filtros.categoria);

  return (
    <div className="flex flex-col gap-2 rounded-xl border bg-card p-3 shadow-xs sm:flex-row sm:items-center sm:justify-center">
      <div className="relative w-full sm:w-80">
        <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Buscar por nombre o ingrediente..."
          className="pl-8"
          value={filtros.busqueda ?? ""}
          onChange={(e) => onChange({ ...filtros, busqueda: e.target.value })}
        />
      </div>

      <Select
        value={filtros.categoria ?? "todas"}
        onValueChange={(v) => onChange({ ...filtros, categoria: v === "todas" ? undefined : v })}
      >
        <SelectTrigger className="w-full sm:w-[190px]">
          <SelectValue placeholder="Categoría" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="todas">Todas las categorías</SelectItem>
          {categorias.map((c) => (
            <SelectItem key={c} value={c}>
              {c}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {hayFiltros && (
        <Button variant="ghost" size="sm" onClick={() => onChange({})} className="gap-1">
          <X className="size-3.5" /> Limpiar
        </Button>
      )}
    </div>
  );
}
