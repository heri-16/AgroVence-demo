import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { toast } from "sonner";
import { construirReporteExcelBuffer, type FilaReporte } from "@/lib/reporte-excel";

export type { FilaReporte };

/** Convierte un Blob a base64 puro (sin el prefijo "data:...;base64,"). */
function blobABase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => resolve((reader.result as string).split(",")[1] ?? "");
    reader.readAsDataURL(blob);
  });
}

/**
 * Guarda el archivo en el almacenamiento privado de la app y abre la hoja
 * nativa de "compartir/abrir" (Android e iOS no descargan un blob de la
 * misma forma que un navegador de escritorio: sin esto el archivo se
 * generaba pero no había forma de verlo ni abrirlo).
 */
async function guardarYAbrirEnNativo(blob: Blob, nombreArchivo: string) {
  const data = await blobABase64(blob);
  await Filesystem.writeFile({ path: nombreArchivo, data, directory: Directory.Cache });
  const { uri } = await Filesystem.getUri({ path: nombreArchivo, directory: Directory.Cache });
  await Share.share({ title: nombreArchivo, files: [uri], dialogTitle: "Abrir o guardar archivo" });
}

/** Descarga un archivo en el navegador, o lo guarda y ofrece abrirlo dentro de la app móvil. */
async function descargarOAbrir(blob: Blob, nombreArchivo: string): Promise<boolean> {
  if (Capacitor.isNativePlatform()) {
    try {
      await guardarYAbrirEnNativo(blob, nombreArchivo);
      return true;
    } catch (error) {
      const mensaje = error instanceof Error ? error.message : String(error);
      console.error("[excel] No se pudo guardar/abrir el archivo:", error);
      // El usuario cerró la hoja de compartir sin elegir nada: no es un error.
      if (!/cancel/i.test(mensaje)) {
        toast.error("No se pudo abrir el archivo", { description: mensaje });
      }
      return false;
    }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = nombreArchivo;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return true;
}

/** Normaliza el valor de una celda de ExcelJS (texto, número, fecha, fórmula) a texto plano. */
export function celdaATexto(valor: unknown): string {
  if (valor === null || valor === undefined) return "";
  if (valor instanceof Date) return valor.toISOString().slice(0, 10);
  if (typeof valor === "object") {
    const v = valor as { text?: string; result?: unknown; richText?: { text: string }[] };
    if (v.richText) return v.richText.map((r) => r.text).join("");
    if (typeof v.result === "string" || typeof v.result === "number") return String(v.result);
    if (v.text) return v.text;
    return "";
  }
  return String(valor).trim();
}

/** Normaliza una fecha de celda de Excel ("AAAA-MM-DD" o "DD/MM/AAAA") a formato ISO "AAAA-MM-DD". */
export function normalizarFechaExcel(valor?: string): string | null {
  if (!valor) return null;
  const v = valor.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
  const m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) {
    const [, dia, mes, anio] = m;
    return `${anio}-${mes.padStart(2, "0")}-${dia.padStart(2, "0")}`;
  }
  return null;
}

/** Lee la primera hoja de un archivo .xlsx y regresa filas como objetos { encabezado: valor }. */
export async function leerExcel(file: File): Promise<Record<string, string>[]> {
  const { default: ExcelJS } = await import("exceljs");
  const buffer = await file.arrayBuffer();
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  const sheet = workbook.worksheets[0];
  if (!sheet) return [];

  const headers: string[] = [];
  sheet.getRow(1).eachCell({ includeEmpty: true }, (cell, colNumber) => {
    headers[colNumber - 1] = celdaATexto(cell.value).trim();
  });

  const filas: Record<string, string>[] = [];
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const obj: Record<string, string> = {};
    row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      const header = headers[colNumber - 1];
      if (header) obj[header] = celdaATexto(cell.value);
    });
    const tieneContenido = Object.values(obj).some((v) => v !== "");
    if (tieneContenido) filas.push(obj);
  });

  return filas;
}

/** Genera y descarga una plantilla .xlsx vacía, solo con encabezados. */
export async function descargarPlantillaExcel(
  nombreArchivo: string,
  headers: string[]
): Promise<boolean> {
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Plantilla");
  sheet.addRow(headers);
  sheet.getRow(1).font = { bold: true };
  sheet.columns.forEach((col) => {
    col.width = 22;
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  return descargarOAbrir(blob, nombreArchivo);
}

/** Genera y descarga un reporte .xlsx con datos reales (no una plantilla vacía). */
export async function descargarReporteExcel(
  nombreArchivo: string,
  headers: string[],
  filas: FilaReporte[]
): Promise<boolean> {
  const buffer = await construirReporteExcelBuffer(headers, filas);
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  return descargarOAbrir(blob, nombreArchivo);
}
