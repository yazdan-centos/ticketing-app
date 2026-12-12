import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { sessionStore, UNAUTHORIZED_EVENT } from '@/api';
import { ErrorState } from '@/components/ui/StateViews';
import { getErrorMessage } from '@/api/errors';
import { authService } from '@/services/authService';
import type { AuthUser, LoginRequest, PermissionKey } from '@/types';
import { AuthContext, type AuthContextValue, type AuthStatus } from './AuthContext';

const EMPTY_PERMISSIONS: ReadonlySet<PermissionKey> = new Set<PermissionKey>();

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>(() => sessionStore.get() ? 'loading' : 'unauthenticated');
  const [sessionExpired, setSessionExpired] = useState(false);

  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const clearSession = useCallback(() => {
    sessionStore.clear();
    setRestoreError(null);
    queryClient.clear();
    setUser(null);
    setStatus('unauthenticated');
  }, [queryClient]);

  // 401 anywhere → automatic logout (router guards then redirect to /login).
  useEffect(() => {
    const onUnauthorized = () => {
      clearSession();
      setSessionExpired(true);
    };
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, [clearSession]);

  const login = useCallback(async (credentials: LoginRequest): Promise<AuthUser> => {
    const response = await authService.login(credentials);
    sessionStore.set(response);
    setUser(response.user);
    setStatus('authenticated');
    setSessionExpired(false);
    return response.user;
  }, []);

  const logout = useCallback(() => {
    setSessionExpired(false);
    clearSession();
  }, [clearSession]);

  const refreshUser = useCallback(async () => {
    const session = sessionStore.get();
    if (!session) return;
    const updatedUser = await authService.me();
    if (sessionStore.get()?.accessToken !== session.accessToken) return;
    sessionStore.set({ ...session, user: updatedUser });
    setUser(updatedUser);
  }, []);

  useEffect(() => {
    if (status !== 'loading') return;
    let active = true;
    refreshUser().then(() => {
      if (active) setStatus(sessionStore.get() ? 'authenticated' : 'unauthenticated');
    }).catch((error: unknown) => {
      if (active && sessionStore.get()) setRestoreError(getErrorMessage(error));
    });
    return () => { active = false; };
  }, [status, attempt, refreshUser]);

  const permissions = useMemo<ReadonlySet<PermissionKey>>(
    () => (user ? new Set(user.permissions) : EMPTY_PERMISSIONS),
    [user],
  );

  const value = useMemo<AuthContextValue>(
    () => ({ user, status, sessionExpired, permissions, login, logout, refreshUser }),
    [user, status, sessionExpired, permissions, login, logout, refreshUser],
  );

  if (restoreError) return <ErrorState hint={restoreError} onRetry={() => {
    setRestoreError(null);
    setAttempt((previous) => previous + 1);
  }} />;

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
