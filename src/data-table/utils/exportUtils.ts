import type { ColumnDef } from '../types';
import { formatCell, getCellValue, getVisibleColumns } from './tableLogic';
import { coerceNumber } from './numberFormat';
import { toIsoDate } from './jalaliDate';

export type ExportFormat = 'xlsx' | 'pdf' | 'csv' | 'json';

export const EXPORT_FORMATS: ReadonlyArray<ExportFormat> = ['xlsx', 'pdf', 'csv', 'json'];

export type ExportCell = string | number | null;

export interface ExportTable {
  readonly headers: string[];
  readonly rows: ExportCell[][];
}

export interface PdfFontOptions {
  /** URL of a TTF that contains Persian glyphs (jsPDF's built-in fonts do not). */
  readonly url: string;
  /** Name the font is registered under inside the PDF. */
  readonly family: string;
}

export interface ExportOptions {
  /** File name without extension. A `-YYYYMMDD` suffix is appended. */
  readonly fileName?: string;
  /** Printed above the PDF table and used as the XLSX sheet name. */
  readonly title?: string;
  readonly rtl?: boolean;
  readonly pdfFont?: PdfFontOptions;
}

export class ExportError extends Error {
  readonly format: ExportFormat;
  override readonly cause: unknown;
  constructor(format: ExportFormat, cause: unknown) {
    super(`Export to ${format} failed`);
    this.name = 'ExportError';
    this.format = format;
    this.cause = cause;
  }
}

const MIME: Record<ExportFormat, string> = {
  csv: 'text/csv;charset=utf-8',
  json: 'application/json;charset=utf-8',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pdf: 'application/pdf',
};

/* ------------------------------------------------------------------ */
/* Row -> table                                                        */
/* ------------------------------------------------------------------ */

function rawCell<T>(column: ColumnDef<T>, row: T): ExportCell {
  const value = getCellValue(row, column.key);
  if (value === null || value === undefined || value === '') return null;
  switch (column.type) {
    case 'number':
    case 'currency':
      return coerceNumber(value) ?? formatCell(column, row);
    case 'date':
      return toIsoDate(value) ?? formatCell(column, row);
    case 'string':
    case 'custom':
      return formatCell(column, row);
  }
}

/**
 * `raw`     -> machine-friendly: numbers stay numbers, dates are ISO, text/custom columns use
 *              their formatted label (so "paid" exports as the Persian status text).
 * `display` -> exactly what the table shows (Persian digits, Jalali dates). Used for PDF.
 *
 * Only visible columns are exported, in table order.
 */
export function buildExportTable<T>(
  rows: ReadonlyArray<T>,
  columns: ReadonlyArray<ColumnDef<T>>,
  mode: 'raw' | 'display',
): ExportTable {
  const visible = getVisibleColumns(columns);
  return {
    headers: visible.map((column) => column.title),
    rows: rows.map((row) =>
      visible.map((column) => (mode === 'display' ? formatCell(column, row) : rawCell(column, row))),
    ),
  };
}

/* ------------------------------------------------------------------ */
/* Text formats                                                        */
/* ------------------------------------------------------------------ */

/** Excel runs cells starting with these as formulas (CSV injection). */
const FORMULA_START = /^[=+\-@\t\r]/;

