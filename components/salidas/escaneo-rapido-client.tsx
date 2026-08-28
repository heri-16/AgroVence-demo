"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Capacitor } from "@capacitor/core";
import { CheckCircle2, Loader2, RotateCw, X, XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useSesion } from "@/components/layout/session-provider";
import { useContinuousBarcodeScanner } from "@/hooks/use-continuous-barcode-scanner";
import { createClient } from "@/lib/supabase/client";
import { siguienteFolio } from "@/lib/selectors";
import { cn } from "@/lib/utils";
import type { Lote, Movimiento } from "@/lib/types";

interface ResumenProducto {
  productoId: string;
  productoNombre: string;
  cantidad: number;
}

interface EscaneoRapidoClientProps {
  lotes: Lote[];
  salidasIniciales: Movimiento[];
}

/** Ventana durante la que se ignora un mismo código repetido (la cámara sigue
 * detectando la misma etiqueta en varios cuadros mientras está frente a ella). */
const VENTANA_REPETIDO_MS = 2500;

/**
 * Salida rápida por código: pantalla de la app móvil donde cada código
 * escaneado genera automáticamente una salida de 1 unidad con motivo "Venta",
 * sin mostrar ningún formulario ni requerir tocar ningún botón. El escáner
 * permanece abierto entre lecturas y muestra un contador de cuántas salidas
 * se han generado en la sesión.
 */
