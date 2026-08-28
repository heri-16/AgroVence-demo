"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type Resolver } from "react-hook-form";
import { z } from "zod";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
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
import type { ColorAlerta, ConfiguracionAlerta } from "@/lib/types";

const COLORES: ColorAlerta[] = ["rojo", "amarillo", "verde", "azul"];

const alertaSchema = z
  .object({
    nombre: z.string().min(2, "Ingresa un nombre"),
    color: z.enum(["rojo", "amarillo", "verde", "azul"]),
    diasMin: z.coerce.number().int("Debe ser un número entero"),
    sinLimiteMax: z.boolean(),
    diasMax: z.coerce.number().int().optional(),
    descripcion: z.string().optional(),
    activa: z.boolean(),
  })
  .refine((data) => data.sinLimiteMax || (data.diasMax !== undefined && data.diasMax >= data.diasMin), {
    message: "Debe ser mayor o igual al día mínimo",
    path: ["diasMax"],
  });

export type AlertaConfigFormValues = z.infer<typeof alertaSchema>;

interface AlertaConfigFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  config?: ConfiguracionAlerta | null;
  onSubmit: (values: AlertaConfigFormValues) => void | Promise<void>;
}

function toDefaultValues(config?: ConfiguracionAlerta | null): AlertaConfigFormValues {
  if (!config) {
    return {
      nombre: "",
      color: "verde",
      diasMin: 0,
      sinLimiteMax: false,
      diasMax: 30,
      descripcion: "",
      activa: true,
    };
  }
  return {
    nombre: config.nombre,
    color: config.color,
    diasMin: config.diasMin,
    sinLimiteMax: config.diasMax === null,
    diasMax: config.diasMax ?? undefined,
    descripcion: config.descripcion ?? "",
    activa: config.activa,
  };
}

export function AlertaConfigForm({ open, onOpenChange, config, onSubmit }: AlertaConfigFormProps) {
  const [loading, setLoading] = React.useState(false);
  const isEdit = !!config;

  const form = useForm<AlertaConfigFormValues>({
    resolver: zodResolver(alertaSchema) as Resolver<AlertaConfigFormValues>,
    values: toDefaultValues(config),
  });

  const sinLimiteMax = form.watch("sinLimiteMax");

  async function handleSubmit(values: AlertaConfigFormValues) {
    setLoading(true);
    await onSubmit(values);
    setLoading(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Editar rango de alerta" : "Nuevo rango de alerta"}</DialogTitle>
          <DialogDescription>
            Define en cuántos días restantes para caducar se activa este color.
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
                    <Input placeholder="Ej. Rojo — Urgente" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="color"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Color</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {COLORES.map((c) => (
                        <SelectItem key={c} value={c}>
                          <span className="flex items-center gap-2">
                            <AlertDot color={c} />
                            {ALERTA_META[c].label}
                          </span>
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
                name="diasMin"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Días mínimo</FormLabel>
                    <FormControl>
                      <Input type="number" step="1" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="diasMax"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Días máximo</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="1"
                        disabled={sinLimiteMax}
                        {...field}
                        value={field.value ?? ""}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="sinLimiteMax"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-md border px-3 py-2">
                  <div className="space-y-0.5">
                    <FormLabel>Sin límite superior</FormLabel>
                    <p className="text-xs text-muted-foreground">
                      Aplica a partir del día mínimo, sin tope.
                    </p>
                  </div>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="descripcion"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descripción</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Opcional" rows={2} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="activa"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-md border px-3 py-2">
                  <FormLabel>Regla activa</FormLabel>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={loading}>
                {loading && <Loader2 className="animate-spin" />}
                {isEdit ? "Guardar cambios" : "Crear rango"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
