"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { UserPlus, Users } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { UsuarioCards } from "@/components/usuarios/usuario-cards";
import { UsuarioForm, type UsuarioFormValues } from "@/components/usuarios/usuario-form";
import { useSesion } from "@/components/layout/session-provider";
import { createClient } from "@/lib/supabase/client";
import type { Usuario } from "@/lib/types";

interface UsuariosClientProps {
  usuariosIniciales: Usuario[];
}

export function UsuariosClient({ usuariosIniciales }: UsuariosClientProps) {
  const router = useRouter();
  const [items, setItems] = React.useState<Usuario[]>(usuariosIniciales);
  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Usuario | null>(null);
  const [deleting, setDeleting] = React.useState<Usuario | null>(null);
  const { usuario: usuarioActual, sucursalActivaId } = useSesion();

  React.useEffect(() => setItems(usuariosIniciales), [usuariosIniciales]);

  // Nadie se elimina/desactiva a sí mismo, y un admin no tiene control sobre
  // un supervisor (ni para editarlo, ni desactivarlo, ni eliminarlo): eso es
  // exclusivo de otro supervisor. Esto solo evita el intento desde la UI; la
  // regla real vive en RLS (ver supabase/patch-019-*.sql).
  const esUnoMismo = React.useCallback((u: Usuario) => u.id === usuarioActual.id, [usuarioActual.id]);
  const esSupervisorProtegido = React.useCallback(
    (u: Usuario) => u.rol === "supervisor" && usuarioActual.rol !== "supervisor",
    [usuarioActual.rol]
  );

  // El switcher de sucursal del topbar acota qué usuarios se muestran (RLS ya
  // restringe qué filas llegan aquí para admin/almacenista; esto es solo para
  // que el supervisor pueda ver "una sucursal" en vez de "todas").
  const usuariosDeLaSucursal = React.useMemo(
    () =>
      sucursalActivaId ? items.filter((u) => u.sucursalIds.includes(sucursalActivaId)) : items,
    [items, sucursalActivaId]
  );

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(u: Usuario) {
    setEditing(u);
    setFormOpen(true);
  }

  function openDelete(u: Usuario) {
    if (esUnoMismo(u)) {
      toast.error("No puedes eliminarte a ti mismo");
      return;
    }
    if (esSupervisorProtegido(u)) {
      toast.error("No puedes eliminar a un supervisor", {
        description: "Solo otro supervisor puede hacerlo.",
      });
      return;
    }
    setDeleting(u);
  }

  async function handleSubmit(values: UsuarioFormValues) {
    if (editing) {
      if (esSupervisorProtegido(editing)) {
        toast.error("No puedes editar a un supervisor", {
          description: "Solo otro supervisor puede hacerlo.",
        });
        return;
      }
      if (esUnoMismo(editing) && !values.activo) {
        toast.error("No puedes desactivarte a ti mismo");
        return;
      }
      const supabase = createClient();
      const { error } = await supabase
        .from("usuarios")
        .update({
          nombre: values.nombre,
          email: values.email,
          rol: values.rol,
          permisos: values.permisos,
          activo: values.activo,
        })
        .eq("id", editing.id);
      if (error) {
        toast.error("No se pudo actualizar el usuario", { description: error.message });
        return;
      }

      await supabase.from("usuario_sucursales").delete().eq("usuario_id", editing.id);
      if (values.sucursalIds.length > 0) {
        const { error: sucError } = await supabase
          .from("usuario_sucursales")
          .insert(values.sucursalIds.map((sucursalId) => ({ usuario_id: editing.id, sucursal_id: sucursalId })));
        if (sucError) {
          toast.error("Usuario actualizado, pero no se pudieron guardar las sucursales", {
            description: sucError.message,
          });
        }
      }
      toast.success("Usuario actualizado", { description: values.nombre });
    } else {
      const res = await fetch("/api/usuarios/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("No se pudo crear el usuario", { description: data.error });
        return;
      }
      toast.success("El usuario ha sido creado", {
        description: "Deberá confirmar su correo al iniciar sesión (recuérdale revisar spam si no lo ve).",
      });
    }
    setFormOpen(false);
    setEditing(null);
    router.refresh();
  }

  async function handleToggleActivo(u: Usuario) {
    if (esUnoMismo(u)) {
      toast.error("No puedes desactivarte a ti mismo");
      return;
    }
    if (esSupervisorProtegido(u)) {
      toast.error("No puedes desactivar a un supervisor", {
        description: "Solo otro supervisor puede hacerlo.",
      });
      return;
    }
    const activo = !u.activo;
    setItems((prev) => prev.map((it) => (it.id === u.id ? { ...it, activo } : it)));
    const supabase = createClient();
    const { error } = await supabase.from("usuarios").update({ activo }).eq("id", u.id);
    if (error) {
      setItems((prev) => prev.map((it) => (it.id === u.id ? { ...it, activo: !activo } : it)));
      toast.error(`No se pudo ${activo ? "activar" : "desactivar"} el usuario`, {
        description: error.message,
      });
      return;
    }
    toast.success(activo ? "Usuario activado" : "Usuario desactivado", { description: u.nombre });
    router.refresh();
  }

  async function handleDelete() {
    if (!deleting) return;
    const supabase = createClient();
    const { error } = await supabase.from("usuarios").delete().eq("id", deleting.id);
    if (error) {
      toast.error("No se pudo eliminar el usuario", { description: error.message });
      setDeleting(null);
      return;
    }
    toast.success("Usuario eliminado", { description: deleting.nombre });
    setDeleting(null);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-emerald-600 text-primary-foreground shadow-sm">
            <Users className="size-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Usuarios y roles</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Administra quién tiene acceso a AgroVence, con qué rol y en qué sucursales.
            </p>
          </div>
        </div>
        <Button
          onClick={openCreate}
          className="bg-gradient-to-r from-primary to-emerald-600 shadow-sm transition-transform duration-200 hover:scale-105 hover:shadow-md active:scale-95"
        >
          <UserPlus /> Crear usuario
        </Button>
      </div>

      <UsuarioCards
        usuarios={usuariosDeLaSucursal}
        usuarioActual={usuarioActual}
        onEdit={openEdit}
        onEditPermisos={openEdit}
        onToggleActivo={handleToggleActivo}
        onDelete={openDelete}
        onCreate={openCreate}
      />

      <UsuarioForm
        open={formOpen}
        onOpenChange={setFormOpen}
        usuario={editing}
        onSubmit={handleSubmit}
      />

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="¿Eliminar este usuario?"
        description={`Se eliminará a "${deleting?.nombre}" y perderá acceso a AgroVence. Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