export function EscaneoRapidoClient({ lotes, salidasIniciales }: EscaneoRapidoClientProps) {
  const router = useRouter();
  const { usuario } = useSesion();

  const lotesRef = React.useRef<Lote[]>(lotes);
  const folioBaseRef = React.useRef<Movimiento[]>(salidasIniciales);
  const ultimoCodigoRef = React.useRef<{ codigo: string; ts: number } | null>(null);
  const flashTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Procesa un escaneo a la vez: si dos códigos distintos llegan casi juntos
   * (dos productos escaneados muy rápido), sin esto ambos calculan el folio
   * a partir del mismo estado y generan el mismo folio -> choca con el
   * unique constraint de la columna. Encolar evita la condición de carrera. */
  const colaRef = React.useRef<Promise<void>>(Promise.resolve());

  const [contadorTotal, setContadorTotal] = React.useState(0);
  const [resumen, setResumen] = React.useState<ResumenProducto[]>([]);
  const [flash, setFlash] = React.useState<{ tipo: "ok" | "error"; mensaje: string } | null>(null);

  function mostrarFlash(tipo: "ok" | "error", mensaje: string) {
    setFlash({ tipo, mensaje });
    if (flashTimeoutRef.current) clearTimeout(flashTimeoutRef.current);
    flashTimeoutRef.current = setTimeout(() => setFlash(null), tipo === "ok" ? 1600 : 2800);
  }

  async function crearSalidaRapida(lote: Lote, folio: string) {
    const supabase = createClient();
    const { error: movError } = await supabase.from("movimientos").insert({
      tipo: "salida",
      producto_id: lote.productoId,
      lote_id: lote.id,
      cantidad: 1,
      unidad_medida: lote.unidadMedida,
      sucursal_id: lote.sucursalId,
      usuario_id: usuario.id,
      motivo: "Venta",
      folio,
      fecha: new Date().toISOString(),
      notas: null,
    });
    if (movError) return { error: movError.message };

    const { error: loteError } = await supabase
      .from("lotes")
      .update({ cantidad: lote.cantidad - 1 })
      .eq("id", lote.id);
    if (loteError) return { error: loteError.message };

    return { error: null };
  }

  const alEscanear = React.useCallback((codigo: string) => {
    const ahora = Date.now();
    if (
      ultimoCodigoRef.current &&
      ultimoCodigoRef.current.codigo === codigo &&
      ahora - ultimoCodigoRef.current.ts < VENTANA_REPETIDO_MS
    ) {
      return;
    }
    ultimoCodigoRef.current = { codigo, ts: ahora };

    // Encola el procesamiento real: si ya hay un escaneo en curso (otro
    // producto), este espera a que termine antes de calcular su folio.
    colaRef.current = colaRef.current.then(() => procesarEscaneo(codigo)).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function procesarEscaneo(codigo: string) {
    const lote = lotesRef.current.find(
      (l) => l.codigoBarras === codigo || l.lote.toLowerCase() === codigo.toLowerCase()
    );
    if (!lote) {
      mostrarFlash("error", `Código no reconocido: ${codigo}`);
      return;
    }
    if (lote.cantidad < 1) {
      mostrarFlash("error", `Sin existencia: ${lote.productoNombre}`);
      return;
    }

    const folio = siguienteFolio(folioBaseRef.current, "salida", lote.sucursalId);
    const { error } = await crearSalidaRapida(lote, folio);
    if (error) {
      mostrarFlash("error", error);
      return;
    }

    lotesRef.current = lotesRef.current.map((l) =>
      l.id === lote.id ? { ...l, cantidad: l.cantidad - 1 } : l
    );
    folioBaseRef.current = [
      ...folioBaseRef.current,
      { tipo: "salida", folio, sucursalId: lote.sucursalId } as Movimiento,
    ];

    setContadorTotal((c) => c + 1);
    setResumen((prev) => {
      const idx = prev.findIndex((r) => r.productoId === lote.productoId);
      if (idx === -1) {
        return [{ productoId: lote.productoId, productoNombre: lote.productoNombre, cantidad: 1 }, ...prev];
      }
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      return [{ ...item, cantidad: item.cantidad + 1 }, ...next];
    });
    mostrarFlash("ok", `${lote.productoNombre} · ${folio}`);
  }

  const { iniciar, detener, activo } = useContinuousBarcodeScanner(alEscanear);
  const [iniciando, setIniciando] = React.useState(true);
  const [cerrando, setCerrando] = React.useState(false);
  const [esNativo, setEsNativo] = React.useState<boolean | null>(null);

  React.useEffect(() => {
    setEsNativo(Capacitor.isNativePlatform());
  }, []);

  React.useEffect(() => {
    if (esNativo !== true) return;
    let cancelado = false;
    (async () => {
      setIniciando(true);
      await iniciar();
      if (!cancelado) setIniciando(false);
    })();
    return () => {
      cancelado = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [esNativo]);

  function salir() {
    // Marca la salida antes de detener: `detener()` pone `activo` en false,
    // y sin esta bandera el overlay de "no se pudo iniciar la cámara"
    // alcanza a mostrarse un instante (es el mismo estado que usa un fallo
    // real) justo antes de navegar fuera de la pantalla.
    setCerrando(true);
    // No se espera a que termine: apagar la cámara nativa (stopScan) puede
    // tardar unos segundos en algunos celulares y eso congelaba la pantalla
    // antes de salir. La clase que oculta el resto de la app se quita de
    // inmediato (es síncrono, antes del primer await dentro de detener()),
    // así que no hay parpadeo al navegar; el resto de la limpieza sigue en
    // segundo plano.
    void detener();
    router.push("/salidas");
    router.refresh();
  }

  if (esNativo === false) {
    return (
      <div className="flex min-h-svh flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="text-sm text-muted-foreground">
          El escaneo rápido de salidas solo está disponible dentro de la app móvil.
        </p>
        <Button type="button" variant="outline" onClick={() => router.push("/salidas")}>
          Volver a Salidas
        </Button>
      </div>
    );
  }

  async function reintentar() {
    setIniciando(true);
    await iniciar();
    setIniciando(false);
  }

  return (
    <div className="escaneo-rapido-overlay fixed inset-0 z-[100] flex flex-col">
      {/* Barra superior: cerrar + contador total ("el numerito dentro del scanner") */}
      <div
        className="flex items-center justify-between gap-3 bg-black/55 px-4 py-3 backdrop-blur-sm"
        style={{ paddingTop: "calc(0.75rem + env(safe-area-inset-top))" }}
      >
        <Button
          type="button"
          variant="secondary"
          size="icon"
          className="size-10 rounded-full"
          onClick={salir}
          aria-label="Cerrar escáner"
        >
          <X className="size-5" />
        </Button>
        <div className="flex flex-col items-center text-white">
          <span className="text-[11px] font-medium uppercase tracking-wide text-white/70">
            Salidas registradas
          </span>
          <span className="text-2xl font-bold leading-none tabular-nums">{contadorTotal}</span>
        </div>
        <div className="size-10" />
      </div>

      {/* Marco guía del escáner (visual, no interactivo) */}
      <div className="relative flex-1">
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[70%] max-w-80 -translate-x-1/2 -translate-y-1/2 rounded-3xl border-2 border-white/80"
          style={{ boxShadow: "0 0 0 9999px rgba(0,0,0,0.45)" }}
        />

        {!activo && !cerrando && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/70 px-6 text-center text-white">
            {iniciando ? (
              <>
                <Loader2 className="size-8 animate-spin" />
                <p className="text-sm text-white/80">Iniciando cámara…</p>
              </>
            ) : (
              <>
                <p className="text-sm text-white/80">
                  No se pudo iniciar la cámara. Revisa el permiso de cámara e inténtalo de nuevo.
                </p>
                <Button type="button" variant="secondary" onClick={reintentar}>
                  <RotateCw /> Reintentar
                </Button>
              </>
            )}
          </div>
        )}

        {flash && (
          <div
            className={cn(
              "absolute inset-x-4 top-4 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg",
              flash.tipo === "ok" ? "bg-emerald-600/90" : "bg-destructive/90"
            )}
          >
            {flash.tipo === "ok" ? (
              <CheckCircle2 className="size-5 shrink-0" />
            ) : (
              <XCircle className="size-5 shrink-0" />
            )}
            <span className="truncate">{flash.mensaje}</span>
          </div>
        )}
      </div>

      {/* Historial de la sesión: cuántas veces se generó salida por producto */}
      <div
        className="max-h-[35vh] overflow-y-auto bg-black/55 backdrop-blur-sm"
        style={{ paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom))" }}
      >
        {resumen.length === 0 ? (
          <p className="px-4 py-4 text-center text-sm text-white/70">
            Apunta la cámara al código de barras del producto para registrar la salida.
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-white/10 px-4">
            {resumen.map((r) => (
              <li key={r.productoId} className="flex items-center justify-between gap-3 py-2.5 text-white">
                <span className="truncate text-sm">{r.productoNombre}</span>
                <span className="shrink-0 rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold tabular-nums">
                  {r.cantidad}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
