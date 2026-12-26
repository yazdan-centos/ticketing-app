import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import {
  readNotificationConsent, writeNotificationConsent, type NotificationConsent,
} from './consent';

export interface NotificationConsentApi {
  consent: NotificationConsent | null;
  grantNotificationConsent: () => void;
  denyNotificationConsent: () => void;
}

const NotificationConsentContext = createContext<NotificationConsentApi | null>(null);

export const NotificationConsentProvider = ({ children }: { children: ReactNode }) => {
  const [consent, setConsent] = useState<NotificationConsent | null>(readNotificationConsent);

  const set = useCallback((next: NotificationConsent) => {
    writeNotificationConsent(next);
    setConsent(next);
  }, []);

  const value = useMemo<NotificationConsentApi>(() => ({
    consent,
    grantNotificationConsent: () => set('granted'),
    denyNotificationConsent: () => set('denied'),
  }), [consent, set]);

  return <NotificationConsentContext.Provider value={value}>{children}</NotificationConsentContext.Provider>;
};

export const useNotificationConsent = (): NotificationConsentApi => {
  const value = useContext(NotificationConsentContext);
  if (!value) throw new Error('useNotificationConsent must be used inside <NotificationConsentProvider>');
  return value;
};
