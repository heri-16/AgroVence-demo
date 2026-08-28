"use client";

import * as React from "react";
import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { ChevronLeft, ChevronRight, FileSearch } from "lucide-react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { AlertBadge } from "@/components/shared/alert-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { UNIDAD_MEDIDA_LABELS } from "@/lib/constants";
import { formatDiasLabel } from "@/lib/alertas";
import { useSucursales } from "@/components/layout/sucursales-provider";
import { getSucursalNombre } from "@/lib/selectors";
import type { ProductoConAlerta } from "@/lib/selectors";

const HEADER_VERDE = "#1B6E3F";
const PAGE_SIZE = 10;

interface ReportTableProps {
  productos: ProductoConAlerta[];
}

export function ReportTable({ productos }: ReportTableProps) {
  const sucursales = useSucursales();
  const [pagina, setPagina] = React.useState(1);
  const totalPaginas = Math.max(1, Math.ceil(productos.length / PAGE_SIZE));

  React.useEffect(() => setPagina(1), [productos]);
  React.useEffect(() => {
    if (pagina > totalPaginas) setPagina(totalPaginas);
  }, [pagina, totalPaginas]);

  const paginados = React.useMemo(
    () => productos.slice((pagina - 1) * PAGE_SIZE, pagina * PAGE_SIZE),
    [productos, pagina]
  );

  if (productos.length === 0) {
    return (
      <EmptyState
        icon={FileSearch}
        title="Sin resultados"
        description="No encontramos productos con los filtros aplicados."
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-xs">
      <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="border-b-0 hover:bg-transparent" style={{ backgroundColor: HEADER_VERDE }}>
            <TableHead className="font-semibold text-white">Producto</TableHead>
            <TableHead className="font-semibold text-white">Categoría</TableHead>
            <TableHead className="font-semibold text-white">Sucursal</TableHead>
            <TableHead className="font-semibold text-white">Cantidad</TableHead>
            <TableHead className="font-semibold text-white">Caducidad</TableHead>
            <TableHead className="font-semibold text-white">Alerta</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {paginados.map((p) => (
            <TableRow key={p.id} className="relative transition-shadow hover:z-10 hover:shadow-md">
              <TableCell>
                <div className="font-medium">{p.nombre}</div>
                <div className="text-xs text-muted-foreground">Lote {p.lote}</div>
              </TableCell>
              <TableCell className="text-muted-foreground">{p.categoria}</TableCell>
              <TableCell className="text-muted-foreground">
                {getSucursalNombre(p.sucursalId, sucursales)}
              </TableCell>
              <TableCell>
                <span className="font-medium">{p.cantidad}</span> {UNIDAD_MEDIDA_LABELS[p.unidadMedida]}
              </TableCell>
              <TableCell>
                <div>{format(parseISO(p.fechaCaducidad), "d MMM yyyy", { locale: es })}</div>
                <div className="text-xs text-muted-foreground">{formatDiasLabel(p.dias)}</div>
              </TableCell>
              <TableCell>
                <AlertBadge color={p.color} />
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
  );
}
