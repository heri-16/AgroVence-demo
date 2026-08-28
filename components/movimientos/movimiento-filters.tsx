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
import { DatePickerField } from "@/components/shared/date-picker-field";
import { useSucursales } from "@/components/layout/sucursales-provider";
import type { FiltrosMovimiento } from "@/lib/types";

interface MovimientoFiltersProps {
  filtros: FiltrosMovimiento;
  onChange: (filtros: FiltrosMovimiento) => void;
  buscarPlaceholder?: string;
}

export function MovimientoFilters({
  filtros,
  onChange,
  buscarPlaceholder = "Buscar por producto, lote o folio...",
}: MovimientoFiltersProps) {
  const sucursales = useSucursales();
  const hayFiltros = !!(filtros.busqueda || filtros.sucursalId || filtros.fechaInicio || filtros.fechaFin);

  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-3 shadow-xs sm:flex-row sm:items-center sm:justify-center">
      <div className="relative w-full sm:w-80">
        <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder={buscarPlaceholder}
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

      <div className="flex items-center gap-2">
        <div className="w-full sm:w-[190px]">
          <DatePickerField
            value={filtros.fechaInicio}
            onChange={(v) => onChange({ ...filtros, fechaInicio: v || undefined })}
            placeholder="Desde"
          />
        </div>
        <div className="w-full sm:w-[190px]">
          <DatePickerField
            value={filtros.fechaFin}
            onChange={(v) => onChange({ ...filtros, fechaFin: v || undefined })}
            placeholder="Hasta"
          />
        </div>
      </div>

      {hayFiltros && (
        <Button variant="ghost" size="sm" onClick={() => onChange({})} className="gap-1">
          <X className="size-3.5" /> Limpiar
        </Button>
      )}
    </div>
  );
}
