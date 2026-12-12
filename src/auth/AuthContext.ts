import { createContext } from 'react';
import type { AuthUser, LoginRequest, PermissionKey } from '@/types';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

export interface AuthContextValue {
  user: AuthUser | null;
  status: AuthStatus;
  /** True after a 401 forced logout; the login page shows `fa.auth.sessionExpired`. */
  sessionExpired: boolean;
  permissions: ReadonlySet<PermissionKey>;
  login: (credentials: LoginRequest) => Promise<AuthUser>;
  logout: () => void;
  /** Re-fetch `/auth/me` (e.g. after the admin edits the current user's permissions). */
  refreshUser: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
