import type { Metadata } from "next";
import { DashboardHero } from "@/components/dashboard/dashboard-hero";
import { AlertSummaryCards } from "@/components/dashboard/alert-summary-cards";
import { AlertDistributionChart } from "@/components/dashboard/alert-distribution-chart";
import { InventoryActivityChart } from "@/components/dashboard/inventory-activity-chart";
import { RecentMovements } from "@/components/dashboard/recent-movements";
import { RecentNotifications } from "@/components/dashboard/recent-notifications";
import { StockBajoCard } from "@/components/dashboard/stock-bajo-card";
import {
  getActividadInventario,
  getConteoPorColor,
  getDistribucionAlertas,
  getMovimientosRecientes,
  getProductosConAlerta,
  getProductosConResumen,
} from "@/lib/selectors";
import {
  getConfiguracionAlertas,
  getLotes,
  getMovimientos,
  getNotificaciones,
  getProductos,
} from "@/lib/supabase/queries";

export const metadata: Metadata = { title: "Dashboard — AgroVence" };

export default async function DashboardPage() {
  const [lotes, productos, configuracionAlertas, movimientos, notificaciones] = await Promise.all([
    getLotes(),
    getProductos(),
    getConfiguracionAlertas(),
    getMovimientos(),
    getNotificaciones(),
  ]);

  const lotesConAlerta = getProductosConAlerta(lotes, productos, configuracionAlertas);
  const conteo = getConteoPorColor(lotesConAlerta);
  const productosStockBajo = getProductosConResumen(productos, lotesConAlerta).filter(
    (p) => p.cantidadMinima != null && p.existenciaTotal < p.cantidadMinima
  ).length;
  const distribucion = getDistribucionAlertas(lotesConAlerta);
  const actividad = getActividadInventario(movimientos, 14);
  const movimientosRecientes = getMovimientosRecientes(movimientos, 5);
  const notificacionesRecientes = [...notificaciones]
    .sort((a, b) => (a.fecha < b.fecha ? 1 : -1))
    .slice(0, 5);

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <DashboardHero totalLotes={lotes.length} totalProductos={productos.length} />

      <AlertSummaryCards conteo={conteo}>
        <StockBajoCard cantidad={productosStockBajo} />
      </AlertSummaryCards>

      <div
        className="grid animate-in fade-in slide-in-from-bottom-3 fill-mode-both gap-4 duration-500 lg:grid-cols-5"
        style={{ animationDelay: "160ms" }}
      >
        <div className="lg:col-span-2">
          <AlertDistributionChart data={distribucion} />
        </div>
        <div className="lg:col-span-3">
          <InventoryActivityChart data={actividad} />
        </div>
      </div>

      <div
        className="grid animate-in fade-in slide-in-from-bottom-3 fill-mode-both gap-4 duration-500 lg:grid-cols-2"
        style={{ animationDelay: "240ms" }}
      >
        <RecentMovements movimientos={movimientosRecientes} />
        <RecentNotifications notificaciones={notificacionesRecientes} />
      </div>
    </div>
  );
}
