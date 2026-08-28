"use client";

import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { Mail, MoreHorizontal, PackageX, Pencil, Trash2 } from "lucide-react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AlertDot } from "@/components/shared/alert-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { DIA_SEMANA_LABELS, FRECUENCIA_LABELS } from "@/lib/constants";
import { useSucursales } from "@/components/layout/sucursales-provider";
import { getSucursalNombre } from "@/lib/selectors";
import type { ColorAlerta, ConfiguracionEnvio } from "@/lib/types";

interface EnvioTableProps {
  envios: ConfiguracionEnvio[];
  onEdit: (envio: ConfiguracionEnvio) => void;
  onDelete: (envio: ConfiguracionEnvio) => void;
  onToggleActivo: (envio: ConfiguracionEnvio) => void;
  onCreate: () => void;
}

function frecuenciaLabel(envio: ConfiguracionEnvio) {
  if (envio.frecuencia === "semanal" || envio.frecuencia === "quincenal") {
    const dia = envio.diaSemana != null ? DIA_SEMANA_LABELS[envio.diaSemana] : "";
    return `${FRECUENCIA_LABELS[envio.frecuencia]} · ${dia} · ${envio.hora}`;
  }
  if (envio.frecuencia === "mensual") {
    return `${FRECUENCIA_LABELS[envio.frecuencia]} · día ${envio.diaMes} · ${envio.hora}`;
  }
  return `${FRECUENCIA_LABELS[envio.frecuencia]} · ${envio.hora}`;
}

export function EnvioTable({ envios, onEdit, onDelete, onToggleActivo, onCreate }: EnvioTableProps) {
  const sucursales = useSucursales();

  if (envios.length === 0) {
    return (
      <EmptyState
        icon={Mail}
        title="Sin envíos configurados"
        description="Crea una configuración para enviar automáticamente el reporte Excel por correo."
        action={
          <Button onClick={onCreate} size="sm">
            Nuevo envío
          </Button>
        }
      />
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border bg-card shadow-xs">
      <Table>
        <TableHeader>
          <TableRow className="border-b-0 hover:bg-transparent" style={{ backgroundColor: "#1B6E3F" }}>
            <TableHead className="font-semibold text-white">Nombre</TableHead>
            <TableHead className="font-semibold text-white">Frecuencia</TableHead>
            <TableHead className="font-semibold text-white">Sucursales</TableHead>
            <TableHead className="font-semibold text-white">Alertas</TableHead>
            <TableHead className="font-semibold text-white">Próximo envío</TableHead>
            <TableHead className="font-semibold text-white">Activo</TableHead>
            <TableHead className="w-10" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {envios.map((envio) => (
            <TableRow key={envio.id} className="relative transition-shadow hover:z-10 hover:shadow-md">
              <TableCell>
                <div className="font-medium">{envio.nombre}</div>
                <div className="text-xs text-muted-foreground">
                  {envio.destinatarios.length} destinatario
                  {envio.destinatarios.length === 1 ? "" : "s"}
                </div>
              </TableCell>
              <TableCell className="text-muted-foreground">{frecuenciaLabel(envio)}</TableCell>
              <TableCell className="text-muted-foreground">
                {envio.sucursalIds.length === 0 ? (
                  <Badge variant="outline">Todas</Badge>
                ) : envio.sucursalIds.length === 1 ? (
                  getSucursalNombre(envio.sucursalIds[0], sucursales)
                ) : (
                  <Badge variant="outline">{envio.sucursalIds.length} sucursales</Badge>
                )}
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-1">
                  {(["rojo", "amarillo", "verde", "azul"] as ColorAlerta[])
                    .filter((c) => envio.incluirColores.includes(c))
                    .map((c) => (
                      <AlertDot key={c} color={c} />
                    ))}
                  {envio.incluirStockBajo && (
                    <PackageX className="size-3.5 text-muted-foreground" aria-label="Stock bajo" />
                  )}
                </div>
              </TableCell>
              <TableCell className="text-muted-foreground">
                {envio.proximoEnvio
                  ? format(parseISO(envio.proximoEnvio), "d MMM yyyy, HH:mm", { locale: es })
                  : "—"}
              </TableCell>
              <TableCell>
                <Switch checked={envio.activo} onCheckedChange={() => onToggleActivo(envio)} />
              </TableCell>
              <TableCell>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon-sm">
                      <MoreHorizontal className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => onEdit(envio)}>
                      <Pencil /> Editar
                    </DropdownMenuItem>
                    <DropdownMenuItem variant="destructive" onClick={() => onDelete(envio)}>
                      <Trash2 /> Eliminar
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
