import dayjs from 'dayjs';
import jalaliday from 'jalaliday';
import 'dayjs/locale/fa';
import { gregorianToJalali, isValidJalaliDate, jalaliToGregorian } from './jalali';

dayjs.extend(jalaliday);

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const EMPTY = '—';

/* ---------- digits & numbers ---------- */

export const toPersianDigits = (value: string | number): string =>
  String(value).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)] ?? d);

export const toLatinDigits = (value: string): string =>
  value
    .replace(/[۰-۹]/g, (c) => String(PERSIAN_DIGITS.indexOf(c)))
    .replace(/[٠-٩]/g, (c) => String(ARABIC_DIGITS.indexOf(c)));

const numberFormat = new Intl.NumberFormat('fa-IR');
export const formatNumber = (value: number | null | undefined): string =>
  value === null || value === undefined ? EMPTY : numberFormat.format(value);

/* ---------- Jalali display (dayjs + jalaliday) ---------- */

const jalali = (value: string) => dayjs(value).calendar('jalali').locale('fa');

/** 1405/09/16 */
export const formatJalaliDate = (value: string | null | undefined): string =>
  value ? toPersianDigits(jalali(value).format('YYYY/MM/DD')) : EMPTY;

/** 1405/09/16 - 14:30 */
export const formatJalaliDateTime = (value: string | null | undefined): string =>
  value ? toPersianDigits(jalali(value).format('YYYY/MM/DD - HH:mm')) : EMPTY;

/** ۱۶ آذر ۱۴۰۵ */
export const formatJalaliLong = (value: string | null | undefined): string =>
  value ? toPersianDigits(jalali(value).format('D MMMM YYYY')) : EMPTY;

/* ---------- Jalali input ⇄ ISO (Gregorian) ---------- */

const pad = (n: number): string => String(n).padStart(2, '0');

/** `yyyy-MM-dd` in the local time zone. */
export const toIsoDate = (date: Date): string =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const todayIso = (): string => toIsoDate(new Date());

const JALALI_INPUT = /^(\d{4})[/\-.](\d{1,2})[/\-.](\d{1,2})$/;

/** Parses user text like `۱۴۰۵/۰۹/۱۶` into an ISO Gregorian date, or `null` when invalid. */
export const jalaliInputToIso = (text: string): string | null => {
  const match = JALALI_INPUT.exec(toLatinDigits(text.trim()));
  if (!match) return null;
  const jalaliDate = { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
  if (!isValidJalaliDate(jalaliDate)) return null;
  const g = jalaliToGregorian(jalaliDate);
  return `${g.year}-${pad(g.month)}-${pad(g.day)}`;
};

/** ISO date → editable Jalali text (`۱۴۰۵/۰۹/۱۶`). */
export const isoToJalaliInput = (iso: string | null | undefined): string => {
  if (!iso) return '';
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return '';
  const j = gregorianToJalali({ year: y, month: m, day: d });
  return toPersianDigits(`${j.year}/${pad(j.month)}/${pad(j.day)}`);
};

export const isIsoRangeValid = (from: string | null | undefined, to: string | null | undefined): boolean =>
  !from || !to || from <= to;
