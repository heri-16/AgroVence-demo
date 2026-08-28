"use client";

import * as React from "react";
import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { ChevronLeft, ChevronRight, Eye, Search, ShieldCheck, X } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DatePickerField } from "@/components/shared/date-picker-field";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import type { AccionAuditoria, Auditoria, Usuario } from "@/lib/types";

const HEADER_VERDE = "#1B6E3F";
const PAGE_SIZE = 15;

interface AuditoriaClientProps {
  auditoriaInicial: Auditoria[];
  usuarios: Usuario[];
}

interface Filtros {
  busqueda?: string;
  usuarioId?: string;
  accion?: AccionAuditoria;
  tabla?: string;
  fechaInicio?: string;
  fechaFin?: string;
}

const ACCION_LABEL: Record<AccionAuditoria, string> = {
  crear: "Creó",
  editar: "Editó",
  eliminar: "Eliminó",
  login: "Inició sesión",
  cambio_password: "Cambió contraseña",
};

const ACCION_VARIANT: Record<AccionAuditoria, "secondary" | "default" | "destructive" | "outline"> = {
  crear: "secondary",
  editar: "default",
  eliminar: "destructive",
  login: "outline",
  cambio_password: "outline",
};

const TABLA_LABEL: Record<string, string> = {
  productos: "Productos",
  lotes: "Lotes",
  movimientos: "Movimientos",
  sucursales: "Sucursales",
  usuarios: "Usuarios",
  configuracion_alertas: "Config. de alertas",
  configuracion_envios: "Config. de envíos",
  configuracion_smtp: "Config. de SMTP",
  auth: "Sesión",
};

