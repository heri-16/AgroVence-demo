"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { StatusBar } from "@capacitor/status-bar";

import { AppSidebar } from "@/components/layout/app-sidebar";
import { Topbar } from "@/components/layout/topbar";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { useNativePlatform } from "@/hooks/use-native-platform";
import { useSyncStatusBar } from "@/hooks/use-sync-status-bar";

/** Configuración y administración quedan exclusivas del software de escritorio. */
const RUTAS_SOLO_ESCRITORIO = [
  "/configuracion",
  "/usuarios",
  "/sucursales",
];

/**
 * Decide el layout según la plataforma: sidebar de escritorio de siempre en
 * el navegador, o un shell tipo app (topbar simple + navegación inferior)
 * dentro de la app móvil empaquetada (Capacitor).
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const esNativo = useNativePlatform();
  const pathname = usePathname();
  const router = useRouter();

  React.useEffect(() => {
    if (!esNativo) return;
    if (RUTAS_SOLO_ESCRITORIO.some((ruta) => pathname.startsWith(ruta))) {
      router.replace("/dashboard");
    }
  }, [esNativo, pathname, router]);

  React.useEffect(() => {
    if (!esNativo) return;
    // Que el sistema reserve el espacio de la barra de estado (en vez de
    // dejar que el WebView dibuje debajo de ella) es más confiable que
    // depender de que el WebView soporte env(safe-area-inset-top) en CSS.
    StatusBar.setOverlaysWebView({ overlay: false }).catch(() => {});
  }, [esNativo]);

  useSyncStatusBar(esNativo);

  if (esNativo) {
    return (
      <div className="flex min-h-svh flex-col">
        <Topbar mostrarSidebarTrigger={false} />
        <main className="flex-1 p-4 pb-24">
          <div key={pathname} className="animate-in fade-in-0 slide-in-from-bottom-2 duration-300">
            {children}
          </div>
        </main>
        <MobileBottomNav />
      </div>
    );
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <Topbar />
        <main className="min-w-0 flex-1 p-4 sm:p-6">
          <div key={pathname} className="animate-in fade-in-0 slide-in-from-bottom-2 duration-300">
            {children}
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
