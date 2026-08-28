"use client";

import * as React from "react";
import type { PluginListenerHandle } from "@capacitor/core";
import { BarcodeScanner } from "@capacitor-mlkit/barcode-scanning";
import { toast } from "sonner";
import { moduloDisponible } from "@/hooks/use-barcode-scanner";

/**
 * Escaneo continuo (a diferencia de `useBarcodeScanner`, que abre una UI
 * nativa de un solo uso): la cámara queda detrás del WebView y dispara el
 * evento "barcodesScanned" cada vez que detecta un código, sin cerrarse.
 * Requiere la clase `body.barcode-scanner-active` (ver app/globals.css) para
 * volver transparente todo excepto el overlay propio.
 */
export function useContinuousBarcodeScanner(onScan: (codigo: string) => void) {
  const [activo, setActivo] = React.useState(false);
  const listenerRef = React.useRef<PluginListenerHandle | null>(null);
  const onScanRef = React.useRef(onScan);
  onScanRef.current = onScan;

  const detener = React.useCallback(async () => {
    document.body.classList.remove("barcode-scanner-active");
    const listener = listenerRef.current;
    listenerRef.current = null;
    try {
      await listener?.remove();
      await BarcodeScanner.stopScan();
    } catch {
      // ya estaba detenido
    }
    setActivo(false);
  }, []);

  const iniciar = React.useCallback(async (): Promise<boolean> => {
    if (!(await moduloDisponible())) return false;

    let permiso = await BarcodeScanner.checkPermissions();
    if (permiso.camera !== "granted") {
      permiso = await BarcodeScanner.requestPermissions();
    }
    if (permiso.camera !== "granted") {
      toast.error("Sin permiso de cámara", {
        description: "Actívalo en los ajustes del celular para poder escanear.",
      });
      return false;
    }

    document.body.classList.add("barcode-scanner-active");
    try {
      listenerRef.current = await BarcodeScanner.addListener("barcodesScanned", (event) => {
        const codigo = event.barcodes[0]?.rawValue?.trim();
        if (codigo) onScanRef.current(codigo);
      });
      await BarcodeScanner.startScan();
      setActivo(true);
      return true;
    } catch {
      document.body.classList.remove("barcode-scanner-active");
      await listenerRef.current?.remove();
      listenerRef.current = null;
      toast.error("No se pudo iniciar el escáner");
      return false;
    }
  }, []);

  React.useEffect(() => {
    return () => {
      void detener();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { iniciar, detener, activo };
}
