"use client";

import { Search, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import type { ColorAlerta, FiltrosNotificacion } from "@/lib/types";

const COLORES: ColorAlerta[] = ["rojo", "amarillo", "verde", "azul"];

interface NotificacionFiltersProps {
  filtros: FiltrosNotificacion;
  onChange: (filtros: FiltrosNotificacion) => void;
}

export function NotificacionFilters({ filtros, onChange }: NotificacionFiltersProps) {
  const sucursales = useSucursales();
  const hayFiltros = !!(filtros.busqueda || filtros.sucursalId || filtros.color || filtros.leida !== undefined);
  const estado = filtros.leida === undefined ? "todas" : filtros.leida ? "leidas" : "no-leidas";

  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-3 shadow-xs">
      <Tabs
        value={estado}
        onValueChange={(v) =>
          onChange({
            ...filtros,
            leida: v === "todas" ? undefined : v === "leidas",
          })
        }
      >
        <TabsList>
          <TabsTrigger value="todas">Todas</TabsTrigger>
          <TabsTrigger value="no-leidas">No leídas</TabsTrigger>
          <TabsTrigger value="leidas">Leídas</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por producto o lote..."
            className="pl-8"
            value={filtros.busqueda ?? ""}
            onChange={(e) => onChange({ ...filtros, busqueda: e.target.value })}
          />
        </div>

        <Select
          value={filtros.sucursalId ?? "todas"}
          onValueChange={(v) =>
            onChange({ ...filtros, sucursalId: v === "todas" ? undefined : v })
          }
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

        {hayFiltros && (
          <Button variant="ghost" size="sm" onClick={() => onChange({})} className="gap-1">
            <X className="size-3.5" /> Limpiar
          </Button>
        )}
      </div>
    </div>
  );
}
