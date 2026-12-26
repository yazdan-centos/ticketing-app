import * as yup from 'yup';
import { fa } from '@/i18n/fa';
import { toLatinDigits } from './format';

const PHONE_REGEX = /^(\+98|0)?9\d{9}$/;
const USERNAME_REGEX = /^[A-Za-z0-9_.-]+$/;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const phoneTest = (value: string | undefined): boolean =>
  !value || PHONE_REGEX.test(toLatinDigits(value).replace(/\s/g, ''));

/** Reusable, Persian-localised schema building blocks shared by every modal form. */
export const v = {
  text: (max = 200) => yup.string().trim().required().max(max),
  /** Always a string (`''` when empty) so the form value stays controlled. */
  optionalText: (max = 500) => yup.string().trim().max(max).default(''),
  email: () => yup.string().trim().required().email(),
  phone: () => yup.string().trim().required(fa.validation.phone).test('phone', fa.validation.phone, phoneTest),
  optionalPhone: () => yup.string().trim().default('').test('phone', fa.validation.phone, phoneTest),
  username: () => yup.string().trim().required().min(3).max(40).matches(USERNAME_REGEX, fa.validation.username),
  password: () => yup.string().required(fa.validation.password).min(6, fa.validation.password),
  optionalPassword: () => yup.string().default('').test('password', fa.validation.password, (value) => !value || value.length >= 6),
  /** Select bound with `valueAsNumber` – an empty selection (NaN) reports `required`. */
  requiredId: () => yup.number().required().integer().positive(),
  optionalId: () =>
    yup
      .number()
      .nullable()
      .defined()
      .transform((value: number, original: unknown) =>
        original === '' || original === null || Number.isNaN(value) ? null : value),
  /** ISO `yyyy-MM-dd` as produced by `<JalaliDateInput>`. */
  isoDate: () => yup.string().required(fa.validation.jalaliDate).matches(ISO_DATE_REGEX, fa.validation.jalaliDate),
};

export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_FILE_MB = MAX_FILE_BYTES / (1024 * 1024);
/** Mirrors the backend request limit for attachment parts. */
export const MAX_ATTACHMENT_FILES = 5;
export const MAX_COMMENT_LENGTH = 4000;
const ATTACHMENT_TYPES = [
  ['image/png', 'PNG'],
  ['image/jpeg', 'JPG'],
  ['application/pdf', 'PDF'],
  ['text/plain', 'TXT'],
  ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'DOCX'],
  ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'XLSX'],
] as const;
export const ALLOWED_TYPES: readonly string[] = ATTACHMENT_TYPES.map(([type]) => type);
/** Persian-facing names for `ALLOWED_TYPES`, kept in the same order for attachment hints. */
export const ALLOWED_TYPE_LABELS: readonly string[] = ATTACHMENT_TYPES.map(([, label]) => label);
export const validateFile = (f: File): string | null =>
    f.size > MAX_FILE_BYTES ? fa.validation.fileTooLarge(MAX_FILE_MB)
        : !ALLOWED_TYPES.includes(f.type) ? fa.validation.fileTypeNotAllowed : null;
