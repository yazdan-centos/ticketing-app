import React, { forwardRef } from 'react';
import Spinner from './Spinner.jsx';

function cx(...classes) {
  return classes.filter(Boolean).join(' ');
}

const VARIANT_CLASSES = {
  primary:
    'bg-blue-600 text-white border border-transparent hover:bg-blue-700 active:bg-blue-800 disabled:hover:bg-blue-600',
  secondary:
    'bg-slate-100 text-slate-900 border border-transparent hover:bg-slate-200 active:bg-slate-300 disabled:hover:bg-slate-100',
  outline:
    'bg-transparent text-slate-900 border border-slate-300 hover:bg-slate-50 active:bg-slate-100 disabled:hover:bg-transparent',
  ghost:
    'bg-transparent text-slate-700 border border-transparent hover:bg-slate-100 active:bg-slate-200 disabled:hover:bg-transparent',
  danger:
    'bg-red-600 text-white border border-transparent hover:bg-red-700 active:bg-red-800 disabled:hover:bg-red-600',
};

const SIZE_CLASSES = {
  sm: 'h-8 px-3 text-sm gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-12 px-5 text-base gap-2',
};

/**
 * Button - a flexible, accessible button with variants, sizes and a loading state.
 *
 * Props:
 * - variant: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' (default 'primary')
 * - size: 'sm' | 'md' | 'lg' (default 'md')
 * - isLoading: boolean - shows a spinner in place of the left icon and disables the button
 * - leftIcon, rightIcon: ReactNode
 * - fullWidth: boolean - stretches the button to fill its container
 * - disabled, type, onClick, children, className, ...rest: passed through to <button>
 *
 * Usage:
 *   <Button variant="primary" onClick={handleSave} isLoading={saving}>
 *     Save changes
 *   </Button>
 */
const Button = forwardRef(function Button(
  {
    variant = 'primary',
    size = 'md',
    isLoading = false,
    leftIcon = null,
    rightIcon = null,
    fullWidth = false,
    disabled = false,
    type = 'button',
    className = '',
    children,
    ...rest
  },
  ref
) {
  const isDisabled = disabled || isLoading;

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={isLoading || undefined}
      className={cx(
        'inline-flex items-center justify-center rounded-lg font-medium transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        fullWidth && 'w-full',
        className
      )}
      {...rest}
    >
      {isLoading ? (
        <Spinner size="sm" label="Loading" />
      ) : (
        leftIcon && <span className="inline-flex shrink-0">{leftIcon}</span>
      )}
      {children && <span>{children}</span>}
      {!isLoading && rightIcon && <span className="inline-flex shrink-0">{rightIcon}</span>}
    </button>
  );
});

export default Button;
