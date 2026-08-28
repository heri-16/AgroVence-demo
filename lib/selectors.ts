import { eachDayOfInterval, format, isSameDay, parseISO, subDays } from "date-fns";
import { es } from "date-fns/locale";
import { calcularColorAlerta, diasParaCaducar, ALERTA_META } from "@/lib/alertas";
import type {
  ColorAlerta,
  ConfiguracionAlerta,
  DistribucionAlerta,
  FiltrosInventario,
  FiltrosMovimiento,
  FiltrosNotificacion,
  FiltrosProducto,
  FiltrosReporte,
  Lote,
  Movimiento,
  Notificacion,
  Producto,
  Sucursal,
  UnidadMedida,
} from "@/lib/types";

/** Un lote enriquecido con los datos de catálogo de su producto y su alerta calculada. */
export interface ProductoConAlerta {
  id: string; // id del lote
  productoId: string;
  nombre: string;
  categoria: string;
  ingredienteActivo?: string;
  fabricante?: string;
  claveSai?: string;
  clase?: string;
  codigoBarras?: string;
  registroSanitario?: string;
  cantidadMinima?: number;
  lote: string;
  fechaCaducidad: string;
  fechaIngreso: string;
  unidadMedida: UnidadMedida;
  cantidad: number;
  sucursalId: string;
  ubicacionAlmacen?: string;
  notas?: string;
  createdAt: string;
  updatedAt: string;
  color: ColorAlerta;
  dias: number;
}

const COLOR_ORDEN: ColorAlerta[] = ["rojo", "amarillo", "verde", "azul"];

/** Enriquece los lotes con los datos de catálogo de su producto, color de alerta y días restantes. */
export function getProductosConAlerta(
  lotes: Lote[],
  productos: Producto[],
  configuracionAlertas: ConfiguracionAlerta[]
): ProductoConAlerta[] {
  return lotes.map((l) => {
    const producto = productos.find((p) => p.id === l.productoId);
    const dias = diasParaCaducar(l.fechaCaducidad);
    const color = calcularColorAlerta(dias, configuracionAlertas);
    return {
      id: l.id,
      productoId: l.productoId,
      nombre: producto?.nombre ?? l.productoNombre,
      categoria: producto?.categoria ?? "",
      ingredienteActivo: producto?.ingredienteActivo,
      fabricante: producto?.fabricante,
      claveSai: producto?.claveSai,
      clase: producto?.clase,
      codigoBarras: l.codigoBarras,
      registroSanitario: producto?.registroSanitario,
      cantidadMinima: producto?.cantidadMinima,
      lote: l.lote,
      fechaCaducidad: l.fechaCaducidad,
      fechaIngreso: l.fechaIngreso,
      unidadMedida: l.unidadMedida,
      cantidad: l.cantidad,
      sucursalId: l.sucursalId,
      ubicacionAlmacen: l.ubicacionAlmacen,
      notas: l.notas,
      createdAt: l.createdAt,
      updatedAt: l.updatedAt,
      color,
      dias,
    };
  });
}

export function getLotesDeProducto(
  productoId: string,
  lotesConAlerta: ProductoConAlerta[]
): ProductoConAlerta[] {
  return lotesConAlerta
    .filter((l) => l.productoId === productoId)
    .sort((a, b) => (a.fechaCaducidad < b.fechaCaducidad ? -1 : 1));
}

/** Catálogo de productos con existencia total y próxima caducidad calculadas a partir de sus lotes. */
export interface ProductoConResumen extends Producto {
  existenciaTotal: number;
  lotesActivos: number;
  proximaCaducidad?: string;
  colorProximo?: ColorAlerta;
  diasProximo?: number;
}

export function getProductosConResumen(
  productos: Producto[],
  lotesConAlerta: ProductoConAlerta[]
): ProductoConResumen[] {
  return productos.map((p) => {
    const lotesDelProducto = lotesConAlerta
      .filter((l) => l.productoId === p.id)
      .sort((a, b) => (a.fechaCaducidad < b.fechaCaducidad ? -1 : 1));
    const existenciaTotal = lotesDelProducto.reduce((sum, l) => sum + l.cantidad, 0);
    const proximo = lotesDelProducto[0];
    return {
      ...p,
      existenciaTotal,
      lotesActivos: lotesDelProducto.length,
      proximaCaducidad: proximo?.fechaCaducidad,
      colorProximo: proximo?.color,
      diasProximo: proximo?.dias,
    };
  });
}

/**
 * Filtra el listado de inventario (un lote = una fila). Nunca agrupa lotes de
 * un mismo producto: dos entradas del mismo producto con lote distinto siempre
 * aparecen como renglones independientes.
 */
export function filtrarInventario(
  items: ProductoConAlerta[],
  filtros: FiltrosInventario
): ProductoConAlerta[] {
  return items.filter((p) => {
    if (filtros.sucursalId && p.sucursalId !== filtros.sucursalId) return false;
    if (filtros.color && p.color !== filtros.color) return false;
    if (filtros.categoria && p.categoria !== filtros.categoria) return false;
    if (filtros.busqueda) {
      const q = filtros.busqueda.toLowerCase();
      const enTexto =
        p.nombre.toLowerCase().includes(q) ||
        p.lote.toLowerCase().includes(q) ||
        (p.ingredienteActivo?.toLowerCase().includes(q) ?? false) ||
        (p.claveSai?.toLowerCase().includes(q) ?? false) ||
        (p.codigoBarras?.toLowerCase().includes(q) ?? false);
      if (!enTexto) return false;
    }
    return true;
  });
}

