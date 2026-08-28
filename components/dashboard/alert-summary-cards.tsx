"use client";

import Link from "next/link";
import { AlertTriangle, Clock, ShieldCheck, Sparkles } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { Card } from "@/components/ui/card";
import { useCountUp } from "@/hooks/use-count-up";
import type { ColorAlerta } from "@/lib/types";
import { ALERTA_META } from "@/lib/alertas";
import { cn } from "@/lib/utils";

const ICONS: Record<ColorAlerta, LucideIcon> = {
  rojo: AlertTriangle,
  amarillo: Clock,
  verde: ShieldCheck,
  azul: Sparkles,
};

const DESCRIPCIONES: Record<ColorAlerta, string> = {
  rojo: "Caducados o por vencer",
  amarillo: "Requieren atención pronto",
  verde: "En rango saludable",
  azul: "Recién ingresados",
};

/** Clases completas (no interpoladas) para que Tailwind las detecte en build. */
const WASH: Record<ColorAlerta, string> = {
  rojo: "from-red-50 dark:from-red-500/10",
  amarillo: "from-amber-50 dark:from-amber-500/10",
  verde: "from-emerald-50 dark:from-emerald-500/10",
  azul: "from-blue-50 dark:from-blue-500/10",
};

const ICON_GRADIENT: Record<ColorAlerta, string> = {
  rojo: "bg-gradient-to-br from-red-500 to-red-600 text-white shadow-lg shadow-red-500/25",
  amarillo: "bg-gradient-to-br from-amber-400 to-amber-600 text-white shadow-lg shadow-amber-500/25",
  verde: "bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-lg shadow-emerald-500/25",
  azul: "bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-lg shadow-blue-500/25",
};

const RING_STROKE: Record<ColorAlerta, string> = {
  rojo: "stroke-red-500",
  amarillo: "stroke-amber-500",
  verde: "stroke-emerald-500",
  azul: "stroke-blue-500",
};

const HOVER_RING: Record<ColorAlerta, string> = {
  rojo: "hover:ring-red-300/70 dark:hover:ring-red-500/30",
  amarillo: "hover:ring-amber-300/70 dark:hover:ring-amber-500/30",
  verde: "hover:ring-emerald-300/70 dark:hover:ring-emerald-500/30",
  azul: "hover:ring-blue-300/70 dark:hover:ring-blue-500/30",
};

interface AlertSummaryCardsProps {
  conteo: Record<ColorAlerta, number>;
  children?: React.ReactNode;
}

const ORDEN: ColorAlerta[] = ["rojo", "amarillo", "verde", "azul"];

function MiniRing({ color, porcentaje }: { color: ColorAlerta; porcentaje: number }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.min(porcentaje, 100) / 100) * c;

  return (
    <svg viewBox="0 0 52 52" className="size-11 -rotate-90">
      <circle cx="26" cy="26" r={r} strokeWidth="4" fill="none" className="stroke-foreground/10" />
      <circle
        cx="26"
        cy="26"
        r={r}
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={offset}
        className={cn("transition-[stroke-dashoffset] duration-700 ease-out", RING_STROKE[color])}
      />
    </svg>
  );
}

function KpiCard({
  color,
  conteo,
  total,
  index,
}: {
  color: ColorAlerta;
  conteo: number;
  total: number;
  index: number;
}) {
  const meta = ALERTA_META[color];
  const Icon = ICONS[color];
  const display = useCountUp(conteo);
  const porcentaje = total > 0 ? Math.round((conteo / total) * 100) : 0;

  return (
    <Link
      href={`/inventario?color=${color}`}
      className="block h-full animate-in fade-in slide-in-from-bottom-3 fill-mode-both duration-500"
      style={{ animationDelay: `${index * 80}ms` }}
    >
      <Card
        className={cn(
          "group relative h-full gap-0 overflow-hidden border-0 bg-gradient-to-b to-card py-0 ring-1 ring-foreground/10 transition-all duration-300 motion-safe:hover:-translate-y-1",
          "hover:shadow-lg hover:ring-2",
          WASH[color],
          HOVER_RING[color]
        )}
      >
        <div className="flex flex-1 flex-col gap-3 px-4 pt-4 pb-4 sm:px-5 sm:pt-5">
          <div className="flex items-start justify-between">
            <span className="text-sm font-medium text-muted-foreground">{meta.label}</span>
            <div className="relative flex size-11 shrink-0 items-center justify-center">
              <div className="absolute inset-0">
                <MiniRing color={color} porcentaje={porcentaje} />
              </div>
              <div
                className={cn(
                  "flex size-7 items-center justify-center rounded-full transition-transform duration-300 motion-safe:group-hover:scale-110",
                  ICON_GRADIENT[color]
                )}
              >
                <Icon className="size-3.5" />
              </div>
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-semibold tabular-nums tracking-tight sm:text-4xl">
              {display}
            </span>
            {total > 0 && (
              <span className="text-xs font-medium text-muted-foreground">
                {porcentaje}% del total
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground">{DESCRIPCIONES[color]}</p>
        </div>
      </Card>
    </Link>
  );
}

export function AlertSummaryCards({ conteo, children }: AlertSummaryCardsProps) {
  const total = ORDEN.reduce((acc, c) => acc + conteo[c], 0);

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
      {ORDEN.map((color, i) => (
        <KpiCard key={color} color={color} conteo={conteo[color]} total={total} index={i} />
      ))}
      {children}
    </div>
  );
}
