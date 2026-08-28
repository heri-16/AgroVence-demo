// Tipos de la base de datos de Supabase, alineados a mano con supabase/schema.sql.
// Si más adelante instalas la CLI de Supabase, puedes regenerar este archivo con:
//   npx supabase gen types typescript --project-id <tu-project-id> > lib/supabase/database.types.ts

export type Rol = "admin" | "supervisor" | "almacenista" | "invitado";
export type ColorAlerta = "rojo" | "amarillo" | "verde" | "azul";
export type UnidadMedida =
  | "litro"
  | "mililitro"
  | "kilogramo"
  | "gramo"
  | "pieza"
  | "saco"
  | "bidón";
export type TipoMovimiento = "entrada" | "salida";
export type FrecuenciaEnvio = "diario" | "semanal" | "quincenal" | "mensual";
export type AccionAuditoria = "crear" | "editar" | "eliminar" | "login" | "cambio_password";
export type TipoAviso = "auditoria" | "envio_reporte";
export type NivelAviso = "info" | "exito" | "error";

export interface Database {
  public: {
    Tables: {
      configuracion_empresa: {
        Row: {
          id: number;
          nombre: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: number;
          nombre: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["configuracion_empresa"]["Insert"]>;
        Relationships: [];
      };
      sucursales: {
        Row: {
          id: string;
          nombre: string;
          direccion: string | null;
          ciudad: string | null;
          estado: string | null;
          telefono: string | null;
          encargado: string | null;
          activa: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          nombre: string;
          direccion?: string | null;
          ciudad?: string | null;
          estado?: string | null;
          telefono?: string | null;
          encargado?: string | null;
          activa?: boolean;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["sucursales"]["Insert"]>;
        Relationships: [];
      };
      usuarios: {
        Row: {
          id: string;
          nombre: string;
          email: string;
          rol: Rol;
          avatar_url: string | null;
          activo: boolean;
          ultimo_acceso: string | null;
          permisos: string[];
          created_at: string;
        };
        Insert: {
          id: string;
          nombre: string;
          email: string;
          rol?: Rol;
          avatar_url?: string | null;
          activo?: boolean;
          ultimo_acceso?: string | null;
          permisos?: string[];
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["usuarios"]["Insert"]>;
        Relationships: [];
      };
      usuario_sucursales: {
        Row: { usuario_id: string; sucursal_id: string };
        Insert: { usuario_id: string; sucursal_id: string };
        Update: Partial<Database["public"]["Tables"]["usuario_sucursales"]["Insert"]>;
        Relationships: [];
      };
      productos: {
        Row: {
          id: string;
          nombre: string;
          categoria: string;
          ingrediente_activo: string | null;
          fabricante: string | null;
          clave_sai: string | null;
          clase: string | null;
          unidad_medida: UnidadMedida;
          cantidad_minima: number | null;
          registro_sanitario: string | null;
          notas: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          nombre: string;
          categoria: string;
          ingrediente_activo?: string | null;
          fabricante?: string | null;
          clave_sai?: string | null;
          clase?: string | null;
          unidad_medida: UnidadMedida;
          cantidad_minima?: number | null;
          registro_sanitario?: string | null;
          notas?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["productos"]["Insert"]>;
        Relationships: [];
      };
      lotes: {
        Row: {
          id: string;
          producto_id: string;
          lote: string;
          fecha_caducidad: string;
          fecha_ingreso: string;
          unidad_medida: UnidadMedida;
          cantidad: number;
          sucursal_id: string;
          ubicacion_almacen: string | null;
          codigo_barras: string | null;
          ultimo_color_alerta: ColorAlerta | null;
          notas: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          producto_id: string;
          lote: string;
          fecha_caducidad: string;
          fecha_ingreso: string;
          unidad_medida: UnidadMedida;
          cantidad?: number;
          sucursal_id: string;
          ubicacion_almacen?: string | null;
          codigo_barras?: string | null;
          ultimo_color_alerta?: ColorAlerta | null;
          notas?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["lotes"]["Insert"]>;
        Relationships: [];
      };
      movimientos: {
        Row: {
          id: string;
          tipo: TipoMovimiento;
          producto_id: string;
          lote_id: string;
          cantidad: number;
          unidad_medida: UnidadMedida;
          sucursal_id: string;
          usuario_id: string;
          motivo: string | null;
          destino_origen: string | null;
          folio: string;
          fecha: string;
          notas: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          tipo: TipoMovimiento;
          producto_id: string;
          lote_id: string;
          cantidad: number;
          unidad_medida: UnidadMedida;
          sucursal_id: string;
          usuario_id: string;
          motivo?: string | null;
          destino_origen?: string | null;
          folio: string;
          fecha?: string;
          notas?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["movimientos"]["Insert"]>;
        Relationships: [];
      };
      configuracion_alertas: {
        Row: {
          id: string;
          nombre: string;
          color: ColorAlerta;
          dias_min: number;
          dias_max: number | null;
          descripcion: string | null;
          activa: boolean;
          orden: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          nombre: string;
          color: ColorAlerta;
          dias_min: number;
          dias_max?: number | null;
          descripcion?: string | null;
          activa?: boolean;
          orden: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["configuracion_alertas"]["Insert"]>;
        Relationships: [];
      };
      configuracion_envios: {
        Row: {
          id: string;
          usuario_id: string;
          nombre: string;
          activo: boolean;
          frecuencia: FrecuenciaEnvio;
          dia_semana: number | null;
          dia_mes: number | null;
          hora: string;
          sucursal_ids: string[];
          destinatarios: string[];
          incluir_colores: ColorAlerta[];
          incluir_stock_bajo: boolean;
          ultimo_envio: string | null;
          proximo_envio: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          usuario_id?: string;
          nombre: string;
          activo?: boolean;
          frecuencia: FrecuenciaEnvio;
          dia_semana?: number | null;
          dia_mes?: number | null;
          hora: string;
          sucursal_ids?: string[];
          destinatarios?: string[];
          incluir_colores?: ColorAlerta[];
          incluir_stock_bajo?: boolean;
          ultimo_envio?: string | null;
          proximo_envio?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["configuracion_envios"]["Insert"]>;
        Relationships: [];
      };
      configuracion_smtp: {
        Row: {
          id: number;
          host: string;
          puerto: number;
          usuario: string | null;
          clave: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: number;
          host?: string;
          puerto?: number;
          usuario?: string | null;
          clave?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["configuracion_smtp"]["Insert"]>;
        Relationships: [];
      };
      notificaciones: {
        Row: {
          id: string;
          producto_id: string;
          lote_id: string;
          sucursal_id: string;
          color_anterior: ColorAlerta | null;
          color_nuevo: ColorAlerta;
          mensaje: string;
          leida: boolean;
          fecha: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          producto_id: string;
          lote_id: string;
          sucursal_id: string;
          color_anterior?: ColorAlerta | null;
          color_nuevo: ColorAlerta;
          mensaje: string;
          leida?: boolean;
          fecha?: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["notificaciones"]["Insert"]>;
        Relationships: [];
      };
      auditoria: {
        Row: {
          id: string;
          usuario_id: string | null;
          usuario_nombre: string;
          accion: AccionAuditoria;
          tabla: string;
          registro_id: string | null;
          descripcion: string;
          datos_anteriores: Record<string, unknown> | null;
          datos_nuevos: Record<string, unknown> | null;
          fecha: string;
        };
        Insert: {
          id?: string;
          usuario_id?: string | null;
          usuario_nombre: string;
          accion: AccionAuditoria;
          tabla: string;
          registro_id?: string | null;
          descripcion: string;
          datos_anteriores?: Record<string, unknown> | null;
          datos_nuevos?: Record<string, unknown> | null;
          fecha?: string;
        };
        Update: Partial<Database["public"]["Tables"]["auditoria"]["Insert"]>;
        Relationships: [];
      };
      avisos: {
        Row: {
          id: string;
          usuario_id: string;
          tipo: TipoAviso;
          nivel: NivelAviso;
          titulo: string;
          mensaje: string;
          entidad_tabla: string | null;
          entidad_id: string | null;
          leido: boolean;
          fecha: string;
        };
        Insert: {
          id?: string;
          usuario_id: string;
          tipo: TipoAviso;
          nivel?: NivelAviso;
          titulo: string;
          mensaje: string;
          entidad_tabla?: string | null;
          entidad_id?: string | null;
          leido?: boolean;
          fecha?: string;
        };
        Update: Partial<Database["public"]["Tables"]["avisos"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
