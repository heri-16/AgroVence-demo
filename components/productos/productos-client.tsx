"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, FileSpreadsheet, Package, PackageX, Plus, TrendingDown } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { StatCard } from "@/components/shared/stat-card";
import { BulkActionBar } from "@/components/shared/bulk-action-bar";
import { Button } from "@/components/ui/button";
import { ProductFilters } from "@/components/productos/product-filters";
import { ProductTable } from "@/components/productos/product-table";
import { ProductForm, type ProductoFormValues } from "@/components/productos/product-form";
import { ImportExcelDialog, type FilaImportada } from "@/components/shared/import-excel-dialog";
import { useSesion } from "@/components/layout/session-provider";
import { createClient } from "@/lib/supabase/client";
import { filtrarCatalogo, getProductosConResumen } from "@/lib/selectors";
import type { ProductoConAlerta, ProductoConResumen } from "@/lib/selectors";
import { UNIDADES_MEDIDA, UNIDAD_MEDIDA_LABELS } from "@/lib/constants";
import { tienePermiso } from "@/lib/permisos";
import type { Database } from "@/lib/supabase/database.types";
import type { FiltrosProducto, Producto } from "@/lib/types";

type ProductoInsert = Database["public"]["Tables"]["productos"]["Insert"];

const PLANTILLA_HEADERS = [
  "Nombre",
  "Categoría",
  "Ingrediente activo",
  "Fabricante",
  "Clave SAI",
  "Clase",
  "Unidad de medida",
  "Cantidad mínima",
  "Registro sanitario",
  "Notas",
];

function aProductoInsert(values: ProductoFormValues): ProductoInsert {
  return {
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
  };
}

function parseFilaProducto(fila: Record<string, string>, numeroFila: number): FilaImportada<ProductoInsert> {
  const nombre = fila["Nombre"]?.trim();
  if (!nombre) return { fila: numeroFila, error: "Falta el nombre del producto" };

  const categoria = fila["Categoría"]?.trim() || fila["Categoria"]?.trim();
  if (!categoria) return { fila: numeroFila, error: "Falta la categoría" };

  const unidadTexto = (fila["Unidad de medida"] ?? "").trim().toLowerCase();
  const unidadMedida = UNIDADES_MEDIDA.find(
    (u) => u === unidadTexto || UNIDAD_MEDIDA_LABELS[u].toLowerCase() === unidadTexto
  );
  if (!unidadMedida) {
    return {
      fila: numeroFila,
      error: `Unidad de medida inválida: "${fila["Unidad de medida"] ?? ""}" (usa litro, mililitro, kilogramo, gramo, pieza, saco o bidón)`,
    };
  }

  let cantidadMinima: number | null = null;
  const cantidadMinimaTexto = fila["Cantidad mínima"]?.trim();
  if (cantidadMinimaTexto) {
    const n = Number(cantidadMinimaTexto);
    if (Number.isNaN(n)) return { fila: numeroFila, error: "Cantidad mínima no es un número" };
    cantidadMinima = n;
  }

  return {
    fila: numeroFila,
    datos: {
      nombre,
      categoria,
      ingrediente_activo: fila["Ingrediente activo"]?.trim() || null,
      fabricante: fila["Fabricante"]?.trim() || null,
      clave_sai: fila["Clave SAI"]?.trim() || null,
      clase: fila["Clase"]?.trim() || null,
      unidad_medida: unidadMedida,
      cantidad_minima: cantidadMinima,
      registro_sanitario: fila["Registro sanitario"]?.trim() || null,
      notas: fila["Notas"]?.trim() || null,
    },
  };
}

interface ProductosClientProps {
  productosIniciales: Producto[];
  lotesConAlerta: ProductoConAlerta[];
}

