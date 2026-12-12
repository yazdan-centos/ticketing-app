import { toPersianDigits } from './numberFormat';

export interface JalaliDate {
  year: number;
  month: number;
  day: number;
}

export interface GregorianDate {
  year: number;
  month: number;
  day: number;
}

export const JALALI_MIN_YEAR = 1;
export const JALALI_MAX_YEAR = 3000;

export const JALALI_MONTH_NAMES: readonly string[] = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
];

/** Saturday-first week, as used in Iran. */
export const JALALI_WEEKDAY_NAMES: readonly string[] = [
  'شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه',
];
export const JALALI_WEEKDAY_SHORT: readonly string[] = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];

/* ------------------------- Jalali calendar arithmetic ------------------------- */

const BREAKS: readonly number[] = [
  -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178,
];

function div(a: number, b: number): number {
  return Math.trunc(a / b);
}

function mod(a: number, b: number): number {
  return a - Math.trunc(a / b) * b;
}

interface JalCal {
  leap: number;
  gy: number;
  march: number;
}

function jalCal(jy: number): JalCal {
  const bl = BREAKS.length;
  const gy = jy + 621;
  let leapJ = -14;
  let jp = BREAKS[0];
  let jump = 0;
  if (jy < jp || jy >= BREAKS[bl - 1]) throw new RangeError(`Invalid Jalali year ${jy}`);
  for (let i = 1; i < bl; i += 1) {
    const jm = BREAKS[i];
    jump = jm - jp;
    if (jy < jm) break;
    leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }
  let n = jy - jp;
  leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;
  if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
  let leap = mod(mod(n + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;
  return { leap, gy, march };
}

function g2d(gy: number, gm: number, gd: number): number {
  let d =
    div((gy + div(gm - 8, 6) + 100100) * 1461, 4) +
    div(153 * mod(gm + 9, 12) + 2, 5) +
    gd -
    34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}

function d2g(jdn: number): GregorianDate {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const day = div(mod(i, 153), 5) + 1;
  const month = mod(div(i, 153), 12) + 1;
  const year = div(j, 1461) - 100100 + div(8 - month, 6);
  return { year, month, day };
}

function j2d(jy: number, jm: number, jd: number): number {
  const r = jalCal(jy);
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
}

function d2j(jdn: number): JalaliDate {
  const gy = d2g(jdn).year;
  let jy = gy - 621;
  const r = jalCal(jy);
  const jdn1f = g2d(gy, 3, r.march);
  let k = jdn - jdn1f;
  if (k >= 0) {
    if (k <= 185) {
      return { year: jy, month: 1 + div(k, 31), day: mod(k, 31) + 1 };
    }
    k -= 186;
  } else {
    jy -= 1;
    k += 179;
    if (r.leap === 1) k += 1;
  }
  return { year: jy, month: 7 + div(k, 30), day: mod(k, 30) + 1 };
}

/* ------------------------------- Public helpers ------------------------------- */

export function isLeapJalaliYear(year: number): boolean {
  return jalCal(year).leap === 0;
}

export function jalaliMonthLength(year: number, month: number): number {
  if (month <= 6) return 31;
  if (month <= 11) return 30;
  return isLeapJalaliYear(year) ? 30 : 29;
}

export function isValidJalaliDate(date: JalaliDate): boolean {
  const { year, month, day } = date;
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return false;
  if (year < JALALI_MIN_YEAR || year > JALALI_MAX_YEAR) return false;
  if (month < 1 || month > 12) return false;
  return day >= 1 && day <= jalaliMonthLength(year, month);
}

export function clampJalaliYear(year: number): number {
  return Math.min(JALALI_MAX_YEAR, Math.max(JALALI_MIN_YEAR, year));
}

/** Throws `RangeError` when the resulting Jalali year is outside the supported table. */
export function gregorianToJalali(year: number, month: number, day: number): JalaliDate {
  return d2j(g2d(year, month, day));
}

export function jalaliToGregorian(date: JalaliDate): GregorianDate {
  return d2g(j2d(date.year, date.month, date.day));
}

function utcDayNumber(year: number, month: number, day: number): number {
  const d = new Date(0);
  d.setUTCFullYear(year, month - 1, day);
  return Math.round(d.getTime() / 86400000);
}

function pad(value: number, length: number): string {
  return String(value).padStart(length, '0');
}

export function formatIsoDate(year: number, month: number, day: number): string {
  return `${pad(year, 4)}-${pad(month, 2)}-${pad(day, 2)}`;
}

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})/;

