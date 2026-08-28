"use client";

import * as React from "react";
import { Capacitor } from "@capacitor/core";
import { BarcodeScanner, GoogleBarcodeScannerModuleInstallState } from "@capacitor-mlkit/barcode-scanning";
import { toast } from "sonner";

let instalandoModulo = false;

/**
 * En Android, `scan()` depende del módulo "Google Barcode Scanner" (ML Kit),
 * que se descarga bajo demanda la primera vez que se usa — si no está
 * instalado, `scan()` falla de inmediato sin llegar a abrir la cámara.
 *
 * No se espera a que termine la instalación (el evento de progreso puede no
 * llegar nunca, por ejemplo en un emulador sin Google Play Services, y eso
 * dejaría el escaneo colgado para siempre). En vez de eso: se dispara la
 * instalación en segundo plano una sola vez, se avisa al usuario que
 * reintente en unos segundos, y una vez completada (evento
 * "googleBarcodeScannerModuleInstallProgress") las siguientes veces que
 * llame a escanear() ya encuentra el módulo disponible.
 */
export async function moduloDisponible(): Promise<boolean> {
  if (Capacitor.getPlatform() !== "android") return true;

  const { available } = await BarcodeScanner.isGoogleBarcodeScannerModuleAvailable();
  if (available) return true;

  if (!instalandoModulo) {
    instalandoModulo = true;
    toast.info("Preparando el escáner por primera vez…", {
      description: "Puede tardar unos segundos; vuelve a intentar el escaneo en un momento.",
    });

    BarcodeScanner.addListener("googleBarcodeScannerModuleInstallProgress", (event) => {
      if (event.state === GoogleBarcodeScannerModuleInstallState.COMPLETED) {
        instalandoModulo = false;
        BarcodeScanner.removeAllListeners();
        toast.success("Escáner listo", { description: "Ya puedes escanear." });
      } else if (
        event.state === GoogleBarcodeScannerModuleInstallState.FAILED ||
        event.state === GoogleBarcodeScannerModuleInstallState.CANCELED
      ) {
        instalandoModulo = false;
        BarcodeScanner.removeAllListeners();
        toast.error("No se pudo preparar el escáner", {
          description: "Verifica que el celular tenga Google Play Services actualizado.",
        });
      }
    });

    BarcodeScanner.installGoogleBarcodeScannerModule().catch(() => {
      instalandoModulo = false;
    });
  }

  return false;
}

/** Pide permiso de cámara y escanea un código de barras/QR (solo funciona dentro de la app nativa). */
export function useBarcodeScanner() {
  const [escaneando, setEscaneando] = React.useState(false);

  async function escanear(): Promise<string | null> {
    setEscaneando(true);
    try {
      if (!(await moduloDisponible())) return null;

      let permiso = await BarcodeScanner.checkPermissions();
      if (permiso.camera !== "granted") {
        permiso = await BarcodeScanner.requestPermissions();
      }
      if (permiso.camera !== "granted") {
        toast.error("Sin permiso de cámara", {
          description: "Actívalo en los ajustes del celular para poder escanear.",
        });
        return null;
      }

      const { barcodes } = await BarcodeScanner.scan();
      return barcodes[0]?.rawValue?.trim() || null;
    } catch {
      toast.error("No se pudo escanear el código");
      return null;
    } finally {
      setEscaneando(false);
    }
  }

  return { escanear, escaneando };
}
