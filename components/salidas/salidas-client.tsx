"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowUpFromLine, CalendarDays, CalendarRange, FileSpreadsheet, Layers, Plus } from "lucide-react";
import { toast } from "sonner";
import { isThisWeek, isToday, parseISO } from "date-fns";
import { es } from "date-fns/locale";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatCard } from "@/components/shared/stat-card";
import { BulkActionBar } from "@/components/shared/bulk-action-bar";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { MovimientoFilters } from "@/components/movimientos/movimiento-filters";
import { MovimientoTable } from "@/components/movimientos/movimiento-table";
import {
  SalidaForm,
  type SalidaEditando,
  type SalidaFormValues,
} from "@/components/movimientos/salida-form";
import { ImportExcelDialog, type FilaImportada } from "@/components/shared/import-excel-dialog";
import { useSesion } from "@/components/layout/session-provider";
import { useSucursales } from "@/components/layout/sucursales-provider";
import { createClient } from "@/lib/supabase/client";
import { filtrarMovimientos, getSucursalNombre, siguienteFolio } from "@/lib/selectors";
import { normalizarFechaExcel } from "@/lib/excel";
import { tienePermiso } from "@/lib/permisos";
import type { FiltrosMovimiento, Lote, Movimiento, Producto } from "@/lib/types";

interface SalidaImportada {
  lote: Lote;
  cantidad: number;
  fecha: string;
  motivo?: string;
  notas?: string;
}

const PLANTILLA_HEADERS = [
  "Lote o código de barras",
  "Clave SAI",
  "Nombre del producto",
  "Clase",
  "Cantidad",
  "Fecha",
  "Motivo",
  "Notas",
];

function crearParseFilaSalida(lotes: Lote[], productos: Producto[]) {
  return function parseFilaSalida(
    fila: Record<string, string>,
    numeroFila: number
  ): FilaImportada<SalidaImportada> {
    const codigo = fila["Lote o código de barras"]?.trim();
    const claveSai = fila["Clave SAI"]?.trim();
    const nombreProducto = fila["Nombre del producto"]?.trim();

    let lote: Lote | undefined;

    if (codigo) {
      lote = lotes.find(
        (l) => l.lote.toLowerCase() === codigo.toLowerCase() || l.codigoBarras === codigo
      );
    }

    if (!lote && (claveSai || nombreProducto)) {
      const producto = productos.find(
        (p) =>
          (claveSai && p.claveSai?.toLowerCase() === claveSai.toLowerCase()) ||
          (nombreProducto && p.nombre.toLowerCase() === nombreProducto.toLowerCase())
      );
      if (producto) {
        lote = lotes
          .filter((l) => l.productoId === producto.id && l.cantidad > 0)
          .sort((a, b) => (a.fechaCaducidad < b.fechaCaducidad ? -1 : 1))[0];
      }
    }

    if (!lote) {
      return {
        fila: numeroFila,
        error: `No se encontró un lote disponible para "${codigo || claveSai || nombreProducto || ""}"`,
      };
    }

    const cantidad = Number(fila["Cantidad"]);
    if (!fila["Cantidad"] || Number.isNaN(cantidad) || cantidad <= 0) {
      return { fila: numeroFila, error: "Cantidad inválida" };
    }
    if (cantidad > lote.cantidad) {
      return { fila: numeroFila, error: `Existencia insuficiente (disponible: ${lote.cantidad})` };
    }

    const fecha = normalizarFechaExcel(fila["Fecha"]) ?? new Date().toISOString().slice(0, 10);

    return {
      fila: numeroFila,
      datos: {
        lote,
        cantidad,
        fecha,
        motivo: fila["Motivo"]?.trim() || undefined,
        notas: fila["Notas"]?.trim() || undefined,
      },
    };
  };
}

interface SalidasClientProps {
  lotes: Lote[];
  productos: Producto[];
  movimientosIniciales: Movimiento[];
}

