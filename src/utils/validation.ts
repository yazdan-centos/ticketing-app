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
export const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'application/pdf', 'text/plain',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'];
export const validateFile = (f: File): string | null =>
    f.size > MAX_FILE_BYTES ? fa.validation.fileTooLarge(10)
        : !ALLOWED_TYPES.includes(f.type) ? fa.validation.fileTypeNotAllowed : null;
