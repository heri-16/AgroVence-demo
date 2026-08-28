"use client";

import { PieChart as PieChartIcon } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Sector, Tooltip } from "recharts";
import type { PieSectorDataItem } from "recharts/types/polar/Pie";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ALERTA_META } from "@/lib/alertas";
import type { DistribucionAlerta } from "@/lib/types";

interface AlertDistributionChartProps {
  data: DistribucionAlerta[];
}

function renderActiveShape(props: PieSectorDataItem) {
  return <Sector {...props} outerRadius={(props.outerRadius ?? 0) + 6} />;
}

export function AlertDistributionChart({ data }: AlertDistributionChartProps) {
  const total = data.reduce((acc, d) => acc + d.cantidad, 0);

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center gap-2.5">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <PieChartIcon className="size-4" />
        </div>
        <CardTitle className="text-base">Distribución por alerta</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="relative h-56">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <defs>
                {data.map((d) => (
                  <radialGradient key={d.color} id={`grad-${d.color}`} cx="35%" cy="35%" r="70%">
                    <stop offset="0%" stopColor={ALERTA_META[d.color].hex} stopOpacity={1} />
                    <stop offset="100%" stopColor={ALERTA_META[d.color].hex} stopOpacity={0.75} />
                  </radialGradient>
                ))}
              </defs>
              <Pie
                data={data}
                dataKey="cantidad"
                nameKey="nombre"
                innerRadius={56}
                outerRadius={82}
                paddingAngle={total > 0 ? 3 : 0}
                strokeWidth={0}
                activeShape={renderActiveShape}
                animationDuration={700}
                animationEasing="ease-out"
              >
                {data.map((d) => (
                  <Cell
                    key={d.color}
                    fill={`url(#grad-${d.color})`}
                    className="cursor-pointer outline-none transition-opacity"
                  />
                ))}
              </Pie>
              <Tooltip
                formatter={(value, _name, item) => [
                  `${value} producto${value === 1 ? "" : "s"}`,
                  item.payload.nombre,
                ]}
                contentStyle={{
                  borderRadius: 8,
                  border: "1px solid var(--border)",
                  background: "var(--popover)",
                  color: "var(--popover-foreground)",
                  fontSize: 13,
                  boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-semibold tabular-nums">{total}</span>
            <span className="text-xs text-muted-foreground">productos</span>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {data.map((d) => {
            const pct = total > 0 ? Math.round((d.cantidad / total) * 100) : 0;
            return (
              <div
                key={d.color}
                className="flex items-center gap-2 rounded-lg bg-muted/50 px-2.5 py-1.5 text-sm transition-colors hover:bg-muted"
              >
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ background: ALERTA_META[d.color].hex }}
                />
                <span className="truncate text-muted-foreground">{d.nombre}</span>
                <span className="ml-auto shrink-0 font-medium tabular-nums">
                  {d.cantidad}
                  <span className="ml-1 text-xs font-normal text-muted-foreground">{pct}%</span>
                </span>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
