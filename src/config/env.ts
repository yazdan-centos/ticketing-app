import { resolveWebSocketUrl } from '@/utils/wsUrl';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || '/api';
const location = typeof window !== 'undefined'
  ? { protocol: window.location.protocol, host: window.location.host }
  : { protocol: 'http:', host: 'localhost' };

export const env = {
  apiBaseUrl,
  wsUrl: resolveWebSocketUrl(apiBaseUrl, import.meta.env.VITE_WS_URL, location),
} as const;
