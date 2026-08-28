import type { ConfiguracionEnvio } from "@/lib/types";

/**
 * TODO: SUPABASE - en producción esto lo calcula un job (cron/Edge Function) que
 * también actualiza `ultimoEnvio`/`proximoEnvio` después de cada corrida real.
 *
 * La hora configurada ("HH:mm") es siempre hora local de esta zona. No se puede
 * usar Date/date-fns "local" (setHours, etc.) porque esta función corre tanto en
 * el navegador (zona horaria del usuario) como en la ruta del cron en el servidor
 * (Vercel corre en UTC) — con setHours local, la misma hora "08:15" se traducía a
 * instantes distintos según dónde corriera el código y el próximo envío se
 * recalculaba 6 h corrido tras cada disparo automático.
 */
const ZONA_HORARIA = "America/Mexico_City";

const DIAS_SEMANA: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

function partesEnZona(fecha: Date, zona: string) {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: zona,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    weekday: "short",
  })
    .formatToParts(fecha)
    .reduce<Record<string, string>>((acc, p) => {
      if (p.type !== "literal") acc[p.type] = p.value;
      return acc;
    }, {});

  return {
    anio: Number(partes.year),
    mes: Number(partes.month) - 1,
    dia: Number(partes.day),
    hora: Number(partes.hour),
    minuto: Number(partes.minute),
    segundo: Number(partes.second),
    diaSemana: DIAS_SEMANA[partes.weekday],
  };
}

/** Diferencia (minutos) entre la hora local de `zona` y UTC en el instante `fecha`. */
function offsetMinutos(fecha: Date, zona: string): number {
  const p = partesEnZona(fecha, zona);
  const comoUtc = Date.UTC(p.anio, p.mes, p.dia, p.hora, p.minuto, p.segundo);
  return Math.round((comoUtc - fecha.getTime()) / 60000);
}

/** Instante real (UTC) que corresponde a una hora de pared año/mes/día/horas:minutos en `zona`. */
function horaLocalAFecha(anio: number, mes: number, dia: number, horas: number, minutos: number, zona: string): Date {
  const referencia = new Date(Date.UTC(anio, mes, dia, horas, minutos));
  const offset = offsetMinutos(referencia, zona);
  return new Date(referencia.getTime() - offset * 60000);
}

function sumarDiasUTC(anio: number, mes: number, dia: number, dias: number) {
  const d = new Date(Date.UTC(anio, mes, dia + dias));
  return { anio: d.getUTCFullYear(), mes: d.getUTCMonth(), dia: d.getUTCDate() };
}

function sumarMesesUTC(anio: number, mes: number, dia: number, meses: number) {
  const d = new Date(Date.UTC(anio, mes + meses, dia));
  return { anio: d.getUTCFullYear(), mes: d.getUTCMonth(), dia: d.getUTCDate() };
}

/**
 * Calcula una estimación de la próxima fecha/hora de envío para mostrar en la UI.
 */
export function calcularProximoEnvio(
  config: Pick<ConfiguracionEnvio, "frecuencia" | "diaSemana" | "diaMes" | "hora">,
  referencia: Date = new Date()
): string {
  const [horas, minutos] = config.hora.split(":").map(Number);
  const hoy = partesEnZona(referencia, ZONA_HORARIA);
  const candidatoEnDia = (anio: number, mes: number, dia: number) =>
    horaLocalAFecha(anio, mes, dia, horas || 0, minutos || 0, ZONA_HORARIA);

  if (config.frecuencia === "diario") {
    const candidatoHoy = candidatoEnDia(hoy.anio, hoy.mes, hoy.dia);
    if (candidatoHoy > referencia) return candidatoHoy.toISOString();
    const manana = sumarDiasUTC(hoy.anio, hoy.mes, hoy.dia, 1);
    return candidatoEnDia(manana.anio, manana.mes, manana.dia).toISOString();
  }

  if (config.frecuencia === "semanal" || config.frecuencia === "quincenal") {
    const diaObjetivo = config.diaSemana ?? 1;
    const dias = (diaObjetivo - hoy.diaSemana + 7) % 7;
    const objetivo = sumarDiasUTC(hoy.anio, hoy.mes, hoy.dia, dias);
    let candidato = candidatoEnDia(objetivo.anio, objetivo.mes, objetivo.dia);
    if (candidato <= referencia) {
      const siguiente = sumarDiasUTC(objetivo.anio, objetivo.mes, objetivo.dia, config.frecuencia === "quincenal" ? 14 : 7);
      candidato = candidatoEnDia(siguiente.anio, siguiente.mes, siguiente.dia);
    }
    return candidato.toISOString();
  }

  // mensual
  const diaMes = config.diaMes ?? 1;
  let candidato = candidatoEnDia(hoy.anio, hoy.mes, diaMes);
  if (candidato <= referencia) {
    const siguiente = sumarMesesUTC(hoy.anio, hoy.mes, diaMes, 1);
    candidato = candidatoEnDia(siguiente.anio, siguiente.mes, siguiente.dia);
  }
  return candidato.toISOString();
}
