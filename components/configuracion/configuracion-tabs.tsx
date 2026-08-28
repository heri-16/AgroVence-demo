"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SlidersHorizontal, Mail, Printer, KeyRound } from "lucide-react";

import { cn } from "@/lib/utils";
import { tienePermiso } from "@/lib/permisos";
import type { Usuario } from "@/lib/types";

const TABS = [
  { title: "Alertas", href: "/configuracion/alertas", icon: SlidersHorizontal, permiso: "gestionar_alertas" as const },
  { title: "Envíos", href: "/configuracion/envios", icon: Mail, permiso: "gestionar_envios" as const },
  { title: "Impresión", href: "/configuracion/impresion", icon: Printer, permiso: "gestionar_impresion" as const },
  // Sin `permiso`: cambiar la contraseña propia siempre está disponible, sin importar el rol.
  { title: "Seguridad", href: "/configuracion/seguridad", icon: KeyRound, permiso: null },
];

interface ConfiguracionTabsProps {
  usuario: Usuario;
}

export function ConfiguracionTabs({ usuario }: ConfiguracionTabsProps) {
  const pathname = usePathname();
  const tabs = TABS.filter((tab) => !tab.permiso || tienePermiso(usuario, tab.permiso));

  return (
    <div className="flex gap-1 overflow-x-auto border-b">
      {tabs.map((tab) => {
        const isActive = pathname === tab.href || pathname.startsWith(tab.href + "/");
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              "flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors",
              isActive
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            <tab.icon className="size-4" />
            {tab.title}
          </Link>
        );
      })}
    </div>
  );
}
