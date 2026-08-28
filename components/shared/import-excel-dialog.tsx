"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, Download, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { descargarPlantillaExcel, leerExcel } from "@/lib/excel";

export interface FilaImportada<T> {
  fila: number;
  datos?: T;
  error?: string;
}

interface ImportExcelDialogProps<T> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  templateFileName: string;
  templateHeaders: string[];
  parseRow: (fila: Record<string, string>, numeroFila: number) => FilaImportada<T>;
  onConfirm: (filas: T[]) => void;
  /** Campos que no van en el Excel (para evitar errores de captura, ej. sucursal):
   * se piden una sola vez después de subir el archivo y aplican a todas las filas. */
  extra?: {
    contenido: React.ReactNode;
    valido: boolean;
  };
}

export function ImportExcelDialog<T>({
  open,
  onOpenChange,
  title,
  description,
  templateFileName,
  templateHeaders,
  parseRow,
  onConfirm,
  extra,
}: ImportExcelDialogProps<T>) {
  const [procesando, setProcesando] = React.useState(false);
  const [resultado, setResultado] = React.useState<FilaImportada<T>[] | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!open) {
      setResultado(null);
      if (inputRef.current) inputRef.current.value = "";
    }
  }, [open]);

  async function handleFile(file: File) {
    setProcesando(true);
    setResultado(null);
    try {
      const filas = await leerExcel(file);
      if (filas.length === 0) {
        toast.error("El archivo no tiene filas de datos.");
        return;
      }
      // La fila 1 del archivo es el encabezado; los datos inician en la fila 2.
      setResultado(filas.map((fila, i) => parseRow(fila, i + 2)));
    } catch {
      toast.error("No se pudo leer el archivo", {
        description: "Verifica que sea un archivo .xlsx válido y que uses la plantilla.",
      });
    } finally {
      setProcesando(false);
    }
  }

  const validos = resultado?.filter((r) => r.datos).map((r) => r.datos as T) ?? [];
  const invalidos = resultado?.filter((r) => r.error) ?? [];

  function handleConfirm() {
    onConfirm(validos);
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={() =>
              descargarPlantillaExcel(templateFileName, templateHeaders)
            }
          >
            <Download /> Descargar plantilla Excel
          </Button>

          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
            }}
          />
          <Button
            type="button"
            className="w-full"
            onClick={() => inputRef.current?.click()}
            disabled={procesando}
          >
            {procesando ? <Loader2 className="animate-spin" /> : <Upload />}
            Seleccionar archivo Excel
          </Button>

          {resultado && (
            <div className="space-y-2 rounded-md border p-3 text-sm">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="size-4 shrink-0" /> {validos.length} fila
                {validos.length === 1 ? "" : "s"} lista{validos.length === 1 ? "" : "s"} para importar
              </div>
              {invalidos.length > 0 && (
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
                    <AlertCircle className="size-4 shrink-0" /> {invalidos.length} fila
                    {invalidos.length === 1 ? "" : "s"} con errores (se omitirán)
                  </div>
                  <ul className="max-h-32 space-y-0.5 overflow-y-auto text-xs text-muted-foreground">
                    {invalidos.slice(0, 30).map((r) => (
                      <li key={r.fila}>
                        Fila {r.fila}: {r.error}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {resultado && extra && <div className="space-y-3 rounded-md border p-3">{extra.contenido}</div>}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={handleConfirm}
            disabled={validos.length === 0 || (!!extra && !extra.valido)}
          >
            Importar{validos.length > 0 ? ` (${validos.length})` : ""}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
