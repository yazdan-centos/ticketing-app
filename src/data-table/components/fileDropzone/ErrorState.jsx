import React from 'react';
import Button from './Button.jsx';

function DefaultIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-full w-full" aria-hidden="true">
      <path
        d="M12 9v4m0 4h.01M10.29 3.86l-8.18 14.18A1.5 1.5 0 0 0 3.32 20.5h17.36a1.5 1.5 0 0 0 1.21-2.46L13.71 3.86a1.5 1.5 0 0 0-2.42 0Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * ErrorState - placeholder content for a failed request or crashed section.
 *
 * Props:
 * - icon: ReactNode (defaults to a warning triangle)
 * - title: string (default 'Something went wrong')
 * - message: string
 * - onRetry: function - when provided, renders a retry button that calls it
 * - retryLabel: string (default 'Try again')
 * - className: additional classes
 *
 * Usage:
 *   <ErrorState
 *     message="We couldn't load your projects."
 *     onRetry={refetch}
 *   />
 */
export default function ErrorState({
  icon,
  title = 'Something went wrong',
  message,
  onRetry,
  retryLabel = 'Try again',
  className = '',
}) {
  return (
    <div role="alert" className={`flex flex-col items-center justify-center px-6 py-12 text-center ${className}`}>
      <div className="mb-4 h-12 w-12 text-red-500">{icon || <DefaultIcon />}</div>
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      {message && <p className="mt-1.5 max-w-sm text-sm text-slate-500">{message}</p>}
      {onRetry && (
        <Button variant="secondary" onClick={onRetry} className="mt-5">
          {retryLabel}
        </Button>
      )}
    </div>
  );
}