function iniciales(nombre: string) {
  return nombre
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export function AuditoriaClient({ auditoriaInicial, usuarios }: AuditoriaClientProps) {
  const [filtros, setFiltros] = React.useState<Filtros>({});
  const [detalle, setDetalle] = React.useState<Auditoria | null>(null);
  const [pagina, setPagina] = React.useState(1);

  const tablas = React.useMemo(
    () => Array.from(new Set(auditoriaInicial.map((a) => a.tabla))).sort(),
    [auditoriaInicial]
  );

  const filtradas = React.useMemo(() => {
    const busqueda = filtros.busqueda?.trim().toLowerCase();
    return auditoriaInicial.filter((a) => {
      if (busqueda && !a.descripcion.toLowerCase().includes(busqueda)) return false;
      if (filtros.usuarioId && a.usuarioId !== filtros.usuarioId) return false;
      if (filtros.accion && a.accion !== filtros.accion) return false;
      if (filtros.tabla && a.tabla !== filtros.tabla) return false;
      if (filtros.fechaInicio && a.fecha.slice(0, 10) < filtros.fechaInicio) return false;
      if (filtros.fechaFin && a.fecha.slice(0, 10) > filtros.fechaFin) return false;
      return true;
    });
  }, [auditoriaInicial, filtros]);

  React.useEffect(() => setPagina(1), [filtros]);
  const totalPaginas = Math.max(1, Math.ceil(filtradas.length / PAGE_SIZE));
  React.useEffect(() => {
    if (pagina > totalPaginas) setPagina(totalPaginas);
  }, [pagina, totalPaginas]);
  const paginadas = React.useMemo(
    () => filtradas.slice((pagina - 1) * PAGE_SIZE, pagina * PAGE_SIZE),
    [filtradas, pagina]
  );

  const hayFiltros = !!(
    filtros.busqueda ||
    filtros.usuarioId ||
    filtros.accion ||
    filtros.tabla ||
    filtros.fechaInicio ||
    filtros.fechaFin
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-emerald-600 text-primary-foreground shadow-sm">
          <ShieldCheck className="size-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Auditoría</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Quién hizo qué y cuándo: inicios de sesión, altas, ediciones y eliminaciones en todo el
            sistema.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border bg-card p-3 shadow-xs sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar en la descripción..."
            className="pl-8"
            value={filtros.busqueda ?? ""}
            onChange={(e) => setFiltros({ ...filtros, busqueda: e.target.value })}
          />
        </div>

        <Select
          value={filtros.usuarioId ?? "todos"}
          onValueChange={(v) => setFiltros({ ...filtros, usuarioId: v === "todos" ? undefined : v })}
        >
          <SelectTrigger className="w-full sm:w-[170px]">
            <SelectValue placeholder="Usuario" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos los usuarios</SelectItem>
            {usuarios.map((u) => (
              <SelectItem key={u.id} value={u.id}>
                {u.nombre}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={filtros.accion ?? "todas"}
          onValueChange={(v) =>
            setFiltros({ ...filtros, accion: v === "todas" ? undefined : (v as AccionAuditoria) })
          }
        >
          <SelectTrigger className="w-full sm:w-[160px]">
            <SelectValue placeholder="Acción" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">Todas las acciones</SelectItem>
            {(Object.keys(ACCION_LABEL) as AccionAuditoria[]).map((a) => (
              <SelectItem key={a} value={a}>
                {ACCION_LABEL[a]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={filtros.tabla ?? "todas"}
          onValueChange={(v) => setFiltros({ ...filtros, tabla: v === "todas" ? undefined : v })}
        >
          <SelectTrigger className="w-full sm:w-[170px]">
            <SelectValue placeholder="Módulo" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">Todos los módulos</SelectItem>
            {tablas.map((t) => (
              <SelectItem key={t} value={t}>
                {TABLA_LABEL[t] ?? t}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex items-center gap-2">
          <div className="w-full sm:w-[190px]">
            <DatePickerField
              value={filtros.fechaInicio}
              onChange={(v) => setFiltros({ ...filtros, fechaInicio: v || undefined })}
              placeholder="Desde"
            />
          </div>
          <div className="w-full sm:w-[190px]">
            <DatePickerField
              value={filtros.fechaFin}
              onChange={(v) => setFiltros({ ...filtros, fechaFin: v || undefined })}
              placeholder="Hasta"
            />
          </div>
        </div>

        {hayFiltros && (
          <Button variant="ghost" size="sm" onClick={() => setFiltros({})} className="gap-1">
            <X className="size-3.5" /> Limpiar
          </Button>
        )}
      </div>

      <p className="text-sm text-muted-foreground">
        {filtradas.length} registro{filtradas.length === 1 ? "" : "s"}
        {auditoriaInicial.length === 200 && " (se muestran los 200 más recientes)"}
      </p>

      {filtradas.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title={hayFiltros ? "Sin resultados" : "Aún no hay actividad registrada"}
          description={
            hayFiltros
              ? "No encontramos movimientos con los filtros aplicados."
              : "Aquí aparecerá cada inicio de sesión, alta, edición y eliminación del sistema."
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card shadow-xs">
          <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-b-0 hover:bg-transparent" style={{ backgroundColor: HEADER_VERDE }}>
                <TableHead className="font-semibold text-white">Fecha</TableHead>
                <TableHead className="font-semibold text-white">Usuario</TableHead>
                <TableHead className="font-semibold text-white">Acción</TableHead>
                <TableHead className="font-semibold text-white">Módulo</TableHead>
                <TableHead className="font-semibold text-white">Descripción</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginadas.map((a) => (
                <TableRow key={a.id} className="relative transition-shadow hover:z-10 hover:shadow-md">
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {format(parseISO(a.fecha), "d MMM yyyy, HH:mm", { locale: es })}
                  </TableCell>
                  <TableCell className="font-medium">
                    <span className="inline-flex items-center gap-1.5">
                      <Avatar size="sm">
                        <AvatarFallback className="bg-primary/10 text-[10px] font-medium text-primary">
                          {iniciales(a.usuarioNombre)}
                        </AvatarFallback>
                      </Avatar>
                      {a.usuarioNombre}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge variant={ACCION_VARIANT[a.accion]}>{ACCION_LABEL[a.accion]}</Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{TABLA_LABEL[a.tabla] ?? a.tabla}</TableCell>
                  <TableCell className="max-w-md truncate text-muted-foreground">{a.descripcion}</TableCell>
                  <TableCell>
                    {(a.datosAnteriores || a.datosNuevos) && (
                      <Button variant="ghost" size="icon-sm" onClick={() => setDetalle(a)} title="Ver detalle">
                        <Eye className="size-4" />
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          </div>

          {totalPaginas > 1 && (
            <div className="flex items-center justify-end gap-3 border-t px-3 py-2.5 text-sm text-muted-foreground">
              <span>
                Página {pagina} de {totalPaginas}
              </span>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="icon-sm"
                  disabled={pagina <= 1}
                  onClick={() => setPagina((p) => Math.max(1, p - 1))}
                  aria-label="Página anterior"
                >
                  <ChevronLeft className="size-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon-sm"
                  disabled={pagina >= totalPaginas}
                  onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
                  aria-label="Página siguiente"
                >
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      <Dialog open={!!detalle} onOpenChange={(open) => !open && setDetalle(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{detalle?.descripcion}</DialogTitle>
            <DialogDescription>
              {detalle && format(parseISO(detalle.fecha), "d MMM yyyy, HH:mm", { locale: es })}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-1 text-xs font-medium text-muted-foreground">Antes</p>
              <pre className="max-h-80 overflow-auto rounded-lg bg-muted p-3 text-xs">
                {detalle?.datosAnteriores ? JSON.stringify(detalle.datosAnteriores, null, 2) : "—"}
              </pre>
            </div>
            <div>
              <p className="mb-1 text-xs font-medium text-muted-foreground">Después</p>
              <pre className="max-h-80 overflow-auto rounded-lg bg-muted p-3 text-xs">
                {detalle?.datosNuevos ? JSON.stringify(detalle.datosNuevos, null, 2) : "—"}
              </pre>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
