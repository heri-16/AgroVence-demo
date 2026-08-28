// ============================================================================
// AgroVence — Tipos de dominio. Reflejan las tablas de Supabase (ver
// supabase/schema.sql); la capa lib/supabase/mappers.ts convierte cada fila
// (snake_case) a estos tipos (camelCase).
// ============================================================================

/** Color semafórico de alerta de caducidad. */
export type ColorAlerta = "rojo" | "amarillo" | "verde" | "azul";

/** Rol de acceso del usuario dentro del sistema. */
export type Rol = "admin" | "supervisor" | "almacenista" | "invitado";

/** Unidad de medida del producto. */
export type UnidadMedida =
  | "litro"
  | "mililitro"
  | "kilogramo"
  | "gramo"
  | "pieza"
  | "saco"
  | "bidón";

/** Tipo de movimiento de inventario. */
export type TipoMovimiento = "entrada" | "salida";

/** Datos de la empresa dueña de esta instancia (fila única, se crea al registrar el primer usuario). */
export interface ConfiguracionEmpresa {
  nombre: string;
  createdAt: string; // TODO: SUPABASE - created_at (timestamptz)
  updatedAt: string; // TODO: SUPABASE - updated_at (timestamptz)
}

/** Sucursal física donde opera el inventario. */
export interface Sucursal {
  id: string;
  nombre: string;
  direccion?: string;
  ciudad?: string;
  estado?: string;
  telefono?: string;
  encargado?: string;
  activa: boolean;
  createdAt: string; // TODO: SUPABASE - created_at (timestamptz)
}

/** Usuario del sistema, con una o varias sucursales asignadas. */
export interface Usuario {
  id: string;
  nombre: string;
  email: string;
  rol: Rol;
  sucursalIds: string[];
  /** Claves de permisos granulares (ver lib/permisos.ts): qué ve este usuario en el menú, además de su rol. */
  permisos: string[];
  avatarUrl?: string;
  activo: boolean;
  ultimoAcceso?: string;
  createdAt: string; // TODO: SUPABASE - created_at (timestamptz)
}

/**
 * Producto agroquímico: catálogo maestro (ficha técnica), independiente de lote,
 * caducidad, existencia o sucursal. Esa información pertenece a `Lote` y se
 * registra a través de Entradas.
 */
export interface Producto {
  id: string;
  nombre: string;
  categoria: string;
  ingredienteActivo?: string;
  fabricante?: string;
  /** Clave SAI del producto (código interno/catálogo oficial). No es identificador único del registro. */
  claveSai?: string;
  /** Clase del producto (agrupación administrativa, distinta de `categoria`). */
  clase?: string;
  unidadMedida: UnidadMedida;
  cantidadMinima?: number;
  registroSanitario?: string;
  notas?: string;
  createdAt: string; // TODO: SUPABASE - created_at (timestamptz)
  updatedAt: string; // TODO: SUPABASE - updated_at (timestamptz)
}

/**
 * Lote de un producto: una entrada específica de inventario con su propia
 * caducidad, cantidad y ubicación. Se crea al registrar una Entrada.
 */
export interface Lote {
  id: string;
  productoId: string;
  productoNombre: string; // desnormalizado para tablas/historial
  lote: string;
  fechaCaducidad: string; // ISO date (yyyy-MM-dd)
  fechaIngreso: string; // ISO date (yyyy-MM-dd)
  unidadMedida: UnidadMedida;
  cantidad: number;
  sucursalId: string;
  ubicacionAlmacen?: string;
  /** Código de barras de este lote, generado al registrar la entrada (etiqueta física del lote). */
  codigoBarras?: string;
  notas?: string;
  createdAt: string; // TODO: SUPABASE - created_at (timestamptz)
  updatedAt: string; // TODO: SUPABASE - updated_at (timestamptz)
}

/** Movimiento de inventario: entrada o salida de un lote de producto. */
export interface Movimiento {
  id: string;
  tipo: TipoMovimiento;
  productoId: string;
  productoNombre: string; // desnormalizado para tablas/historial
  loteId: string;
  lote: string; // desnormalizado para tablas/historial
  cantidad: number;
  unidadMedida: UnidadMedida;
  sucursalId: string;
  usuarioId: string;
  usuarioNombre: string; // desnormalizado para tablas/historial
  motivo?: string; // ej. "aplicación en campo", "traspaso", "merma"
  destinoOrigen?: string; // destino (salida) u origen (entrada), ej. proveedor / parcela
  folio: string;
  fecha: string; // ISO datetime
  notas?: string;
  createdAt: string; // TODO: SUPABASE - created_at (timestamptz)
}

/** Rango configurable de días-para-caducar que dispara un color de alerta. */
export interface ConfiguracionAlerta {
  id: string;
  nombre: string;
  color: ColorAlerta;
  diasMin: number; // inclusive
  diasMax: number | null; // inclusive; null = sin límite superior (ej. "Azul" > 180 días)
  descripcion?: string;
  activa: boolean;
  orden: number; // orden de evaluación/visualización
  createdAt: string; // TODO: SUPABASE - created_at (timestamptz)
  updatedAt: string; // TODO: SUPABASE - updated_at (timestamptz)
}

