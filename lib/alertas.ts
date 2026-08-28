import { differenceInCalendarDays, parseISO } from "date-fns";
import type { ColorAlerta, ConfiguracionAlerta } from "@/lib/types";

/** Metadatos visuales fijos por color de alerta (independientes de la config del usuario). */
export const ALERTA_META: Record<
  ColorAlerta,
  { label: string; badge: string; dot: string; bar: string; text: string; hex: string }
> = {
  rojo: {
    label: "Rojo",
    badge:
      "bg-red-100 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-400 dark:border-red-500/30",
    dot: "bg-red-500",
    bar: "bg-red-500",
    text: "text-red-600 dark:text-red-400",
    hex: "#ef4444",
  },
  amarillo: {
    label: "Amarillo",
    badge:
      "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30",
    dot: "bg-amber-500",
    bar: "bg-amber-500",
    text: "text-amber-600 dark:text-amber-400",
    hex: "#f59e0b",
  },
  verde: {
    label: "Verde",
    badge:
      "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30",
    dot: "bg-emerald-500",
    bar: "bg-emerald-500",
    text: "text-emerald-600 dark:text-emerald-400",
    hex: "#10b981",
  },
  azul: {
    label: "Azul",
    badge:
      "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-500/30",
    dot: "bg-blue-500",
    bar: "bg-blue-500",
    text: "text-blue-600 dark:text-blue-400",
    hex: "#3b82f6",
  },
};

/** Días restantes para caducar (negativo = ya caducado). */
export function diasParaCaducar(fechaCaducidad: string, referencia: Date = new Date()): number {
  return differenceInCalendarDays(parseISO(fechaCaducidad), referencia);
}

/**
 * Determina el color de alerta de un producto según sus días restantes y los
 * rangos configurables del usuario. Si ninguna configuración activa coincide,
 * regresa "verde" como respaldo.
 * TODO: SUPABASE - esta evaluación eventualmente puede moverse a una vista/función
 * en la base de datos (o job) que recalcule el color al insertar/actualizar productos.
 */
export function calcularColorAlerta(
  dias: number,
  configuraciones: ConfiguracionAlerta[]
): ColorAlerta {
  const activas = configuraciones.filter((c) => c.activa).sort((a, b) => a.orden - b.orden);
  for (const c of activas) {
    const cumpleMin = dias >= c.diasMin;
    const cumpleMax = c.diasMax === null || dias <= c.diasMax;
    if (cumpleMin && cumpleMax) return c.color;
  }
  return "verde";
}

export function formatDiasLabel(dias: number): string {
  if (dias < 0) return `Caducado hace ${Math.abs(dias)} día${Math.abs(dias) === 1 ? "" : "s"}`;
  if (dias === 0) return "Caduca hoy";
  return `${dias} día${dias === 1 ? "" : "s"} para caducar`;
}