export function SalidasClient({ lotes, productos, movimientosIniciales }: SalidasClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { usuario, sucursalActivaId, sucursalesDisponibles } = useSesion();
  const sucursales = useSucursales();
  const esSupervisor = usuario.rol === "supervisor";
  const puedeGestionar = tienePermiso(usuario, "crear_salidas");
  const [items, setItems] = React.useState<Movimiento[]>(movimientosIniciales);
  const [filtros, setFiltros] = React.useState<FiltrosMovimiento>({});
  const [formOpen, setFormOpen] = React.useState(false);
  const [importOpen, setImportOpen] = React.useState(false);
  const [importSucursalId, setImportSucursalId] = React.useState("");
  const [editing, setEditing] = React.useState<SalidaEditando | null>(null);
  const [duplicando, setDuplicando] = React.useState<Partial<SalidaFormValues> | null>(null);
  const [deleting, setDeleting] = React.useState<Movimiento | null>(null);
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set());
  const [bulkDeleteOpen, setBulkDeleteOpen] = React.useState(false);

  React.useEffect(() => {
    if (!importOpen) setImportSucursalId("");
  }, [importOpen]);

  React.useEffect(() => {
    setItems(movimientosIniciales);
    setSelectedIds(new Set());
  }, [movimientosIniciales]);

  // El switcher de sucursal del topbar solo acota lo que se muestra (folios y
  // el resto de la lógica siguen usando `items` completo). Admin/almacenista
  // ya vienen restringidos por RLS aunque este filtro fallara.
  const itemsDeLaSucursal = React.useMemo(
    () => (sucursalActivaId ? items.filter((m) => m.sucursalId === sucursalActivaId) : items),
    [items, sucursalActivaId]
  );

  const filtrados = React.useMemo(
    () => filtrarMovimientos(itemsDeLaSucursal, filtros),
    [itemsDeLaSucursal, filtros]
  );

  const stats = React.useMemo(() => {
    const hoy = itemsDeLaSucursal.filter((m) => isToday(parseISO(m.fecha))).length;
    const semana = itemsDeLaSucursal.filter((m) =>
      isThisWeek(parseISO(m.fecha), { locale: es, weekStartsOn: 1 })
    ).length;
    const unidades = itemsDeLaSucursal.reduce((sum, m) => sum + m.cantidad, 0);
    return { total: itemsDeLaSucursal.length, hoy, semana, unidades };
  }, [itemsDeLaSucursal]);

  async function crearSalida(
    lote: Lote,
    cantidad: number,
    fecha: string,
    motivo: string | undefined,
    notas: string | undefined,
    folio: string
  ) {
    const supabase = createClient();
    const { error: movError } = await supabase.from("movimientos").insert({
      tipo: "salida",
      producto_id: lote.productoId,
      lote_id: lote.id,
      cantidad,
      unidad_medida: lote.unidadMedida,
      sucursal_id: lote.sucursalId,
      usuario_id: usuario.id,
      motivo: motivo || null,
      folio,
      fecha: new Date(fecha).toISOString(),
      notas: notas || null,
    });
    if (movError) return { error: movError.message };

    const { error: loteError } = await supabase
      .from("lotes")
      .update({ cantidad: lote.cantidad - cantidad })
      .eq("id", lote.id);
    if (loteError) return { error: loteError.message };

    return { error: null };
  }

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

  function abrirCrear() {
    setEditing(null);
    setDuplicando(null);
    setFormOpen(true);
  }

  /** Prellena el formulario de creación con los datos de una salida existente (cantidad y fecha quedan en blanco/hoy). */
  function abrirDuplicar(m: Movimiento) {
    setEditing(null);
    setDuplicando({
      loteId: m.loteId,
      motivo: m.motivo ?? "",
      notas: m.notas ?? "",
    });
    setFormOpen(true);
  }

  const [autoEscanear, setAutoEscanear] = React.useState(false);

  React.useEffect(() => {
    if (searchParams.get("nuevo") === "1") {
      setAutoEscanear(searchParams.get("escanear") === "1");
      abrirCrear();
      router.replace("/salidas");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  function abrirEdicion(m: Movimiento) {
    setDuplicando(null);
    setEditing({
      movimientoId: m.id,
      loteId: m.loteId,
      cantidad: m.cantidad,
      fecha: m.fecha.slice(0, 10),
      motivo: m.motivo ?? "",
      notas: m.notas ?? "",
    });
    setFormOpen(true);
  }

  async function handleUpdateSalida(values: SalidaFormValues) {
    if (!editing) return;
    const nuevoLote = lotes.find((l) => l.id === values.loteId);
    if (!nuevoLote) return;

    const supabase = createClient();

    if (values.loteId === editing.loteId) {
      const nuevaCantidadLote = nuevoLote.cantidad + editing.cantidad - values.cantidad;
      if (nuevaCantidadLote < 0) {
        toast.error("No hay suficiente existencia para esa cantidad");
        return;
      }
      const { error: loteError } = await supabase
        .from("lotes")
        .update({ cantidad: nuevaCantidadLote })
        .eq("id", nuevoLote.id);
      if (loteError) {
        toast.error("No se pudo actualizar el lote", { description: loteError.message });
        return;
      }
    } else {
      const loteViejo = lotes.find((l) => l.id === editing.loteId);
      if (!loteViejo) return;
      if (nuevoLote.cantidad < values.cantidad) {
        toast.error("No hay suficiente existencia en el lote seleccionado");
        return;
      }
      const { error: revertError } = await supabase
        .from("lotes")
        .update({ cantidad: loteViejo.cantidad + editing.cantidad })
        .eq("id", loteViejo.id);
      if (revertError) {
        toast.error("No se pudo revertir el lote anterior", { description: revertError.message });
        return;
      }
      const { error: nuevoError } = await supabase
        .from("lotes")
        .update({ cantidad: nuevoLote.cantidad - values.cantidad })
        .eq("id", nuevoLote.id);
      if (nuevoError) {
        toast.error("No se pudo actualizar el nuevo lote", { description: nuevoError.message });
        return;
      }
    }

    const { error: movError } = await supabase
      .from("movimientos")
      .update({
        producto_id: nuevoLote.productoId,
        lote_id: nuevoLote.id,
        cantidad: values.cantidad,
        unidad_medida: nuevoLote.unidadMedida,
        sucursal_id: nuevoLote.sucursalId,
        motivo: values.motivo || null,
        fecha: new Date(values.fecha).toISOString(),
        notas: values.notas || null,
      })
      .eq("id", editing.movimientoId);
    if (movError) {
      toast.error("No se pudo actualizar el movimiento", { description: movError.message });
      return;
    }

    toast.success("Salida actualizada");
    setFormOpen(false);
    setEditing(null);
    router.refresh();
  }

  /** Devuelve la cantidad al lote y borra el movimiento. Siempre segura (nada más referencia a un movimiento). */
  async function eliminarSalida(m: Movimiento): Promise<{ error: string | null }> {
    const supabase = createClient();
    const lote = lotes.find((l) => l.id === m.loteId);
    if (lote) {
      const { error: loteError } = await supabase
        .from("lotes")
        .update({ cantidad: lote.cantidad + m.cantidad })
        .eq("id", lote.id);
      if (loteError) return { error: loteError.message };
    }

    const { error: movError } = await supabase.from("movimientos").delete().eq("id", m.id);
    if (movError) return { error: movError.message };

    return { error: null };
  }

  async function handleDelete() {
    if (!deleting) return;
    const { error } = await eliminarSalida(deleting);
    if (error) {
      toast.error("No se pudo eliminar la salida", { description: error });
      setDeleting(null);
      return;
    }
    toast.success("Salida eliminada", { description: deleting.folio });
    setDeleting(null);
    router.refresh();
  }

  async function handleBulkDelete() {
    const seleccionadas = items.filter((m) => selectedIds.has(m.id));
    let exitosos = 0;

    for (const m of seleccionadas) {
      const { error } = await eliminarSalida(m);
      if (error) continue;
      exitosos++;
    }

    setBulkDeleteOpen(false);
    if (exitosos > 0) {
      toast.success(`${exitosos} salida${exitosos === 1 ? "" : "s"} eliminada${exitosos === 1 ? "" : "s"}`);
      router.refresh();
    } else {
      toast.error("No se eliminó ninguna salida");
    }
  }

  async function handleSubmit(values: SalidaFormValues) {
    if (editing) {
      await handleUpdateSalida(values);
      return;
    }
    const lote = lotes.find((l) => l.id === values.loteId);
    if (!lote) return;

    const { error } = await crearSalida(
      lote,
      values.cantidad,
      values.fecha,
      values.motivo || undefined,
      values.notas || undefined,
      siguienteFolio(items, "salida", lote.sucursalId)
    );

    if (error) {
      toast.error("No se pudo registrar la salida", { description: error });
      return;
    }

    toast.success("Salida registrada", {
      description: `${values.cantidad} ${lote.productoNombre} · ${getSucursalNombre(lote.sucursalId, sucursales)}`,
    });
    setFormOpen(false);
    setDuplicando(null);
    router.refresh();
  }

  async function handleImport(filas: SalidaImportada[]) {
    // La sucursal no va en el Excel: el supervisor la elige en el paso extra
    // (aquí también sirve para descartar filas cuyo lote coincidió con otra
    // sucursal, ya que el mismo código de lote puede existir en más de una);
    // el resto de los roles siempre importa a la suya, sin poder elegir.
    const sucursalIdImport = esSupervisor ? importSucursalId : (sucursalesDisponibles[0]?.id ?? "");
    if (!sucursalIdImport) {
      toast.error("Selecciona una sucursal antes de importar");
      return;
    }

    let folioBase = items;
    let exitosos = 0;

    for (const fila of filas) {
      if (fila.lote.sucursalId !== sucursalIdImport) {
        toast.error(`El lote "${fila.lote.lote}" no pertenece a la sucursal elegida`, {
          description: fila.lote.productoNombre,
        });
        continue;
      }
      const folio = siguienteFolio(folioBase, "salida", sucursalIdImport);
      const { error } = await crearSalida(
        fila.lote,
        fila.cantidad,
        fila.fecha,
        fila.motivo,
        fila.notas,
        folio
      );
      if (error) {
        toast.error(`No se pudo importar la salida del lote "${fila.lote.lote}"`, { description: error });
        continue;
      }
      exitosos++;
      folioBase = [
        ...folioBase,
        { tipo: "salida", folio, sucursalId: sucursalIdImport } as Movimiento,
      ];
    }

    if (exitosos > 0) {
      toast.success("Salidas importadas", {
        description: `${exitosos} salida${exitosos === 1 ? "" : "s"} registrada${exitosos === 1 ? "" : "s"}`,
      });
      router.refresh();
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-emerald-600 text-primary-foreground shadow-sm">
            <ArrowUpFromLine className="size-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Salidas</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Registra y consulta el historial de salidas de inventario.
            </p>
          </div>
        </div>
        {puedeGestionar && (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setImportOpen(true)}>
              <FileSpreadsheet /> Importar Excel
            </Button>
            <Button
              onClick={abrirCrear}
              className="bg-gradient-to-r from-primary to-emerald-600 shadow-sm transition-transform duration-200 hover:scale-105 hover:shadow-md active:scale-95"
            >
              <Plus /> Registrar salida
            </Button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard
          icon={Layers}
          label="Salidas totales"
          value={stats.total}
          tone="neutral"
          index={0}
          iconSize="lg"
          valueWeight="bold"
        />
        <StatCard
          icon={CalendarDays}
          label="Hoy"
          value={stats.hoy}
          tone="emerald"
          index={1}
          iconSize="lg"
          valueWeight="bold"
        />
        <StatCard
          icon={CalendarRange}
          label="Esta semana"
          value={stats.semana}
          tone="blue"
          index={2}
          iconSize="lg"
          valueWeight="bold"
        />
        <StatCard
          icon={ArrowUpFromLine}
          label="Unidades retiradas"
          value={stats.unidades}
          tone="amber"
          index={3}
          iconSize="lg"
          valueWeight="bold"
        />
      </div>

      <MovimientoFilters filtros={filtros} onChange={setFiltros} />

      {puedeGestionar && (
        <BulkActionBar
          count={selectedIds.size}
          onEdit={() => {
            const m = filtrados.find((mov) => selectedIds.has(mov.id));
            if (m) abrirEdicion(m);
          }}
          onDelete={() => setBulkDeleteOpen(true)}
          onClear={() => setSelectedIds(new Set())}
        />
      )}

      <MovimientoTable
        movimientos={filtrados}
        productos={productos}
        tipo="salida"
        hayFiltrosActivos={Object.keys(filtros).length > 0}
        onCreate={abrirCrear}
        onEdit={abrirEdicion}
        onDelete={setDeleting}
        onDuplicate={puedeGestionar ? abrirDuplicar : undefined}
        selectedIds={selectedIds}
        onToggleSelect={toggleSelect}
        onToggleAll={toggleAll}
        puedeGestionar={puedeGestionar}
      />

      <SalidaForm
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setAutoEscanear(false);
        }}
        lotes={lotes}
        salida={editing}
        valoresIniciales={duplicando}
        autoEscanear={autoEscanear}
        onSubmit={handleSubmit}
      />

      <ImportExcelDialog<SalidaImportada>
        open={importOpen}
        onOpenChange={setImportOpen}
        title="Importar salidas desde Excel"
        description="Identifica cada renglón por lote, código de barras, o Clave SAI / nombre del producto (se toma el lote más próximo a caducar disponible)."
        templateFileName="agrovence-plantilla-salidas.xlsx"
        templateHeaders={PLANTILLA_HEADERS}
        parseRow={crearParseFilaSalida(lotes, productos)}
        onConfirm={handleImport}
        extra={
          esSupervisor
            ? {
                valido: !!importSucursalId,
                contenido: (
                  <div className="space-y-1.5">
                    <Label>¿De qué sucursal son estas salidas?</Label>
                    <Select value={importSucursalId} onValueChange={setImportSucursalId}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Selecciona una sucursal" />
                      </SelectTrigger>
                      <SelectContent>
                        {sucursales.map((s) => (
                          <SelectItem key={s.id} value={s.id}>
                            {s.nombre}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ),
              }
            : undefined
        }
      />

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="¿Eliminar esta salida?"
        description={`Se eliminará el folio "${deleting?.folio}" y la cantidad se devolverá al lote. Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        destructive
        onConfirm={handleDelete}
      />

      <ConfirmDialog
        open={bulkDeleteOpen}
        onOpenChange={setBulkDeleteOpen}
        title={`¿Eliminar ${selectedIds.size} salida${selectedIds.size === 1 ? "" : "s"}?`}
        description="La cantidad de cada una se devolverá a su lote. Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        destructive
        onConfirm={handleBulkDelete}
      />
    </div>
  );
}
