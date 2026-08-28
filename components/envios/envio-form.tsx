"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useFieldArray, useForm, type Resolver } from "react-hook-form";
import { z } from "zod";
import { Building2, Loader2, PackageX, Plus, Send, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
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
import { AlertDot } from "@/components/shared/alert-badge";
import { ALERTA_META } from "@/lib/alertas";
import { DIA_SEMANA_LABELS, FRECUENCIA_LABELS } from "@/lib/constants";
import { useSucursales } from "@/components/layout/sucursales-provider";
import { useSesion } from "@/components/layout/session-provider";
import type { ColorAlerta, ConfiguracionEnvio, DiaSemana, FrecuenciaEnvio } from "@/lib/types";

const COLORES: ColorAlerta[] = ["rojo", "amarillo", "verde", "azul"];
const FRECUENCIAS: FrecuenciaEnvio[] = ["diario", "semanal", "quincenal", "mensual"];
const DIAS_SEMANA: DiaSemana[] = [0, 1, 2, 3, 4, 5, 6];

const envioSchema = z
  .object({
    nombre: z.string().min(2, "Ingresa un nombre"),
    activo: z.boolean(),
    frecuencia: z.enum(["diario", "semanal", "quincenal", "mensual"]),
    diaSemana: z.coerce.number().min(0).max(6).optional(),
    diaMes: z.coerce.number().min(1, "Entre 1 y 31").max(31, "Entre 1 y 31").optional(),
    hora: z.string().min(1, "Selecciona una hora"),
    sucursalIds: z.array(z.string()),
    destinatarios: z
      .array(z.object({ email: z.string().min(1, "Ingresa un correo").email("Correo inválido") }))
      .min(1, "Agrega al menos un destinatario"),
    incluirColores: z.array(z.enum(["rojo", "amarillo", "verde", "azul"])),
    incluirStockBajo: z.boolean(),
  })
  .superRefine((data, ctx) => {
    if ((data.frecuencia === "semanal" || data.frecuencia === "quincenal") && data.diaSemana === undefined) {
      ctx.addIssue({ code: "custom", message: "Selecciona un día de la semana", path: ["diaSemana"] });
    }
    if (data.frecuencia === "mensual" && data.diaMes === undefined) {
      ctx.addIssue({ code: "custom", message: "Selecciona un día del mes", path: ["diaMes"] });
    }
    if (data.incluirColores.length === 0 && !data.incluirStockBajo) {
      ctx.addIssue({
        code: "custom",
        message: "Selecciona al menos una alerta de caducidad o stock bajo",
        path: ["incluirColores"],
      });
    }
  });

export type EnvioFormValues = z.infer<typeof envioSchema>;

interface EnvioFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  config?: ConfiguracionEnvio | null;
  onSubmit: (values: EnvioFormValues) => void | Promise<void>;
}

function toDefaultValues(config?: ConfiguracionEnvio | null): EnvioFormValues {
  if (!config) {
    return {
      nombre: "",
      activo: true,
      frecuencia: "semanal",
      diaSemana: 1,
      diaMes: undefined,
      hora: "08:00",
      sucursalIds: [],
      destinatarios: [{ email: "" }],
      incluirColores: ["rojo", "amarillo"],
      incluirStockBajo: false,
    };
  }
  return {
    nombre: config.nombre,
    activo: config.activo,
    frecuencia: config.frecuencia,
    diaSemana: config.diaSemana,
    diaMes: config.diaMes,
    hora: config.hora,
    sucursalIds: config.sucursalIds,
    destinatarios: config.destinatarios.map((email) => ({ email })),
    incluirColores: config.incluirColores,
    incluirStockBajo: config.incluirStockBajo,
  };
}

