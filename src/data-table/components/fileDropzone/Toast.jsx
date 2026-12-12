import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

function cx(...classes) {
  return classes.filter(Boolean).join(' ');
}

const ToastContext = createContext(null);

const VARIANT_STYLES = {
  success: { bar: 'bg-green-500', icon: 'text-green-500' },
  error: { bar: 'bg-red-500', icon: 'text-red-500' },
  warning: { bar: 'bg-amber-500', icon: 'text-amber-500' },
  info: { bar: 'bg-blue-500', icon: 'text-blue-500' },
};

const POSITION_CLASSES = {
  'top-right': 'top-4 right-4 items-end',
  'top-left': 'top-4 left-4 items-start',
  'bottom-right': 'bottom-4 right-4 items-end',
  'bottom-left': 'bottom-4 left-4 items-start',
  'top-center': 'top-4 left-1/2 -translate-x-1/2 items-center',
};

function VariantIcon({ variant }) {
  if (variant === 'success') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
        <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (variant === 'error') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
        <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (variant === 'warning') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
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
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
      <path d="M12 8h.01M11 12h1v4h1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function ToastItem({ toast, onDismiss }) {
  const styles = VARIANT_STYLES[toast.variant] || VARIANT_STYLES.info;
  return (
    <div
      role={toast.variant === 'error' ? 'alert' : 'status'}
      className="pointer-events-auto flex w-full max-w-sm items-start gap-3 overflow-hidden rounded-lg bg-white shadow-lg ring-1 ring-slate-900/10"
    >
      <span className={cx('mt-3.5 h-full w-1 self-stretch', styles.bar)} aria-hidden="true" />
      <span className={cx('mt-3.5 shrink-0', styles.icon)}>
        <VariantIcon variant={toast.variant} />
      </span>
      <div className="min-w-0 flex-1 py-3 pr-2">
        {toast.title && <p className="text-sm font-medium text-slate-900">{toast.title}</p>}
        {toast.description && <p className="mt-0.5 text-sm text-slate-500">{toast.description}</p>}
      </div>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        className="mr-2 mt-2.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      >
        <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  );
}

/**
 * ToastProvider - wrap your app once. Descendants can then call useToast()
 * to show toast notifications, which render in a fixed-position portal.
 *
 * Props:
 * - children: ReactNode
 * - position: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center'
 *   (default 'top-right')
 *
 * Usage:
 *   // once, near the root of your app
 *   <ToastProvider>
 *     <App />
 *   </ToastProvider>
 */
export function ToastProvider({ children, position = 'top-right' }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());

  const dismissToast = useCallback((id) => {
    setToasts((current) => current.filter((t) => t.id !== id));
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const showToast = useCallback(
    ({ variant = 'info', title, description, duration = 5000 } = {}) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((current) => [...current, { id, variant, title, description }]);
      if (duration > 0) {
        const timer = setTimeout(() => dismissToast(id), duration);
        timers.current.set(id, timer);
      }
      return id;
    },
    [dismissToast]
  );

  const value = useMemo(() => ({ showToast, dismissToast }), [showToast, dismissToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {typeof document !== 'undefined' &&
        createPortal(
          <div
            className={cx(
              'pointer-events-none fixed z-[100] flex flex-col gap-2',
              POSITION_CLASSES[position] || POSITION_CLASSES['top-right']
            )}
          >
            {toasts.map((toast) => (
              <ToastItem key={toast.id} toast={toast} onDismiss={dismissToast} />
            ))}
          </div>,
          document.body
        )}
    </ToastContext.Provider>
  );
}

/**
 * useToast - access { showToast, dismissToast } from inside a <ToastProvider>.
 *
 * showToast(options):
 * - variant: 'success' | 'error' | 'warning' | 'info' (default 'info')
 * - title, description: string
 * - duration: ms before auto-dismiss (default 5000; pass 0 to require manual dismiss)
 * Returns the new toast's id, which can be passed to dismissToast(id).
 *
 * Usage:
 *   const { showToast } = useToast();
 *   showToast({ variant: 'success', title: 'Saved', description: 'Your changes were saved.' });
 */
export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
