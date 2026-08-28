"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  BarChart3,
  type LucideIcon,
  LayoutDashboard,
  Package,
  Plus,
  ScanLine,
  Warehouse,
} from "lucide-react";

import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useSesion } from "@/components/layout/session-provider";
import { tienePermiso } from "@/lib/permisos";
import { cn } from "@/lib/utils";

interface NavTabProps {
  href: string;
  icon: LucideIcon;
  label: string;
  active: boolean;
}

function NavTab({ href, icon: Icon, label, active }: NavTabProps) {
  return (
    <Link href={href} className="relative flex flex-1 flex-col items-center justify-center gap-0.5 py-2.5">
      <span
        className={cn(
          "absolute inset-x-1.5 inset-y-1 rounded-2xl bg-primary/12 transition-all duration-300 ease-out",
          active ? "scale-100 opacity-100" : "scale-90 opacity-0"
        )}
      />
      <Icon
        className={cn(
          "relative size-5.5 transition-colors duration-200",
          active ? "text-primary" : "text-muted-foreground"
        )}
      />
      <span
        className={cn(
          "relative text-[10px] font-medium transition-colors duration-200",
          active ? "text-primary" : "text-muted-foreground"
        )}
      >
        {label}
      </span>
    </Link>
  );
}

/**
 * Barra de navegación inferior, solo dentro de la app móvil (Capacitor).
 * A propósito solo trae lo operativo del día a día (Dashboard, Inventario,
 * Catálogo, Reportes, y el centro "+" para registrar movimientos); todo lo
 * de configuración/administración (alertas, envíos, impresión, usuarios,
 * sucursales) queda exclusivo del software de escritorio.
 */
export function MobileBottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { usuario } = useSesion();
  const [centroAbierto, setCentroAbierto] = React.useState(false);

  const activo = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  const puedeCrearEntradas = tienePermiso(usuario, "crear_entradas");
  const puedeCrearSalidas = tienePermiso(usuario, "crear_salidas");

  function irA(href: string) {
    setCentroAbierto(false);
    router.push(href);
  }

  return (
    <>
      <nav
        className="fixed inset-x-0 bottom-0 z-30 flex justify-center px-3"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 0.625rem)" }}
      >
        <div
          className={cn(
            "relative flex w-full max-w-sm items-center gap-0.5 rounded-[2rem] p-1.5",
            "border border-white/30 bg-card/55 shadow-[0_10px_36px_-12px_rgba(0,0,0,0.35)] backdrop-blur-2xl",
            "dark:border-white/10 dark:bg-card/45",
            "before:pointer-events-none before:absolute before:inset-0 before:rounded-[2rem]",
            "before:bg-gradient-to-b before:from-white/35 before:to-transparent before:content-['']",
            "dark:before:from-white/8"
          )}
        >
          <NavTab href="/dashboard" icon={LayoutDashboard} label="Dashboard" active={activo("/dashboard")} />
          <NavTab href="/inventario" icon={Warehouse} label="Inventario" active={activo("/inventario")} />

          <div className="flex flex-1 items-center justify-center">
            <button
              type="button"
              onClick={() => setCentroAbierto(true)}
              aria-label="Nuevo movimiento"
              className={cn(
                "relative -mt-8 flex size-14 items-center justify-center rounded-full",
                "bg-gradient-to-br from-primary to-emerald-600 text-primary-foreground",
                "shadow-[0_10px_28px_-8px_rgba(0,0,0,0.45)] ring-4 ring-background/70",
                "transition-transform duration-200 active:scale-90",
                "before:absolute before:inset-0.5 before:rounded-full",
                "before:bg-gradient-to-b before:from-white/45 before:to-transparent before:content-['']"
              )}
            >
              <Plus className="relative size-6" />
            </button>
          </div>

          <NavTab href="/productos" icon={Package} label="Catálogo" active={activo("/productos")} />
          <NavTab href="/reportes" icon={BarChart3} label="Reportes" active={activo("/reportes")} />
        </div>
      </nav>

      <Sheet open={centroAbierto} onOpenChange={setCentroAbierto}>
        <SheetContent side="bottom" className="pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
          <SheetHeader>
            <SheetTitle>Nuevo movimiento</SheetTitle>
          </SheetHeader>
          <div className="flex flex-col gap-2 px-4">
            {puedeCrearEntradas && (
              <button
                type="button"
                onClick={() => irA("/entradas")}
                className="flex items-center gap-3 rounded-xl border p-4 text-left active:bg-muted"
              >
                <ArrowDownToLine className="size-5 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <div className="font-medium">Abrir entrada</div>
                  <div className="text-xs text-muted-foreground">Ir al módulo de entradas</div>
                </div>
              </button>
            )}
            {puedeCrearSalidas && (
              <button
                type="button"
                onClick={() => irA("/salidas")}
                className="flex items-center gap-3 rounded-xl border p-4 text-left active:bg-muted"
              >
                <ArrowUpFromLine className="size-5 text-orange-600 dark:text-orange-400" />
                <div>
                  <div className="font-medium">Abrir salida</div>
                  <div className="text-xs text-muted-foreground">Ir al módulo de salidas</div>
                </div>
              </button>
            )}
            {puedeCrearSalidas && (
              <button
                type="button"
                onClick={() => irA("/salidas/rapido")}
                className="flex items-center gap-3 rounded-xl border p-4 text-left active:bg-muted"
              >
                <ScanLine className="size-5 text-primary" />
                <div>
                  <div className="font-medium">Nueva salida por código</div>
                  <div className="text-xs text-muted-foreground">
                    Escanea y registra la salida automáticamente
                  </div>
                </div>
              </button>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
