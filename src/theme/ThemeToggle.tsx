import { createContext, useContext } from 'react';
import { useTheme } from 'styled-components';
import { IconButton } from '@/components/ui/Button';
import { fa } from '@/i18n/fa';

export const ToggleThemeContext = createContext<() => void>(() => {});

export function ThemeToggle() {
  const toggle = useContext(ToggleThemeContext);
  const dark = useTheme().mode === 'dark';
  return (
    <IconButton label={fa.app.darkTheme} aria-pressed={dark} onClick={toggle}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {dark ? <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" /></>
          : <path d="M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z" />}
      </svg>
    </IconButton>
  );
}
