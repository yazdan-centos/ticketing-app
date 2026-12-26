export interface WebSocketLocation {
  protocol: string;
  host: string;
}

/**
 * Resolves the STOMP endpoint from existing API configuration. An explicit `VITE_WS_URL`
 * may be an absolute ws(s) URL or a path; otherwise the socket shares the API host and adds `/ws`.
 */
export const resolveWebSocketUrl = (
  apiBaseUrl: string,
  explicitUrl: string | undefined,
  location: WebSocketLocation,
): string => {
  const wsProtocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
  const explicit = explicitUrl?.trim();
  if (explicit) {
    if (/^wss?:\/\//i.test(explicit)) return explicit;
    if (/^https?:\/\//i.test(explicit)) return explicit.replace(/^http/i, 'ws');
    if (explicit.startsWith('/')) return `${wsProtocol}//${location.host}${explicit}`;
    return `${wsProtocol}//${location.host}/${explicit.replace(/^\/+/, '')}`;
  }
  const base = (apiBaseUrl.trim() || '/api').replace(/\/+$/, '');
  if (/^https?:\/\//i.test(base)) return `${base.replace(/^http/i, 'ws')}/ws`;
  const path = base.startsWith('/') ? base : `/${base}`;
  return `${wsProtocol}//${location.host}${path}/ws`;
};
