"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type Resolver } from "react-hook-form";
import { z } from "zod";
import { Building2, Loader2, Barcode as BarcodeIcon, Camera, Printer } from "lucide-react";
import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";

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
import { Barcode } from "@/components/shared/barcode";
import { useImprimirEtiqueta } from "@/components/shared/print-label-provider";
import { MOTIVOS_ENTRADA, UNIDAD_MEDIDA_LABELS } from "@/lib/constants";
import { generarCodigoBarras } from "@/lib/barcode";
import { useSucursales } from "@/components/layout/sucursales-provider";
import { useSesion } from "@/components/layout/session-provider";
import { useNativePlatform } from "@/hooks/use-native-platform";
import { useBarcodeScanner } from "@/hooks/use-barcode-scanner";
import type { Lote, Producto } from "@/lib/types";

const entradaSchema = z.object({
  productoId: z.string().min(1, "Selecciona un producto"),
  lote: z.string().min(1, "Ingresa el número de lote"),
  codigoBarras: z.string().optional(),
  cantidad: z.coerce.number().positive("Debe ser mayor a 0"),
  fechaIngreso: z.string().min(1, "Selecciona la fecha de ingreso"),
  fechaCaducidad: z.string().min(1, "Selecciona la fecha de caducidad"),
  sucursalId: z.string().min(1, "Selecciona una sucursal"),
  ubicacionAlmacen: z.string().optional(),
  motivo: z.string().optional(),
  destinoOrigen: z.string().optional(),
  notas: z.string().optional(),
});

export type EntradaFormValues = z.infer<typeof entradaSchema>;

/** Datos de una entrada existente para prellenar el formulario en modo edición. */
export interface EntradaEditando extends EntradaFormValues {
  movimientoId: string;
  loteId: string;
}

interface EntradaFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  productos: Producto[];
  lotes: Lote[];
  entrada?: EntradaEditando | null;
  /**
   * Prellenado para "Duplicar" (ver MovimientoTable): sigue siendo modo
   * creación (folio/lote/movimientoId nuevos), a diferencia de `entrada`
   * que sí apunta a un lote/movimiento existente para editarlo.
   */
  valoresIniciales?: Partial<EntradaFormValues> | null;
  onSubmit: (values: EntradaFormValues) => void | Promise<void>;
}

const defaultValues: EntradaFormValues = {
  productoId: "",
  lote: "",
  codigoBarras: "",
  cantidad: undefined as unknown as number,
  fechaIngreso: new Date().toISOString().slice(0, 10),
  fechaCaducidad: "",
  sucursalId: "",
  ubicacionAlmacen: "",
  motivo: "",
  destinoOrigen: "",
  notas: "",
};

