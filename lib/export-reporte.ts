import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { ALERTA_META, formatDiasLabel } from "@/lib/alertas";
import { UNIDAD_MEDIDA_LABELS } from "@/lib/constants";
import { getSucursalNombre } from "@/lib/selectors";
import type { ProductoConAlerta, ProductoConResumen } from "@/lib/selectors";
import type { Sucursal } from "@/lib/types";
import type { FilaReporte } from "@/lib/excel";

export const REPORTE_HEADERS = [
  "Producto",
  "Lote",
  "Categoría",
  "Sucursal",
  "Cantidad",
  "Unidad",
  "Fecha de caducidad",
  "Días para caducar",
  "Alerta",
];

export const STOCK_BAJO_HEADERS = [
  "Producto",
  "Categoría",
  "Existencia total",
  "Cantidad mínima",
  "Unidad",
];

/** Solo productos con cantidadMinima definida y existenciaTotal por debajo de ese mínimo. */
export function productosToStockBajoFilas(items: ProductoConResumen[]): FilaReporte[] {
  return items
    .filter((p) => p.cantidadMinima != null && p.existenciaTotal < p.cantidadMinima)
    .map((p) => ({
      valores: [
        p.nombre,
        p.categoria,
        p.existenciaTotal,
        p.cantidadMinima as number,
        UNIDAD_MEDIDA_LABELS[p.unidadMedida],
      ],
    }));
}

/** Arma las filas del reporte (una por lote) para exportarlas a Excel o imprimirlas. */
export function productosToReporteFilas(
  items: ProductoConAlerta[],
  sucursales: Sucursal[]
): FilaReporte[] {
  return items.map((p) => ({
    valores: [
      p.nombre,
      p.lote,
      p.categoria,
      getSucursalNombre(p.sucursalId, sucursales),
      p.cantidad,
      UNIDAD_MEDIDA_LABELS[p.unidadMedida],
      format(parseISO(p.fechaCaducidad), "d MMM yyyy", { locale: es }),
      formatDiasLabel(p.dias),
      ALERTA_META[p.color].label,
    ],
    colorHex: ALERTA_META[p.color].hex,
  }));
}
