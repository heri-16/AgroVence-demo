"use client";

import * as React from "react";
import { Camera, ScanBarcode } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useNativePlatform } from "@/hooks/use-native-platform";
import { useBarcodeScanner } from "@/hooks/use-barcode-scanner";

interface BarcodeScanInputProps {
  onScan: (codigo: string) => void;
  label?: string;
  placeholder?: string;
}

/**
 * Campo listo para lectores de código de barras USB/Bluetooth: estos actúan
 * como teclado y "escriben" el código seguido de Enter, así que no requieren
 * ninguna integración especial, solo capturar el Enter. Funciona igual si el
 * código se teclea a mano.
 *
 * Dentro de la app móvil (Capacitor), además aparece un botón para escanear
 * con la cámara del celular. En el navegador normal ese botón no se muestra,
 * así que el comportamiento web actual no cambia.
 */
export function BarcodeScanInput({
  onScan,
  label = "Escanear código de barras",
  placeholder,
}: BarcodeScanInputProps) {
  const [valor, setValor] = React.useState("");
  const esNativo = useNativePlatform();
  const { escanear, escaneando } = useBarcodeScanner();

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const codigo = valor.trim();
    if (!codigo) return;
    onScan(codigo);
    setValor("");
  }

  async function handleEscanearConCamara() {
    const codigo = await escanear();
    if (codigo) onScan(codigo);
  }

  return (
    <div className="space-y-1.5">
      <Label className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <ScanBarcode className="size-3.5" /> {label}
      </Label>
      <div className="flex gap-2">
        <Input
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder ?? "Escanea o escribe el código y presiona Enter"}
          autoComplete="off"
        />
        {esNativo && (
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={handleEscanearConCamara}
            disabled={escaneando}
            aria-label="Escanear con cámara"
          >
            <Camera className="size-4" />
          </Button>
        )}
      </div>
    </div>
  );
}
