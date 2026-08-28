import type { DiaSemana, FrecuenciaEnvio, UnidadMedida } from "@/lib/types";

export const CATEGORIAS_PRODUCTO = [
  "Herbicida",
  "Insecticida",
  "Fungicida",
  "Fertilizante foliar",
  "Regulador de crecimiento",
  "Coadyuvante",
  "Otro",
] as const;

export const UNIDAD_MEDIDA_LABELS: Record<UnidadMedida, string> = {
  litro: "Litro",
  mililitro: "Mililitro",
  kilogramo: "Kilogramo",
  gramo: "Gramo",
  pieza: "Pieza",
  saco: "Saco",
  bidón: "Bidón",
};

export const FRECUENCIA_LABELS: Record<FrecuenciaEnvio, string> = {
  diario: "Diario",
  semanal: "Semanal",
  quincenal: "Quincenal",
  mensual: "Mensual",
};

export const DIA_SEMANA_LABELS: Record<DiaSemana, string> = {
  0: "Domingo",
  1: "Lunes",
  2: "Martes",
  3: "Miércoles",
  4: "Jueves",
  5: "Viernes",
  6: "Sábado",
};

export const UNIDADES_MEDIDA = [
  "litro",
  "mililitro",
  "kilogramo",
  "gramo",
  "pieza",
  "saco",
  "bidón",
] as const satisfies readonly UnidadMedida[];

export const MOTIVOS_ENTRADA = [
  "Compra a proveedor",
  "Traspaso entre sucursales",
  "Devolución",
  "Ajuste de inventario",
] as const;

export const MOTIVOS_SALIDA = [
  "Aplicación en campo",
  "Traspaso entre sucursales",
  "Venta",
  "Ajuste de inventario",
] as const;
