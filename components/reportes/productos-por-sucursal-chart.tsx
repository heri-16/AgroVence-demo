"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ProductosPorSucursal } from "@/lib/selectors";

interface ProductosPorSucursalChartProps {
  data: ProductosPorSucursal[];
}

export function ProductosPorSucursalChart({ data }: ProductosPorSucursalChartProps) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-base">Productos por sucursal</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16 }}>
              <defs>
                <linearGradient id="fillSucursal" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.75} />
                  <stop offset="100%" stopColor="var(--primary)" stopOpacity={1} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} className="stroke-border" />
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
              <YAxis
                type="category"
                dataKey="nombre"
                width={110}
                tick={{ fontSize: 12 }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                cursor={{ fill: "var(--muted)" }}
                contentStyle={{
                  borderRadius: 8,
                  border: "1px solid var(--border)",
                  background: "var(--popover)",
                  color: "var(--popover-foreground)",
                  fontSize: 13,
                }}
                formatter={(value) => [`${value} producto${value === 1 ? "" : "s"}`, ""]}
              />
              <Bar
                dataKey="cantidad"
                fill="url(#fillSucursal)"
                radius={[0, 6, 6, 0]}
                maxBarSize={22}
                animationDuration={700}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
