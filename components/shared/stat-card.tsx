"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";

import { Card } from "@/components/ui/card";
import { useCountUp } from "@/hooks/use-count-up";
import { cn } from "@/lib/utils";

export type StatTone = "neutral" | "emerald" | "amber" | "red" | "blue";

const WASH: Record<StatTone, string> = {
  neutral: "from-slate-50 dark:from-slate-500/10",
  emerald: "from-emerald-50 dark:from-emerald-500/10",
  amber: "from-amber-50 dark:from-amber-500/10",
  red: "from-red-50 dark:from-red-500/10",
  blue: "from-blue-50 dark:from-blue-500/10",
};

const ICON_GRADIENT: Record<StatTone, string> = {
  neutral: "bg-gradient-to-br from-slate-500 to-slate-600 text-white shadow-lg shadow-slate-500/25",
  emerald: "bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-lg shadow-emerald-500/25",
  amber: "bg-gradient-to-br from-amber-400 to-amber-600 text-white shadow-lg shadow-amber-500/25",
  red: "bg-gradient-to-br from-red-500 to-red-600 text-white shadow-lg shadow-red-500/25",
  blue: "bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-lg shadow-blue-500/25",
};

const HOVER_RING: Record<StatTone, string> = {
  neutral: "hover:ring-slate-300/70 dark:hover:ring-slate-500/30",
  emerald: "hover:ring-emerald-300/70 dark:hover:ring-emerald-500/30",
  amber: "hover:ring-amber-300/70 dark:hover:ring-amber-500/30",
  red: "hover:ring-red-300/70 dark:hover:ring-red-500/30",
  blue: "hover:ring-blue-300/70 dark:hover:ring-blue-500/30",
};

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: number;
  sublabel?: string;
  tone?: StatTone;
  href?: string;
  index?: number;
  /** "lg" = ícono de 48px (por defecto "sm", 32px, sin cambiar el resto de la app). */
  iconSize?: "sm" | "lg";
  /** Peso de la cifra principal: por defecto 600 (semibold); "bold" = 700. */
  valueWeight?: "semibold" | "bold";
}

export function StatCard({
  icon: Icon,
  label,
  value,
  sublabel,
  tone = "neutral",
  href,
  index = 0,
  iconSize = "sm",
  valueWeight = "semibold",
}: StatCardProps) {
  const display = useCountUp(value);
  const iconBox = iconSize === "lg" ? "size-12" : "size-8";
  const iconGlyph = iconSize === "lg" ? "size-6" : "size-4";

  const card = (
    <Card
      className={cn(
        "group relative h-full gap-0 overflow-hidden border-0 bg-gradient-to-b to-card py-0 ring-1 ring-foreground/10 transition-all duration-300",
        href && "motion-safe:hover:-translate-y-1 hover:shadow-lg hover:ring-2",
        WASH[tone],
        href && HOVER_RING[tone]
      )}
    >
      <div className="flex flex-1 flex-col gap-2 px-4 py-4 sm:px-5">
        <div className="flex items-start justify-between">
          <span className="text-sm font-medium text-muted-foreground">{label}</span>
          <div
            className={cn(
              "flex shrink-0 items-center justify-center rounded-full transition-transform duration-300",
              iconBox,
              href && "motion-safe:group-hover:scale-110",
              ICON_GRADIENT[tone]
            )}
          >
            <Icon className={iconGlyph} />
          </div>
        </div>
        <span
          className={cn(
            "text-2xl tabular-nums tracking-tight sm:text-3xl",
            valueWeight === "bold" ? "font-bold" : "font-semibold"
          )}
        >
          {display}
        </span>
        {sublabel && <p className="text-xs text-muted-foreground">{sublabel}</p>}
      </div>
    </Card>
  );

  const wrapperClass = "block h-full animate-in fade-in slide-in-from-bottom-3 fill-mode-both duration-500";
  const style = { animationDelay: `${index * 80}ms` };

  if (href) {
    return (
      <Link href={href} className={wrapperClass} style={style}>
        {card}
      </Link>
    );
  }

  return (
    <div className={wrapperClass} style={style}>
      {card}
    </div>
  );
}
