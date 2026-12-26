import { useQuery } from '@tanstack/react-query';
import { useController, type Control, type FieldValues, type Path } from 'react-hook-form';
import ReactSelect from 'react-select';
import { useTheme } from 'styled-components';
import { fa } from '@/i18n/fa';
import { getErrorMessage } from '@/api/errors';
import { Button } from './Button';
import { describedBy, Field, useFieldIds } from './Field';

import type { SelectOption as Option } from '@/services/optionsService';
interface Props<T extends FieldValues> {
  control: Control<T>;
  name: Path<T>;
  label: string;
  source: { queryKey: readonly unknown[]; queryFn: () => Promise<Option[]> };
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  menuPosition?: 'absolute' | 'fixed';
  onValueChange?: () => void;
}

export function AsyncSelect<T extends FieldValues>({
  control, name, label, source, required, disabled, placeholder, menuPosition, onValueChange,
}: Props<T>) {
  const { field, fieldState } = useController({ control, name });
  const query = useQuery({ ...source, enabled: !disabled, staleTime: 60_000 });
  const ids = useFieldIds();
  const theme = useTheme();
  const { colors } = theme;
  const options = query.data ?? [];
  const error = fieldState.error?.message ?? (query.error && getErrorMessage(query.error)) ?? undefined;

  return (
    <Field ids={ids} label={label} required={required} error={error}>
      <ReactSelect<Option>
        inputId={ids.id}
        name={name}
        ref={field.ref}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy(ids, { error })}
        aria-required={required}
        isRtl
        isClearable={!required}
        isDisabled={disabled}
        isLoading={query.isFetching}
        options={options}
        getOptionLabel={option => option.label}
        getOptionValue={option => String(option.value)}
        value={options.find(option => String(option.value) === String(field.value)) ?? null}
        onBlur={field.onBlur}
        onChange={option => { field.onChange(option?.value ?? null); onValueChange?.(); }}
        placeholder={query.isLoading ? fa.common.loading : placeholder ?? fa.common.select}
        loadingMessage={() => fa.common.loading}
        noOptionsMessage={() => fa.table.emptyTitle}
        menuPlacement="auto"
        menuPosition={menuPosition}
        theme={base => ({
          ...base,
          colors: {
            ...base.colors, primary: colors.brand, primary25: colors.brandSoft, primary50: colors.surfaceAlt,
            neutral0: colors.surface, neutral5: colors.surfaceAlt, neutral10: colors.surfaceAlt,
            neutral20: error ? colors.danger : colors.borderStrong, neutral30: colors.textMuted,
            neutral40: colors.textMuted, neutral50: colors.textMuted, neutral80: colors.textPrimary,
          },

        })}
        styles={{
          control: (base, state) => ({
            ...base,
            minHeight: 44,
            borderRadius: theme.radius.md,
            backgroundColor: state.isDisabled ? colors.surfaceAlt : colors.surface,
            borderColor: error ? colors.danger : state.isFocused ? colors.brand : colors.border,
            boxShadow: state.isFocused
              ? (error ? `0 0 0 3px ${theme.tones.danger.border}` : theme.shadow.focus)
              : 'none',
            transition: `border-color ${theme.transition.fast}, box-shadow ${theme.transition.fast}`,
            ':hover': {
              borderColor: error ? colors.danger : state.isFocused ? colors.brand : colors.borderStrong,
            },
          }),
          valueContainer: base => ({ ...base, paddingInline: theme.spacing[3] }),
          placeholder: base => ({ ...base, color: colors.textMuted }),
          singleValue: base => ({ ...base, color: disabled ? colors.textMuted : colors.textPrimary }),
          indicatorsContainer: base => ({ ...base, paddingInlineEnd: theme.spacing[1] }),
          indicatorSeparator: base => ({ ...base, backgroundColor: colors.border }),
          dropdownIndicator: base => ({ ...base, color: colors.textMuted, ':hover': { color: colors.textSecondary } }),
          clearIndicator: base => ({ ...base, color: colors.textMuted, ':hover': { color: colors.textSecondary } }),
          menu: base => ({
            ...base,
            borderRadius: theme.radius.md,
            overflow: 'hidden',
            border: `1px solid ${colors.border}`,
            boxShadow: theme.shadow.md,
          }),
          menuList: base => ({ ...base, padding: theme.spacing[1] }),
          option: (base, state) => ({
            ...base,
            borderRadius: theme.radius.sm,
            cursor: 'pointer',
            color: state.isSelected ? colors.textOnBrand : colors.textPrimary,
            backgroundColor: state.isSelected ? colors.brand : state.isFocused ? colors.brandSoft : 'transparent',
            ':active': { backgroundColor: state.isSelected ? colors.brandHover : colors.surfaceAlt },
          }),
          loadingMessage: base => ({ ...base, color: colors.textMuted }),
          noOptionsMessage: base => ({ ...base, color: colors.textMuted }),
        }}
      />
      {query.isError && <Button size="sm" variant="ghost" onClick={() => void query.refetch()}>{fa.common.retry}</Button>}
    </Field>
  );
}
