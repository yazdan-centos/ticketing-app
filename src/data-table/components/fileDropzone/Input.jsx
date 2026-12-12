import React, { forwardRef, useId } from 'react';

function cx(...classes) {
  return classes.filter(Boolean).join(' ');
}

const SIZE_CLASSES = {
  sm: 'h-8 text-sm px-2.5',
  md: 'h-10 text-sm px-3',
  lg: 'h-12 text-base px-4',
};

/**
 * Input - a labeled text field with helper/error text and optional icons.
 *
 * Props:
 * - label: string
 * - helperText: string - shown below the field when there is no error
 * - error: string - when set, applies error styling and replaces helperText
 * - leftIcon, rightIcon: ReactNode
 * - size: 'sm' | 'md' | 'lg' (default 'md')
 * - required, disabled, id, value, onChange, ...rest: passed through to <input>
 *
 * Usage:
 *   <Input
 *     label="Email"
 *     type="email"
 *     value={email}
 *     onChange={(e) => setEmail(e.target.value)}
 *     error={errors.email}
 *   />
 */
const Input = forwardRef(function Input(
  {
    label,
    helperText,
    error,
    leftIcon = null,
    rightIcon = null,
    size = 'md',
    required = false,
    disabled = false,
    id,
    className = '',
    ...rest
  },
  ref
) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const helperId = `${inputId}-helper`;
  const hasError = Boolean(error);

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-slate-700">
          {label}
          {required && <span className="ml-0.5 text-red-600">*</span>}
        </label>
      )}
      <div className="relative flex items-center">
        {leftIcon && (
          <span className="pointer-events-none absolute left-3 flex items-center text-slate-400">
            {leftIcon}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          disabled={disabled}
          required={required}
          aria-invalid={hasError || undefined}
          aria-describedby={helperText || error ? helperId : undefined}
          className={cx(
            'w-full rounded-lg border bg-white text-slate-900 placeholder:text-slate-400 transition-colors',
            'focus:outline-none focus:ring-2 focus:ring-offset-0',
            hasError
              ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
              : 'border-slate-300 focus:border-blue-500 focus:ring-blue-200',
            'disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400',
            SIZE_CLASSES[size],
            leftIcon && 'pl-9',
            rightIcon && 'pr-9',
            className
          )}
          {...rest}
        />
        {rightIcon && <span className="absolute right-3 flex items-center text-slate-400">{rightIcon}</span>}
      </div>
      {(helperText || error) && (
        <p id={helperId} className={cx('mt-1.5 text-sm', hasError ? 'text-red-600' : 'text-slate-500')}>
          {error || helperText}
        </p>
      )}
    </div>
  );
});

export default Input;
