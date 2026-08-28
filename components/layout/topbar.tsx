"use client";

import Link from "next/link";
import { Building2, LifeBuoy, LogOut, Settings, User } from "lucide-react";

import { SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { ColorThemeToggle } from "@/components/layout/color-theme-toggle";
import { useSesion } from "@/components/layout/session-provider";
import { useLogout } from "@/hooks/use-logout";
import { NotificationsPopover } from "@/components/layout/notifications-popover";
import { useNativePlatform } from "@/hooks/use-native-platform";
import { ROL_LABELS } from "@/lib/roles";

function iniciales(nombre: string) {
  return nombre
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

interface TopbarProps {
  /** false dentro de la app móvil: ahí no hay <SidebarProvider> (ver AppShell), así que no se
   * puede usar el hook de plataforma aquí mismo — provocaría un remount desincronizado que
   * renderiza <SidebarTrigger/> un instante sin su proveedor y truena la app. */
  mostrarSidebarTrigger?: boolean;
}

/** Radix <Select> no admite value="", así que "todas las sucursales" usa este id especial. */
const TODAS_LAS_SUCURSALES = "__todas__";

export function Topbar({ mostrarSidebarTrigger = true }: TopbarProps) {
  const { usuario, sucursalActiva, sucursalesDisponibles, puedeVerTodasLasSucursales, setSucursalActivaId } =
    useSesion();
  const logout = useLogout();
  const esNativo = useNativePlatform();
  const mostrarSwitcher = puedeVerTodasLasSucursales || sucursalesDisponibles.length > 1;

  return (
    <header
      className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b bg-background/95 px-3 backdrop-blur supports-[backdrop-filter]:bg-background/75 sm:px-4"
      style={{ paddingTop: "env(safe-area-inset-top)", height: "calc(3.5rem + env(safe-area-inset-top))" }}
    >
      {mostrarSidebarTrigger && (
        <>
          <SidebarTrigger />
          <Separator orientation="vertical" className="h-5" />
        </>
      )}

      {mostrarSwitcher ? (
        <Select
          value={sucursalActiva?.id ?? TODAS_LAS_SUCURSALES}
          onValueChange={(v) => setSucursalActivaId(v === TODAS_LAS_SUCURSALES ? null : v)}
        >
          <SelectTrigger size="sm" className="w-[190px] border-none shadow-none bg-transparent">
            <Building2 className="size-4 text-muted-foreground" />
            <SelectValue placeholder="Sucursal" />
          </SelectTrigger>
          <SelectContent>
            {puedeVerTodasLasSucursales && (
              <SelectItem value={TODAS_LAS_SUCURSALES}>Todas las sucursales</SelectItem>
            )}
            {sucursalesDisponibles.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.nombre}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Building2 className="size-4" />
          {sucursalActiva?.nombre}
        </div>
      )}

      <div className="ml-auto flex items-center gap-1">
        <NotificationsPopover />
        <ColorThemeToggle />
        <ThemeToggle />
        <Separator orientation="vertical" className="h-5 mx-1" />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="gap-2 px-1.5">
              <Avatar className="size-6">
                <AvatarImage src={usuario.avatarUrl} alt={usuario.nombre} />
                <AvatarFallback className="text-[10px]">
                  {iniciales(usuario.nombre)}
                </AvatarFallback>
              </Avatar>
              <span className="hidden text-sm font-medium sm:inline">{usuario.nombre}</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="flex flex-col">
              <span className="font-medium">{usuario.nombre}</span>
              <span className="text-xs font-normal text-muted-foreground">
                {ROL_LABELS[usuario.rol]} · {usuario.email}
              </span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/perfil">
                <User className="mr-2 size-4" /> Mi perfil
              </Link>
            </DropdownMenuItem>
            {esNativo && (
              <DropdownMenuItem asChild>
                <Link href="/ayuda">
                  <LifeBuoy className="mr-2 size-4" /> Soporte técnico
                </Link>
              </DropdownMenuItem>
            )}
            {!esNativo && (
              <DropdownMenuItem asChild>
                <Link href="/configuracion">
                  <Settings className="mr-2 size-4" /> Configuración
                </Link>
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={logout}>
              <LogOut className="mr-2 size-4" /> Cerrar sesión
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
