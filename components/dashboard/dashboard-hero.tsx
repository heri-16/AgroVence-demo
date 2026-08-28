"use client";

import Link from "next/link";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { ArrowRight, Boxes, LayoutDashboard, Package } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useSesion } from "@/components/layout/session-provider";
import { tienePermiso } from "@/lib/permisos";

interface DashboardHeroProps {
  totalLotes: number;
  totalProductos: number;
}

export function DashboardHero({ totalLotes, totalProductos }: DashboardHeroProps) {
  const { usuario, sucursalActiva } = useSesion();
  const puedeCrearEntradas = tienePermiso(usuario, "crear_entradas");
  const primerNombre = usuario.nombre.split(" ")[0];
  const fecha = format(new Date(), "EEEE d 'de' MMMM", { locale: es });
  const fechaCapitalizada = fecha.charAt(0).toUpperCase() + fecha.slice(1);

  return (
    <div className="relative isolate overflow-hidden rounded-2xl bg-gradient-to-br from-primary via-primary to-emerald-700 px-5 py-6 shadow-lg shadow-primary/20 sm:px-8 sm:py-7 dark:to-emerald-950">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-16 -right-10 size-56 rounded-full bg-white/10 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-24 left-1/3 size-64 rounded-full bg-black/10 blur-3xl"
      />

      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="hidden size-11 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white ring-1 ring-white/20 backdrop-blur-sm sm:flex">
            <LayoutDashboard className="size-5" />
          </div>
          <div>
            <p className="text-xs font-medium tracking-wide text-white/70 uppercase">
              {fechaCapitalizada}
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Hola, {primerNombre}
            </h1>
            <p className="mt-1 text-sm text-white/75">
              Resumen de caducidad de inventario en{" "}
              <span className="font-medium text-white">
                {sucursalActiva?.nombre ?? "todas tus sucursales"}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-2 rounded-xl bg-white/10 px-3.5 py-2.5 ring-1 ring-white/15 backdrop-blur-sm">
            <Boxes className="size-4 text-white/80" />
            <div className="leading-tight">
              <p className="text-sm font-semibold tabular-nums text-white">{totalLotes}</p>
              <p className="text-[11px] text-white/70">Lotes activos</p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-white/10 px-3.5 py-2.5 ring-1 ring-white/15 backdrop-blur-sm">
            <Package className="size-4 text-white/80" />
            <div className="leading-tight">
              <p className="text-sm font-semibold tabular-nums text-white">{totalProductos}</p>
              <p className="text-[11px] text-white/70">Productos</p>
            </div>
          </div>
          {puedeCrearEntradas && (
            <Button
              asChild
              size="sm"
              variant="secondary"
              className="bg-white text-primary shadow-sm hover:bg-white/90"
            >
              <Link href="/entradas?nuevo=1">
                Registrar entrada <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
