export type NotificationConsent = 'granted' | 'denied';

export const NOTIFICATION_CONSENT_COOKIE = 'ticketing_notification_consent';
/** Six months, matching the long-lived preference semantics of a consent cookie. */
export const NOTIFICATION_CONSENT_MAX_AGE = 180 * 24 * 60 * 60;

export const parseNotificationConsent = (cookieHeader: string): NotificationConsent | null => {
  for (const part of cookieHeader.split(';')) {
    const separator = part.indexOf('=');
    if (separator < 0) continue;
    const name = part.slice(0, separator).trim();
    if (name !== NOTIFICATION_CONSENT_COOKIE) continue;
    let value = part.slice(separator + 1).trim();
    try {
      value = decodeURIComponent(value);
    } catch {
      return null;
    }
    return value === 'granted' || value === 'denied' ? value : null;
  }
  return null;
};

export const buildNotificationConsentCookie = (consent: NotificationConsent, secure: boolean): string =>
  `${NOTIFICATION_CONSENT_COOKIE}=${consent}; Path=/; Max-Age=${NOTIFICATION_CONSENT_MAX_AGE}; SameSite=Lax${secure ? '; Secure' : ''}`;

/** Missing or denied consent must never be treated as approval. */
export const canShowNotificationToast = (consent: NotificationConsent | null): boolean => consent === 'granted';

export const readNotificationConsent = (): NotificationConsent | null =>
  typeof document === 'undefined' ? null : parseNotificationConsent(document.cookie);

export const writeNotificationConsent = (consent: NotificationConsent): void => {
  if (typeof document === 'undefined') return;
  document.cookie = buildNotificationConsentCookie(consent, window.location.protocol === 'https:');
};
