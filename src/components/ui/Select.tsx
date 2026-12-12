import { forwardRef, type SelectHTMLAttributes } from 'react';
import styled from 'styled-components';
import { fa } from '@/i18n/fa';
import { controlStyles, describedBy, Field, useFieldIds, type FieldChromeProps } from './Field';
import { ChevronDownIcon } from './icons';

const Wrap = styled.div`
  position: relative;
  svg {
    position: absolute;
    inset-inline-end: ${({ theme }) => theme.spacing[3]};
    top: 50%;
    transform: translateY(-50%);
    pointer-events: none;
    color: ${({ theme }) => theme.colors.textMuted};
  }
`;

const StyledSelect = styled.select<{ $invalid?: boolean }>`
  ${controlStyles}
  appearance: none;
  padding-inline-end: ${({ theme }) => theme.spacing[8]};
  cursor: pointer;
`;

export interface SelectOption { value: string | number; label: string; disabled?: boolean }

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children'>, FieldChromeProps {
  options: readonly SelectOption[];
  /** Empty first option (value `""`). Pass `false` to omit it. */
  placeholder?: string | false;
}

/**
 * Native select. With react-hook-form use `register(name, { valueAsNumber: true })` for numeric ids –
 * the empty option then yields `NaN`, which `v.requiredId()` / `v.optionalId()` handle.
 */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, hint, required, options, placeholder = fa.common.select, id, ...rest }, ref) => {
    const ids = useFieldIds(id);
    return (
      <Field ids={ids} label={label} error={error} hint={hint} required={required}>
        <Wrap>
          <StyledSelect
            ref={ref}
            id={ids.id}
            $invalid={Boolean(error)}
            aria-invalid={error ? true : undefined}
            aria-required={required || undefined}
            aria-describedby={describedBy(ids, { error, hint })}
            {...rest}
          >
            {placeholder !== false && <option value="">{placeholder}</option>}
            {options.map((option) => (
              <option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>
            ))}
          </StyledSelect>
          <ChevronDownIcon size={16} />
        </Wrap>
      </Field>
    );
  },
);
Select.displayName = 'Select';
