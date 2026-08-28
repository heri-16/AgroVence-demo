"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import type { Sucursal } from "@/lib/types";

const sucursalSchema = z.object({
  nombre: z.string().min(2, "Ingresa el nombre de la sucursal"),
  direccion: z.string().optional(),
  ciudad: z.string().optional(),
  estado: z.string().optional(),
  telefono: z.string().optional(),
  encargado: z.string().optional(),
  activa: z.boolean(),
});

export type SucursalFormValues = z.infer<typeof sucursalSchema>;

interface SucursalFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sucursal?: Sucursal | null;
  onSubmit: (values: SucursalFormValues) => void | Promise<void>;
}

function toDefaultValues(sucursal?: Sucursal | null): SucursalFormValues {
  if (!sucursal) {
    return { nombre: "", direccion: "", ciudad: "", estado: "", telefono: "", encargado: "", activa: true };
  }
  return {
    nombre: sucursal.nombre,
    direccion: sucursal.direccion ?? "",
    ciudad: sucursal.ciudad ?? "",
    estado: sucursal.estado ?? "",
    telefono: sucursal.telefono ?? "",
    encargado: sucursal.encargado ?? "",
    activa: sucursal.activa,
  };
}

export function SucursalForm({ open, onOpenChange, sucursal, onSubmit }: SucursalFormProps) {
  const [loading, setLoading] = React.useState(false);
  const isEdit = !!sucursal;

  const form = useForm<SucursalFormValues>({
    resolver: zodResolver(sucursalSchema),
    values: toDefaultValues(sucursal),
  });

  async function handleSubmit(values: SucursalFormValues) {
    setLoading(true);
    await onSubmit(values);
    setLoading(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Editar sucursal" : "Nueva sucursal"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Actualiza los datos de esta sucursal."
              : "Registra una nueva sucursal para tu operación multisucursal."}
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
                    <Input placeholder="Ej. Sucursal Culiacán" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="direccion"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Dirección (opcional)</FormLabel>
                  <FormControl>
                    <Input placeholder="Calle y número" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="ciudad"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Ciudad (opcional)</FormLabel>
                    <FormControl>
                      <Input placeholder="Opcional" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="estado"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Estado (opcional)</FormLabel>
                    <FormControl>
                      <Input placeholder="Opcional" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="telefono"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Teléfono</FormLabel>
                    <FormControl>
                      <Input placeholder="Opcional" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="encargado"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Encargado</FormLabel>
                    <FormControl>
                      <Input placeholder="Opcional" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="activa"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-md border px-3 py-2">
                  <div className="space-y-0.5">
                    <FormLabel>Sucursal activa</FormLabel>
                    <p className="text-xs text-muted-foreground">
                      Las sucursales inactivas no aparecen para nuevos registros.
                    </p>
                  </div>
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
                {isEdit ? "Guardar cambios" : "Crear sucursal"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
