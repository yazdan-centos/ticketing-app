import type { LoginResponse } from '@/types';

const KEY = 'ticketing.authenticatedUser';

export const sessionStore = {
  get(): LoginResponse | null {
    try {
      const session = JSON.parse(window.sessionStorage.getItem(KEY) ?? 'null') as LoginResponse | null;
      return typeof session?.accessToken === 'string' && session.accessToken.trim() && Array.isArray(session.user?.permissions) ? session : null;
    } catch {
      return null;
    }
  },
  set(session: LoginResponse): void {
    window.sessionStorage.setItem(KEY, JSON.stringify(session));
  },
  clear(): void {
    window.sessionStorage.removeItem(KEY);
  },
};