function escapeCsv(cell: ExportCell): string {
  if (cell === null) return '';
  let text = String(cell);
  if (typeof cell === 'string' && FORMULA_START.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** RFC 4180 with CRLF. The BOM is added by `exportRows` so Excel opens Persian text correctly. */
export function toCsv(table: ExportTable): string {
  return [table.headers, ...table.rows].map((line) => line.map(escapeCsv).join(',')).join('\r\n');
}

/** Array of objects keyed by `column.key`, holding the underlying (unformatted) row values. */
export function toJson<T>(rows: ReadonlyArray<T>, columns: ReadonlyArray<ColumnDef<T>>): string {
  const keys = getVisibleColumns(columns).map((column) => column.key);
  const records = rows.map((row) => Object.fromEntries(keys.map((key) => [key, getCellValue(row, key)])));
  return JSON.stringify(records, null, 2);
}

/* ------------------------------------------------------------------ */
/* Binary formats (libraries are loaded on demand)                     */
/* ------------------------------------------------------------------ */

async function buildXlsx(table: ExportTable, options: ExportOptions): Promise<Blob> {
  const XLSX = await import('xlsx');
  const sheet = XLSX.utils.aoa_to_sheet([table.headers, ...table.rows]);
  const book = XLSX.utils.book_new();
  // Sheet names: max 31 chars, no : \ / ? * [ ]
  const sheetName = (options.title ?? 'Sheet1').replace(/[:\\/?*[\]]/g, ' ').slice(0, 31) || 'Sheet1';
  XLSX.utils.book_append_sheet(book, sheet, sheetName);
  if (options.rtl) book.Workbook = { Views: [{ RTL: true }] };
  const bytes: ArrayBuffer = XLSX.write(book, { bookType: 'xlsx', type: 'array' });
  return new Blob([bytes], { type: MIME.xlsx });
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

async function buildPdf(table: ExportTable, options: ExportOptions): Promise<Blob> {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const doc = new jsPDF({ orientation: table.headers.length > 5 ? 'landscape' : 'portrait', unit: 'pt', format: 'a4' });

  let family = 'helvetica';
  if (options.pdfFont) {
    const response = await fetch(options.pdfFont.url);
    if (!response.ok) throw new Error(`Font request failed (${response.status})`);
    const base64 = arrayBufferToBase64(await response.arrayBuffer());
    const file = `${options.pdfFont.family}.ttf`;
    doc.addFileToVFS(file, base64);
    doc.addFont(file, options.pdfFont.family, 'normal');
    family = options.pdfFont.family;
  }
  doc.setFont(family, 'normal');

  const rtl = options.rtl === true;
  // jsPDF lays text out left-to-right; for an RTL table mirror the column order instead.
  const order = table.headers.map((_, index) => (rtl ? table.headers.length - 1 - index : index));
  const margin = 32;
  const pageWidth = doc.internal.pageSize.getWidth();

  if (options.title) {
    doc.setFontSize(13);
    doc.text(options.title, rtl ? pageWidth - margin : margin, 36, { align: rtl ? 'right' : 'left' });
  }

  autoTable(doc, {
    startY: options.title ? 50 : margin,
    margin: { left: margin, right: margin },
    head: [order.map((i) => table.headers[i])],
    body: table.rows.map((row) => order.map((i) => (row[i] === null ? '' : String(row[i])))),
    // autotable forces `isInputRtl: false` on every cell, which breaks Persian text (jsPDF shapes and
    // orders it on its own). An empty object drops that override so jsPDF detects the direction.
    styles: { font: family, fontSize: 9, halign: rtl ? 'right' : 'left', cellPadding: 5, textOptions: {} },
    headStyles: { font: family, fontStyle: 'normal', fillColor: [47, 111, 237] },
  });

  return doc.output('blob');
}

/* ------------------------------------------------------------------ */
/* Download                                                            */
/* ------------------------------------------------------------------ */

function stamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  // Revoking synchronously can cancel the download in some browsers.
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/**
 * Builds the file for `format` and triggers the browser download.
 * Throws `ExportError` (with the original error as `cause`) on any failure.
 */
export async function exportRows<T>(
  format: ExportFormat,
  rows: ReadonlyArray<T>,
  columns: ReadonlyArray<ColumnDef<T>>,
  options: ExportOptions = {},
): Promise<void> {
  try {
    let blob: Blob;
    switch (format) {
      case 'json':
        blob = new Blob([toJson(rows, columns)], { type: MIME.json });
        break;
      case 'csv':
        blob = new Blob(['\uFEFF', toCsv(buildExportTable(rows, columns, 'raw'))], { type: MIME.csv });
        break;
      case 'xlsx':
        blob = await buildXlsx(buildExportTable(rows, columns, 'raw'), options);
        break;
      case 'pdf':
        blob = await buildPdf(buildExportTable(rows, columns, 'display'), options);
        break;
    }
    downloadBlob(blob, `${options.fileName ?? 'export'}-${stamp(new Date())}.${format}`);
  } catch (error) {
    throw new ExportError(format, error);
  }
}