export function EntradaForm({
  open,
  onOpenChange,
  productos,
  lotes,
  entrada,
  valoresIniciales,
  onSubmit,
}: EntradaFormProps) {
  const [loading, setLoading] = React.useState(false);
  const imprimirEtiqueta = useImprimirEtiqueta();
  const esNativo = useNativePlatform();
  const { escanear, escaneando } = useBarcodeScanner();
  const isEdit = !!entrada;

  const form = useForm<EntradaFormValues>({
    resolver: zodResolver(entradaSchema) as Resolver<EntradaFormValues>,
    defaultValues,
  });

  const { usuario, sucursalesDisponibles } = useSesion();
  // Un administrador (o almacenista) solo registra entradas en su propia
  // sucursal: el campo queda fijo, sin poder elegir otra. Solo el
  // supervisor sigue viendo el selector completo.
  const sucursalBloqueada = usuario.rol === "supervisor" ? null : (sucursalesDisponibles[0] ?? null);

  React.useEffect(() => {
    if (!open) return;
    const base = entrada ?? { ...defaultValues, ...valoresIniciales };
    form.reset(sucursalBloqueada ? { ...base, sucursalId: sucursalBloqueada.id } : base);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, entrada, valoresIniciales, form, sucursalBloqueada?.id]);

  const sucursales = useSucursales();
  const productoId = form.watch("productoId");
  const productoSeleccionado = productos.find((p) => p.id === productoId);
  const lote = form.watch("lote");
  const sucursalIdValue = form.watch("sucursalId");
  const fechaCaducidad = form.watch("fechaCaducidad");

  // Mismo producto + mismo código de lote + misma sucursal = el mismo lote
  // físico, que ya tiene su caducidad definida (ver crearEntrada en
  // entradas-client.tsx: si no coincide, el guardado se bloquea con un
  // error). Se detecta aquí para que ni se pueda escribir una distinta.
  const loteExistente = React.useMemo(() => {
    if (!productoId || !lote.trim() || !sucursalIdValue) return null;
    const match = lotes.find(
      (l) =>
        l.productoId === productoId &&
        l.sucursalId === sucursalIdValue &&
        l.lote.trim().toLowerCase() === lote.trim().toLowerCase()
    );
    if (!match) return null;
    // Si es la propia entrada que se está editando, no cuenta como "otro lote".
    if (isEdit && entrada?.loteId === match.id) return null;
    return match;
  }, [productoId, lote, sucursalIdValue, lotes, isEdit, entrada]);

  React.useEffect(() => {
    if (!loteExistente) return;
    form.setValue("fechaCaducidad", loteExistente.fechaCaducidad, { shouldValidate: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loteExistente?.id, loteExistente?.fechaCaducidad]);

  function handleImprimir(codigoBarras: string) {
    imprimirEtiqueta({
      titulo: productoSeleccionado?.nombre ?? "",
      lote: lote || "—",
      fechaCaducidad: fechaCaducidad
        ? format(parseISO(fechaCaducidad), "d MMM yyyy", { locale: es })
        : undefined,
      codigoBarras,
    });
  }

  async function handleSubmit(values: EntradaFormValues) {
    setLoading(true);
    await onSubmit(values);
    setLoading(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Editar entrada" : "Registrar entrada"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Ajusta los datos de este lote. El nombre del producto se edita desde Productos; aquí puedes reasignar a cuál producto pertenece."
              : "Registra un nuevo lote de un producto del catálogo con su fecha de caducidad."}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="productoId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Producto</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Selecciona un producto del catálogo" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {productos.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.nombre}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="lote"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Lote</FormLabel>
                    <FormControl>
                      <Input placeholder="Ej. GLF-2401" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="cantidad"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Cantidad
                      {productoSeleccionado &&
                        ` (${UNIDAD_MEDIDA_LABELS[productoSeleccionado.unidadMedida]})`}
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
            </div>

            {loteExistente && (
              <p className="rounded-md border border-dashed bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                Ya existe este lote en esta sucursal (existencia actual: {loteExistente.cantidad}). Se
                sumará la cantidad al lote existente; la caducidad no se puede cambiar aquí.
              </p>
            )}

            <FormField
              control={form.control}
              name="codigoBarras"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Código de barras del lote</FormLabel>
                  <div className="flex gap-2">
                    <FormControl>
                      <Input
                        placeholder="Escanea el del producto o genera uno"
                        {...field}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") e.preventDefault();
                        }}
                      />
                    </FormControl>
                    {esNativo && (
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={async () => {
                          const codigo = await escanear();
                          if (codigo) field.onChange(codigo);
                        }}
                        disabled={escaneando}
                        aria-label="Escanear con cámara"
                      >
                        <Camera className="size-4" />
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => field.onChange(generarCodigoBarras())}
                    >
                      <BarcodeIcon /> Generar
                    </Button>
                  </div>
                  {field.value && (
                    <div className="flex flex-col items-center gap-2 rounded-md border bg-white p-2">
                      <Barcode value={field.value} height={44} />
                      {!esNativo && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleImprimir(field.value!)}
                        >
                          <Printer className="size-3.5" /> Imprimir etiqueta
                        </Button>
                      )}
                    </div>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="fechaIngreso"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Fecha de ingreso</FormLabel>
                    <DatePickerField value={field.value} onChange={field.onChange} />
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="fechaCaducidad"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Fecha de caducidad</FormLabel>
                    {loteExistente ? (
                      <div className="flex h-9 items-center rounded-md border bg-muted/40 px-3 text-sm text-muted-foreground">
                        {format(parseISO(loteExistente.fechaCaducidad), "d 'de' MMMM, yyyy", {
                          locale: es,
                        })}
                      </div>
                    ) : (
                      <DatePickerField value={field.value} onChange={field.onChange} />
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="sucursalId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Sucursal</FormLabel>
                    {sucursalBloqueada ? (
                      <div className="flex h-9 items-center gap-2 rounded-md border bg-muted/40 px-3 text-sm text-muted-foreground">
                        <Building2 className="size-4" />
                        {sucursalBloqueada.nombre}
                      </div>
                    ) : (
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Selecciona" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {sucursales.map((s) => (
                            <SelectItem key={s.id} value={s.id}>
                              {s.nombre}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="ubicacionAlmacen"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Ubicación en almacén</FormLabel>
                    <FormControl>
                      <Input placeholder="Ej. Rack A-1" {...field} />
                    </FormControl>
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
                      {MOTIVOS_ENTRADA.map((m) => (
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
              name="destinoOrigen"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Proveedor / origen</FormLabel>
                  <FormControl>
                    <Input placeholder="Ej. Agroquímicos del Pacífico" {...field} />
                  </FormControl>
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
                {isEdit ? "Guardar cambios" : "Registrar entrada"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
