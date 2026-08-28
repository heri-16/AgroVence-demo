"use client";

import * as React from "react";
import { Barcode } from "@/components/shared/barcode";
import { usePrintSettings } from "@/hooks/use-print-settings";
import { useNativePlatform } from "@/hooks/use-native-platform";

export interface EtiquetaData {
  titulo: string;
  lote: string;
  fechaCaducidad?: string;
  codigoBarras: string;
}

interface PrintLabelContextValue {
  /** Imprime una sola etiqueta. */
  imprimir: (data: EtiquetaData) => void;
  /** Imprime varias etiquetas en un solo trabajo de impresión (una por página). */
  imprimirVarias: (datas: EtiquetaData[]) => void;
}

const PrintLabelContext = React.createContext<PrintLabelContextValue | null>(null);

/**
 * Imprime una o varias etiquetas: oculta el resto de la página con CSS de
 * impresión y muestra solo el contenedor #etiquetas-imprimir (ver globals.css).
 * Si el sistema no tiene una impresora física conectada, el propio diálogo de
 * impresión del navegador/SO ofrece "Guardar como PDF", que cumple el mismo fin.
 */
export function PrintLabelProvider({ children }: { children: React.ReactNode }) {
  const [datas, setDatas] = React.useState<EtiquetaData[] | null>(null);
  const { config } = usePrintSettings();

  function imprimir(nuevaData: EtiquetaData) {
    setDatas([nuevaData]);
  }

  function imprimirVarias(nuevasDatas: EtiquetaData[]) {
    if (nuevasDatas.length === 0) return;
    setDatas(nuevasDatas);
  }

  React.useEffect(() => {
    if (!datas) return;

    const estilo = document.createElement("style");
    estilo.id = "print-page-size";
    estilo.textContent =
      config.tipoImpresora === "ticket"
        ? `@page { size: ${config.anchoMm}mm auto; margin: 0; }`
        : `@page { size: ${config.anchoMm}mm ${config.altoMm}mm; margin: 0; }`;
    document.head.appendChild(estilo);

    const raf = requestAnimationFrame(() => window.print());

    return () => {
      cancelAnimationFrame(raf);
      estilo.remove();
    };
  }, [datas, config]);

  React.useEffect(() => {
    function limpiar() {
      setDatas(null);
    }
    window.addEventListener("afterprint", limpiar);
    return () => window.removeEventListener("afterprint", limpiar);
  }, []);

  return (
    <PrintLabelContext.Provider value={{ imprimir, imprimirVarias }}>
      {children}
      {datas && (
        <div id="etiquetas-imprimir" className="hidden print:block">
          {datas.map((data, i) => (
            <div
              key={i}
              style={{
                width: `${config.anchoMm}mm`,
                minHeight: config.tipoImpresora === "normal" ? `${config.altoMm}mm` : undefined,
              }}
              className="etiqueta-imprimir-item hidden flex-col items-center justify-center gap-1 bg-white p-2 text-black print:flex"
            >
              <span className="text-center text-xs leading-tight font-semibold">{data.titulo}</span>
              <span className="text-center text-[10px] leading-tight">Lote {data.lote}</span>
              {data.fechaCaducidad && (
                <span className="text-center text-[10px] leading-tight">Caduca: {data.fechaCaducidad}</span>
              )}
              <Barcode value={data.codigoBarras} height={config.tipoImpresora === "ticket" ? 40 : 50} />
            </div>
          ))}
        </div>
      )}
    </PrintLabelContext.Provider>
  );
}

export function useImprimirEtiqueta() {
  const ctx = React.useContext(PrintLabelContext);
  if (!ctx) throw new Error("useImprimirEtiqueta debe usarse dentro de PrintLabelProvider");
  return ctx.imprimir;
}

export function useImprimirEtiquetas() {
  const ctx = React.useContext(PrintLabelContext);
  if (!ctx) throw new Error("useImprimirEtiquetas debe usarse dentro de PrintLabelProvider");
  return ctx.imprimirVarias;
}

/**
 * La impresión (window.print) es exclusiva del software de escritorio: la app
 * móvil empaquetada no tiene un diálogo de impresión del sistema que la
 * reciba, así que los botones de imprimir se ocultan por completo ahí.
 */
export function usePuedeImprimir() {
  const esNativo = useNativePlatform();
  return !esNativo;
}
