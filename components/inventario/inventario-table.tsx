"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, PackageSearch, Printer } from "lucide-react";
import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { AlertBadge } from "@/components/shared/alert-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { SortableTableHead, toggleSort, type SortState } from "@/components/shared/sortable-table-head";
import { useImprimirEtiqueta, usePuedeImprimir } from "@/components/shared/print-label-provider";
import { UNIDAD_MEDIDA_LABELS } from "@/lib/constants";
import { useSucursalNombre } from "@/components/layout/sucursales-provider";
import { formatDiasLabel } from "@/lib/alertas";
import type { ProductoConAlerta } from "@/lib/selectors";

const HEADER_VERDE = "#1B6E3F";
const PAGE_SIZE = 10;

interface InventarioTableProps {
  lotes: ProductoConAlerta[];
  hayFiltrosActivos: boolean;
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
  onToggleAll: (ids: string[]) => void;
}

function LoteRow({
  l,
  onClick,
  onImprimir,
  selected,
  onToggleSelect,
}: {
  l: ProductoConAlerta;
  onClick: () => void;
  onImprimir?: () => void;
  selected: boolean;
  onToggleSelect: () => void;
}) {
  const sucursalNombre = useSucursalNombre(l.sucursalId);
  return (
    <TableRow
      className="relative cursor-pointer transition-shadow hover:z-10 hover:shadow-md"
      onClick={onClick}
      data-state={selected ? "selected" : undefined}
    >
      <TableCell onClick={(e) => e.stopPropagation()}>
        <Checkbox checked={selected} onCheckedChange={onToggleSelect} aria-label={`Seleccionar ${l.nombre}`} />
      </TableCell>
      <TableCell>
        <div className="font-medium">{l.nombre}</div>
        {l.ingredienteActivo && (
          <div className="text-xs text-muted-foreground">{l.ingredienteActivo}</div>
        )}
      </TableCell>
      <TableCell className="text-muted-foreground">{l.claveSai || "—"}</TableCell>
      <TableCell>
        {l.clase ? (
          <Badge variant="outline" className="text-[11px] font-medium">
            {l.clase}
          </Badge>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </TableCell>
      <TableCell className="font-mono text-xs">{l.lote}</TableCell>
      <TableCell className="text-muted-foreground">{l.categoria}</TableCell>
      <TableCell className="text-muted-foreground">{sucursalNombre}</TableCell>
      <TableCell>
        <span className="font-medium">{l.cantidad}</span> {UNIDAD_MEDIDA_LABELS[l.unidadMedida]}
        {l.cantidadMinima != null && l.cantidad < l.cantidadMinima && (
          <div className="text-xs text-red-600 dark:text-red-400">Bajo mínimo</div>
        )}
      </TableCell>
      <TableCell>
        <div>{format(parseISO(l.fechaCaducidad), "d MMM yyyy", { locale: es })}</div>
        <div className="text-xs text-muted-foreground">{formatDiasLabel(l.dias)}</div>
      </TableCell>
      <TableCell>
        <AlertBadge color={l.color} />
      </TableCell>
      {onImprimir && (
        <TableCell onClick={(e) => e.stopPropagation()}>
          <Button variant="ghost" size="icon-sm" title="Imprimir etiqueta" onClick={onImprimir}>
            <Printer className="size-4" />
          </Button>
        </TableCell>
      )}
    </TableRow>
  );
}

function LoteCard({
  l,
  onClick,
  onImprimir,
}: {
  l: ProductoConAlerta;
  onClick: () => void;
  onImprimir?: () => void;
}) {
  const sucursalNombre = useSucursalNombre(l.sucursalId);
  return (
    <Card className="cursor-pointer gap-2 p-3.5" onClick={onClick}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="font-medium">{l.nombre}</div>
          <div className="text-xs text-muted-foreground">
            Lote {l.lote} · {l.claveSai || "Sin clave SAI"}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <AlertBadge color={l.color} />
          {onImprimir && (
            <Button
              variant="ghost"
              size="icon-sm"
              title="Imprimir etiqueta"
              onClick={(e) => {
                e.stopPropagation();
                onImprimir();
              }}
            >
              <Printer className="size-4" />
            </Button>
          )}
        </div>
      </div>
      <div className="text-sm">
        {l.cantidad} {UNIDAD_MEDIDA_LABELS[l.unidadMedida]}
        <span className="text-muted-foreground"> · {sucursalNombre}</span>
        {l.cantidadMinima != null && l.cantidad < l.cantidadMinima && (
          <span className="text-red-600 dark:text-red-400"> · Bajo mínimo</span>
        )}
      </div>
      <div className="text-xs text-muted-foreground">
        Caduca {format(parseISO(l.fechaCaducidad), "d MMM yyyy", { locale: es })} ·{" "}
        {formatDiasLabel(l.dias)}
      </div>
    </Card>
  );
}

type SortKey = "nombre" | "cantidad" | "caducidad";

export function InventarioTable({
  lotes,
  hayFiltrosActivos,
  selectedIds,
  onToggleSelect,
  onToggleAll,
}: InventarioTableProps) {
  const router = useRouter();
  const imprimirEtiqueta = useImprimirEtiqueta();
  const puedeImprimir = usePuedeImprimir();

  function imprimir(l: ProductoConAlerta) {
    imprimirEtiqueta({
      titulo: l.nombre,
      lote: l.lote,
      fechaCaducidad: format(parseISO(l.fechaCaducidad), "d MMM yyyy", { locale: es }),
      codigoBarras: l.codigoBarras ?? l.lote,
    });
  }
  const [sort, setSort] = React.useState<SortState<SortKey> | null>(null);
  const handleSort = (key: SortKey) => setSort((prev) => toggleSort(prev, key));
  const [pagina, setPagina] = React.useState(1);

  const ordenados = React.useMemo(() => {
    if (!sort) return lotes;
    const factor = sort.dir === "asc" ? 1 : -1;
    return [...lotes].sort((a, b) => {
      if (sort.key === "nombre") return a.nombre.localeCompare(b.nombre) * factor;
      if (sort.key === "cantidad") return (a.cantidad - b.cantidad) * factor;
      return a.fechaCaducidad.localeCompare(b.fechaCaducidad) * factor;
    });
  }, [lotes, sort]);

  const totalPaginas = Math.max(1, Math.ceil(ordenados.length / PAGE_SIZE));

  React.useEffect(() => {
    setPagina(1);
  }, [lotes]);

  React.useEffect(() => {
    if (pagina > totalPaginas) setPagina(totalPaginas);
  }, [pagina, totalPaginas]);

  const paginados = React.useMemo(
    () => ordenados.slice((pagina - 1) * PAGE_SIZE, pagina * PAGE_SIZE),
    [ordenados, pagina]
  );

  if (lotes.length === 0) {
    return (
      <EmptyState
        icon={PackageSearch}
        title={hayFiltrosActivos ? "Sin resultados" : "Aún no hay inventario"}
        description={
          hayFiltrosActivos
            ? "No encontramos lotes con los filtros aplicados."
            : "Registra una entrada para comenzar a ver existencias aquí."
        }
      />
    );
  }

  return (
    <>
      {/* Móvil: tarjetas apiladas en vez de una tabla ancha con scroll horizontal. */}
      <div className="grid gap-2 md:hidden">
        {paginados.map((l) => (
          <LoteCard
            key={l.id}
            l={l}
            onClick={() => router.push(`/productos/${l.productoId}`)}
            onImprimir={puedeImprimir ? () => imprimir(l) : undefined}
          />
        ))}
      </div>

      <div className="hidden overflow-hidden rounded-xl border bg-card shadow-xs md:block">
        <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="border-b-0 hover:bg-transparent" style={{ backgroundColor: HEADER_VERDE }}>
              <TableHead className="w-10">
                <Checkbox
                  checked={ordenados.length > 0 && ordenados.every((l) => selectedIds.has(l.id))}
                  onCheckedChange={() => onToggleAll(ordenados.map((l) => l.id))}
                  aria-label="Seleccionar todos"
                  className="border-white/50 data-checked:border-white data-checked:bg-white data-checked:text-[#1B6E3F]"
                />
              </TableHead>
              <SortableTableHead label="Producto" sortKey="nombre" sort={sort} onSort={handleSort} light />
              <TableHead className="font-semibold text-white">Clave SAI</TableHead>
              <TableHead className="font-semibold text-white">Clase</TableHead>
              <TableHead className="font-semibold text-white">Lote</TableHead>
              <TableHead className="font-semibold text-white">Categoría</TableHead>
              <TableHead className="font-semibold text-white">Sucursal</TableHead>
              <SortableTableHead label="Cantidad" sortKey="cantidad" sort={sort} onSort={handleSort} light />
              <SortableTableHead label="Caducidad" sortKey="caducidad" sort={sort} onSort={handleSort} light />
              <TableHead className="font-semibold text-white">Alerta</TableHead>
              {puedeImprimir && <TableHead className="w-10" />}
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginados.map((l) => (
              <LoteRow
                key={l.id}
                l={l}
                onClick={() => router.push(`/productos/${l.productoId}`)}
                onImprimir={puedeImprimir ? () => imprimir(l) : undefined}
                selected={selectedIds.has(l.id)}
                onToggleSelect={() => onToggleSelect(l.id)}
              />
            ))}
          </TableBody>
        </Table>
        </div>

        {totalPaginas > 1 && (
          <div className="flex items-center justify-end gap-3 border-t px-3 py-2.5 text-sm text-muted-foreground">
            <span>
              Página {pagina} de {totalPaginas}
            </span>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon-sm"
                disabled={pagina <= 1}
                onClick={() => setPagina((p) => Math.max(1, p - 1))}
                aria-label="Página anterior"
              >
                <ChevronLeft className="size-4" />
              </Button>
              <Button
                variant="outline"
                size="icon-sm"
                disabled={pagina >= totalPaginas}
                onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
                aria-label="Página siguiente"
              >
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
