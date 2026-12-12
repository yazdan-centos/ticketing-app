import { useEffect, useState } from 'react';
import { fa } from '@/i18n/fa';
import { isoToJalaliInput, jalaliInputToIso, toPersianDigits } from '@/utils/format';
import type { FieldChromeProps } from './Field';
import { Input } from './Input';

export interface JalaliDateInputProps extends FieldChromeProps {
  name?: string;
  /** ISO `yyyy-MM-dd` (Gregorian) or `""`. The wire/form value is always ISO; the user types Jalali. */
  value: string;
  onChange: (iso: string) => void;
  onBlur?: () => void;
  disabled?: boolean;
  placeholder?: string;
}

/** Text input for Jalali dates (`۱۴۰۵/۰۹/۲۵`) that reports a Gregorian ISO string (or `""` while invalid). */
export const JalaliDateInput = ({
  value, onChange, onBlur, label, error, hint, required, name, disabled, placeholder,
}: JalaliDateInputProps) => {
  const [text, setText] = useState(() => isoToJalaliInput(value));
  const [touched, setTouched] = useState(false);

  // Keep the visible text in sync when the form resets / value is set programmatically.
  useEffect(() => {
    if ((jalaliInputToIso(text) ?? '') !== value) setText(isoToJalaliInput(value));
    // `text` intentionally omitted: only external value changes should overwrite what the user is typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const localError = touched && text.trim() !== '' && jalaliInputToIso(text) === null ? fa.validation.jalaliDate : undefined;

  return (
    <Input
      ltr
      name={name}
      label={label}
      hint={hint ?? fa.common.dateHint}
      required={required}
      disabled={disabled}
      inputMode="numeric"
      autoComplete="off"
      placeholder={placeholder ?? fa.common.dateHint}
      value={text}
      error={error ?? localError}
      onChange={(event) => {
        const raw = event.target.value;
        setText(raw);
        onChange(jalaliInputToIso(raw) ?? '');
      }}
      onBlur={() => {
        setTouched(true);
        const iso = jalaliInputToIso(text);
        if (iso) setText(toPersianDigits(isoToJalaliInput(iso)));
        onBlur?.();
      }}
    />
  );
};
