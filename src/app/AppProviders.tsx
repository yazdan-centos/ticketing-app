import { useState, type ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from 'styled-components';
import { createQueryClient } from '@/api/queryClient';
import { AuthProvider } from '@/auth';
import { ToastProvider } from '@/components/ui/Toast';
import { NotificationConsentProvider } from '@/features/notifications/NotificationConsentContext';
import { NotificationProvider } from '@/features/notifications/NotificationProvider';
import { GlobalStyle, theme } from '@/theme';

import { darkTheme } from '@/theme/theme';
import { ToggleThemeContext } from '@/theme/ThemeToggle';
import { usePersistentBoolean } from '@/hooks/usePersistentBoolean';

export const AppProviders = ({ children }: { children: ReactNode }) => {
  const [queryClient] = useState(createQueryClient);
  const [dark, setDark] = usePersistentBoolean(
    'ticketing.theme.dark', window.matchMedia('(prefers-color-scheme: dark)').matches,
  );
  return (
    <ThemeProvider theme={dark ? darkTheme : theme}>
      <GlobalStyle />
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <BrowserRouter>
            <ToggleThemeContext.Provider value={() => setDark(previous => !previous)}>
              <AuthProvider>
                <NotificationConsentProvider>
                  <NotificationProvider>{children}</NotificationProvider>
                </NotificationConsentProvider>
              </AuthProvider>
            </ToggleThemeContext.Provider>
          </BrowserRouter>
        </ToastProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
};
