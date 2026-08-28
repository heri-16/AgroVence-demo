import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  Warehouse,
  Package,
  ArrowDownToLine,
  ArrowUpFromLine,
  Settings,
  Building2,
  Users,
  BarChart3,
  LifeBuoy,
  ShieldCheck,
} from "lucide-react";
import type { Usuario } from "@/lib/types";
import { tienePermiso, type PermisoKey } from "@/lib/permisos";

export interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  // El permiso es la única puerta de acceso (ver lib/permisos.ts). Si se
  // omite, el ítem es visible para cualquiera con sesión iniciada.
  permiso?: PermisoKey;
  // Exclusivo del rol supervisor, sin excepción — a diferencia de `permiso`,
  // no es delegable a admin desde el editor de permisos (ver /auditoria).
  soloSupervisor?: boolean;
}

// Un solo menú plano, sin secciones. El orden aquí es el orden en pantalla.
export const navItems: NavItem[] = [
  { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { title: "Inventario", href: "/inventario", icon: Warehouse, permiso: "ver_inventario" },
  { title: "Catálogo de productos", href: "/productos", icon: Package, permiso: "ver_productos" },
  { title: "Entradas", href: "/entradas", icon: ArrowDownToLine, permiso: "ver_entradas" },
  { title: "Salidas", href: "/salidas", icon: ArrowUpFromLine, permiso: "ver_salidas" },
  { title: "Reportes", href: "/reportes", icon: BarChart3, permiso: "ver_reportes" },
  { title: "Sucursales", href: "/sucursales", icon: Building2, permiso: "gestionar_sucursales" },
  { title: "Usuarios y roles", href: "/usuarios", icon: Users, permiso: "gestionar_usuarios" },
  // Exclusivo supervisor (soloSupervisor), no un permiso delegable.
  { title: "Auditoría", href: "/auditoria", icon: ShieldCheck, soloSupervisor: true },
  // Agrupa alertas/envíos/impresión/seguridad como tabs dentro de /configuracion
  // (ver app/(dashboard)/configuracion/layout.tsx). Sin `permiso`: siempre
  // visible, porque el tab de Seguridad (cambio de contraseña propia) es
  // accesible para cualquier rol sin excepción.
  { title: "Configuración", href: "/configuracion", icon: Settings },
  // Sin `permiso`: contacto y descripción del sistema, visible para cualquier rol.
  { title: "Ayuda y soporte técnico", href: "/ayuda", icon: LifeBuoy },
];

/** Filtra el menú según los permisos del usuario (supervisor siempre ve todo lo delegable). */
export function itemsVisibles(items: NavItem[], usuario: Usuario): NavItem[] {
  return items.filter(
    (item) =>
      (!item.permiso || tienePermiso(usuario, item.permiso)) &&
      (!item.soloSupervisor || usuario.rol === "supervisor")
  );
}