/** Frecuencia de envío automático de reportes por correo. */
export type FrecuenciaEnvio = "diario" | "semanal" | "quincenal" | "mensual";

/** Día de la semana (0 = domingo .. 6 = sábado), usado cuando frecuencia = semanal/quincenal. */
export type DiaSemana = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** Configuración de envío automático de reporte Excel por correo. */
export interface ConfiguracionEnvio {
  id: string;
  nombre: string;
  activo: boolean;
  frecuencia: FrecuenciaEnvio;
  diaSemana?: DiaSemana; // usado si frecuencia = semanal/quincenal
  diaMes?: number; // 1-31, usado si frecuencia = mensual
  hora: string; // "HH:mm" 24h
  sucursalIds: string[]; // vacío = todas las sucursales
  destinatarios: string[]; // emails
  incluirColores: ColorAlerta[]; // qué niveles de alerta de caducidad incluir en el reporte
  incluirStockBajo: boolean; // agrega una hoja aparte con productos por debajo de su cantidad mínima
  ultimoEnvio?: string; // ISO datetime
  proximoEnvio?: string; // ISO datetime
  createdAt: string; // TODO: SUPABASE - created_at (timestamptz)
  updatedAt: string; // TODO: SUPABASE - updated_at (timestamptz)
}

/**
 * Cuenta de Gmail (SMTP) usada para enviar los correos de prueba y los
 * reportes automáticos. `claveConfigurada` indica si ya se guardó una
 * contraseña; el valor real de la clave nunca se expone al cliente.
 */
export interface ConfiguracionSmtp {
  host: string;
  puerto: number;
  usuario?: string;
  claveConfigurada: boolean;
  updatedAt?: string;
}

/** Notificación in-app generada cuando un lote cambia de nivel de alerta. */
export interface Notificacion {
  id: string;
  productoId: string;
  productoNombre: string;
  loteId: string;
  lote: string;
  sucursalId: string;
  colorAnterior: ColorAlerta | null;
  colorNuevo: ColorAlerta;
  mensaje: string;
  leida: boolean;
  fecha: string; // ISO datetime
  createdAt: string; // TODO: SUPABASE - created_at (timestamptz)
}

/** Acción registrada en la bitácora de auditoría. */
export type AccionAuditoria = "crear" | "editar" | "eliminar" | "login" | "cambio_password";

/**
 * Fila de la bitácora de auditoría (exclusiva de supervisor): quién hizo
 * qué, cuándo, y el diff completo cuando aplica. La escriben triggers de
 * base de datos (ver public.registrar_auditoria() en supabase/schema.sql),
 * nunca el cliente.
 */
export interface Auditoria {
  id: string;
  usuarioId: string | null;
  usuarioNombre: string;
  accion: AccionAuditoria;
  tabla: string;
  registroId: string | null;
  descripcion: string;
  datosAnteriores: Record<string, unknown> | null;
  datosNuevos: Record<string, unknown> | null;
  fecha: string; // ISO datetime
}

/** Tipo de aviso dirigido a un usuario puntual (distinto de las alertas de producto). */
export type TipoAviso = "auditoria" | "envio_reporte";
export type NivelAviso = "info" | "exito" | "error";

/**
 * Aviso dirigido a un usuario: confirmación de envío de reporte programado,
 * o notificación al supervisor de una edición/eliminación importante.
 */
export interface Aviso {
  id: string;
  usuarioId: string;
  tipo: TipoAviso;
  nivel: NivelAviso;
  titulo: string;
  mensaje: string;
  entidadTabla?: string;
  entidadId?: string;
  leido: boolean;
  fecha: string; // ISO datetime
}

/** Sesión de usuario autenticado (mock en fase 1). */
export interface SesionUsuario {
  usuario: Usuario;
  sucursalActivaId: string;
}

/** Punto de datos para gráfica de distribución por alerta. */
export interface DistribucionAlerta {
  color: ColorAlerta;
  nombre: string;
  cantidad: number;
}

/** Filtros del catálogo de productos (no incluye sucursal/alerta: son atributos del lote). */
export interface FiltrosProducto {
  busqueda?: string;
  categoria?: string;
}

/** Filtros del inventario: cada lote se lista de forma individual. */
export interface FiltrosInventario {
  busqueda?: string;
  sucursalId?: string;
  color?: ColorAlerta;
  categoria?: string;
}

export interface FiltrosReporte {
  sucursalId?: string;
  color?: ColorAlerta;
  /** Filtra solo lotes cuyo producto tiene cantidad mínima configurada y está por debajo de ella. */
  stockBajo?: boolean;
  fechaInicio?: string;
  fechaFin?: string;
}

export interface FiltrosMovimiento {
  busqueda?: string;
  sucursalId?: string;
  fechaInicio?: string;
  fechaFin?: string;
}

export interface FiltrosNotificacion {
  busqueda?: string;
  sucursalId?: string;
  color?: ColorAlerta;
  leida?: boolean;
}
