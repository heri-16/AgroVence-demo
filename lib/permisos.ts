import type { Rol, Usuario } from "@/lib/types";

/**
 * Permisos granulares por usuario: controlan qué ve cada quien en el menú,
 * además de su rol. Son solo de interfaz — la seguridad real de los datos
 * la sigue dando el rol en las políticas RLS de Supabase.
 */
export const PERMISOS = [
  { grupo: "Inventario", clave: "ver_inventario", label: "Ver inventario" },
  { grupo: "Inventario", clave: "ver_productos", label: "Ver catálogo de productos" },
  { grupo: "Inventario", clave: "gestionar_productos", label: "Agregar, editar y eliminar productos" },
  { grupo: "Inventario", clave: "ver_entradas", label: "Ver entradas" },
  { grupo: "Inventario", clave: "crear_entradas", label: "Agregar, editar y eliminar entradas" },
  { grupo: "Inventario", clave: "ver_salidas", label: "Ver salidas" },
  { grupo: "Inventario", clave: "crear_salidas", label: "Agregar, editar y eliminar salidas" },
  { grupo: "Reportes", clave: "ver_reportes", label: "Ver reportes" },
  { grupo: "Configuración", clave: "gestionar_alertas", label: "Configurar alertas" },
  { grupo: "Configuración", clave: "gestionar_envios", label: "Configurar envíos" },
  { grupo: "Configuración", clave: "gestionar_impresion", label: "Configurar impresión" },
  { grupo: "Administración", clave: "gestionar_sucursales", label: "Gestionar sucursales" },
  { grupo: "Administración", clave: "gestionar_usuarios", label: "Gestionar usuarios" },
] as const;

export type PermisoKey = (typeof PERMISOS)[number]["clave"];

export const GRUPOS_PERMISOS = Array.from(new Set(PERMISOS.map((p) => p.grupo)));

/** Permisos exclusivos del supervisor: ningún otro rol puede tenerlos, sin importar qué se marque en el formulario. */
export const PERMISOS_SOLO_SUPERVISOR: PermisoKey[] = ["gestionar_sucursales"];

/** Prellenado al crear un usuario nuevo según el rol elegido; se puede ajustar cada switch después. */
export const PERMISOS_POR_ROL: Record<Rol, PermisoKey[]> = {
  // Supervisor arranca con todo activado. Administrador arranca con todo
  // activado también, excepto lo exclusivo del supervisor (crear/administrar
  // sucursales, además de varias sucursales propias — ver
  // ROLES_SUCURSAL_UNICA en usuario-form).
  supervisor: PERMISOS.map((p) => p.clave),
  admin: PERMISOS.map((p) => p.clave).filter((p) => !PERMISOS_SOLO_SUPERVISOR.includes(p)),
  // Almacenista hace el trabajo diario (entradas/salidas) pero no cura el
  // catálogo maestro de productos: sin "gestionar_productos".
  almacenista: [
    "ver_inventario",
    "ver_productos",
    "ver_entradas",
    "crear_entradas",
    "ver_salidas",
    "crear_salidas",
  ],
  // "invitado" ya no se ofrece en ningún formulario; queda solo por si el tipo Rol se usa en otro lado.
  invitado: ["ver_inventario", "ver_productos", "ver_entradas", "ver_salidas", "ver_reportes"],
};

/**
 * Supervisor nunca tiene nada restringido, sin importar qué haya guardado en
 * `permisos` (evita depender de que ese arreglo esté bien poblado — si algo
 * salió mal al crear la cuenta, supervisor de todos modos ve todo). Para los
 * demás roles sí se respeta el arreglo tal cual.
 */
export function tienePermiso(usuario: Pick<Usuario, "rol" | "permisos">, permiso: PermisoKey): boolean {
  if (usuario.rol === "supervisor") return true;
  return usuario.permisos.includes(permiso);
}