export function filtrarCatalogo(
  items: ProductoConResumen[],
  filtros: FiltrosProducto
): ProductoConResumen[] {
  return items.filter((p) => {
    if (filtros.categoria && p.categoria !== filtros.categoria) return false;
    if (filtros.busqueda) {
      const q = filtros.busqueda.toLowerCase();
      const enTexto =
        p.nombre.toLowerCase().includes(q) ||
        (p.ingredienteActivo?.toLowerCase().includes(q) ?? false) ||
        (p.claveSai?.toLowerCase().includes(q) ?? false);
      if (!enTexto) return false;
    }
    return true;
  });
}

export function filtrarPorReporte(
  items: ProductoConAlerta[],
  filtros: FiltrosReporte
): ProductoConAlerta[] {
  return items.filter((p) => {
    if (filtros.sucursalId && p.sucursalId !== filtros.sucursalId) return false;
    if (filtros.color && p.color !== filtros.color) return false;
    if (filtros.stockBajo && !(p.cantidadMinima != null && p.cantidad < p.cantidadMinima)) return false;
    if (filtros.fechaInicio && p.fechaCaducidad < filtros.fechaInicio) return false;
    if (filtros.fechaFin && p.fechaCaducidad > filtros.fechaFin) return false;
    return true;
  });
}

export function getConteoPorColor(items: ProductoConAlerta[]): Record<ColorAlerta, number> {
  const base: Record<ColorAlerta, number> = { rojo: 0, amarillo: 0, verde: 0, azul: 0 };
  for (const p of items) base[p.color]++;
  return base;
}

export function getDistribucionAlertas(items: ProductoConAlerta[]): DistribucionAlerta[] {
  const conteo = getConteoPorColor(items);
  return COLOR_ORDEN.map((color) => ({
    color,
    nombre: ALERTA_META[color].label,
    cantidad: conteo[color],
  }));
}

export function getSucursalNombre(sucursalId: string, sucursales: Sucursal[]): string {
  return sucursales.find((s) => s.id === sucursalId)?.nombre ?? "—";
}

export interface ProductosPorSucursal {
  sucursalId: string;
  nombre: string;
  cantidad: number;
}

export function getProductosPorSucursal(
  items: ProductoConAlerta[],
  sucursales: Sucursal[]
): ProductosPorSucursal[] {
  return sucursales
    .map((s) => ({
      sucursalId: s.id,
      nombre: s.nombre,
      cantidad: items.filter((p) => p.sucursalId === s.id).length,
    }))
    .filter((s) => s.cantidad > 0);
}

export interface ActividadDia {
  fecha: string; // etiqueta corta, ej. "12 ago"
  entradas: number;
  salidas: number;
}

/** Serie diaria de entradas/salidas de los últimos `dias` días (incluyendo hoy). */
export function getActividadInventario(movimientos: Movimiento[], dias = 14): ActividadDia[] {
  const hoy = new Date();
  const rango = eachDayOfInterval({ start: subDays(hoy, dias - 1), end: hoy });

  return rango.map((dia) => ({
    fecha: format(dia, "d MMM", { locale: es }),
    entradas: movimientos.filter((m) => m.tipo === "entrada" && isSameDay(parseISO(m.fecha), dia))
      .length,
    salidas: movimientos.filter((m) => m.tipo === "salida" && isSameDay(parseISO(m.fecha), dia))
      .length,
  }));
}

export function getMovimientosRecientes(movimientos: Movimiento[], limite = 5): Movimiento[] {
  return [...movimientos].sort((a, b) => (a.fecha < b.fecha ? 1 : -1)).slice(0, limite);
}

export function filtrarMovimientos(
  items: Movimiento[],
  filtros: FiltrosMovimiento
): Movimiento[] {
  return items
    .filter((m) => {
      if (filtros.sucursalId && m.sucursalId !== filtros.sucursalId) return false;
      if (filtros.fechaInicio && m.fecha.slice(0, 10) < filtros.fechaInicio) return false;
      if (filtros.fechaFin && m.fecha.slice(0, 10) > filtros.fechaFin) return false;
      if (filtros.busqueda) {
        const q = filtros.busqueda.toLowerCase();
        const enTexto =
          m.productoNombre.toLowerCase().includes(q) ||
          m.lote.toLowerCase().includes(q) ||
          m.folio.toLowerCase().includes(q);
        if (!enTexto) return false;
      }
      return true;
    })
    .sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
}

export function filtrarNotificaciones(
  items: Notificacion[],
  filtros: FiltrosNotificacion
): Notificacion[] {
  return items
    .filter((n) => {
      if (filtros.sucursalId && n.sucursalId !== filtros.sucursalId) return false;
      if (filtros.color && n.colorNuevo !== filtros.color) return false;
      if (filtros.leida !== undefined && n.leida !== filtros.leida) return false;
      if (filtros.busqueda) {
        const q = filtros.busqueda.toLowerCase();
        const enTexto =
          n.productoNombre.toLowerCase().includes(q) ||
          n.lote.toLowerCase().includes(q) ||
          n.mensaje.toLowerCase().includes(q);
        if (!enTexto) return false;
      }
      return true;
    })
    .sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
}

/** El folio es consecutivo por sucursal (no global): cada sucursal puede tener su propio ENT-0001/SAL-0001. */
export function siguienteFolio(items: Movimiento[], tipo: Movimiento["tipo"], sucursalId: string): string {
  const prefijo = tipo === "entrada" ? "ENT" : "SAL";
  const consecutivos = items
    .filter((m) => m.tipo === tipo && m.sucursalId === sucursalId)
    .map((m) => Number(m.folio.split("-")[1]) || 0);
  const siguiente = (consecutivos.length ? Math.max(...consecutivos) : 0) + 1;
  return `${prefijo}-${String(siguiente).padStart(4, "0")}`;
}
