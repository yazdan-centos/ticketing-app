export interface NumberFormatOptions {
  /** Number of fraction digits (default 0). */
  fractionDigits?: number;
  /** Default `٬` when Persian digits are used, `,` otherwise. Pass `''` to disable grouping. */
  thousandsSeparator?: string;
  /** Default `٫` when Persian digits are used, `.` otherwise. */
  decimalSeparator?: string;
  /** Render digits as Persian (default true). */
  persianDigits?: boolean;
}

export interface CurrencyFormatOptions extends NumberFormatOptions {
  /** `$`, `تومان`, `ریال`, ... (default `تومان`). Pass `''` to omit. */
  symbol?: string;
  symbolPosition?: 'before' | 'after';
  /** Text between symbol and digits (default NBSP). Use `''` for `$100`. */
  symbolSpacing?: string;
}

const PERSIAN_ZERO = 0x06f0;
const ARABIC_INDIC_ZERO = 0x0660;

export function toPersianDigits(input: string | number): string {
  return String(input).replace(/\d/g, (digit) => String.fromCharCode(PERSIAN_ZERO + Number(digit)));
}

/**
 * Converts Persian/Arabic-Indic digits to Latin, Arabic decimal separator to `.`,
 * Arabic thousands separator / Arabic comma to `,`, and U+2212 minus to `-`.
 */
export function toLatinDigits(input: string): string {
  return input
    .replace(/[\u06F0-\u06F9]/g, (c) => String(c.charCodeAt(0) - PERSIAN_ZERO))
    .replace(/[\u0660-\u0669]/g, (c) => String(c.charCodeAt(0) - ARABIC_INDIC_ZERO))
    .replace(/\u066B/g, '.')
    .replace(/[\u066C\u060C]/g, ',')
    .replace(/\u2212/g, '-');
}

/**
 * Normalizes numeric text: accepts Persian/Latin digits, strips thousand separators and spaces.
 * Returns a Latin-digit string (possibly partial, e.g. `-` or `12.`) or `null` when the text
 * contains anything non-numeric (used to reject bad typing/paste).
 */
export function sanitizeNumericInput(raw: string): string | null {
  const cleaned = toLatinDigits(raw).replace(/[,\s\u00A0\u200C\u200E\u200F]/g, '');
  return /^-?\d*\.?\d*$/.test(cleaned) ? cleaned : null;
}

export function parseLocalizedNumber(raw: string): number | null {
  const cleaned = sanitizeNumericInput(raw);
  if (cleaned === null || !/\d/.test(cleaned)) return null;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

export function coerceNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string') return parseLocalizedNumber(value);
  return null;
}

interface FormattedParts {
  negative: boolean;
  digits: string;
}

function formatParts(value: number, options: NumberFormatOptions): FormattedParts | null {
  if (!Number.isFinite(value)) return null;
  const persian = options.persianDigits ?? true;
  const fractionDigits = Math.min(Math.max(Math.trunc(options.fractionDigits ?? 0), 0), 20);
  const thousands = options.thousandsSeparator ?? (persian ? '٬' : ',');
  const decimal = options.decimalSeparator ?? (persian ? '٫' : '.');

  const fixed = Math.abs(value).toFixed(fractionDigits);
  if (!/^\d+(\.\d+)?$/.test(fixed)) return { negative: value < 0, digits: String(Math.abs(value)) };

  const parts = fixed.split('.');
  const integerPart = parts[0] ?? '0';
  const fractionPart = parts[1];
  const grouped = thousands === '' ? integerPart : integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, () => thousands);
  const body = fractionPart === undefined ? grouped : `${grouped}${decimal}${fractionPart}`;
  const negative = value < 0 && Number(fixed) !== 0;
  return { negative, digits: persian ? toPersianDigits(body) : body };
}

export function formatNumber(value: number, options: NumberFormatOptions = {}): string {
  const parts = formatParts(value, options);
  if (parts === null) return '';
  return `${parts.negative ? '-' : ''}${parts.digits}`;
}

export function formatCurrency(value: number, options: CurrencyFormatOptions = {}): string {
  const { symbol = 'تومان', symbolPosition = 'after', symbolSpacing = '\u00A0', ...numberOptions } = options;
  const parts = formatParts(value, numberOptions);
  if (parts === null) return '';
  const sign = parts.negative ? '-' : '';
  if (symbol === '') return `${sign}${parts.digits}`;
  return symbolPosition === 'before'
    ? `${sign}${symbol}${symbolSpacing}${parts.digits}`
    : `${sign}${parts.digits}${symbolSpacing}${symbol}`;
}
