"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowDownToLine, CalendarDays, CalendarRange, FileSpreadsheet, Layers, Plus } from "lucide-react";
import { toast } from "sonner";
import { format, isThisWeek, isToday, parseISO } from "date-fns";
import { es } from "date-fns/locale";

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
import { StatCard } from "@/components/shared/stat-card";
import { BulkActionBar } from "@/components/shared/bulk-action-bar";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { MovimientoFilters } from "@/components/movimientos/movimiento-filters";
import { MovimientoTable } from "@/components/movimientos/movimiento-table";
import {
  EntradaForm,
  type EntradaEditando,
  type EntradaFormValues,
} from "@/components/movimientos/entrada-form";
import { ImportExcelDialog, type FilaImportada } from "@/components/shared/import-excel-dialog";
import { useSesion } from "@/components/layout/session-provider";
import { useSucursales } from "@/components/layout/sucursales-provider";
import { createClient } from "@/lib/supabase/client";
import { filtrarMovimientos, getSucursalNombre, siguienteFolio } from "@/lib/selectors";
import { normalizarFechaExcel } from "@/lib/excel";
import { UNIDAD_MEDIDA_LABELS } from "@/lib/constants";
import { tienePermiso } from "@/lib/permisos";
import type { FiltrosMovimiento, Lote, Movimiento, Producto } from "@/lib/types";

interface EntradaImportada {
  productoId: string;
  productoNombre: string;
  unidadMedida: Producto["unidadMedida"];
  lote: string;
  cantidad: number;
  fechaIngreso: string;
  fechaCaducidad: string;
  sucursalId: string;
  ubicacionAlmacen?: string;
  motivo?: string;
  destinoOrigen?: string;
  notas?: string;
}

const PLANTILLA_HEADERS = [
  "Clave SAI",
  "Nombre del producto",
  "Clase",
  "Lote",
  "Cantidad",
  "Fecha de ingreso",
  "Fecha de caducidad",
  "Ubicación en almacén",
  "Motivo",
  "Notas",
];

// Sucursal y Proveedor/origen NO van en el Excel (para evitar errores de
// captura, ej. nombre de sucursal mal escrito o ajeno a la del usuario): se
// piden una sola vez después de subir el archivo y aplican a todas las filas
// (ver el prop `extra` de ImportExcelDialog más abajo).
function crearParseFilaEntrada(productos: Producto[]) {
  return function parseFilaEntrada(
    fila: Record<string, string>,
    numeroFila: number
  ): FilaImportada<EntradaImportada> {
    const claveSai = fila["Clave SAI"]?.trim();
    const nombreProducto = fila["Nombre del producto"]?.trim();
    if (!claveSai && !nombreProducto) {
      return { fila: numeroFila, error: "Falta la Clave SAI o el nombre del producto" };
    }

    const producto = productos.find(
      (p) =>
        (claveSai && p.claveSai?.toLowerCase() === claveSai.toLowerCase()) ||
        (nombreProducto && p.nombre.toLowerCase() === nombreProducto.toLowerCase())
    );
    if (!producto) {
      return { fila: numeroFila, error: `Producto no encontrado: "${claveSai || nombreProducto}"` };
    }

    const lote = fila["Lote"]?.trim();
    if (!lote) return { fila: numeroFila, error: "Falta el número de lote" };

    const cantidad = Number(fila["Cantidad"]);
    if (!fila["Cantidad"] || Number.isNaN(cantidad) || cantidad <= 0) {
      return { fila: numeroFila, error: "Cantidad inválida" };
    }

    const fechaIngreso = normalizarFechaExcel(fila["Fecha de ingreso"]);
    if (!fechaIngreso) return { fila: numeroFila, error: "Fecha de ingreso inválida (usa AAAA-MM-DD)" };

    const fechaCaducidad = normalizarFechaExcel(fila["Fecha de caducidad"]);
    if (!fechaCaducidad) {
      return { fila: numeroFila, error: "Fecha de caducidad inválida (usa AAAA-MM-DD)" };
    }

    return {
      fila: numeroFila,
      datos: {
        productoId: producto.id,
        productoNombre: producto.nombre,
        unidadMedida: producto.unidadMedida,
        lote,
        cantidad,
        fechaIngreso,
        fechaCaducidad,
        sucursalId: "", // se completa en handleImport con la sucursal elegida después de subir
        ubicacionAlmacen: fila["Ubicación en almacén"]?.trim() || undefined,
        motivo: fila["Motivo"]?.trim() || undefined,
        notas: fila["Notas"]?.trim() || undefined,
      },
    };
  };
}

