"use client";

import { Building2, MapPin, MoreHorizontal, Package, Pencil, Phone, Plus, Power, Trash2, User } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/shared/empty-state";
import { cn } from "@/lib/utils";
import type { Sucursal } from "@/lib/types";

interface SucursalCardsProps {
  sucursales: Sucursal[];
  lotesPorSucursal: Record<string, number>;
  onEdit: (sucursal: Sucursal) => void;
  onToggleActiva: (sucursal: Sucursal) => void;
  onDelete: (sucursal: Sucursal) => void;
  onCreate: () => void;
}

export function SucursalCards({
  sucursales,
  lotesPorSucursal,
  onEdit,
  onToggleActiva,
  onDelete,
  onCreate,
}: SucursalCardsProps) {
  if (sucursales.length === 0) {
    return (
      <EmptyState
        icon={Building2}
        title="Sin sucursales"
        description="Registra tu primera sucursal para comenzar a organizar tu inventario."
        action={
          <Button onClick={onCreate} size="sm">
            <Plus /> Agregar sucursal
          </Button>
        }
      />
    );
  }

  return (
    <div className="grid animate-in fade-in-0 grid-cols-1 gap-4 duration-300 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {sucursales.map((s) => {
        const totalLotes = lotesPorSucursal[s.id] ?? 0;

        return (
          <Card
            key={s.id}
            className="group gap-3 border-border/60 py-4 shadow-sm transition-all duration-200 ease-out hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg"
          >
            <CardContent className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="relative shrink-0">
                    <div className="flex size-10 items-center justify-center rounded-full bg-gradient-to-br from-primary to-emerald-600 text-primary-foreground shadow-sm ring-2 ring-background transition-transform duration-200 group-hover:scale-105">
                      <Building2 className="size-4.5" />
                    </div>
                    <span className="absolute -right-0.5 -bottom-0.5 flex size-3 items-center justify-center">
                      {s.activa && (
                        <span className="absolute inline-flex size-full motion-safe:animate-ping rounded-full bg-emerald-400 opacity-75" />
                      )}
                      <span
                        className={cn(
                          "relative inline-flex size-2.5 rounded-full ring-2 ring-card",
                          s.activa ? "bg-emerald-500" : "bg-muted-foreground/40"
                        )}
                      />
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold leading-tight">{s.nombre}</p>
                    {(s.ciudad || s.estado) && (
                      <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                        <MapPin className="size-3 shrink-0" />
                        {[s.ciudad, s.estado].filter(Boolean).join(", ")}
                      </p>
                    )}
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
                    <DropdownMenuItem onClick={() => onEdit(s)}>
                      <Pencil /> Editar
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onToggleActiva(s)}>
                      <Power /> {s.activa ? "Desactivar" : "Activar"}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem variant="destructive" onClick={() => onDelete(s)}>
                      <Trash2 /> Eliminar
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Badge
                  className={cn(
                    "gap-1 border py-0.5 text-[11px] font-medium",
                    s.activa
                      ? "border-emerald-200 bg-emerald-100 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-400"
                      : "border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-500/30 dark:bg-slate-500/15 dark:text-slate-400"
                  )}
                >
                  <span
                    className={cn("size-1.5 rounded-full", s.activa ? "bg-emerald-500" : "bg-slate-400")}
                  />
                  {s.activa ? "Activa" : "Inactiva"}
                </Badge>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                  <Package className="size-3" />
                  {totalLotes} lote{totalLotes === 1 ? "" : "s"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 border-t pt-3 text-xs text-muted-foreground">
                <span className="flex min-w-0 items-center gap-1.5">
                  <User className="size-3.5 shrink-0" />
                  <span className="truncate">{s.encargado || "Sin encargado"}</span>
                </span>
                <span className="flex shrink-0 items-center gap-1.5">
                  <Phone className="size-3.5" />
                  {s.telefono || "—"}
                </span>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
