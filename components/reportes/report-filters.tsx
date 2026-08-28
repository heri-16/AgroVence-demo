"use client";

import { Building2, TrendingDown, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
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
import type { ColorAlerta, FiltrosReporte } from "@/lib/types";

const COLORES: ColorAlerta[] = ["rojo", "amarillo", "verde", "azul"];
const STOCK_BAJO = "stock_bajo";

interface ReportFiltersProps {
  filtros: FiltrosReporte;
  onChange: (filtros: FiltrosReporte) => void;
  /** Si se pasa, el filtro de sucursal queda fijo en esta (admin/almacenista: no pueden ver otra). */
  sucursalBloqueada?: { id: string; nombre: string } | null;
}

export function ReportFilters({ filtros, onChange, sucursalBloqueada }: ReportFiltersProps) {
  const sucursales = useSucursales();
  const hayFiltros = !!(
    (!sucursalBloqueada && filtros.sucursalId) ||
    filtros.color ||
    filtros.stockBajo ||
    filtros.fechaInicio ||
    filtros.fechaFin
  );

  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-xs sm:flex-row sm:items-end sm:flex-wrap">
      <div className="flex flex-col gap-1.5">
        <Label className="text-xs text-muted-foreground">Sucursal</Label>
        {sucursalBloqueada ? (
          <div className="flex h-9 w-full items-center gap-2 rounded-md border bg-muted/40 px-3 text-sm text-muted-foreground sm:w-[190px]">
            <Building2 className="size-4" />
            {sucursalBloqueada.nombre}
          </div>
        ) : (
          <Select
            value={filtros.sucursalId ?? "todas"}
            onValueChange={(v) => onChange({ ...filtros, sucursalId: v === "todas" ? undefined : v })}
          >
            <SelectTrigger className="w-full sm:w-[190px]">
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
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs text-muted-foreground">Alerta</Label>
        <Select
          value={filtros.stockBajo ? STOCK_BAJO : (filtros.color ?? "todas")}
          onValueChange={(v) =>
            onChange({
              ...filtros,
              color: v === "todas" || v === STOCK_BAJO ? undefined : (v as ColorAlerta),
              stockBajo: v === STOCK_BAJO ? true : undefined,
            })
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
            <SelectItem value={STOCK_BAJO}>
              <span className="flex items-center gap-2">
                <TrendingDown className="size-3.5 text-amber-600 dark:text-amber-400" />
                Stock bajo
              </span>
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs text-muted-foreground">Caduca desde</Label>
        <Input
          type="date"
          className="w-full sm:w-[150px]"
          value={filtros.fechaInicio ?? ""}
          onChange={(e) => onChange({ ...filtros, fechaInicio: e.target.value || undefined })}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs text-muted-foreground">Caduca hasta</Label>
        <Input
          type="date"
          className="w-full sm:w-[150px]"
          value={filtros.fechaFin ?? ""}
          onChange={(e) => onChange({ ...filtros, fechaFin: e.target.value || undefined })}
        />
      </div>

      {hayFiltros && (
        <Button variant="ghost" size="sm" onClick={() => onChange({})} className="gap-1">
          <X className="size-3.5" /> Limpiar filtros
        </Button>
      )}
    </div>
  );
}