export function EnvioForm({ open, onOpenChange, config, onSubmit }: EnvioFormProps) {
  const sucursales = useSucursales();
  const { usuario, sucursalesDisponibles } = useSesion();
  const esSupervisor = usuario.rol === "supervisor";
  // Admin/almacenista solo tienen una sucursal asignada: el envío queda
  // fijo a esa (no pueden elegir ni ver otras), igual que en Reportes.
  const miSucursal = sucursalesDisponibles[0] ?? null;
  const [loading, setLoading] = React.useState(false);
  const [enviandoPrueba, setEnviandoPrueba] = React.useState(false);
  const isEdit = !!config;

  const form = useForm<EnvioFormValues>({
    resolver: zodResolver(envioSchema) as Resolver<EnvioFormValues>,
    values: toDefaultValues(config),
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "destinatarios",
  });

  const frecuencia = form.watch("frecuencia");
  const sucursalIds = form.watch("sucursalIds");
  const incluirColores = form.watch("incluirColores");
  const incluirStockBajo = form.watch("incluirStockBajo");

  React.useEffect(() => {
    if (!open || esSupervisor) return;
    form.setValue("sucursalIds", miSucursal ? [miSucursal.id] : [], { shouldValidate: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, esSupervisor, miSucursal?.id]);

  async function handleSubmit(values: EnvioFormValues) {
    setLoading(true);
    await onSubmit(values);
    setLoading(false);
  }

  async function handleEnviarPrueba() {
    const valido = await form.trigger(["nombre", "destinatarios", "frecuencia", "hora"]);
    if (!valido) return;

    const values = form.getValues();
    setEnviandoPrueba(true);
    try {
      const res = await fetch("/api/envios/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: values.nombre,
          destinatarios: values.destinatarios.map((d) => d.email),
          frecuencia: values.frecuencia,
          diaSemana: values.diaSemana,
          diaMes: values.diaMes,
          hora: values.hora,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("No se pudo enviar el correo de prueba", { description: data.error });
        return;
      }
      toast.success("Correo de prueba enviado", {
        description: values.destinatarios.map((d) => d.email).join(", "),
      });
    } catch {
      toast.error("No se pudo enviar el correo de prueba");
    } finally {
      setEnviandoPrueba(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Editar envío automático" : "Nuevo envío automático"}</DialogTitle>
          <DialogDescription>
            Configura cuándo se enviará el reporte Excel de productos por correo.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="nombre"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nombre</FormLabel>
                  <FormControl>
                    <Input placeholder="Ej. Reporte semanal — Todas las sucursales" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="frecuencia"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Frecuencia</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {FRECUENCIAS.map((f) => (
                          <SelectItem key={f} value={f}>
                            {FRECUENCIA_LABELS[f]}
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
                name="hora"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Hora</FormLabel>
                    <FormControl>
                      <Input type="time" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {(frecuencia === "semanal" || frecuencia === "quincenal") && (
              <FormField
                control={form.control}
                name="diaSemana"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Día de la semana</FormLabel>
                    <Select
                      onValueChange={(v) => field.onChange(Number(v))}
                      value={field.value?.toString()}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Selecciona un día" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {DIAS_SEMANA.map((d) => (
                          <SelectItem key={d} value={d.toString()}>
                            {DIA_SEMANA_LABELS[d]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {frecuencia === "mensual" && (
              <FormField
                control={form.control}
                name="diaMes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Día del mes</FormLabel>
                    <FormControl>
                      <Input type="number" min={1} max={31} {...field} value={field.value ?? ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="sucursalIds"
              render={() => (
                <FormItem>
                  <FormLabel>Sucursales</FormLabel>
                  {esSupervisor ? (
                    <>
                      <p className="text-xs text-muted-foreground">
                        Si no seleccionas ninguna, se incluirán todas las sucursales.
                      </p>
                      <div className="grid grid-cols-2 gap-2 rounded-md border p-3">
                        {sucursales.map((s) => {
                          const checked = sucursalIds.includes(s.id);
                          return (
                            <label key={s.id} className="flex items-center gap-2 text-sm">
                              <Checkbox
                                checked={checked}
                                onCheckedChange={(v) => {
                                  const next = v
                                    ? [...sucursalIds, s.id]
                                    : sucursalIds.filter((id) => id !== s.id);
                                  form.setValue("sucursalIds", next, { shouldValidate: true });
                                }}
                              />
                              {s.nombre}
                            </label>
                          );
                        })}
                      </div>
                    </>
                  ) : (
                    <div className="flex h-9 items-center gap-2 rounded-md border bg-muted/40 px-3 text-sm text-muted-foreground">
                      <Building2 className="size-4" />
                      {miSucursal?.nombre ?? "Sin sucursal asignada"}
                    </div>
                  )}
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="incluirColores"
              render={() => (
                <FormItem>
                  <FormLabel>Alertas a incluir en el reporte</FormLabel>
                  <div className="flex flex-wrap gap-3 rounded-md border p-3">
                    {COLORES.map((c) => {
                      const checked = incluirColores.includes(c);
                      return (
                        <label key={c} className="flex items-center gap-1.5 text-sm">
                          <Checkbox
                            checked={checked}
                            onCheckedChange={(v) => {
                              const next = v
                                ? [...incluirColores, c]
                                : incluirColores.filter((color) => color !== c);
                              form.setValue("incluirColores", next, { shouldValidate: true });
                            }}
                          />
                          <AlertDot color={c} />
                          {ALERTA_META[c].label}
                        </label>
                      );
                    })}
                    <label className="flex items-center gap-1.5 border-l pl-3 text-sm">
                      <Checkbox
                        checked={incluirStockBajo}
                        onCheckedChange={(v) =>
                          form.setValue("incluirStockBajo", !!v, { shouldValidate: true })
                        }
                      />
                      <PackageX className="size-3.5 text-muted-foreground" />
                      Stock bajo
                    </label>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Stock bajo agrega una hoja aparte con los productos cuya existencia está por debajo de
                    su cantidad mínima.
                  </p>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div>
              <FormLabel>Destinatarios</FormLabel>
              <div className="mt-2 space-y-2">
                {fields.map((field, index) => (
                  <div key={field.id} className="flex items-center gap-2">
                    <FormField
                      control={form.control}
                      name={`destinatarios.${index}.email`}
                      render={({ field }) => (
                        <FormItem className="flex-1">
                          <FormControl>
                            <Input placeholder="correo@empresa.com" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={fields.length === 1}
                      onClick={() => remove(index)}
                    >
                      <X className="size-4" />
                    </Button>
                  </div>
                ))}
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={() => append({ email: "" })}
              >
                <Plus /> Agregar destinatario
              </Button>
            </div>

            <FormField
              control={form.control}
              name="activo"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-md border px-3 py-2">
                  <FormLabel>Envío activo</FormLabel>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                </FormItem>
              )}
            />

            <DialogFooter className="sm:justify-between">
              <Button
                type="button"
                variant="outline"
                onClick={handleEnviarPrueba}
                disabled={enviandoPrueba || loading}
              >
                {enviandoPrueba ? <Loader2 className="animate-spin" /> : <Send />}
                Enviar prueba
              </Button>
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={loading}>
                  {loading && <Loader2 className="animate-spin" />}
                  {isEdit ? "Guardar cambios" : "Crear envío"}
                </Button>
              </div>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
