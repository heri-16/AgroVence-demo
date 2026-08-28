"use client";

import * as React from "react";
import {
  COLOR_THEME_DEFAULT,
  COLOR_THEME_STORAGE_KEY,
  type ColorThemeId,
} from "@/lib/color-theme";

function leerColorThemeGuardado(): ColorThemeId {
  if (typeof window === "undefined") return COLOR_THEME_DEFAULT;
  const guardado = localStorage.getItem(COLOR_THEME_STORAGE_KEY) as ColorThemeId | null;
  return guardado ?? COLOR_THEME_DEFAULT;
}

/**
 * Lee, aplica y persiste el tema de color (paleta) en localStorage, independiente
 * de claro/oscuro. El estado se inicializa de forma perezosa leyendo localStorage
 * (sin esperar a un efecto), y un efecto reaplica el atributo data-color-theme en
 * <html> cada vez que el estado cambia: así, si algo llega a limpiar ese atributo
 * después de hidratar (se vio pasar de "pizarra" a "verde" un instante tras abrir
 * la app empaquetada), este hook lo vuelve a corregir en vez de dejarlo desincronizado
 * del selector de paleta.
 */
export function useColorTheme() {
  const [colorTheme, setColorThemeState] = React.useState<ColorThemeId>(leerColorThemeGuardado);

  React.useEffect(() => {
    if (colorTheme === COLOR_THEME_DEFAULT) {
      document.documentElement.removeAttribute("data-color-theme");
    } else {
      document.documentElement.setAttribute("data-color-theme", colorTheme);
    }
  }, [colorTheme]);

  function setColorTheme(id: ColorThemeId) {
    setColorThemeState(id);
    localStorage.setItem(COLOR_THEME_STORAGE_KEY, id);
  }

  return { colorTheme, setColorTheme };
}
