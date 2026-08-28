"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/shared/page-header";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { AlertaConfigTable } from "@/components/alertas/alerta-config-table";
import { AlertaConfigForm, type AlertaConfigFormValues } from "@/components/alertas/alerta-config-form";
import { createClient } from "@/lib/supabase/client";
import type { ConfiguracionAlerta } from "@/lib/types";

interface AlertasClientProps {
  configuracionInicial: ConfiguracionAlerta[];
}

export function AlertasClient({ configuracionInicial }: AlertasClientProps) {
  const router = useRouter();
  const [items, setItems] = React.useState<ConfiguracionAlerta[]>(
    [...configuracionInicial].sort((a, b) => a.orden - b.orden)
  );
  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<ConfiguracionAlerta | null>(null);
  const [deleting, setDeleting] = React.useState<ConfiguracionAlerta | null>(null);

  React.useEffect(() => {
    setItems([...configuracionInicial].sort((a, b) => a.orden - b.orden));
  }, [configuracionInicial]);

  const ordenados = React.useMemo(() => [...items].sort((a, b) => a.orden - b.orden), [items]);

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(c: ConfiguracionAlerta) {
    setEditing(c);
    setFormOpen(true);
  }

  async function handleSubmit(values: AlertaConfigFormValues) {
    const supabase = createClient();
    const diasMax = values.sinLimiteMax ? null : (values.diasMax ?? null);

    if (editing) {
      const { data, error } = await supabase
        .from("configuracion_alertas")
        .update({
          nombre: values.nombre,
          color: values.color,
          dias_min: values.diasMin,
          dias_max: diasMax,
          descripcion: values.descripcion || null,
          activa: values.activa,
        })
        .eq("id", editing.id)
        .select("id");
      if (error) {
        toast.error("No se pudo actualizar el rango", { description: error.message });
        return;
      }
      if (!data || data.length === 0) {
        toast.error("No se pudo actualizar el rango", {
          description: "No tienes permisos para editar este rango (revisa tu rol) o ya no existe.",
        });
        return;
      }
      toast.success("Rango actualizado", { description: values.nombre });
    } else {
      const { error } = await supabase.from("configuracion_alertas").insert({
        nombre: values.nombre,
        color: values.color,
        dias_min: values.diasMin,
        dias_max: diasMax,
        descripcion: values.descripcion || null,
        activa: values.activa,
        orden: items.length + 1,
      });
      if (error) {
        toast.error("No se pudo crear el rango", { description: error.message });
        return;
      }
      toast.success("Rango creado", { description: values.nombre });
    }
    setFormOpen(false);
    setEditing(null);
    router.refresh();
  }

  async function handleDelete() {
    if (!deleting) return;
    const supabase = createClient();
    const { error } = await supabase.from("configuracion_alertas").delete().eq("id", deleting.id);
    if (error) {
      toast.error("No se pudo eliminar el rango", { description: error.message });
      setDeleting(null);
      return;
    }
    toast.success("Rango eliminado", { description: deleting.nombre });
    setDeleting(null);
    router.refresh();
  }

  async function handleToggleActiva(c: ConfiguracionAlerta) {
    const supabase = createClient();
    setItems((prev) => prev.map((item) => (item.id === c.id ? { ...item, activa: !item.activa } : item)));
    const { error } = await supabase
      .from("configuracion_alertas")
      .update({ activa: !c.activa })
      .eq("id", c.id);
    if (error) {
      toast.error("No se pudo actualizar el rango", { description: error.message });
    }
    router.refresh();
  }

  async function handleMove(c: ConfiguracionAlerta, direction: "up" | "down") {
    const sorted = [...items].sort((a, b) => a.orden - b.orden);
    const index = sorted.findIndex((item) => item.id === c.id);
    const swapWith = direction === "up" ? index - 1 : index + 1;
    if (swapWith < 0 || swapWith >= sorted.length) return;

    const actual = sorted[index];
    const vecino = sorted[swapWith];
    setItems((prev) =>
      prev.map((item) => {
        if (item.id === actual.id) return { ...item, orden: vecino.orden };
        if (item.id === vecino.id) return { ...item, orden: actual.orden };
        return item;
      })
    );

    const supabase = createClient();
    const [{ error: e1 }, { error: e2 }] = await Promise.all([
      supabase.from("configuracion_alertas").update({ orden: vecino.orden }).eq("id", actual.id),
      supabase.from("configuracion_alertas").update({ orden: actual.orden }).eq("id", vecino.id),
    ]);
    if (e1 || e2) {
      toast.error("No se pudo reordenar", { description: (e1 ?? e2)?.message });
    }
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Configuración de alertas"
        description="Define los rangos de días para caducar que activan cada color del semáforo."
        icon={SlidersHorizontal}
        actions={
          <Button
            onClick={openCreate}
            className="bg-gradient-to-r from-primary to-emerald-600 shadow-sm transition-transform duration-200 hover:scale-105 hover:shadow-md active:scale-95"
          >
            <Plus /> Nuevo rango
          </Button>
        }
      />

      <AlertaConfigTable
        configuraciones={ordenados}
        onEdit={openEdit}
        onDelete={setDeleting}
        onToggleActiva={handleToggleActiva}
        onMove={handleMove}
      />

      <AlertaConfigForm
        open={formOpen}
        onOpenChange={setFormOpen}
        config={editing}
        onSubmit={handleSubmit}
      />

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="¿Eliminar este rango de alerta?"
        description={`Se eliminará "${deleting?.nombre}". Los productos que caían en este rango dejarán de clasificarse con este color.`}
        confirmLabel="Eliminar"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
