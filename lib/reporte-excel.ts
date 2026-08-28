// Construcción del workbook del reporte de inventario: sin dependencias de
// navegador (a diferencia de lib/excel.ts, que además sabe descargar/abrir el
// archivo con Capacitor). Así lo puede usar tanto el botón "Exportar Excel"
// del navegador como app/api/cron/enviar-reportes (server-side, adjunto de
// correo) sin arrastrar Capacitor/sonner al bundle del servidor.

import type ExcelJS from "exceljs";

/** Una fila de datos del reporte; colorHex resalta la última columna (ej. "Alerta"). */
export interface FilaReporte {
  valores: (string | number)[];
  colorHex?: string;
}

/** Agrega una hoja con encabezado en negrita y filas de datos a un workbook ya creado. */
export function agregarHojaReporte(
  workbook: ExcelJS.Workbook,
  nombreHoja: string,
  headers: string[],
  filas: FilaReporte[]
) {
  const sheet = workbook.addWorksheet(nombreHoja);
  sheet.addRow(headers);
  sheet.getRow(1).font = { bold: true };
  sheet.getRow(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFEEEEEE" },
  };

  for (const fila of filas) {
    const row = sheet.addRow(fila.valores);
    if (fila.colorHex) {
      const argb = `FF${fila.colorHex.replace("#", "").toUpperCase()}`;
      row.getCell(headers.length).fill = { type: "pattern", pattern: "solid", fgColor: { argb } };
    }
  }
  sheet.columns.forEach((col) => {
    col.width = 22;
  });

  return sheet;
}

/** Workbook vacío, sin hojas: quien lo pida decide qué hojas agregar (ver agregarHojaReporte). */
export async function crearWorkbookVacio() {
  const { default: ExcelJSLib } = await import("exceljs");
  return new ExcelJSLib.Workbook();
}

/** Crea un workbook nuevo con una primera hoja "Reporte" (headers + filas). Se le pueden agregar más hojas después. */
export async function crearReporteWorkbook(headers: string[], filas: FilaReporte[]) {
  const workbook = await crearWorkbookVacio();
  agregarHojaReporte(workbook, "Reporte", headers, filas);
  return workbook;
}

/** Genera el buffer .xlsx de un reporte de una sola hoja (headers + filas, con color en la última columna). */
export async function construirReporteExcelBuffer(
  headers: string[],
  filas: FilaReporte[]
): Promise<ArrayBuffer> {
  const workbook = await crearReporteWorkbook(headers, filas);
  return workbook.xlsx.writeBuffer();
}
