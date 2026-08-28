import { ALERTA_META } from "@/lib/alertas";
import type { ColorAlerta } from "@/lib/types";
import { cn } from "@/lib/utils";

interface AlertBadgeProps {
  color: ColorAlerta;
  label?: string;
  className?: string;
}

export function AlertBadge({ color, label, className }: AlertBadgeProps) {
  const meta = ALERTA_META[color];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium",
        meta.badge,
        className
      )}
    >
      <span className={cn("size-1.5 rounded-full", meta.dot)} />
      {label ?? meta.label}
    </span>
  );
}

export function AlertDot({ color, className }: { color: ColorAlerta; className?: string }) {
  const meta = ALERTA_META[color];
  return <span className={cn("size-2 rounded-full inline-block", meta.dot, className)} />;
}
