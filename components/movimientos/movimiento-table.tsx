"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  ChevronLeft,
  ChevronRight,
  Copy,
  History,
  MoreHorizontal,
  PackageOpen,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";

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
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/shared/empty-state";
import { SortableTableHead, toggleSort, type SortState } from "@/components/shared/sortable-table-head";
import { useSucursales } from "@/components/layout/sucursales-provider";
import { getSucursalNombre } from "@/lib/selectors";
import { UNIDAD_MEDIDA_LABELS } from "@/lib/constants";
import type { Movimiento, Producto, TipoMovimiento } from "@/lib/types";

const HEADER_VERDE = "#1B6E3F";
const PAGE_SIZE = 10;

interface MovimientoTableProps {
  movimientos: Movimiento[];
  productos: Producto[];
  tipo: TipoMovimiento;
  hayFiltrosActivos: boolean;
  onCreate: () => void;
  onEdit: (movimiento: Movimiento) => void;
  onDelete: (movimiento: Movimiento) => void;
  /** Prellena el formulario de creación con los datos de este movimiento (opcional: sin esto no aparece "Duplicar"). */
  onDuplicate?: (movimiento: Movimiento) => void;
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
  onToggleAll: (ids: string[]) => void;
  /** Sin permiso de crear/editar/eliminar movimientos: solo lectura. */
  puedeGestionar: boolean;
}

type SortKey = "producto" | "cantidad" | "fecha";

