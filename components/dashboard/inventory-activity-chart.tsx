"use client";

import { Activity } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ActividadDia } from "@/lib/selectors";

interface InventoryActivityChartProps {
  data: ActividadDia[];
}

const ENTRADA_COLOR = "#10b981";
const SALIDA_COLOR = "#f97316";

export function InventoryActivityChart({ data }: InventoryActivityChartProps) {
  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Activity className="size-4" />
          </div>
          <div>
            <CardTitle className="text-base">Actividad de inventario</CardTitle>
            <p className="text-xs text-muted-foreground">Últimos {data.length} días</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="flex items-center gap-1.5 rounded-full bg-muted/50 px-2.5 py-1 text-muted-foreground">
            <span className="size-2 rounded-full" style={{ background: ENTRADA_COLOR }} />
            Entradas
          </span>
          <span className="flex items-center gap-1.5 rounded-full bg-muted/50 px-2.5 py-1 text-muted-foreground">
            <span className="size-2 rounded-full" style={{ background: SALIDA_COLOR }} />
            Salidas
          </span>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ left: -20, right: 8, top: 8 }}>
              <defs>
                <linearGradient id="fillEntradas" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={ENTRADA_COLOR} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={ENTRADA_COLOR} stopOpacity={0} />
                </linearGradient>
                <linearGradient id="fillSalidas" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={SALIDA_COLOR} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={SALIDA_COLOR} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 3" className="stroke-border" />
              <XAxis
                dataKey="fecha"
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                interval="preserveStartEnd"
                minTickGap={24}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                width={28}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: 8,
                  border: "1px solid var(--border)",
                  background: "var(--popover)",
                  color: "var(--popover-foreground)",
                  fontSize: 13,
                  boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                }}
                labelClassName="font-medium"
              />
              <Area
                type="monotone"
                dataKey="entradas"
                name="Entradas"
                stroke={ENTRADA_COLOR}
                strokeWidth={2}
                fill="url(#fillEntradas)"
                activeDot={{ r: 4 }}
                animationDuration={800}
              />
              <Area
                type="monotone"
                dataKey="salidas"
                name="Salidas"
                stroke={SALIDA_COLOR}
                strokeWidth={2}
                fill="url(#fillSalidas)"
                activeDot={{ r: 4 }}
                animationDuration={800}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
