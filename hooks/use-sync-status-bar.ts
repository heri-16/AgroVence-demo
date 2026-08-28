"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { StatusBar, Style } from "@capacitor/status-bar";
import { useColorTheme } from "@/hooks/use-color-theme";

/**
 * Mantiene el color de fondo de la barra de estado nativa igual al de la app
 * (`--background`), y ajusta el color de sus íconos (hora, batería, etc.)
 * según claro/oscuro — así se ve integrada, como una app de pantalla
 * completa, en vez de una franja negra fija arriba. Se reactualiza cada vez
 * que cambia el modo claro/oscuro o la paleta de color.
 */
export function useSyncStatusBar(activo: boolean) {
  const { resolvedTheme } = useTheme();
  const { colorTheme } = useColorTheme();

  React.useEffect(() => {
    if (!activo) return;

    // Espera un frame: next-themes y el tema de color acaban de mutar el DOM
    // (clase .dark / atributo data-color-theme) y el navegador necesita
    // recalcular los custom properties antes de que getComputedStyle los vea.
    const raf = requestAnimationFrame(() => {
      const fondo = getComputedStyle(document.documentElement)
        .getPropertyValue("--background")
        .trim();
      if (!fondo) return;
      StatusBar.setBackgroundColor({ color: fondo }).catch(() => {});
      StatusBar.setStyle({ style: resolvedTheme === "dark" ? Style.Dark : Style.Light }).catch(
        () => {}
      );
    });

    return () => cancelAnimationFrame(raf);
  }, [activo, resolvedTheme, colorTheme]);
}
