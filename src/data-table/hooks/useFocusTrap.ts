import { useEffect, useRef } from 'react';
import type { RefLike } from '../types';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

export function getFocusableElements(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (element) => element.closest('[hidden]') === null && element.getAttribute('aria-hidden') !== 'true',
  );
}

export interface UseFocusTrapOptions {
  active: boolean;
  /** Called when Escape is pressed while focus is inside the container. */
  onEscape?: () => void;
  /** Element to receive focus when the trap deactivates (defaults to the previously focused element). */
  returnFocusTo?: RefLike<HTMLElement>;
}

/**
 * Moves focus into the container on activation, wraps Tab / Shift+Tab inside it,
 * handles Escape, and restores focus on deactivation.
 */
export function useFocusTrap<E extends HTMLElement>(containerRef: RefLike<E>, options: UseFocusTrapOptions): void {
  const { active, returnFocusTo } = options;
  const onEscapeRef = useRef(options.onEscape);
  onEscapeRef.current = options.onEscape;

  useEffect(() => {
    if (!active) return undefined;
    const container = containerRef.current;
    if (!container) return undefined;

    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const initial = getFocusableElements(container)[0];
    (initial ?? container).focus();

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onEscapeRef.current?.();
        return;
      }
      if (event.key !== 'Tab') return;

      const items = getFocusableElements(container);
      if (items.length === 0) {
        event.preventDefault();
        container.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const current = document.activeElement;
      const outside = !(current instanceof Node) || !container.contains(current);

      if (event.shiftKey && (current === first || current === container || outside)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (current === last || outside)) {
        event.preventDefault();
        first.focus();
      }
    };

    container.addEventListener('keydown', handleKeyDown);
    return () => {
      container.removeEventListener('keydown', handleKeyDown);
      const target = returnFocusTo?.current ?? previous;
      target?.focus();
    };
  }, [active, containerRef, returnFocusTo]);
}
