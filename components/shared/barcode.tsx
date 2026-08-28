"use client";

import * as React from "react";
import JsBarcode from "jsbarcode";
import { cn } from "@/lib/utils";

interface BarcodeProps {
  value: string;
  className?: string;
  height?: number;
  width?: number;
  fontSize?: number;
}

/** Renderiza un código de barras (Code128) a partir de un texto/código. */
export function Barcode({ value, className, height = 60, width = 2, fontSize = 14 }: BarcodeProps) {
  const svgRef = React.useRef<SVGSVGElement>(null);

  React.useEffect(() => {
    if (!svgRef.current || !value) return;
    try {
      JsBarcode(svgRef.current, value, {
        format: "CODE128",
        height,
        width,
        fontSize,
        margin: 8,
        background: "transparent",
      });
    } catch {
      // Valor no codificable (ej. caracteres no soportados); se deja el SVG vacío.
    }
  }, [value, height, width, fontSize]);

  if (!value) return null;

  return <svg ref={svgRef} className={cn("max-w-full", className)} role="img" aria-label={`Código de barras ${value}`} />;
}
