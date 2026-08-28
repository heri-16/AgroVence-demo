// Convierte cada fila de Supabase (snake_case) a los tipos de la app
// (camelCase, definidos en lib/types.ts). Mantener esta capa separada permite
// que el resto de la UI (formularios, tablas) no sepa nada de nombres de columnas.

import type {
  Auditoria,
  Aviso,
  ConfiguracionAlerta,
  ConfiguracionEmpresa,
  ConfiguracionEnvio,
  ConfiguracionSmtp,
  Lote,
  Movimiento,
  Notificacion,
  Producto,
  Sucursal,
  Usuario,
} from "@/lib/types";
import type { Database } from "@/lib/supabase/database.types";

type ConfiguracionEmpresaRow = Database["public"]["Tables"]["configuracion_empresa"]["Row"];
type ConfiguracionSmtpRow = Database["public"]["Tables"]["configuracion_smtp"]["Row"];
type SucursalRow = Database["public"]["Tables"]["sucursales"]["Row"];
type UsuarioRow = Database["public"]["Tables"]["usuarios"]["Row"];
type ProductoRow = Database["public"]["Tables"]["productos"]["Row"];
type LoteRow = Database["public"]["Tables"]["lotes"]["Row"];
type MovimientoRow = Database["public"]["Tables"]["movimientos"]["Row"];
type ConfiguracionAlertaRow = Database["public"]["Tables"]["configuracion_alertas"]["Row"];
type ConfiguracionEnvioRow = Database["public"]["Tables"]["configuracion_envios"]["Row"];
type NotificacionRow = Database["public"]["Tables"]["notificaciones"]["Row"];
type AuditoriaRow = Database["public"]["Tables"]["auditoria"]["Row"];
type AvisoRow = Database["public"]["Tables"]["avisos"]["Row"];

export function mapConfiguracionEmpresa(row: ConfiguracionEmpresaRow): ConfiguracionEmpresa {
  return {
    nombre: row.nombre,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapSucursal(row: SucursalRow): Sucursal {
  return {
    id: row.id,
    nombre: row.nombre,
    direccion: row.direccion ?? undefined,
    ciudad: row.ciudad ?? undefined,
    estado: row.estado ?? undefined,
    telefono: row.telefono ?? undefined,
    encargado: row.encargado ?? undefined,
    activa: row.activa,
    createdAt: row.created_at,
  };
}

export function mapUsuario(row: UsuarioRow, sucursalIds: string[]): Usuario {
  return {
    id: row.id,
    nombre: row.nombre,
    email: row.email,
    rol: row.rol,
    sucursalIds,
    permisos: row.permisos ?? [],
    avatarUrl: row.avatar_url ?? undefined,
    activo: row.activo,
    ultimoAcceso: row.ultimo_acceso ?? undefined,
    createdAt: row.created_at,
  };
}

export function mapProducto(row: ProductoRow): Producto {
  return {
    id: row.id,
    nombre: row.nombre,
    categoria: row.categoria,
    ingredienteActivo: row.ingrediente_activo ?? undefined,
    fabricante: row.fabricante ?? undefined,
    claveSai: row.clave_sai ?? undefined,
    clase: row.clase ?? undefined,
    unidadMedida: row.unidad_medida,
    cantidadMinima: row.cantidad_minima ?? undefined,
    registroSanitario: row.registro_sanitario ?? undefined,
    notas: row.notas ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapLote(row: LoteRow, productoNombre: string): Lote {
  return {
    id: row.id,
    productoId: row.producto_id,
    productoNombre,
    lote: row.lote,
    fechaCaducidad: row.fecha_caducidad,
    fechaIngreso: row.fecha_ingreso,
    unidadMedida: row.unidad_medida,
    cantidad: Number(row.cantidad),
    sucursalId: row.sucursal_id,
    ubicacionAlmacen: row.ubicacion_almacen ?? undefined,
    codigoBarras: row.codigo_barras ?? undefined,
    notas: row.notas ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapMovimiento(
  row: MovimientoRow,
  productoNombre: string,
  lote: string,
  usuarioNombre: string
): Movimiento {
  return {
    id: row.id,
    tipo: row.tipo,
    productoId: row.producto_id,
    productoNombre,
    loteId: row.lote_id,
    lote,
    cantidad: Number(row.cantidad),
    unidadMedida: row.unidad_medida,
    sucursalId: row.sucursal_id,
    usuarioId: row.usuario_id,
    usuarioNombre,
    motivo: row.motivo ?? undefined,
    destinoOrigen: row.destino_origen ?? undefined,
    folio: row.folio,
    fecha: row.fecha,
    notas: row.notas ?? undefined,
    createdAt: row.created_at,
  };
}

export function mapConfiguracionAlerta(row: ConfiguracionAlertaRow): ConfiguracionAlerta {
  return {
    id: row.id,
    nombre: row.nombre,
    color: row.color,
    diasMin: row.dias_min,
    diasMax: row.dias_max,
    descripcion: row.descripcion ?? undefined,
    activa: row.activa,
    orden: row.orden,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapConfiguracionEnvio(row: ConfiguracionEnvioRow): ConfiguracionEnvio {
  return {
    id: row.id,
    nombre: row.nombre,
    activo: row.activo,
    frecuencia: row.frecuencia,
    diaSemana: (row.dia_semana ?? undefined) as ConfiguracionEnvio["diaSemana"],
    diaMes: row.dia_mes ?? undefined,
    hora: row.hora.slice(0, 5),
    sucursalIds: row.sucursal_ids,
    destinatarios: row.destinatarios,
    incluirColores: row.incluir_colores,
    incluirStockBajo: row.incluir_stock_bajo,
    ultimoEnvio: row.ultimo_envio ?? undefined,
    proximoEnvio: row.proximo_envio ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Nunca incluye la clave real: solo si ya hay una guardada (`claveConfigurada`). */
export function mapConfiguracionSmtp(row: ConfiguracionSmtpRow): ConfiguracionSmtp {
  return {
    host: row.host,
    puerto: row.puerto,
    usuario: row.usuario ?? undefined,
    claveConfigurada: !!row.clave,
    updatedAt: row.updated_at,
  };
}

export function mapNotificacion(row: NotificacionRow, productoNombre: string, lote: string): Notificacion {
  return {
    id: row.id,
    productoId: row.producto_id,
    productoNombre,
    loteId: row.lote_id,
    lote,
    sucursalId: row.sucursal_id,
    colorAnterior: row.color_anterior,
    colorNuevo: row.color_nuevo,
    mensaje: row.mensaje,
    leida: row.leida,
    fecha: row.fecha,
    createdAt: row.created_at,
  };
}

export function mapAuditoria(row: AuditoriaRow): Auditoria {
  return {
    id: row.id,
    usuarioId: row.usuario_id,
    usuarioNombre: row.usuario_nombre,
    accion: row.accion,
    tabla: row.tabla,
    registroId: row.registro_id,
    descripcion: row.descripcion,
    datosAnteriores: row.datos_anteriores,
    datosNuevos: row.datos_nuevos,
    fecha: row.fecha,
  };
}

export function mapAviso(row: AvisoRow): Aviso {
  return {
    id: row.id,
    usuarioId: row.usuario_id,
    tipo: row.tipo,
    nivel: row.nivel,
    titulo: row.titulo,
    mensaje: row.mensaje,
    entidadTabla: row.entidad_tabla ?? undefined,
    entidadId: row.entidad_id ?? undefined,
    leido: row.leido,
    fecha: row.fecha,
  };
}
