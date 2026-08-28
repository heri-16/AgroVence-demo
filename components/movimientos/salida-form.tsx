"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type Resolver } from "react-hook-form";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { DatePickerField } from "@/components/shared/date-picker-field";
import { BarcodeScanInput } from "@/components/shared/barcode-scan-input";
import { MOTIVOS_SALIDA, UNIDAD_MEDIDA_LABELS } from "@/lib/constants";
import { useSucursales } from "@/components/layout/sucursales-provider";
import { getSucursalNombre } from "@/lib/selectors";
import { useBarcodeScanner } from "@/hooks/use-barcode-scanner";
import type { Lote } from "@/lib/types";

const salidaBaseSchema = z.object({
  loteId: z.string().min(1, "Selecciona un lote"),
  cantidad: z.coerce.number().positive("Debe ser mayor a 0"),
  fecha: z.string().min(1, "Selecciona la fecha"),
  motivo: z.string().optional(),
  notas: z.string().optional(),
});

export type SalidaFormValues = z.infer<typeof salidaBaseSchema>;

/** Datos de una salida existente para prellenar el formulario en modo edición. */
export interface SalidaEditando extends SalidaFormValues {
  movimientoId: string;
}

function buildSalidaSchema(lotes: Lote[], salidaOriginal?: SalidaEditando | null) {
  return salidaBaseSchema.superRefine((data, ctx) => {
    const lote = lotes.find((l) => l.id === data.loteId);
    if (!lote) return;
    // Al editar la misma salida sobre el mismo lote, esa cantidad ya está "devuelta"
    // en el techo disponible (por eso se suma de vuelta).
    const techo =
      salidaOriginal && data.loteId === salidaOriginal.loteId
        ? lote.cantidad + salidaOriginal.cantidad
        : lote.cantidad;
    if (data.cantidad > techo) {
      ctx.addIssue({
        code: "custom",
        message: `No hay suficiente existencia (disponible: ${techo} ${UNIDAD_MEDIDA_LABELS[lote.unidadMedida]})`,
        path: ["cantidad"],
      });
    }
  });
}

interface SalidaFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lotes: Lote[];
  salida?: SalidaEditando | null;
  /**
   * Prellenado para "Duplicar" (ver MovimientoTable): sigue siendo modo
   * creación, a diferencia de `salida` que apunta a un movimiento existente.
   */
  valoresIniciales?: Partial<SalidaFormValues> | null;
  /** Al abrir, dispara el escaneo con cámara automáticamente (app móvil). */
  autoEscanear?: boolean;
  onSubmit: (values: SalidaFormValues) => void | Promise<void>;
}

const defaultValues: SalidaFormValues = {
  loteId: "",
  cantidad: undefined as unknown as number,
  fecha: new Date().toISOString().slice(0, 10),
  motivo: "",
  notas: "",
};

export function SalidaForm({
  open,
  onOpenChange,
  lotes,
  salida,
  valoresIniciales,
  autoEscanear,
  onSubmit,
}: SalidaFormProps) {
  const [loading, setLoading] = React.useState(false);
  const { escanear } = useBarcodeScanner();
  const isEdit = !!salida;

  const lotesDisponibles = React.useMemo(() => {
    const disponibles = lotes.filter((l) => l.cantidad > 0);
    if (salida && !disponibles.some((l) => l.id === salida.loteId)) {
      const loteActual = lotes.find((l) => l.id === salida.loteId);
      if (loteActual) return [...disponibles, loteActual];
    }
    return disponibles;
  }, [lotes, salida]);

  const schema = React.useMemo(
    () => buildSalidaSchema(lotesDisponibles, salida),
    [lotesDisponibles, salida]
  );

  const form = useForm<SalidaFormValues>({
    resolver: zodResolver(schema) as Resolver<SalidaFormValues>,
    defaultValues,
  });

  React.useEffect(() => {
    if (open) form.reset(salida ?? { ...defaultValues, ...valoresIniciales });
  }, [open, salida, valoresIniciales, form]);

  React.useEffect(() => {
    if (!open || !autoEscanear) return;
    (async () => {
      const codigo = await escanear();
      if (codigo) handleScan(codigo);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, autoEscanear]);

  const sucursales = useSucursales();
  const loteId = form.watch("loteId");
  const loteSeleccionado = lotesDisponibles.find((l) => l.id === loteId);
  const existenciaDisponible = loteSeleccionado
    ? salida && loteSeleccionado.id === salida.loteId
      ? loteSeleccionado.cantidad + salida.cantidad
      : loteSeleccionado.cantidad
    : 0;

  function handleScan(codigo: string) {
    const candidato = lotesDisponibles.find(
      (l) => l.codigoBarras === codigo || l.lote.toLowerCase() === codigo.toLowerCase()
    );
    if (!candidato) {
      toast.error("Código no reconocido o sin existencia disponible", { description: codigo });
      return;
    }
    form.setValue("loteId", candidato.id, { shouldValidate: true });
    toast.success("Lote escaneado", {
      description: `${candidato.productoNombre} · Lote ${candidato.lote}`,
    });
  }

  async function handleSubmit(values: SalidaFormValues) {
    setLoading(true);
    await onSubmit(values);
    setLoading(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Editar salida" : "Registrar salida"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Ajusta esta salida. Puedes cambiar el lote (o de producto) y la cantidad; el inventario se recalcula."
              : "Registra la salida de un lote existente de tu inventario."}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <BarcodeScanInput onScan={handleScan} />

            <FormField
              control={form.control}
              name="loteId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Lote</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Selecciona un lote" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {lotesDisponibles.map((l) => (
                        <SelectItem key={l.id} value={l.id}>
                          {l.productoNombre} · Lote {l.lote}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {loteSeleccionado && (
              <div className="rounded-md border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                Sucursal: {getSucursalNombre(loteSeleccionado.sucursalId, sucursales)} · Existencia
                disponible: {existenciaDisponible}{" "}
                {UNIDAD_MEDIDA_LABELS[loteSeleccionado.unidadMedida]}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="cantidad"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Cantidad
                      {loteSeleccionado && ` (${UNIDAD_MEDIDA_LABELS[loteSeleccionado.unidadMedida]})`}
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={0}
                        step="any"
                        {...field}
                        value={field.value ?? ""}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="fecha"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Fecha</FormLabel>
                    <DatePickerField value={field.value} onChange={field.onChange} />
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="motivo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Motivo</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Selecciona un motivo (opcional)" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {MOTIVOS_SALIDA.map((m) => (
                        <SelectItem key={m} value={m}>
                          {m}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="notas"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notas</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Opcional" rows={2} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={loading}>
                {loading && <Loader2 className="animate-spin" />}
                {isEdit ? "Guardar cambios" : "Registrar salida"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