/** Parses the date part of an ISO string (`YYYY-MM-DD` or a full ISO date-time). */
export function parseIsoDate(iso: string): GregorianDate | null {
  const match = ISO_DATE_PATTERN.exec(iso.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1) return null;
  const probe = new Date(0);
  probe.setUTCFullYear(year, month - 1, day);
  if (probe.getUTCFullYear() !== year || probe.getUTCMonth() !== month - 1 || probe.getUTCDate() !== day) {
    return null;
  }
  return { year, month, day };
}

/**
 * Normalizes `Date`, epoch milliseconds, or ISO strings to an ISO `YYYY-MM-DD` day
 * (Date/epoch use the local calendar day). Returns `null` when not a valid date.
 */
export function toIsoDate(value: unknown): string | null {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    return formatIsoDate(value.getFullYear(), value.getMonth() + 1, value.getDate());
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? toIsoDate(new Date(value)) : null;
  }
  if (typeof value === 'string') {
    const parsed = parseIsoDate(value);
    return parsed ? formatIsoDate(parsed.year, parsed.month, parsed.day) : null;
  }
  return null;
}

/** Days since 1970-01-01 (UTC). Use this, never string comparison, to compare dates. */
export function isoToEpochDay(iso: string): number | null {
  const parsed = parseIsoDate(iso);
  return parsed ? utcDayNumber(parsed.year, parsed.month, parsed.day) : null;
}

export function compareIsoDates(a: string, b: string): number {
  const x = isoToEpochDay(a);
  const y = isoToEpochDay(b);
  if (x === null || y === null) return 0;
  return x - y;
}

export function todayIso(now: Date = new Date()): string {
  return formatIsoDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function isoToJalali(iso: string): JalaliDate | null {
  const parsed = parseIsoDate(iso);
  if (!parsed) return null;
  try {
    const result = gregorianToJalali(parsed.year, parsed.month, parsed.day);
    return isValidJalaliDate(result) ? result : null;
  } catch {
    return null;
  }
}

export function jalaliToIso(date: JalaliDate): string {
  const g = jalaliToGregorian(date);
  return formatIsoDate(g.year, g.month, g.day);
}

/** 0 = Saturday ... 6 = Friday. */
export function weekdayIndex(date: JalaliDate): number {
  const g = jalaliToGregorian(date);
  const days = utcDayNumber(g.year, g.month, g.day);
  return (((days + 5) % 7) + 7) % 7;
}

export function addJalaliDays(date: JalaliDate, amount: number): JalaliDate {
  return d2j(j2d(date.year, date.month, date.day) + amount);
}

export function addJalaliMonths(year: number, month: number, delta: number): { year: number; month: number } {
  const total = year * 12 + (month - 1) + delta;
  return { year: Math.floor(total / 12), month: ((total % 12) + 12) % 12 + 1 };
}

/** Weeks (Saturday-first) of a Jalali month; `null` pads days outside the month. */
export function buildMonthGrid(year: number, month: number): Array<Array<number | null>> {
  const offset = weekdayIndex({ year, month, day: 1 });
  const length = jalaliMonthLength(year, month);
  const cells: Array<number | null> = [];
  for (let i = 0; i < offset; i += 1) cells.push(null);
  for (let day = 1; day <= length; day += 1) cells.push(day);
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: Array<Array<number | null>> = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

export interface FormatJalaliOptions {
  /** `numeric` -> ۱۴۰۳/۰۵/۱۲, `long` -> ۱۲ مرداد ۱۴۰۳ (default `numeric`). */
  style?: 'numeric' | 'long';
  persianDigits?: boolean;
}

export function formatJalaliDate(date: JalaliDate, options: FormatJalaliOptions = {}): string {
  const { style = 'numeric', persianDigits = true } = options;
  const text =
    style === 'long'
      ? `${date.day} ${JALALI_MONTH_NAMES[date.month - 1] ?? ''} ${date.year}`
      : `${date.year}/${pad(date.month, 2)}/${pad(date.day, 2)}`;
  return persianDigits ? toPersianDigits(text) : text;
}

export function formatJalali(iso: string | null | undefined, options: FormatJalaliOptions = {}): string {
  if (!iso) return '';
  const date = isoToJalali(iso);
  return date ? formatJalaliDate(date, options) : '';
}
