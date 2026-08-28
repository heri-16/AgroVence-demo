"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { MoreHorizontal, Pencil, PackageSearch, Plus, Trash2, Eye, ChevronLeft, ChevronRight } from "lucide-react";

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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AlertBadge } from "@/components/shared/alert-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { SortableTableHead, toggleSort, type SortState } from "@/components/shared/sortable-table-head";
import { UNIDAD_MEDIDA_LABELS } from "@/lib/constants";
import { formatDiasLabel } from "@/lib/alertas";
import type { ProductoConResumen } from "@/lib/selectors";
import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";

const HEADER_VERDE = "#1B6E3F";
const PAGE_SIZE = 10;

interface ProductTableProps {
  productos: ProductoConResumen[];
  onEdit: (producto: ProductoConResumen) => void;
  onDelete: (producto: ProductoConResumen) => void;
  onCreate: () => void;
  hayFiltrosActivos: boolean;
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
  onToggleAll: (ids: string[]) => void;
  /** Sin permiso "gestionar_productos": solo lectura, se ocultan editar/eliminar/agregar. */
  puedeGestionar: boolean;
}

type SortKey = "nombre" | "existencia" | "caducidad";

export function ProductTable({
  productos,
  onEdit,
  onDelete,
  onCreate,
  hayFiltrosActivos,
  selectedIds,
  onToggleSelect,
  onToggleAll,
  puedeGestionar,
}: ProductTableProps) {
  const router = useRouter();
  const [sort, setSort] = React.useState<SortState<SortKey> | null>(null);
  const handleSort = (key: SortKey) => setSort((prev) => toggleSort(prev, key));
  const [pagina, setPagina] = React.useState(1);

  const ordenados = React.useMemo(() => {
    if (!sort) return productos;
    const factor = sort.dir === "asc" ? 1 : -1;
    return [...productos].sort((a, b) => {
      if (sort.key === "nombre") return a.nombre.localeCompare(b.nombre) * factor;
      if (sort.key === "existencia") return (a.existenciaTotal - b.existenciaTotal) * factor;
      return (a.proximaCaducidad ?? "").localeCompare(b.proximaCaducidad ?? "") * factor;
    });
  }, [productos, sort]);

  const totalPaginas = Math.max(1, Math.ceil(ordenados.length / PAGE_SIZE));

  React.useEffect(() => {
    setPagina(1);
  }, [productos]);

  React.useEffect(() => {
    if (pagina > totalPaginas) setPagina(totalPaginas);
  }, [pagina, totalPaginas]);

  const paginados = React.useMemo(
    () => ordenados.slice((pagina - 1) * PAGE_SIZE, pagina * PAGE_SIZE),
    [ordenados, pagina]
  );

  if (productos.length === 0) {
    return (
      <EmptyState
        icon={PackageSearch}
        title={hayFiltrosActivos ? "Sin resultados" : "Aún no hay productos"}
        description={
          hayFiltrosActivos
            ? "No encontramos productos con los filtros aplicados."
            : "Registra tu primer producto para comenzar a controlar su caducidad."
        }
        action={
          !hayFiltrosActivos &&
          puedeGestionar && (
            <Button onClick={onCreate} size="sm">
              <Plus /> Agregar producto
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
        {paginados.map((p) => (
          <Card
            key={p.id}
            className="cursor-pointer gap-2 p-3.5"
            onClick={() => router.push(`/productos/${p.id}`)}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-medium">{p.nombre}</div>
                {p.ingredienteActivo && (
                  <div className="text-xs text-muted-foreground">{p.ingredienteActivo}</div>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {p.colorProximo && <AlertBadge color={p.colorProximo} />}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <MoreHorizontal className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                    <DropdownMenuItem onClick={() => router.push(`/productos/${p.id}`)}>
                      <Eye /> Ver detalle
                    </DropdownMenuItem>
                    {puedeGestionar && (
                      <>
                        <DropdownMenuItem onClick={() => onEdit(p)}>
                          <Pencil /> Editar
                        </DropdownMenuItem>
                        <DropdownMenuItem variant="destructive" onClick={() => onDelete(p)}>
                          <Trash2 /> Eliminar
                        </DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
            <div className="text-sm">
              {p.existenciaTotal} {UNIDAD_MEDIDA_LABELS[p.unidadMedida]}
              <span className="text-muted-foreground"> · {p.categoria}</span>
              {p.cantidadMinima != null && p.existenciaTotal < p.cantidadMinima && (
                <span className="text-red-600 dark:text-red-400"> · Bajo mínimo</span>
              )}
            </div>
            <div className="text-xs text-muted-foreground">
              {p.proximaCaducidad ? (
                <>
                  Caduca {format(parseISO(p.proximaCaducidad), "d MMM yyyy", { locale: es })}
                  {p.diasProximo != null && ` · ${formatDiasLabel(p.diasProximo)}`}
                </>
              ) : (
                "Sin lotes"
              )}
            </div>
          </Card>
        ))}
      </div>

      <div className="hidden overflow-hidden rounded-xl border bg-card shadow-xs md:block">
      <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="border-b-0 hover:bg-transparent" style={{ backgroundColor: HEADER_VERDE }}>
            <TableHead className="w-10">
              <Checkbox
                checked={ordenados.length > 0 && ordenados.every((p) => selectedIds.has(p.id))}
                onCheckedChange={() => onToggleAll(ordenados.map((p) => p.id))}
                aria-label="Seleccionar todos"
                className="border-white/50 data-checked:border-white data-checked:bg-white data-checked:text-[#1B6E3F]"
              />
            </TableHead>
            <SortableTableHead label="Producto" sortKey="nombre" sort={sort} onSort={handleSort} light />
            <TableHead className="font-semibold text-white">Clave SAI</TableHead>
            <TableHead className="font-semibold text-white">Clase</TableHead>
            <TableHead className="font-semibold text-white">Categoría</TableHead>
            <SortableTableHead label="Existencia" sortKey="existencia" sort={sort} onSort={handleSort} light />
            <TableHead className="font-semibold text-white">Lotes</TableHead>
            <SortableTableHead
              label="Próxima caducidad"
              sortKey="caducidad"
              sort={sort}
              onSort={handleSort}
              light
            />
            <TableHead className="font-semibold text-white">Alerta</TableHead>
            <TableHead className="w-10" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {paginados.map((p) => (
            <TableRow
              key={p.id}
              className="relative cursor-pointer transition-shadow hover:z-10 hover:shadow-md"
              onClick={() => router.push(`/productos/${p.id}`)}
              data-state={selectedIds.has(p.id) ? "selected" : undefined}
            >
              <TableCell onClick={(e) => e.stopPropagation()}>
                <Checkbox
                  checked={selectedIds.has(p.id)}
                  onCheckedChange={() => onToggleSelect(p.id)}
                  aria-label={`Seleccionar ${p.nombre}`}
                />
              </TableCell>
              <TableCell>
                <div className="font-medium">{p.nombre}</div>
                {p.ingredienteActivo && (
                  <div className="text-xs text-muted-foreground">{p.ingredienteActivo}</div>
                )}
              </TableCell>
              <TableCell className="text-muted-foreground">{p.claveSai || "—"}</TableCell>
              <TableCell>
                {p.clase ? (
                  <Badge variant="outline" className="text-[11px] font-medium">
                    {p.clase}
                  </Badge>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </TableCell>
              <TableCell className="text-muted-foreground">{p.categoria}</TableCell>
              <TableCell>
                <span className="font-medium">{p.existenciaTotal}</span> {UNIDAD_MEDIDA_LABELS[p.unidadMedida]}
                {p.cantidadMinima != null && p.existenciaTotal < p.cantidadMinima && (
                  <div className="text-xs text-red-600 dark:text-red-400">Bajo mínimo</div>
                )}
              </TableCell>
              <TableCell className="text-muted-foreground">{p.lotesActivos}</TableCell>
              <TableCell>
                {p.proximaCaducidad ? (
                  <>
                    <div>{format(parseISO(p.proximaCaducidad), "d MMM yyyy", { locale: es })}</div>
                    <div className="text-xs text-muted-foreground">
                      {p.diasProximo != null && formatDiasLabel(p.diasProximo)}
                    </div>
                  </>
                ) : (
                  <span className="text-muted-foreground">Sin lotes</span>
                )}
              </TableCell>
              <TableCell>{p.colorProximo && <AlertBadge color={p.colorProximo} />}</TableCell>
              <TableCell onClick={(e) => e.stopPropagation()}>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon-sm">
                      <MoreHorizontal className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => router.push(`/productos/${p.id}`)}>
                      <Eye /> Ver detalle
                    </DropdownMenuItem>
                    {puedeGestionar && (
                      <>
                        <DropdownMenuItem onClick={() => onEdit(p)}>
                          <Pencil /> Editar
                        </DropdownMenuItem>
                        <DropdownMenuItem variant="destructive" onClick={() => onDelete(p)}>
                          <Trash2 /> Eliminar
                        </DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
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
