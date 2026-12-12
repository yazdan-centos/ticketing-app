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
  const { colors } = useTheme();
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
        getOptionLabel={option => option.lable}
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
          control: base => ({ ...base, minHeight: 42 }),
          option: (base, state) => ({ ...base, color: state.isSelected ? colors.textOnBrand : colors.textPrimary }),
        }}
      />
      {query.isError && <Button size="sm" variant="ghost" onClick={() => void query.refetch()}>{fa.common.retry}</Button>}
    </Field>
  );
}
