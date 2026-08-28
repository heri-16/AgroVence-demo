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
import { AlertDot } from "@/components/shared/alert-badge";
import { ALERTA_META } from "@/lib/alertas";
import { useSucursales } from "@/components/layout/sucursales-provider";
import type { ColorAlerta, FiltrosInventario } from "@/lib/types";

const COLORES: ColorAlerta[] = ["rojo", "amarillo", "verde", "azul"];

interface InventarioFiltersProps {
  filtros: FiltrosInventario;
  onChange: (filtros: FiltrosInventario) => void;
  categorias: string[];
}

export function InventarioFilters({ filtros, onChange, categorias }: InventarioFiltersProps) {
  const sucursales = useSucursales();
  const hayFiltros = !!(filtros.busqueda || filtros.sucursalId || filtros.color || filtros.categoria);

  return (
    <div className="flex flex-col gap-2 rounded-xl border bg-card p-3 shadow-xs sm:flex-row sm:items-center sm:justify-center">
      <div className="relative w-full sm:w-80">
        <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Buscar por nombre, lote o ingrediente..."
          className="pl-8"
          value={filtros.busqueda ?? ""}
          onChange={(e) => onChange({ ...filtros, busqueda: e.target.value })}
        />
      </div>

      <Select
        value={filtros.sucursalId ?? "todas"}
        onValueChange={(v) => onChange({ ...filtros, sucursalId: v === "todas" ? undefined : v })}
      >
        <SelectTrigger className="w-full sm:w-[180px]">
          <SelectValue placeholder="Sucursal" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="todas">Todas las sucursales</SelectItem>
          {sucursales.map((s) => (
            <SelectItem key={s.id} value={s.id}>
              {s.nombre}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={filtros.color ?? "todas"}
        onValueChange={(v) =>
          onChange({ ...filtros, color: v === "todas" ? undefined : (v as ColorAlerta) })
        }
      >
        <SelectTrigger className="w-full sm:w-[160px]">
          <SelectValue placeholder="Alerta" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="todas">Todas las alertas</SelectItem>
          {COLORES.map((c) => (
            <SelectItem key={c} value={c}>
              <span className="flex items-center gap-2">
                <AlertDot color={c} />
                {ALERTA_META[c].label}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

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
