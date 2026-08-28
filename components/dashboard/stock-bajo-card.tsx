"use client";

import { TrendingDown } from "lucide-react";
import { StatCard } from "@/components/shared/stat-card";

interface StockBajoCardProps {
  cantidad: number;
}

/**
 * Envuelve StatCard con su ícono para no pasar el componente TrendingDown
 * (una función) como prop desde dashboard/page.tsx, que es un Server
 * Component — eso rompe la serialización RSC ("Functions cannot be passed
 * directly to Client Components").
 */
export function StockBajoCard({ cantidad }: StockBajoCardProps) {
  return (
    <StatCard
      icon={TrendingDown}
      label="Stock bajo"
      value={cantidad}
      sublabel="Productos por debajo del mínimo"
      tone="amber"
      href="/productos"
      index={4}
    />
  );
}
