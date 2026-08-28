"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Building2, Plus } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { SucursalCards } from "@/components/sucursales/sucursal-cards";
import { SucursalForm, type SucursalFormValues } from "@/components/sucursales/sucursal-form";
import { createClient } from "@/lib/supabase/client";
import type { Sucursal } from "@/lib/types";

interface SucursalesClientProps {
  sucursalesIniciales: Sucursal[];
  lotesPorSucursal: Record<string, number>;
}

export function SucursalesClient({ sucursalesIniciales, lotesPorSucursal }: SucursalesClientProps) {
  const router = useRouter();
  const [items, setItems] = React.useState<Sucursal[]>(sucursalesIniciales);
  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Sucursal | null>(null);
  const [deleting, setDeleting] = React.useState<Sucursal | null>(null);

  React.useEffect(() => setItems(sucursalesIniciales), [sucursalesIniciales]);

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(s: Sucursal) {
    setEditing(s);
    setFormOpen(true);
  }

  async function handleSubmit(values: SucursalFormValues) {
    const supabase = createClient();
    const datos = {
      nombre: values.nombre,
      direccion: values.direccion || null,
      ciudad: values.ciudad || null,
      estado: values.estado || null,
      telefono: values.telefono || null,
      encargado: values.encargado || null,
      activa: values.activa,
    };

    if (editing) {
      const { error } = await supabase.from("sucursales").update(datos).eq("id", editing.id);
      if (error) {
        toast.error("No se pudo actualizar la sucursal", { description: error.message });
        return;
      }
      toast.success("Sucursal actualizada", { description: values.nombre });
    } else {
      const { error } = await supabase.from("sucursales").insert(datos);
      if (error) {
        toast.error("No se pudo crear la sucursal", { description: error.message });
        return;
      }
      toast.success("Sucursal creada", { description: values.nombre });
    }
    setFormOpen(false);
    setEditing(null);
    router.refresh();
  }

  async function handleToggleActiva(s: Sucursal) {
    const activa = !s.activa;
    setItems((prev) => prev.map((it) => (it.id === s.id ? { ...it, activa } : it)));
    const supabase = createClient();
    const { error } = await supabase.from("sucursales").update({ activa }).eq("id", s.id);
    if (error) {
      setItems((prev) => prev.map((it) => (it.id === s.id ? { ...it, activa: !activa } : it)));
      toast.error(`No se pudo ${activa ? "activar" : "desactivar"} la sucursal`, {
        description: error.message,
      });
      return;
    }
    toast.success(activa ? "Sucursal activada" : "Sucursal desactivada", { description: s.nombre });
    router.refresh();
  }

  async function handleDelete() {
    if (!deleting) return;
    const supabase = createClient();
    const { error } = await supabase.from("sucursales").delete().eq("id", deleting.id);
    if (error) {
      const mensaje =
        error.code === "23503"
          ? "Tiene lotes o usuarios asignados; no se puede eliminar."
          : error.message;
      toast.error("No se pudo eliminar la sucursal", { description: mensaje });
      setDeleting(null);
      return;
    }
    toast.success("Sucursal eliminada", { description: deleting.nombre });
    setDeleting(null);
    router.refresh();
  }

  const lotesEnSucursal = deleting ? (lotesPorSucursal[deleting.id] ?? 0) : 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-emerald-600 text-primary-foreground shadow-sm">
            <Building2 className="size-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Sucursales</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Administra las sucursales de tu operación multisucursal.
            </p>
          </div>
        </div>
        <Button
          onClick={openCreate}
          className="bg-gradient-to-r from-primary to-emerald-600 shadow-sm transition-transform duration-200 hover:scale-105 hover:shadow-md active:scale-95"
        >
          <Plus /> Nueva sucursal
        </Button>
      </div>

      <SucursalCards
        sucursales={items}
        lotesPorSucursal={lotesPorSucursal}
        onEdit={openEdit}
        onToggleActiva={handleToggleActiva}
        onDelete={setDeleting}
        onCreate={openCreate}
      />

      <SucursalForm
        open={formOpen}
        onOpenChange={setFormOpen}
        sucursal={editing}
        onSubmit={handleSubmit}
      />

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="¿Eliminar esta sucursal?"
        description={
          lotesEnSucursal > 0
            ? `"${deleting?.nombre}" tiene ${lotesEnSucursal} lote(s) de inventario asignado(s). Elimínala solo si ya no la usarás.`
            : `Se eliminará "${deleting?.nombre}". Esta acción no se puede deshacer.`
        }
        confirmLabel="Eliminar"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
