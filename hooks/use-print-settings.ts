"use client";

import * as React from "react";
import {
  CONFIGURACION_IMPRESION_DEFAULT,
  guardarConfiguracionImpresion,
  leerConfiguracionImpresion,
  type ConfiguracionImpresion,
} from "@/lib/print-settings";

/** Lee y persiste la configuración de impresión de etiquetas en localStorage. */
export function usePrintSettings() {
  const [config, setConfig] = React.useState<ConfiguracionImpresion>(
    CONFIGURACION_IMPRESION_DEFAULT
  );
  const [cargado, setCargado] = React.useState(false);

  React.useEffect(() => {
    setConfig(leerConfiguracionImpresion());
    setCargado(true);
  }, []);

  function guardar(nuevaConfig: ConfiguracionImpresion) {
    setConfig(nuevaConfig);
    guardarConfiguracionImpresion(nuevaConfig);
  }

  return { config, guardar, cargado };
}
