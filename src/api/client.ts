import axios from 'axios';
import { env } from '@/config/env';
import { sessionStore } from './sessionStore';
import { toApiRequestError } from './errors';

/** Window event fired on any 401 (except the login call). `AuthProvider` listens and redirects. */
export const UNAUTHORIZED_EVENT = 'auth:unauthorized';

export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
});

apiClient.interceptors.request.use((config) => {
  const token = sessionStore.get()?.accessToken;
  if (token && config.url !== '/auth/login') config.headers.set('Authorization', `Bearer ${token}`);
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const apiError = toApiRequestError(error);
    const config = axios.isAxiosError(error) ? error.config : undefined;
    const token = sessionStore.get()?.accessToken;
    if (apiError.status === 401 && token && config?.headers.get('Authorization') === `Bearer ${token}`) {
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }
    return Promise.reject(apiError);
  },
);
