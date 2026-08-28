"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { BarChart3, Download, Printer } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ReportFilters } from "@/components/reportes/report-filters";
import { ReportTable } from "@/components/reportes/report-table";
import { ProductosPorSucursalChart } from "@/components/reportes/productos-por-sucursal-chart";
import { AlertSummaryCards } from "@/components/dashboard/alert-summary-cards";
import { AlertDistributionChart } from "@/components/dashboard/alert-distribution-chart";
import { useSucursales } from "@/components/layout/sucursales-provider";
import { useSesion } from "@/components/layout/session-provider";
import { usePuedeImprimir } from "@/components/shared/print-label-provider";
import { descargarReporteExcel } from "@/lib/excel";
import { imprimirPagina } from "@/lib/imprimir";
import { REPORTE_HEADERS, productosToReporteFilas } from "@/lib/export-reporte";
import {
  filtrarPorReporte,
  getConteoPorColor,
  getDistribucionAlertas,
  getProductosPorSucursal,
} from "@/lib/selectors";
import type { ProductoConAlerta } from "@/lib/selectors";
import type { ColorAlerta, FiltrosReporte } from "@/lib/types";

const ALERTA_LABEL_FEMENINO: Record<ColorAlerta, string> = {
  rojo: "roja",
  amarillo: "amarilla",
  verde: "verde",
  azul: "azul",
};

interface ReportesClientProps {
  lotesConAlerta: ProductoConAlerta[];
  initialColor?: string;
}

export function ReportesClient({ lotesConAlerta, initialColor }: ReportesClientProps) {
  const sucursales = useSucursales();
  const puedeImprimir = usePuedeImprimir();
  const { usuario, sucursalesDisponibles } = useSesion();
  // Admin/almacenista solo tienen una sucursal asignada: aquí queda fija y
  // sin poder elegir otra (RLS ya la restringe de todos modos). Supervisor
  // sigue pudiendo filtrar libremente, igual que antes.
  const sucursalBloqueada = usuario.rol === "supervisor" ? null : (sucursalesDisponibles[0] ?? null);
  const [filtros, setFiltros] = React.useState<FiltrosReporte>(
    initialColor ? { color: initialColor as ColorAlerta } : {}
  );

  const lotesVisibles = React.useMemo(
    () =>
      sucursalBloqueada
        ? lotesConAlerta.filter((l) => l.sucursalId === sucursalBloqueada.id)
        : lotesConAlerta,
    [lotesConAlerta, sucursalBloqueada]
  );

  const filtrados = React.useMemo(
    () => filtrarPorReporte(lotesVisibles, filtros),
    [lotesVisibles, filtros]
  );
  const conteo = React.useMemo(() => getConteoPorColor(filtrados), [filtrados]);
  const distribucion = React.useMemo(() => getDistribucionAlertas(filtrados), [filtrados]);
  const porSucursal = React.useMemo(
    () => getProductosPorSucursal(filtrados, sucursales),
    [filtrados, sucursales]
  );
  const filasReporte = React.useMemo(
    () => productosToReporteFilas(filtrados, sucursales),
    [filtrados, sucursales]
  );
  const tituloReporte = filtros.stockBajo
    ? "Reporte de productos en stock bajo"
    : filtros.color
      ? `Reporte de productos en alerta ${ALERTA_LABEL_FEMENINO[filtros.color]}`
      : "Reporte de inventario";

  // Portal a document.body: el bloque imprimible no debe quedar anidado dentro
  // del layout del dashboard (sidebar, filtros, gráficas, tabla). Si queda ahí,
  // esos elementos siguen ocupando espacio en el documento aunque estén ocultos
  // con visibility/display, y el navegador pagina páginas en blanco antes de
  // llegar al contenido real. Se monta tras el primer render porque
  // document.body no existe durante el render en el servidor.
  const [montado, setMontado] = React.useState(false);
  React.useEffect(() => {
    setMontado(true);
  }, []);

  async function handleExport() {
    const exportado = await descargarReporteExcel(
      `agrovence-reporte-${format(new Date(), "yyyy-MM-dd")}.xlsx`,
      REPORTE_HEADERS,
      filasReporte
    );
    if (!exportado) return;
    toast.success("Reporte exportado", {
      description: `${filtrados.length} producto${filtrados.length === 1 ? "" : "s"}`,
    });
  }

  function handlePrint() {
    imprimirPagina();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-emerald-600 text-primary-foreground shadow-sm">
            <BarChart3 className="size-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Reportes</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Analiza y exporta el estado de caducidad de tu inventario.
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          {puedeImprimir && (
            <Button variant="outline" onClick={handlePrint} disabled={filtrados.length === 0}>
              <Printer /> Imprimir
            </Button>
          )}
          <Button
            onClick={handleExport}
            disabled={filtrados.length === 0}
            className="bg-gradient-to-r from-primary to-emerald-600 shadow-sm transition-transform duration-200 hover:scale-105 hover:shadow-md active:scale-95"
          >
            <Download /> Exportar Excel
          </Button>
        </div>
      </div>

      <ReportFilters filtros={filtros} onChange={setFiltros} sucursalBloqueada={sucursalBloqueada} />

      <AlertSummaryCards conteo={conteo} />

      <div className="grid gap-4 lg:grid-cols-2">
        <AlertDistributionChart data={distribucion} />
        <ProductosPorSucursalChart data={porSucursal} />
      </div>

      <p className="text-sm text-muted-foreground">
        {filtrados.length} producto{filtrados.length === 1 ? "" : "s"} en el reporte
      </p>

      <ReportTable productos={filtrados} />

      {/* Vista de solo impresión: oculta en pantalla, visible solo al imprimir
          (ver globals.css). Se porta a document.body para no quedar anidada
          dentro del layout del dashboard — ver comentario arriba. */}
      {montado &&
        createPortal(
          <div id="reporte-imprimir" className="hidden print:block">
            <h1 className="text-lg font-semibold">{tituloReporte} — AgroVence</h1>
            <p className="mb-4 text-xs text-gray-600">
              Generado el {format(new Date(), "d 'de' MMMM 'de' yyyy, HH:mm", { locale: es })} ·{" "}
              {filtrados.length} producto{filtrados.length === 1 ? "" : "s"}
            </p>
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr>
                  {REPORTE_HEADERS.map((h) => (
                    <th key={h} className="border border-gray-300 bg-gray-100 p-1.5 text-left">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filasReporte.map((fila, i) => (
                  <tr key={i}>
                    {fila.valores.map((valor, j) => {
                      const esUltima = j === fila.valores.length - 1;
                      return (
                        <td
                          key={j}
                          className={`border border-gray-300 p-1.5 ${esUltima ? "font-medium" : ""}`}
                          style={esUltima && fila.colorHex ? { backgroundColor: `${fila.colorHex}33` } : undefined}
                        >
                          {valor}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>,
          document.body
        )}
    </div>
  );
}
