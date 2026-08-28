"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";

import { Brand } from "@/components/shared/brand";
import { navItems, itemsVisibles } from "@/components/layout/nav-config";
import { useSesion } from "@/components/layout/session-provider";
import { useLogout } from "@/hooks/use-logout";
import { ROL_LABELS } from "@/lib/roles";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";

function iniciales(nombre: string) {
  return nombre
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export function AppSidebar() {
  const pathname = usePathname();
  const { usuario, empresa } = useSesion();
  const logout = useLogout();

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="px-3 py-3">
        <Link href="/dashboard" className="group-data-[collapsible=icon]:hidden">
          <Brand size="md" />
        </Link>
        {empresa && (
          <p className="truncate px-0.5 pt-1 text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
            {empresa.nombre}
          </p>
        )}
        <Link
          href="/dashboard"
          className="hidden items-center justify-center group-data-[collapsible=icon]:flex"
        >
          <div className="relative size-7">
            <Image src="/logo.png" alt="AgroVence" fill className="object-contain" />
          </div>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1.5">
              {itemsVisibles(navItems, usuario).map((item) => {
                const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive}
                      tooltip={item.title}
                      className="data-active:bg-primary data-active:text-primary-foreground data-active:shadow-sm data-active:hover:bg-primary data-active:hover:text-primary-foreground"
                    >
                      <Link href={item.href}>
                        <item.icon />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="px-2 py-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild isActive={pathname === "/perfil"} tooltip="Mi perfil">
              <Link href="/perfil">
                <Avatar className="size-7">
                  <AvatarImage src={usuario.avatarUrl} alt={usuario.nombre} />
                  <AvatarFallback className="text-xs">{iniciales(usuario.nombre)}</AvatarFallback>
                </Avatar>
                <div className="flex flex-col leading-tight overflow-hidden">
                  <span className="truncate text-sm font-medium">{usuario.nombre}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {ROL_LABELS[usuario.rol]}
                  </span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip="Cerrar sesión"
              onClick={logout}
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <LogOut />
              <span>Cerrar sesión</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
