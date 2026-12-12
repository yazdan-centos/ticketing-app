import React, { forwardRef, useId } from 'react';

function cx(...classes) {
  return classes.filter(Boolean).join(' ');
}

const SIZE_CLASSES = {
  sm: 'h-8 text-sm pl-2.5 pr-8',
  md: 'h-10 text-sm pl-3 pr-9',
  lg: 'h-12 text-base pl-4 pr-9',
};

/**
 * Select - a labeled native <select> styled to match Input, with helper/error text.
 *
 * Props:
 * - label: string
 * - helperText: string - shown below the field when there is no error
 * - error: string - when set, applies error styling and replaces helperText
 * - options: Array<{ value, label, disabled? }>
 * - placeholder: string - rendered as a disabled first option
 * - size: 'sm' | 'md' | 'lg' (default 'md')
 * - required, disabled, id, value, onChange, ...rest: passed through to <select>
 * - children: pass <option> elements directly instead of/in addition to `options`
 *
 * Usage:
 *   <Select
 *     label="Country"
 *     placeholder="Select a country"
 *     options={[{ value: 'us', label: 'United States' }, { value: 'de', label: 'Germany' }]}
 *     value={country}
 *     onChange={(e) => setCountry(e.target.value)}
 *   />
 */
const Select = forwardRef(function Select(
  {
    label,
    helperText,
    error,
    options = [],
    placeholder,
    size = 'md',
    required = false,
    disabled = false,
    id,
    className = '',
    children,
    ...rest
  },
  ref
) {
  const generatedId = useId();
  const selectId = id || generatedId;
  const helperId = `${selectId}-helper`;
  const hasError = Boolean(error);

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={selectId} className="mb-1.5 block text-sm font-medium text-slate-700">
          {label}
          {required && <span className="ml-0.5 text-red-600">*</span>}
        </label>
      )}
      <div className="relative">
        <select
          ref={ref}
          id={selectId}
          disabled={disabled}
          required={required}
          aria-invalid={hasError || undefined}
          aria-describedby={helperText || error ? helperId : undefined}
          className={cx(
            'w-full appearance-none rounded-lg border bg-white text-slate-900 transition-colors',
            'focus:outline-none focus:ring-2 focus:ring-offset-0',
            hasError
              ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
              : 'border-slate-300 focus:border-blue-500 focus:ring-blue-200',
            'disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400',
            SIZE_CLASSES[size],
            className
          )}
          {...rest}
        >
          {placeholder && (
            <option value="" disabled hidden>
              {placeholder}
            </option>
          )}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </option>
          ))}
          {children}
        </select>
        <svg
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      {(helperText || error) && (
        <p id={helperId} className={cx('mt-1.5 text-sm', hasError ? 'text-red-600' : 'text-slate-500')}>
          {error || helperText}
        </p>
      )}
    </div>
  );
});

export default Select;
