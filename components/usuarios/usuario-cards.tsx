"use client";

import { formatDistanceToNow, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import {
  Building2,
  Clock,
  MoreHorizontal,
  Pencil,
  Power,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/shared/empty-state";
import { ROL_AVATAR_GRADIENT, ROL_BADGE_CLASSES, ROL_DOT_CLASSES, ROL_LABELS } from "@/lib/roles";
import { useSucursales } from "@/components/layout/sucursales-provider";
import { useUsuariosConectados } from "@/components/layout/presence-provider";
import { getSucursalNombre } from "@/lib/selectors";
import { cn } from "@/lib/utils";
import type { Usuario } from "@/lib/types";

interface UsuarioCardsProps {
  usuarios: Usuario[];
  usuarioActual: Usuario;
  onEdit: (usuario: Usuario) => void;
  onEditPermisos: (usuario: Usuario) => void;
  onToggleActivo: (usuario: Usuario) => void;
  onDelete: (usuario: Usuario) => void;
  onCreate: () => void;
}

function iniciales(nombre: string) {
  return nombre
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export function UsuarioCards({
  usuarios,
  usuarioActual,
  onEdit,
  onEditPermisos,
  onToggleActivo,
  onDelete,
  onCreate,
}: UsuarioCardsProps) {
  const sucursales = useSucursales();
  const usuariosConectados = useUsuariosConectados();

  if (usuarios.length === 0) {
    return (
      <EmptyState
        icon={Users}
        title="Sin usuarios"
        description="Invita a tu primer usuario para comenzar a colaborar en AgroVence."
        action={
          <Button onClick={onCreate} size="sm">
            Invitar usuario
          </Button>
        }
      />
    );
  }

  return (
    <div className="grid animate-in fade-in-0 grid-cols-1 gap-4 duration-300 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {usuarios.map((u) => {
        const sucursalLabel =
          u.sucursalIds.length === 0
            ? "Sin sucursal"
            : u.sucursalIds.length === 1
              ? getSucursalNombre(u.sucursalIds[0], sucursales)
              : `${u.sucursalIds.length} sucursales`;

        // Nadie se elimina/desactiva a sí mismo, y solo un supervisor tiene
        // control sobre otro supervisor (un admin no puede editarlo, ni
        // desactivarlo, ni eliminarlo). La regla real vive en RLS; esto solo
        // evita mostrar acciones que el backend igualmente rechazaría.
        const esUnoMismo = u.id === usuarioActual.id;
        const esSupervisorProtegido = u.rol === "supervisor" && usuarioActual.rol !== "supervisor";
        const noPuedeEditar = esSupervisorProtegido;
        const noPuedeDesactivar = esUnoMismo || esSupervisorProtegido;
        const noPuedeEliminar = esUnoMismo || esSupervisorProtegido;

        return (
          <Card
            key={u.id}
            className="group gap-3 border-border/60 py-4 shadow-sm transition-all duration-200 ease-out hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg"
          >
            <CardContent className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="relative shrink-0">
                    <Avatar
                      size="lg"
                      className="shadow-sm ring-2 ring-background transition-transform duration-200 group-hover:scale-105"
                    >
                      <AvatarImage src={u.avatarUrl} alt={u.nombre} />
                      <AvatarFallback
                        className={cn(
                          "font-semibold text-white",
                          ROL_AVATAR_GRADIENT[u.rol]
                        )}
                      >
                        {iniciales(u.nombre)}
                      </AvatarFallback>
                    </Avatar>
                    {usuariosConectados.has(u.id) && (
                      <span
                        title="Conectado ahora"
                        className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-emerald-500 ring-2 ring-card"
                      />
                    )}
                    <span className="absolute -right-0.5 -bottom-0.5 flex size-3 items-center justify-center">
                      {u.activo && (
                        <span className="absolute inline-flex size-full motion-safe:animate-ping rounded-full bg-emerald-400 opacity-75" />
                      )}
                      <span
                        className={cn(
                          "relative inline-flex size-2.5 rounded-full ring-2 ring-card",
                          u.activo ? "bg-emerald-500" : "bg-muted-foreground/40"
                        )}
                      />
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold leading-tight">{u.nombre}</p>
                    <p className="truncate text-xs text-muted-foreground">{u.email}</p>
                  </div>
                </div>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="shrink-0 opacity-60 transition-opacity group-hover:opacity-100"
                    >
                      <MoreHorizontal className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      disabled={noPuedeEditar}
                      title={noPuedeEditar ? "Solo otro supervisor puede editarlo" : undefined}
                      onClick={() => onEdit(u)}
                    >
                      <Pencil /> Editar
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      disabled={noPuedeEditar}
                      title={noPuedeEditar ? "Solo otro supervisor puede editarlo" : undefined}
                      onClick={() => onEditPermisos(u)}
                    >
                      <ShieldCheck /> Permisos
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      disabled={noPuedeDesactivar}
                      title={
                        esUnoMismo
                          ? "No puedes desactivarte a ti mismo"
                          : noPuedeDesactivar
                            ? "Solo otro supervisor puede desactivarlo"
                            : undefined
                      }
                      onClick={() => onToggleActivo(u)}
                    >
                      <Power /> {u.activo ? "Desactivar" : "Activar"}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      disabled={noPuedeEliminar}
                      title={
                        esUnoMismo
                          ? "No puedes eliminarte a ti mismo"
                          : noPuedeEliminar
                            ? "Solo otro supervisor puede eliminarlo"
                            : undefined
                      }
                      onClick={() => onDelete(u)}
                    >
                      <Trash2 /> Eliminar
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Badge
                  className={cn(
                    "gap-1 border py-0.5 text-[11px] font-medium",
                    ROL_BADGE_CLASSES[u.rol]
                  )}
                >
                  <span className={cn("size-1.5 rounded-full", ROL_DOT_CLASSES[u.rol])} />
                  {ROL_LABELS[u.rol]}
                </Badge>
                <span className="text-[11px] font-medium text-muted-foreground">
                  {u.activo ? "Activo" : "Inactivo"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 border-t pt-3 text-xs text-muted-foreground">
                <span className="flex min-w-0 items-center gap-1.5">
                  <Building2 className="size-3.5 shrink-0" />
                  <span className="truncate">{sucursalLabel}</span>
                </span>
                <span className="flex shrink-0 items-center gap-1.5">
                  <Clock className="size-3.5" />
                  {u.ultimoAcceso
                    ? formatDistanceToNow(parseISO(u.ultimoAcceso), { addSuffix: true, locale: es })
                    : "Nunca"}
                </span>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
