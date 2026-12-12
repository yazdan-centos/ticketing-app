import { useCallback, useSyncExternalStore } from 'react';
// add comments
/**
 * A custom hook that allows you to use CSS media queries in your React components.
 * @param query The CSS media query string.
 * @returns A boolean indicating whether the media query matches.
 */
export const useMediaQuery = (query: string): boolean => {
  const subscribe = useCallback(
    (notify: () => void) => {
      const mql = window.matchMedia(query);
      mql.addEventListener('change', notify);
      return () => mql.removeEventListener('change', notify);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
};