export function ProductosClient({ productosIniciales, lotesConAlerta }: ProductosClientProps) {
  const router = useRouter();
  const { usuario } = useSesion();
  const puedeGestionar = tienePermiso(usuario, "gestionar_productos");
  const [items, setItems] = React.useState<Producto[]>(productosIniciales);
  const [filtros, setFiltros] = React.useState<FiltrosProducto>({});
  const [formOpen, setFormOpen] = React.useState(false);
  const [importOpen, setImportOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<ProductoConResumen | null>(null);
  const [deleting, setDeleting] = React.useState<ProductoConResumen | null>(null);
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set());
  const [bulkDeleteOpen, setBulkDeleteOpen] = React.useState(false);

  React.useEffect(() => {
    setItems(productosIniciales);
    setSelectedIds(new Set());
  }, [productosIniciales]);

  const resumen = React.useMemo(
    () => getProductosConResumen(items, lotesConAlerta),
    [items, lotesConAlerta]
  );
  const categorias = React.useMemo(
    () => Array.from(new Set(items.map((p) => p.categoria))).sort(),
    [items]
  );
  const filtrados = React.useMemo(() => filtrarCatalogo(resumen, filtros), [resumen, filtros]);

  const stats = React.useMemo(() => {
    const bajoMinimo = resumen.filter(
      (p) => p.cantidadMinima != null && p.existenciaTotal < p.cantidadMinima
    ).length;
    const porVencer = resumen.filter(
      (p) => p.colorProximo === "rojo" || p.colorProximo === "amarillo"
    ).length;
    const sinExistencia = resumen.filter((p) => p.existenciaTotal === 0).length;
    return { total: resumen.length, bajoMinimo, porVencer, sinExistencia };
  }, [resumen]);

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll(ids: string[]) {
    setSelectedIds((prev) => {
      const todosSeleccionados = ids.length > 0 && ids.every((id) => prev.has(id));
      return todosSeleccionados ? new Set() : new Set(ids);
    });
  }

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(p: ProductoConResumen) {
    setEditing(p);
    setFormOpen(true);
  }

  async function handleSubmit(values: ProductoFormValues) {
    const supabase = createClient();
    const datos = aProductoInsert(values);

    if (editing) {
      const { error } = await supabase.from("productos").update(datos).eq("id", editing.id);
      if (error) {
        toast.error("No se pudo actualizar el producto", { description: error.message });
        return;
      }
      toast.success("Producto actualizado", { description: values.nombre });
    } else {
      const { error } = await supabase.from("productos").insert(datos);
      if (error) {
        toast.error("No se pudo registrar el producto", { description: error.message });
        return;
      }
      toast.success("Producto registrado", { description: values.nombre });
    }
    setFormOpen(false);
    setEditing(null);
    router.refresh();
  }

  async function handleDelete() {
    if (!deleting) return;
    const supabase = createClient();
    const { error } = await supabase.from("productos").delete().eq("id", deleting.id);
    if (error) {
      const mensaje =
        error.code === "23503"
          ? "Tiene lotes registrados en Entradas; no se puede eliminar."
          : error.message;
      toast.error("No se pudo eliminar el producto", { description: mensaje });
      setDeleting(null);
      return;
    }
    toast.success("Producto eliminado", { description: deleting.nombre });
    setDeleting(null);
    router.refresh();
  }

  async function handleBulkDelete() {
    const supabase = createClient();
    const ids = Array.from(selectedIds);
    let exitosos = 0;
    let bloqueados = 0;

    for (const id of ids) {
      const { error } = await supabase.from("productos").delete().eq("id", id);
      if (error) {
        if (error.code === "23503") bloqueados++;
        continue;
      }
      exitosos++;
    }

    setBulkDeleteOpen(false);
    if (exitosos > 0) {
      toast.success(
        `${exitosos} producto${exitosos === 1 ? "" : "s"} eliminado${exitosos === 1 ? "" : "s"}`,
        bloqueados > 0
          ? { description: `${bloqueados} no se eliminaron por tener lotes registrados en Entradas.` }
          : undefined
      );
      router.refresh();
    } else if (bloqueados > 0) {
      toast.error("No se eliminó ningún producto", {
        description: `${bloqueados} tienen lotes registrados en Entradas.`,
      });
    }
  }

  async function handleImport(nuevos: ProductoInsert[]) {
    const supabase = createClient();
    const { error } = await supabase.from("productos").insert(nuevos);
    if (error) {
      toast.error("No se pudieron importar los productos", { description: error.message });
      return;
    }
    toast.success("Productos importados", {
      description: `${nuevos.length} producto${nuevos.length === 1 ? "" : "s"} agregado${nuevos.length === 1 ? "" : "s"} al catálogo`,
    });
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-emerald-600 text-primary-foreground shadow-sm">
            <Package className="size-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Catálogo de productos</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Consulta y administra las fichas técnicas de tus agroquímicos. El lote y la caducidad se
              registran en Entradas.
            </p>
          </div>
        </div>
        {puedeGestionar && (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setImportOpen(true)}>
              <FileSpreadsheet /> Importar Excel
            </Button>
            <Button
              onClick={openCreate}
              className="bg-gradient-to-r from-primary to-emerald-600 shadow-sm transition-transform duration-200 hover:scale-105 hover:shadow-md active:scale-95"
            >
              <Plus /> Nuevo producto
            </Button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard
          icon={Package}
          label="Productos"
          value={stats.total}
          tone="neutral"
          index={0}
          iconSize="lg"
          valueWeight="bold"
        />
        <StatCard
          icon={TrendingDown}
          label="Bajo mínimo"
          value={stats.bajoMinimo}
          sublabel="Necesitan reabasto"
          tone="amber"
          index={1}
          iconSize="lg"
          valueWeight="bold"
        />
        <StatCard
          icon={AlertTriangle}
          label="Por vencer"
          value={stats.porVencer}
          sublabel="Rojo o amarillo"
          tone="red"
          href="/inventario"
          index={2}
          iconSize="lg"
          valueWeight="bold"
        />
        <StatCard
          icon={PackageX}
          label="Sin existencia"
          value={stats.sinExistencia}
          tone="blue"
          index={3}
          iconSize="lg"
          valueWeight="bold"
        />
      </div>

      <ProductFilters filtros={filtros} onChange={setFiltros} categorias={categorias} />

      {puedeGestionar && (
        <BulkActionBar
          count={selectedIds.size}
          onEdit={() => {
            const producto = filtrados.find((p) => selectedIds.has(p.id));
            if (producto) openEdit(producto);
          }}
          onDelete={() => setBulkDeleteOpen(true)}
          onClear={() => setSelectedIds(new Set())}
        />
      )}

      <ProductTable
        productos={filtrados}
        onEdit={openEdit}
        onDelete={setDeleting}
        onCreate={openCreate}
        hayFiltrosActivos={Object.keys(filtros).length > 0}
        selectedIds={selectedIds}
        onToggleSelect={toggleSelect}
        onToggleAll={toggleAll}
        puedeGestionar={puedeGestionar}
      />

      <ProductForm
        open={formOpen}
        onOpenChange={setFormOpen}
        producto={editing}
        onSubmit={handleSubmit}
      />

      <ImportExcelDialog<ProductoInsert>
        open={importOpen}
        onOpenChange={setImportOpen}
        title="Importar productos desde Excel"
        description="Descarga la plantilla, complétala y súbela para agregar varios productos al catálogo a la vez."
        templateFileName="agrovence-plantilla-productos.xlsx"
        templateHeaders={PLANTILLA_HEADERS}
        parseRow={parseFilaProducto}
        onConfirm={handleImport}
      />

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="¿Eliminar este producto?"
        description={`Se eliminará "${deleting?.nombre}" del catálogo. Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        destructive
        onConfirm={handleDelete}
      />

      <ConfirmDialog
        open={bulkDeleteOpen}
        onOpenChange={setBulkDeleteOpen}
        title={`¿Eliminar ${selectedIds.size} producto${selectedIds.size === 1 ? "" : "s"}?`}
        description="Los que tengan lotes registrados en Entradas no se podrán eliminar. Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        destructive
        onConfirm={handleBulkDelete}
      />
    </div>
  );
}
