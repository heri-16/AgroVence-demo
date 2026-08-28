"use client";

import * as React from "react";
import { Printer, Save } from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Barcode } from "@/components/shared/barcode";
import { usePrintSettings } from "@/hooks/use-print-settings";
import {
  MEDIDAS_SUGERIDAS,
  type ConfiguracionImpresion,
  type TipoImpresora,
} from "@/lib/print-settings";

const TIPOS: { value: TipoImpresora; label: string; descripcion: string }[] = [
  {
    value: "normal",
    label: "Impresora normal (hojas o etiquetas autoadheribles)",
    descripcion: "Etiqueta de tamaño fijo, ancho y alto en milímetros.",
  },
  {
    value: "ticket",
    label: "Impresora de tickets térmica (rollo 88mm)",
    descripcion: "Rollo continuo: solo se define el ancho, el alto se ajusta al contenido.",
  },
];

export function ImpresionConfigForm() {
  const { config, guardar, cargado } = usePrintSettings();
  const [borrador, setBorrador] = React.useState<ConfiguracionImpresion>(config);

  React.useEffect(() => {
    if (cargado) setBorrador(config);
  }, [cargado, config]);

  function handleTipoChange(tipo: TipoImpresora) {
    setBorrador({ ...borrador, tipoImpresora: tipo, ...MEDIDAS_SUGERIDAS[tipo] });
  }

  function handleGuardar() {
    guardar(borrador);
    toast.success("Configuración de impresión guardada");
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Configuración de impresión"
        description="Define el tamaño de etiqueta y tipo de impresora para imprimir códigos de barras de lote."
        icon={Printer}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Tipo de impresora</CardTitle>
            <CardDescription>
              Esta configuración se usa al imprimir etiquetas desde Entradas y desde el detalle de
              cada producto. Si no tienes una impresora conectada, el diálogo de impresión del
              sistema te permite guardar la etiqueta como PDF.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Impresora</Label>
              <Select value={borrador.tipoImpresora} onValueChange={handleTipoChange}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIPOS.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {TIPOS.find((t) => t.value === borrador.tipoImpresora)?.descripcion}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Ancho (mm)</Label>
                <Input
                  type="number"
                  min={20}
                  max={300}
                  value={borrador.anchoMm}
                  onChange={(e) =>
                    setBorrador({ ...borrador, anchoMm: Number(e.target.value) || 0 })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">
                  Alto (mm){borrador.tipoImpresora === "ticket" && " — no aplica"}
                </Label>
                <Input
                  type="number"
                  min={10}
                  max={300}
                  disabled={borrador.tipoImpresora === "ticket"}
                  value={borrador.altoMm}
                  onChange={(e) =>
                    setBorrador({ ...borrador, altoMm: Number(e.target.value) || 0 })
                  }
                />
              </div>
            </div>

            <Button onClick={handleGuardar}>
              <Save /> Guardar configuración
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Vista previa</CardTitle>
            <CardDescription>Tamaño real aproximado de la etiqueta.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex justify-center rounded-md border bg-muted/30 p-4">
              <div
                style={{
                  width: `${Math.min(borrador.anchoMm, 200)}px`,
                  minHeight: borrador.tipoImpresora === "normal" ? `${Math.min(borrador.altoMm, 150)}px` : undefined,
                }}
                className="flex flex-col items-center justify-center gap-1 rounded border bg-white p-2 text-black shadow-sm"
              >
                <span className="text-center text-[10px] leading-tight font-semibold">
                  Glifosato 480 SL
                </span>
                <span className="text-center text-[9px] leading-tight">Lote GLF-2501</span>
                <span className="text-center text-[9px] leading-tight">Caduca: 15 ago 2027</span>
                <Barcode value="7501234567895" height={borrador.tipoImpresora === "ticket" ? 32 : 40} />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