function iniciales(nombre: string) {
  return nombre
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export function MovimientoTable({
  movimientos,
  productos,
  tipo,
  hayFiltrosActivos,
  onCreate,
  onEdit,
  onDelete,
  onDuplicate,
  selectedIds,
  onToggleSelect,
  onToggleAll,
  puedeGestionar,
}: MovimientoTableProps) {
  const esEntrada = tipo === "entrada";
  const router = useRouter();
  const sucursales = useSucursales();
  const productoPorId = React.useMemo(() => new Map(productos.map((p) => [p.id, p])), [productos]);
  const [sort, setSort] = React.useState<SortState<SortKey> | null>(null);
  const handleSort = (key: SortKey) => setSort((prev) => toggleSort(prev, key));
  const [pagina, setPagina] = React.useState(1);

  const ordenados = React.useMemo(() => {
    if (!sort) return movimientos;
    const factor = sort.dir === "asc" ? 1 : -1;
    return [...movimientos].sort((a, b) => {
      if (sort.key === "producto") return a.productoNombre.localeCompare(b.productoNombre) * factor;
      if (sort.key === "cantidad") return (a.cantidad - b.cantidad) * factor;
      return a.fecha.localeCompare(b.fecha) * factor;
    });
  }, [movimientos, sort]);

  const totalPaginas = Math.max(1, Math.ceil(ordenados.length / PAGE_SIZE));

  React.useEffect(() => {
    setPagina(1);
  }, [movimientos]);

  React.useEffect(() => {
    if (pagina > totalPaginas) setPagina(totalPaginas);
  }, [pagina, totalPaginas]);

  const paginados = React.useMemo(
    () => ordenados.slice((pagina - 1) * PAGE_SIZE, pagina * PAGE_SIZE),
    [ordenados, pagina]
  );

  if (movimientos.length === 0) {
    return (
      <EmptyState
        icon={PackageOpen}
        title={hayFiltrosActivos ? "Sin resultados" : `Aún no hay ${esEntrada ? "entradas" : "salidas"}`}
        description={
          hayFiltrosActivos
            ? "No encontramos movimientos con los filtros aplicados."
            : `Registra tu primera ${esEntrada ? "entrada" : "salida"} de inventario para comenzar.`
        }
        action={
          !hayFiltrosActivos &&
          puedeGestionar && (
            <Button onClick={onCreate} size="sm">
              <Plus /> Registrar {esEntrada ? "entrada" : "salida"}
            </Button>
          )
        }
      />
    );
  }

  return (
    <>
      {/* Móvil: tarjetas apiladas en vez de una tabla ancha con scroll horizontal. */}
      <div className="grid gap-2 md:hidden">
        {paginados.map((m) => {
          const producto = productoPorId.get(m.productoId);
          return (
            <Card key={m.id} className="gap-2 p-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Link href={`/productos/${m.productoId}`} className="font-medium hover:underline">
                    {m.productoNombre}
                  </Link>
                  <div className="text-xs text-muted-foreground">
                    Lote {m.lote} · {producto?.claveSai || "Sin clave SAI"}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <span className="font-mono text-xs text-muted-foreground">{m.folio}</span>
                  {puedeGestionar && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon-sm">
                          <MoreHorizontal className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => onEdit(m)}>
                          <Pencil /> Editar
                        </DropdownMenuItem>
                        {onDuplicate && (
                          <DropdownMenuItem onClick={() => onDuplicate(m)}>
                            <Copy /> Duplicar
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem onClick={() => router.push(`/productos/${m.productoId}`)}>
                          <History /> Ver historial
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem variant="destructive" onClick={() => onDelete(m)}>
                          <Trash2 /> Eliminar
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-sm">
                {esEntrada ? (
                  <ArrowDownToLine className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <ArrowUpFromLine className="size-3.5 text-orange-600 dark:text-orange-400" />
                )}
                {m.cantidad} {UNIDAD_MEDIDA_LABELS[m.unidadMedida]}
                <span className="text-muted-foreground">
                  · {getSucursalNombre(m.sucursalId, sucursales)}
                </span>
              </div>
              {(m.destinoOrigen || m.motivo) && (
                <div className="text-xs text-muted-foreground">
                  {[m.destinoOrigen, m.motivo].filter(Boolean).join(" · ")}
                </div>
              )}
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{m.usuarioNombre}</span>
                <span>{format(parseISO(m.fecha), "d MMM yyyy, HH:mm", { locale: es })}</span>
              </div>
            </Card>
          );
        })}
      </div>

      <div className="hidden overflow-hidden rounded-xl border bg-card shadow-xs md:block">
      <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="border-b-0 hover:bg-transparent" style={{ backgroundColor: HEADER_VERDE }}>
            <TableHead className="w-10">
              <Checkbox
                checked={ordenados.length > 0 && ordenados.every((m) => selectedIds.has(m.id))}
                onCheckedChange={() => onToggleAll(ordenados.map((m) => m.id))}
                aria-label="Seleccionar todos"
                className="border-white/50 data-checked:border-white data-checked:bg-white data-checked:text-[#1B6E3F]"
              />
            </TableHead>
            <TableHead className="font-semibold text-white">Folio</TableHead>
            <SortableTableHead label="Producto" sortKey="producto" sort={sort} onSort={handleSort} light />
            <TableHead className="font-semibold text-white">Clave SAI</TableHead>
            <TableHead className="font-semibold text-white">Clase</TableHead>
            <SortableTableHead label="Cantidad" sortKey="cantidad" sort={sort} onSort={handleSort} light />
            <TableHead className="font-semibold text-white">Sucursal</TableHead>
            <TableHead className="font-semibold text-white">{esEntrada ? "Origen" : "Destino"}</TableHead>
            <TableHead className="font-semibold text-white">Usuario</TableHead>
            <SortableTableHead label="Fecha" sortKey="fecha" sort={sort} onSort={handleSort} light />
            {puedeGestionar && <TableHead className="w-10" />}
          </TableRow>
        </TableHeader>
        <TableBody>
          {paginados.map((m) => {
            const producto = productoPorId.get(m.productoId);
            return (
            <TableRow
              key={m.id}
              className="relative transition-shadow hover:z-10 hover:shadow-md"
              data-state={selectedIds.has(m.id) ? "selected" : undefined}
            >
              <TableCell>
                <Checkbox
                  checked={selectedIds.has(m.id)}
                  onCheckedChange={() => onToggleSelect(m.id)}
                  aria-label={`Seleccionar folio ${m.folio}`}
                />
              </TableCell>
              <TableCell className="font-mono text-xs">{m.folio}</TableCell>
              <TableCell>
                <Link href={`/productos/${m.productoId}`} className="font-medium hover:underline">
                  {m.productoNombre}
                </Link>
                <div className="text-xs text-muted-foreground">Lote {m.lote}</div>
              </TableCell>
              <TableCell className="text-muted-foreground">{producto?.claveSai || "—"}</TableCell>
              <TableCell>
                {producto?.clase ? (
                  <Badge variant="outline" className="text-[11px] font-medium">
                    {producto.clase}
                  </Badge>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </TableCell>
              <TableCell>
                <span className="inline-flex items-center gap-1.5">
                  {esEntrada ? (
                    <ArrowDownToLine className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <ArrowUpFromLine className="size-3.5 text-orange-600 dark:text-orange-400" />
                  )}
                  <span className="font-medium">{m.cantidad}</span> {UNIDAD_MEDIDA_LABELS[m.unidadMedida]}
                </span>
              </TableCell>
              <TableCell className="text-muted-foreground">
                {getSucursalNombre(m.sucursalId, sucursales)}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {m.destinoOrigen || "—"}
                {m.motivo && <div className="text-xs">{m.motivo}</div>}
              </TableCell>
              <TableCell className="text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <Avatar size="sm">
                    <AvatarFallback className="bg-primary/10 text-[10px] font-medium text-primary">
                      {iniciales(m.usuarioNombre)}
                    </AvatarFallback>
                  </Avatar>
                  {m.usuarioNombre}
                </span>
              </TableCell>
              <TableCell className="text-muted-foreground">
                {format(parseISO(m.fecha), "d MMM yyyy, HH:mm", { locale: es })}
              </TableCell>
              {puedeGestionar && (
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon-sm">
                        <MoreHorizontal className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => onEdit(m)}>
                        <Pencil /> Editar
                      </DropdownMenuItem>
                      {onDuplicate && (
                        <DropdownMenuItem onClick={() => onDuplicate(m)}>
                          <Copy /> Duplicar
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem onClick={() => router.push(`/productos/${m.productoId}`)}>
                        <History /> Ver historial
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem variant="destructive" onClick={() => onDelete(m)}>
                        <Trash2 /> Eliminar
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              )}
            </TableRow>
            );
          })}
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
