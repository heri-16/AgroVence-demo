declare global {
  interface Window {
    agrovenceDesktop?: { imprimir: () => Promise<void> };
  }
}

/**
 * Dispara la impresión de la página actual. Dentro del .exe de escritorio
 * (Electron), window.print() abre el diálogo nativo de Windows sin panel de
 * vista previa, así que se usa el puente expuesto por preload.js: genera un
 * PDF de la página y lo muestra en una ventana con el visor de Chromium
 * (ver AgroVence_Escritorio/main.js). En el navegador normal usa el diálogo
 * de impresión de siempre.
 */
export function imprimirPagina() {
  const puente = typeof window !== "undefined" ? window.agrovenceDesktop : undefined;
  if (puente) {
    Promise.resolve(puente.imprimir()).catch(() => window.print());
    return;
  }
  window.print();
}
