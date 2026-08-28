"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type Resolver } from "react-hook-form";
import { z } from "zod";
import { Loader2 } from "lucide-react";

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
import { CATEGORIAS_PRODUCTO, UNIDADES_MEDIDA, UNIDAD_MEDIDA_LABELS } from "@/lib/constants";
import type { Producto } from "@/lib/types";

const productoSchema = z.object({
  nombre: z.string().min(2, "Ingresa el nombre del producto"),
  categoria: z.string().min(1, "Selecciona una categoría"),
  ingredienteActivo: z.string().optional(),
  fabricante: z.string().optional(),
  claveSai: z.string().optional(),
  clase: z.string().optional(),
  unidadMedida: z.enum(UNIDADES_MEDIDA),
  cantidadMinima: z.coerce.number().min(0).optional(),
  registroSanitario: z.string().optional(),
  notas: z.string().optional(),
});

export type ProductoFormValues = z.infer<typeof productoSchema>;

interface ProductFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  producto?: Producto | null;
  onSubmit: (values: ProductoFormValues) => void | Promise<void>;
}

function toDefaultValues(producto?: Producto | null): ProductoFormValues {
  if (!producto) {
    return {
      nombre: "",
      categoria: "",
      ingredienteActivo: "",
      fabricante: "",
      claveSai: "",
      clase: "",
      unidadMedida: "litro",
      cantidadMinima: undefined,
      registroSanitario: "",
      notas: "",
    };
  }
  return {
    nombre: producto.nombre,
    categoria: producto.categoria,
    ingredienteActivo: producto.ingredienteActivo ?? "",
    fabricante: producto.fabricante ?? "",
    claveSai: producto.claveSai ?? "",
    clase: producto.clase ?? "",
    unidadMedida: producto.unidadMedida,
    cantidadMinima: producto.cantidadMinima,
    registroSanitario: producto.registroSanitario ?? "",
    notas: producto.notas ?? "",
  };
}

export function ProductForm({ open, onOpenChange, producto, onSubmit }: ProductFormProps) {
  const [loading, setLoading] = React.useState(false);
  const isEdit = !!producto;

  const form = useForm<ProductoFormValues>({
    resolver: zodResolver(productoSchema) as Resolver<ProductoFormValues>,
    values: toDefaultValues(producto),
  });

  async function handleSubmit(values: ProductoFormValues) {
    setLoading(true);
    await onSubmit(values);
    setLoading(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Editar producto" : "Nuevo producto"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Actualiza la ficha técnica de este producto del catálogo."
              : "Registra un nuevo producto agroquímico en el catálogo. El lote y la caducidad se registran después, en Entradas."}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="nombre"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nombre del producto</FormLabel>
                  <FormControl>
                    <Input placeholder="Ej. Glifosato 480 SL" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="categoria"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Categoría</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Selecciona" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {CATEGORIAS_PRODUCTO.map((c) => (
                          <SelectItem key={c} value={c}>
                            {c}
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
                name="ingredienteActivo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Ingrediente activo</FormLabel>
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
              name="fabricante"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Fabricante</FormLabel>
                  <FormControl>
                    <Input placeholder="Opcional" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="claveSai"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Clave SAI</FormLabel>
                    <FormControl>
                      <Input placeholder="Ej. SAI-0001" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="clase"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Clase</FormLabel>
                    <FormControl>
                      <Input placeholder="Ej. AGROQ-HERB" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="unidadMedida"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Unidad de medida</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {UNIDADES_MEDIDA.map((u) => (
                          <SelectItem key={u} value={u}>
                            {UNIDAD_MEDIDA_LABELS[u]}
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
                name="cantidadMinima"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cantidad mínima</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={0}
                        step="any"
                        placeholder="Opcional"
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
              name="registroSanitario"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Registro sanitario</FormLabel>
                  <FormControl>
                    <Input placeholder="Opcional" {...field} />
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
                    <Textarea placeholder="Opcional" rows={3} {...field} />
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
                {isEdit ? "Guardar cambios" : "Registrar producto"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
