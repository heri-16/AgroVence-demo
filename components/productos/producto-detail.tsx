"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { ArrowLeft, PackageOpen, Pencil, Printer, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import { AlertBadge } from "@/components/shared/alert-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ProductForm, type ProductoFormValues } from "@/components/productos/product-form";
import { useImprimirEtiqueta, usePuedeImprimir } from "@/components/shared/print-label-provider";
import { useSucursalNombre } from "@/components/layout/sucursales-provider";
import { useSesion } from "@/components/layout/session-provider";
import { createClient } from "@/lib/supabase/client";
import { formatDiasLabel } from "@/lib/alertas";
import { tienePermiso } from "@/lib/permisos";
import { UNIDAD_MEDIDA_LABELS } from "@/lib/constants";
import type { ProductoConAlerta } from "@/lib/selectors";
import type { Producto } from "@/lib/types";

interface ProductoDetailProps {
  producto: Producto;
  lotes: ProductoConAlerta[];
}

function Campo({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium">{value || "—"}</dd>
    </div>
  );
}

function LoteRow({ l, onImprimir }: { l: ProductoConAlerta; onImprimir?: () => void }) {
  const sucursalNombre = useSucursalNombre(l.sucursalId);
  return (
    <TableRow>
      <TableCell className="font-medium">{l.lote}</TableCell>
      <TableCell className="text-muted-foreground">{sucursalNombre}</TableCell>
      <TableCell>
        {l.cantidad} {UNIDAD_MEDIDA_LABELS[l.unidadMedida]}
      </TableCell>
      <TableCell>
        <div>{format(parseISO(l.fechaCaducidad), "d MMM yyyy", { locale: es })}</div>
        <div className="text-xs text-muted-foreground">{formatDiasLabel(l.dias)}</div>
      </TableCell>
      <TableCell>
        <AlertBadge color={l.color} />
      </TableCell>
      {onImprimir && (
        <TableCell>
          <Button variant="ghost" size="icon-sm" title="Imprimir etiqueta" onClick={onImprimir}>
            <Printer className="size-4" />
          </Button>
        </TableCell>
      )}
    </TableRow>
  );
}

export function ProductoDetail({ producto: productoInicial, lotes }: ProductoDetailProps) {
  const router = useRouter();
  const { usuario } = useSesion();
  const puedeGestionar = tienePermiso(usuario, "gestionar_productos");
  const [producto, setProducto] = React.useState(productoInicial);
  const [editOpen, setEditOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const imprimirEtiqueta = useImprimirEtiqueta();
  const puedeImprimir = usePuedeImprimir();

  const existenciaTotal = lotes.reduce((sum, l) => sum + l.cantidad, 0);

  function handleImprimir(lote: ProductoConAlerta) {
    imprimirEtiqueta({
      titulo: producto.nombre,
      lote: lote.lote,
      fechaCaducidad: format(parseISO(lote.fechaCaducidad), "d MMM yyyy", { locale: es }),
      codigoBarras: lote.codigoBarras ?? lote.lote,
    });
  }

  async function handleSubmit(values: ProductoFormValues) {
    const supabase = createClient();
    const { error } = await supabase
      .from("productos")
      .update({
        nombre: values.nombre,
        categoria: values.categoria,
        ingrediente_activo: values.ingredienteActivo || null,
        fabricante: values.fabricante || null,
        clave_sai: values.claveSai || null,
        clase: values.clase || null,
        unidad_medida: values.unidadMedida,
        cantidad_minima: values.cantidadMinima ?? null,
        registro_sanitario: values.registroSanitario || null,
        notas: values.notas || null,
      })
      .eq("id", producto.id);

    if (error) {
      toast.error("No se pudo actualizar el producto", { description: error.message });
      return;
    }

    setProducto((prev) => ({ ...prev, ...values, updatedAt: new Date().toISOString() }));
    toast.success("Producto actualizado", { description: values.nombre });
    setEditOpen(false);
    router.refresh();
  }

  async function handleDelete() {
    const supabase = createClient();
    const { error } = await supabase.from("productos").delete().eq("id", producto.id);
    if (error) {
      const mensaje =
        error.code === "23503"
          ? "Tiene lotes registrados en Entradas; no se puede eliminar."
          : error.message;
      toast.error("No se pudo eliminar el producto", { description: mensaje });
      setDeleteOpen(false);
      return;
    }
    toast.success("Producto eliminado", { description: producto.nombre });
    setDeleteOpen(false);
    router.push("/productos");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" asChild className="-ml-2">
          <Link href="/productos">
            <ArrowLeft /> Volver al catálogo
          </Link>
        </Button>
        {puedeGestionar && (
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => setEditOpen(true)}>
              <Pencil /> Editar
            </Button>
            <Button variant="destructive" onClick={() => setDeleteOpen(true)}>
              <Trash2 /> Eliminar
            </Button>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{producto.nombre}</h1>
          <p className="text-sm text-muted-foreground">{producto.categoria}</p>
        </div>
        <div className="text-sm text-muted-foreground">
          Existencia total: {existenciaTotal} {UNIDAD_MEDIDA_LABELS[producto.unidadMedida]} ·{" "}
          {lotes.length} lote{lotes.length === 1 ? "" : "s"}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Ficha técnica</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <Campo label="Categoría" value={producto.categoria} />
              <Campo label="Ingrediente activo" value={producto.ingredienteActivo} />
              <Campo label="Fabricante" value={producto.fabricante} />
              <Campo label="Clave SAI" value={producto.claveSai} />
              <Campo label="Clase" value={producto.clase} />
              <Campo label="Unidad de medida" value={UNIDAD_MEDIDA_LABELS[producto.unidadMedida]} />
              <Campo
                label="Cantidad mínima"
                value={
                  producto.cantidadMinima != null
                    ? `${producto.cantidadMinima} ${UNIDAD_MEDIDA_LABELS[producto.unidadMedida]}`
                    : undefined
                }
              />
              <Campo label="Registro sanitario" value={producto.registroSanitario} />
            </dl>
            {producto.notas && (
              <>
                <Separator className="my-4" />
                <Campo label="Notas" value={producto.notas} />
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Resumen</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Existencia total</span>
              <span className="font-medium">
                {existenciaTotal} {UNIDAD_MEDIDA_LABELS[producto.unidadMedida]}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Lotes activos</span>
              <span className="font-medium">{lotes.length}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Lotes en inventario</CardTitle>
        </CardHeader>
        <CardContent className="px-0">
          {lotes.length === 0 ? (
            <div className="px-6">
              <EmptyState
                icon={PackageOpen}
                title="Sin lotes registrados"
                description="Registra una entrada para este producto para comenzar a controlar su caducidad."
                action={
                  <Button size="sm" asChild>
                    <Link href="/entradas">Ir a Entradas</Link>
                  </Button>
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Lote</TableHead>
                    <TableHead>Sucursal</TableHead>
                    <TableHead>Cantidad</TableHead>
                    <TableHead>Caducidad</TableHead>
                    <TableHead>Alerta</TableHead>
                    {puedeImprimir && <TableHead className="w-10" />}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lotes.map((l) => (
                    <LoteRow
                      key={l.id}
                      l={l}
                      onImprimir={puedeImprimir ? () => handleImprimir(l) : undefined}
                    />
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <ProductForm open={editOpen} onOpenChange={setEditOpen} producto={producto} onSubmit={handleSubmit} />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="¿Eliminar este producto?"
        description={`Se eliminará "${producto.nombre}" del catálogo. Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
