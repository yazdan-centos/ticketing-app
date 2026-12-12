import { useCallback, useState } from 'react';

/**
 * A custom hook that provides persistent boolean state using localStorage.
 * @param storageKey The key to use for storing the boolean value in localStorage.
 * @param initial The initial value for the boolean state.
 * @returns A tuple containing the boolean value and a function to update it.
 */
export const usePersistentBoolean = (
  storageKey: string,
  initial: boolean,
): [boolean, (next: boolean | ((previous: boolean) => boolean)) => void] => {
  const [value, setValue] = useState<boolean>(() => {
    try {
      const stored = window.localStorage.getItem(storageKey);
      return stored === null ? initial : stored === 'true';
    } catch {
      return initial;
    }
  });

  const update = useCallback(
    (next: boolean | ((previous: boolean) => boolean)) => {
      setValue((previous) => {
        const resolved = typeof next === 'function' ? next(previous) : next;
        try { window.localStorage.setItem(storageKey, String(resolved)); } catch { /* ignore */ }
        return resolved;
      });
    },
    [storageKey],
  );

  return [value, update];
};
