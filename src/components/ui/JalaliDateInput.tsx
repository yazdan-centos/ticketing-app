import { useState } from 'react';
import styled from 'styled-components';
import { CalendarIcon } from '@/data-table/components/icons';
import { JalaliDatePicker } from '@/data-table/components/JalaliDatePicker';
import { faLabels } from '@/data-table/locale';
import { formatJalali } from '@/data-table/utils/jalaliDate';
import { controlStyles, describedBy, Field, useFieldIds, type FieldChromeProps } from './Field';
import { Modal } from './Modal';

const DateButton = styled.button<{ $invalid?: boolean }>`
  ${controlStyles}
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

export interface JalaliDateInputProps extends FieldChromeProps {
  name?: string;
  /** Gregorian ISO date (`yyyy-MM-dd`) or an empty string. */
  value: string;
  onChange: (iso: string) => void;
  onBlur?: () => void;
  disabled?: boolean;
  placeholder?: string;
}

export const JalaliDateInput = ({
  value, onChange, onBlur, label, error, hint, required, name, disabled, placeholder,
}: JalaliDateInputProps) => {
  const [open, setOpen] = useState(false);
  const ids = useFieldIds();
  const valueId = `${ids.id}-value`;

  const closePicker = () => {
    setOpen(false);
    onBlur?.();
  };

  return (
    <Field ids={ids} label={label} error={error} hint={hint} required={required}>
      <DateButton
        id={ids.id}
        type="button"
        name={name}
        disabled={disabled}
        $invalid={Boolean(error)}
        aria-invalid={error ? true : undefined}
        aria-describedby={[valueId, describedBy(ids, { error, hint })].filter(Boolean).join(' ')}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        onBlur={() => { if (!open) onBlur?.(); }}
      >
        <span id={valueId} dir="auto">{formatJalali(value) || placeholder || faLabels.selectDate}</span>
        <CalendarIcon />
      </DateButton>
      <Modal open={open} size="sm" title={label ?? faLabels.datePicker} onClose={closePicker}>
        <JalaliDatePicker value={value || null} onChange={(iso) => onChange(iso ?? '')} onClose={closePicker} />
      </Modal>
    </Field>
  );
};
