export type TipoImpresora = "normal" | "ticket";

/** Configuración de impresión de etiquetas (persistida en el navegador). */
export interface ConfiguracionImpresion {
  tipoImpresora: TipoImpresora;
  /** Ancho de la etiqueta en milímetros. */
  anchoMm: number;
  /** Alto de la etiqueta en milímetros (no aplica a ticket: es de largo continuo). */
  altoMm: number;
}

export const CONFIGURACION_IMPRESION_DEFAULT: ConfiguracionImpresion = {
  tipoImpresora: "normal",
  anchoMm: 100,
  altoMm: 60,
};

/** Medidas típicas al cambiar de tipo de impresora, para prellenar el formulario. */
export const MEDIDAS_SUGERIDAS: Record<TipoImpresora, { anchoMm: number; altoMm: number }> = {
  normal: { anchoMm: 100, altoMm: 60 },
  ticket: { anchoMm: 88, altoMm: 50 },
};

const STORAGE_KEY = "agrovence:configuracion-impresion";

export function leerConfiguracionImpresion(): ConfiguracionImpresion {
  if (typeof window === "undefined") return CONFIGURACION_IMPRESION_DEFAULT;
  try {
    const guardada = window.localStorage.getItem(STORAGE_KEY);
    if (!guardada) return CONFIGURACION_IMPRESION_DEFAULT;
    return { ...CONFIGURACION_IMPRESION_DEFAULT, ...JSON.parse(guardada) };
  } catch {
    return CONFIGURACION_IMPRESION_DEFAULT;
  }
}

export function guardarConfiguracionImpresion(config: ConfiguracionImpresion) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
}
