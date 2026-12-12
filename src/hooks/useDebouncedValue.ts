import { useEffect, useState } from 'react';

/**
 * A custom hook that returns a debounced version of the provided value.
 * The debounced value will only update after the specified delay has passed without any changes to the input value.
 * @template T The type of the value to debounce.
 * @param value The value to debounce.
 * @param delayMs The delay in milliseconds.
 * @returns The debounced value.
 */
export const useDebouncedValue = <T,>(value: T, delayMs = 350): T => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
};
