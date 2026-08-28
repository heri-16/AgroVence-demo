"use client";

import * as React from "react";

/**
 * Desactiva el menú contextual del navegador (clic derecho) para que la app
 * se sienta como una aplicación de escritorio nativa una vez empaquetada en
 * un .exe, en vez de una página web. No bloquea DevTools ni ver-código-fuente:
 * eso se controla desde el wrapper nativo (Electron/Tauri), no desde el navegador.
 */
export function AppShellGuard() {
  React.useEffect(() => {
    const bloquearMenuContextual = (e: MouseEvent) => e.preventDefault();
    document.addEventListener("contextmenu", bloquearMenuContextual);
    return () => document.removeEventListener("contextmenu", bloquearMenuContextual);
  }, []);

  return null;
}
