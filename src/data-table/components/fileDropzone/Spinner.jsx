import React from 'react';

const SIZE_MAP = {
  xs: 'h-3 w-3',
  sm: 'h-4 w-4',
  md: 'h-6 w-6',
  lg: 'h-8 w-8',
  xl: 'h-12 w-12',
};

/**
 * Spinner - an accessible, animated loading indicator.
 *
 * Props:
 * - size: 'xs' | 'sm' | 'md' | 'lg' | 'xl' (default 'md')
 * - label: string announced to screen readers (default 'Loading')
 * - className: additional classes; set text color here (e.g. "text-blue-600")
 *   since the spinner draws using currentColor.
 *
 * Usage:
 *   <Spinner size="lg" className="text-blue-600" />
 */
export default function Spinner({ size = 'md', label = 'Loading', className = '' }) {
  return (
    <span role="status" className={`inline-flex items-center justify-center ${className}`}>
      <svg
        className={`animate-spin text-current ${SIZE_MAP[size] || SIZE_MAP.md}`}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path
          className="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 0 1 8-8V0C5.373 0 0 5.373 0 12h4Z"
        />
      </svg>
      <span className="sr-only">{label}</span>
    </span>
  );
}