interface EntradasClientProps {
  lotes: Lote[];
  productos: Producto[];
  movimientosIniciales: Movimiento[];
}

export function EntradasClient({ lotes, productos, movimientosIniciales }: EntradasClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { usuario, sucursalActivaId, sucursalesDisponibles } = useSesion();
  const sucursales = useSucursales();
  const esSupervisor = usuario.rol === "supervisor";
  const puedeGestionar = tienePermiso(usuario, "crear_entradas");
  const [items, setItems] = React.useState<Movimiento[]>(movimientosIniciales);
  const [filtros, setFiltros] = React.useState<FiltrosMovimiento>({});
  const [formOpen, setFormOpen] = React.useState(false);
  const [importOpen, setImportOpen] = React.useState(false);
  const [importSucursalId, setImportSucursalId] = React.useState("");
  const [importOrigen, setImportOrigen] = React.useState("");
  const [editing, setEditing] = React.useState<EntradaEditando | null>(null);
  const [duplicando, setDuplicando] = React.useState<Partial<EntradaFormValues> | null>(null);
  const [deleting, setDeleting] = React.useState<Movimiento | null>(null);
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set());
  const [bulkDeleteOpen, setBulkDeleteOpen] = React.useState(false);

  React.useEffect(() => {
    if (!importOpen) {
      setImportSucursalId("");
      setImportOrigen("");
    }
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

  /**
   * Si ya existe un lote del mismo producto, mismo código de lote y misma
   * sucursal, es un reabasto: se suma la cantidad al lote existente en vez
   * de crear uno nuevo (crear uno nuevo además chocaría con el código de
   * barras, que ahora es único por sucursal). `lotesConocidos` se recibe
   * como parámetro (no se toma directo de la prop `lotes`) para que
   * `handleImport` pueda ir arrastrando los lotes recién creados/actualizados
   * de filas anteriores dentro del mismo import.
   */
  async function crearEntrada(
    productoId: string,
    unidadMedida: Producto["unidadMedida"],
    lote: string,
    fechaIngreso: string,
    fechaCaducidad: string,
    cantidad: number,
    sucursalId: string,
    ubicacionAlmacen: string | undefined,
    codigoBarras: string | undefined,
    motivo: string | undefined,
    destinoOrigen: string | undefined,
    notas: string | undefined,
    folio: string,
    lotesConocidos: Lote[]
  ): Promise<{ error: string | null; lote?: Lote }> {
    const supabase = createClient();
    const loteExistente = lotesConocidos.find(
      (l) =>
        l.productoId === productoId &&
        l.sucursalId === sucursalId &&
        l.lote.trim().toLowerCase() === lote.trim().toLowerCase()
    );

    // Un mismo número de lote físico solo puede tener una fecha de
    // caducidad: si no coincide con la que ya se registró, es un error de
    // captura (o es un lote distinto y hace falta otro código), no un
    // reabasto real. Se bloquea antes de tocar la base.
    if (loteExistente && loteExistente.fechaCaducidad !== fechaCaducidad) {
      return {
        error: `Ya existe el lote "${lote}" de este producto en esta sucursal con caducidad ${format(parseISO(loteExistente.fechaCaducidad), "d MMM yyyy", { locale: es })}. Usa esa misma fecha, o cambia el código de lote si en realidad es otro.`,
      };
    }

    let loteResultado: Lote;
    if (loteExistente) {
      const cantidadNueva = loteExistente.cantidad + cantidad;
      const { error: loteError } = await supabase
        .from("lotes")
        .update({ cantidad: cantidadNueva })
        .eq("id", loteExistente.id);
      if (loteError) return { error: loteError.message };
      loteResultado = { ...loteExistente, cantidad: cantidadNueva };
    } else {
      const { data: loteInsertado, error: loteError } = await supabase
        .from("lotes")
        .insert({
          producto_id: productoId,
          lote,
          fecha_ingreso: fechaIngreso,
          fecha_caducidad: fechaCaducidad,
          unidad_medida: unidadMedida,
          cantidad,
          sucursal_id: sucursalId,
          ubicacion_almacen: ubicacionAlmacen || null,
          codigo_barras: codigoBarras || null,
        })
        .select()
        .single();
      if (loteError || !loteInsertado) {
        return { error: loteError?.message ?? "No se pudo crear el lote" };
      }
      loteResultado = {
        id: loteInsertado.id,
        productoId,
        productoNombre: productos.find((p) => p.id === productoId)?.nombre ?? "",
        lote,
        fechaCaducidad,
        fechaIngreso,
        unidadMedida,
        cantidad,
        sucursalId,
        ubicacionAlmacen,
        codigoBarras,
        createdAt: loteInsertado.created_at,
        updatedAt: loteInsertado.updated_at,
      };
    }

    const { error: movError } = await supabase.from("movimientos").insert({
      tipo: "entrada",
      producto_id: productoId,
      lote_id: loteResultado.id,
      cantidad,
      unidad_medida: unidadMedida,
      sucursal_id: sucursalId,
      usuario_id: usuario.id,
      motivo: motivo || null,
      destino_origen: destinoOrigen || null,
      folio,
      notas: notas || null,
    });
    if (movError) return { error: movError.message };
    return { error: null, lote: loteResultado };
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

  /** Prellena el formulario de creación con los datos de una entrada existente (lote, fecha y código quedan en blanco: deben ser nuevos). */
  function abrirDuplicar(m: Movimiento) {
    const lote = lotes.find((l) => l.id === m.loteId);
    setEditing(null);
    setDuplicando({
      productoId: m.productoId,
      cantidad: m.cantidad,
      sucursalId: m.sucursalId,
      ubicacionAlmacen: lote?.ubicacionAlmacen ?? "",
      motivo: m.motivo ?? "",
      destinoOrigen: m.destinoOrigen ?? "",
      notas: m.notas ?? "",
    });
    setFormOpen(true);
  }

  React.useEffect(() => {
    if (searchParams.get("nuevo") === "1") {
      abrirCrear();
      router.replace("/entradas");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  function abrirEdicion(m: Movimiento) {
    const lote = lotes.find((l) => l.id === m.loteId);
    if (!lote) {
      toast.error("No se encontró el lote de esta entrada");
      return;
    }
    setDuplicando(null);
    setEditing({
      movimientoId: m.id,
      loteId: lote.id,
      productoId: m.productoId,
      lote: lote.lote,
      codigoBarras: lote.codigoBarras ?? "",
      cantidad: m.cantidad,
      fechaIngreso: lote.fechaIngreso,
      fechaCaducidad: lote.fechaCaducidad,
      sucursalId: lote.sucursalId,
      ubicacionAlmacen: lote.ubicacionAlmacen ?? "",
      motivo: m.motivo ?? "",
      destinoOrigen: m.destinoOrigen ?? "",
      notas: m.notas ?? "",
    });
    setFormOpen(true);
  }

  async function handleUpdateEntrada(values: EntradaFormValues) {
    if (!editing) return;
    const producto = productos.find((p) => p.id === values.productoId);
    const lote = lotes.find((l) => l.id === editing.loteId);
    if (!producto || !lote) return;

    const consumido = editing.cantidad - lote.cantidad;
    if (values.cantidad < consumido) {
      toast.error("Cantidad inválida", {
        description: `Ya se consumieron ${consumido} ${UNIDAD_MEDIDA_LABELS[producto.unidadMedida]} de este lote en salidas; no puede quedar por debajo de eso.`,
      });
      return;
    }

    const supabase = createClient();
    const { error: loteError } = await supabase
      .from("lotes")
      .update({
        producto_id: values.productoId,
        lote: values.lote,
        fecha_ingreso: values.fechaIngreso,
        fecha_caducidad: values.fechaCaducidad,
        unidad_medida: producto.unidadMedida,
        cantidad: lote.cantidad + (values.cantidad - editing.cantidad),
        sucursal_id: values.sucursalId,
        ubicacion_almacen: values.ubicacionAlmacen || null,
        codigo_barras: values.codigoBarras || null,
      })
      .eq("id", editing.loteId);
    if (loteError) {
      toast.error("No se pudo actualizar el lote", { description: loteError.message });
      return;
    }

    const { error: movError } = await supabase
      .from("movimientos")
      .update({
        producto_id: values.productoId,
        cantidad: values.cantidad,
        unidad_medida: producto.unidadMedida,
        sucursal_id: values.sucursalId,
        motivo: values.motivo || null,
        destino_origen: values.destinoOrigen || null,
        notas: values.notas || null,
      })
      .eq("id", editing.movimientoId);
    if (movError) {
      toast.error("No se pudo actualizar el movimiento", { description: movError.message });
      return;
    }

    toast.success("Entrada actualizada");
    setFormOpen(false);
    setEditing(null);
    router.refresh();
  }

  /** Borra el lote + su movimiento de entrada. Falla a propósito si el lote ya tiene salidas. */
  async function eliminarEntrada(m: Movimiento): Promise<{ error: string | null }> {
    const supabase = createClient();
    const { count, error: countError } = await supabase
      .from("movimientos")
      .select("id", { count: "exact", head: true })
      .eq("lote_id", m.loteId)
      .neq("id", m.id);
    if (countError) return { error: countError.message };
    if ((count ?? 0) > 0) {
      return { error: "Este lote ya tiene salidas registradas; elimínalas primero." };
    }

    const { error: movError } = await supabase.from("movimientos").delete().eq("id", m.id);
    if (movError) return { error: movError.message };

    const { error: loteError } = await supabase.from("lotes").delete().eq("id", m.loteId);
    if (loteError) return { error: loteError.message };

    return { error: null };
  }

  async function handleDelete() {
    if (!deleting) return;
    const { error } = await eliminarEntrada(deleting);
    if (error) {
      toast.error("No se pudo eliminar la entrada", { description: error });
      setDeleting(null);
      return;
    }
    toast.success("Entrada eliminada", { description: deleting.folio });
    setDeleting(null);
    router.refresh();
  }

  async function handleBulkDelete() {
    const seleccionadas = items.filter((m) => selectedIds.has(m.id));
    let exitosos = 0;
    let bloqueados = 0;

    for (const m of seleccionadas) {
      const { error } = await eliminarEntrada(m);
      if (error) {
        bloqueados++;
        continue;
      }
      exitosos++;
    }

    setBulkDeleteOpen(false);
    if (exitosos > 0) {
      toast.success(
        `${exitosos} entrada${exitosos === 1 ? "" : "s"} eliminada${exitosos === 1 ? "" : "s"}`,
        bloqueados > 0
          ? { description: `${bloqueados} no se eliminaron por tener salidas registradas.` }
          : undefined
      );
      router.refresh();
    } else if (bloqueados > 0) {
      toast.error("No se eliminó ninguna entrada", {
        description: `${bloqueados} tienen salidas registradas.`,
      });
    }
  }

  async function handleSubmit(values: EntradaFormValues) {
    if (editing) {
      await handleUpdateEntrada(values);
      return;
    }
    const producto = productos.find((p) => p.id === values.productoId);
    if (!producto) return;

    const { error, lote: loteResultado } = await crearEntrada(
      producto.id,
      producto.unidadMedida,
      values.lote,
      values.fechaIngreso,
      values.fechaCaducidad,
      values.cantidad,
      values.sucursalId,
      values.ubicacionAlmacen,
      values.codigoBarras,
      values.motivo,
      values.destinoOrigen,
      values.notas,
      siguienteFolio(items, "entrada", values.sucursalId),
      lotes
    );

    if (error) {
      toast.error("No se pudo registrar la entrada", { description: error });
      return;
    }

    const eraReabasto = loteResultado && lotes.some((l) => l.id === loteResultado.id);
    toast.success(eraReabasto ? "Entrada sumada al lote existente" : "Entrada registrada", {
      description: `${values.cantidad} ${producto.nombre} · Lote ${values.lote} · ${getSucursalNombre(values.sucursalId, sucursales)}`,
    });
    setFormOpen(false);
    setDuplicando(null);
    router.refresh();
  }

  async function handleImport(filas: EntradaImportada[]) {
    // Sucursal y origen no van en el Excel: se aplican aquí a todas las
    // filas (el supervisor eligió una en el paso extra; el resto siempre
    // registra en la suya, sin poder elegir).
    const sucursalIdImport = esSupervisor ? importSucursalId : (sucursalesDisponibles[0]?.id ?? "");
    if (!sucursalIdImport) {
      toast.error("Selecciona una sucursal antes de importar");
      return;
    }

    let folioBase = items;
    // Se va arrastrando localmente para que, si dos filas del mismo archivo
    // son el mismo producto+lote+sucursal, la segunda sume sobre el lote que
    // acaba de crear/actualizar la primera (no sobre el estado de la página).
    let lotesActuales = lotes;
    let exitosos = 0;

    for (const fila of filas) {
      const folio = siguienteFolio(folioBase, "entrada", sucursalIdImport);
      const { error, lote: loteResultado } = await crearEntrada(
        fila.productoId,
        fila.unidadMedida,
        fila.lote,
        fila.fechaIngreso,
        fila.fechaCaducidad,
        fila.cantidad,
        sucursalIdImport,
        fila.ubicacionAlmacen,
        undefined,
        fila.motivo,
        importOrigen || undefined,
        fila.notas,
        folio,
        lotesActuales
      );
      if (error) {
        toast.error(`No se pudo importar el lote "${fila.lote}"`, { description: error });
        continue;
      }
      exitosos++;
      folioBase = [
        ...folioBase,
        { tipo: "entrada", folio, sucursalId: sucursalIdImport } as Movimiento,
      ];
      if (loteResultado) {
        const yaExiste = lotesActuales.some((l) => l.id === loteResultado.id);
        lotesActuales = yaExiste
          ? lotesActuales.map((l) => (l.id === loteResultado.id ? loteResultado : l))
          : [...lotesActuales, loteResultado];
      }
    }

    if (exitosos > 0) {
      toast.success("Entradas importadas", {
        description: `${exitosos} lote${exitosos === 1 ? "" : "s"} registrado${exitosos === 1 ? "" : "s"}`,
      });
      router.refresh();
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-emerald-600 text-primary-foreground shadow-sm">
            <ArrowDownToLine className="size-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Entradas</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Registra un nuevo lote de un producto del catálogo y consulta el historial de ingresos.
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
              <Plus /> Registrar entrada
            </Button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard
          icon={Layers}
          label="Entradas totales"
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
          icon={ArrowDownToLine}
          label="Unidades ingresadas"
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
        tipo="entrada"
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

      <EntradaForm
        open={formOpen}
        onOpenChange={setFormOpen}
        productos={productos}
        lotes={lotes}
        entrada={editing}
        valoresIniciales={duplicando}
        onSubmit={handleSubmit}
      />

      <ImportExcelDialog<EntradaImportada>
        open={importOpen}
        onOpenChange={setImportOpen}
        title="Importar entradas desde Excel"
        description="Cada fila crea un lote nuevo (o suma a uno existente). Usa la clave SAI o el nombre exacto del producto del catálogo."
        templateFileName="agrovence-plantilla-entradas.xlsx"
        templateHeaders={PLANTILLA_HEADERS}
        parseRow={crearParseFilaEntrada(productos)}
        onConfirm={handleImport}
        extra={{
          valido: !esSupervisor || !!importSucursalId,
          contenido: (
            <>
              {esSupervisor && (
                <div className="space-y-1.5">
                  <Label>¿A qué sucursal se agregan estos lotes?</Label>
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
              )}
              <div className="space-y-1.5">
                <Label>Proveedor / origen (opcional, aplica a todas las filas)</Label>
                <Input
                  placeholder="Ej. Agroquímicos del Bajío"
                  value={importOrigen}
                  onChange={(e) => setImportOrigen(e.target.value)}
                />
              </div>
            </>
          ),
        }}
      />

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="¿Eliminar esta entrada?"
        description={`Se eliminará el lote "${deleting?.lote}" y su registro de entrada. Si ya tiene salidas registradas, no se podrá eliminar.`}
        confirmLabel="Eliminar"
        destructive
        onConfirm={handleDelete}
      />

      <ConfirmDialog
        open={bulkDeleteOpen}
        onOpenChange={setBulkDeleteOpen}
        title={`¿Eliminar ${selectedIds.size} entrada${selectedIds.size === 1 ? "" : "s"}?`}
        description="Las que ya tengan salidas registradas no se podrán eliminar. Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        destructive
        onConfirm={handleBulkDelete}
      />
    </div>
  );
}
