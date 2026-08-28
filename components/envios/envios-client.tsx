"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Mail, Plus } from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/shared/page-header";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { EnvioTable } from "@/components/envios/envio-table";
import { EnvioForm, type EnvioFormValues } from "@/components/envios/envio-form";
import { SmtpConfigCard } from "@/components/envios/smtp-config-card";
import { createClient } from "@/lib/supabase/client";
import { calcularProximoEnvio } from "@/lib/envios";
import type { ConfiguracionEnvio, ConfiguracionSmtp } from "@/lib/types";

interface EnviosClientProps {
  configuracionInicial: ConfiguracionEnvio[];
  smtpInicial: ConfiguracionSmtp | null;
}

export function EnviosClient({ configuracionInicial, smtpInicial }: EnviosClientProps) {
  const router = useRouter();
  const [items, setItems] = React.useState<ConfiguracionEnvio[]>(configuracionInicial);
  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<ConfiguracionEnvio | null>(null);
  const [deleting, setDeleting] = React.useState<ConfiguracionEnvio | null>(null);

  React.useEffect(() => setItems(configuracionInicial), [configuracionInicial]);

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(envio: ConfiguracionEnvio) {
    setEditing(envio);
    setFormOpen(true);
  }

  async function handleSubmit(values: EnvioFormValues) {
    const supabase = createClient();
    const diaSemana = values.diaSemana as ConfiguracionEnvio["diaSemana"];
    const proximoEnvio = values.activo
      ? calcularProximoEnvio({ ...values, diaSemana })
      : null;
    const destinatarios = values.destinatarios.map((d) => d.email);

    const datos = {
      nombre: values.nombre,
      activo: values.activo,
      frecuencia: values.frecuencia,
      dia_semana: diaSemana ?? null,
      dia_mes: values.diaMes ?? null,
      hora: values.hora,
      sucursal_ids: values.sucursalIds,
      destinatarios,
      incluir_colores: values.incluirColores,
      incluir_stock_bajo: values.incluirStockBajo,
      proximo_envio: proximoEnvio,
    };

    if (editing) {
      const { error } = await supabase.from("configuracion_envios").update(datos).eq("id", editing.id);
      if (error) {
        toast.error("No se pudo actualizar el envío", { description: error.message });
        return;
      }
      toast.success("Envío actualizado", { description: values.nombre });
    } else {
      const { error } = await supabase.from("configuracion_envios").insert(datos);
      if (error) {
        toast.error("No se pudo crear el envío", { description: error.message });
        return;
      }
      toast.success("Envío creado", { description: values.nombre });
    }
    setFormOpen(false);
    setEditing(null);
    router.refresh();
  }

  async function handleDelete() {
    if (!deleting) return;
    const supabase = createClient();
    const { error } = await supabase.from("configuracion_envios").delete().eq("id", deleting.id);
    if (error) {
      toast.error("No se pudo eliminar el envío", { description: error.message });
      setDeleting(null);
      return;
    }
    toast.success("Envío eliminado", { description: deleting.nombre });
    setDeleting(null);
    router.refresh();
  }

  async function handleToggleActivo(envio: ConfiguracionEnvio) {
    const supabase = createClient();
    const activo = !envio.activo;
    const proximoEnvio = activo ? calcularProximoEnvio(envio) : null;
    setItems((prev) =>
      prev.map((e) => (e.id === envio.id ? { ...e, activo, proximoEnvio: proximoEnvio ?? undefined } : e))
    );
    const { error } = await supabase
      .from("configuracion_envios")
      .update({ activo, proximo_envio: proximoEnvio })
      .eq("id", envio.id);
    if (error) {
      toast.error("No se pudo actualizar el envío", { description: error.message });
    }
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Configuración de envíos"
        description="Programa el envío automático del reporte Excel de productos por correo."
        icon={Mail}
        actions={
          <Button
            onClick={openCreate}
            className="bg-gradient-to-r from-primary to-emerald-600 shadow-sm transition-transform duration-200 hover:scale-105 hover:shadow-md active:scale-95"
          >
            <Plus /> Nuevo envío
          </Button>
        }
      />

      <SmtpConfigCard smtp={smtpInicial} />

      <EnvioTable
        envios={items}
        onEdit={openEdit}
        onDelete={setDeleting}
        onToggleActivo={handleToggleActivo}
        onCreate={openCreate}
      />

      <EnvioForm open={formOpen} onOpenChange={setFormOpen} config={editing} onSubmit={handleSubmit} />

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="¿Eliminar esta configuración de envío?"
        description={`Se eliminará "${deleting?.nombre}". Dejará de enviarse el reporte automático asociado.`}
        confirmLabel="Eliminar"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
