"use client";

import * as React from "react";
import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { AlertTriangle, Layers, Printer, TrendingDown, Warehouse, X } from "lucide-react";

import { StatCard } from "@/components/shared/stat-card";
import { Button } from "@/components/ui/button";
import { InventarioFilters } from "@/components/inventario/inventario-filters";
import { InventarioTable } from "@/components/inventario/inventario-table";
import { useImprimirEtiquetas, usePuedeImprimir } from "@/components/shared/print-label-provider";
import { useSesion } from "@/components/layout/session-provider";
import { filtrarInventario } from "@/lib/selectors";
import type { ProductoConAlerta } from "@/lib/selectors";
import type { FiltrosInventario } from "@/lib/types";

interface InventarioClientProps {
  lotesConAlerta: ProductoConAlerta[];
  initialColor?: string;
}

export function InventarioClient({ lotesConAlerta, initialColor }: InventarioClientProps) {
  const [filtros, setFiltros] = React.useState<FiltrosInventario>(
    initialColor ? { color: initialColor as FiltrosInventario["color"] } : {}
  );
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set());
  const imprimirEtiquetas = useImprimirEtiquetas();
  const puedeImprimir = usePuedeImprimir();
  const { sucursalActivaId } = useSesion();

  // El switcher de sucursal del topbar acota qué se ve aquí (para
  // admin/almacenista la sucursal ya viene forzada; RLS restringe los datos
  // igual aunque este filtro fallara). El supervisor en "todas" no filtra.
  const lotesDeLaSucursal = React.useMemo(
    () =>
      sucursalActivaId ? lotesConAlerta.filter((l) => l.sucursalId === sucursalActivaId) : lotesConAlerta,
    [lotesConAlerta, sucursalActivaId]
  );

  const categorias = React.useMemo(
    () => Array.from(new Set(lotesDeLaSucursal.map((l) => l.categoria))).sort(),
    [lotesDeLaSucursal]
  );
  const filtrados = React.useMemo(
    () => filtrarInventario(lotesDeLaSucursal, filtros),
    [lotesDeLaSucursal, filtros]
  );

  const stats = React.useMemo(() => {
    const bajoMinimo = lotesDeLaSucursal.filter(
      (l) => l.cantidadMinima != null && l.cantidad < l.cantidadMinima
    ).length;
    const porVencer = lotesDeLaSucursal.filter((l) => l.color === "rojo" || l.color === "amarillo").length;
    const caducados = lotesDeLaSucursal.filter((l) => l.dias < 0).length;
    return { total: lotesDeLaSucursal.length, bajoMinimo, porVencer, caducados };
  }, [lotesDeLaSucursal]);

  React.useEffect(() => setSelectedIds(new Set()), [lotesConAlerta]);

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll(ids: string[]) {
    setSelectedIds((prev) => {
      const todosSeleccionados = ids.length > 0 && ids.every((id) => prev.has(id));
      return todosSeleccionados ? new Set() : new Set(ids);
    });
  }

  function handleImprimirSeleccionados() {
    const seleccionados = filtrados.filter((l) => selectedIds.has(l.id));
    imprimirEtiquetas(
      seleccionados.map((l) => ({
        titulo: l.nombre,
        lote: l.lote,
        fechaCaducidad: format(parseISO(l.fechaCaducidad), "d MMM yyyy", { locale: es }),
        codigoBarras: l.codigoBarras ?? l.lote,
      }))
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-emerald-600 text-primary-foreground shadow-sm">
          <Warehouse className="size-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Inventario</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Cada lote se muestra por separado, aunque sea del mismo producto.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard
          icon={Layers}
          label="Lotes en inventario"
          value={stats.total}
          tone="neutral"
          index={0}
          iconSize="lg"
          valueWeight="bold"
        />
        <StatCard
          icon={TrendingDown}
          label="Bajo mínimo"
          value={stats.bajoMinimo}
          sublabel="Necesitan reabasto"
          tone="amber"
          index={1}
          iconSize="lg"
          valueWeight="bold"
        />
        <StatCard
          icon={AlertTriangle}
          label="Por vencer"
          value={stats.porVencer}
          sublabel="Rojo o amarillo"
          tone="red"
          index={2}
          iconSize="lg"
          valueWeight="bold"
        />
        <StatCard
          icon={AlertTriangle}
          label="Caducados"
          value={stats.caducados}
          tone="red"
          index={3}
          iconSize="lg"
          valueWeight="bold"
        />
      </div>

      <InventarioFilters filtros={filtros} onChange={setFiltros} categorias={categorias} />

      {selectedIds.size > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-muted/40 px-4 py-2.5">
          <span className="text-sm font-medium">
            {selectedIds.size} seleccionado{selectedIds.size === 1 ? "" : "s"}
          </span>
          <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
            {puedeImprimir && (
              <Button type="button" variant="outline" size="sm" onClick={handleImprimirSeleccionados}>
                <Printer /> Imprimir
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => setSelectedIds(new Set())}
              aria-label="Limpiar selección"
            >
              <X className="size-4" />
            </Button>
          </div>
        </div>
      )}

      <InventarioTable
        lotes={filtrados}
        hayFiltrosActivos={Object.keys(filtros).length > 0}
        selectedIds={selectedIds}
        onToggleSelect={toggleSelect}
        onToggleAll={toggleAll}
      />
    </div>
  );
}
