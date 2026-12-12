import { useCallback, useState } from 'react';

export interface Disclosure { isOpen: boolean; open: () => void; close: () => void; toggle: () => void }

/**
 * A custom hook that provides a simple disclosure state (open/closed) with methods to open, close, and toggle.
 * @param initial The initial state of the disclosure (default is false).
 * @returns An object containing the current state and methods to manipulate it.
 */
export const useDisclosure = (initial = false): Disclosure => {
  const [isOpen, setIsOpen] = useState(initial);
  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);
  const toggle = useCallback(() => setIsOpen((value) => !value), []);
  return { isOpen, open, close, toggle };
};
