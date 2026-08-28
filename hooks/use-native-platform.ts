"use client";

import * as React from "react";
import { Capacitor } from "@capacitor/core";

/** true solo dentro de la app empaquetada (Capacitor); false en el navegador normal. */
export function useNativePlatform() {
  const [esNativo, setEsNativo] = React.useState(false);

  React.useEffect(() => {
    setEsNativo(Capacitor.isNativePlatform());
  }, []);

  return esNativo;
}
