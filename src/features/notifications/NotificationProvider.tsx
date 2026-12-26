import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Client, type IMessage, type StompSubscription } from '@stomp/stompjs';
import { sessionStore } from '@/api';
import { useAuth } from '@/auth';
import { env } from '@/config/env';
import type { TicketReplyNotification } from '@/types';
import { useNotificationConsent } from './NotificationConsentContext';
import { canShowNotificationToast } from './consent';
import { NOTIFICATION_TOAST_DURATION_MS } from './notificationConstants';
import { NotificationDedupe } from './notificationDedupe';
import {
  TICKET_REPLIES_SUBSCRIPTION, parseTicketReplyNotification,
} from './notificationPayload';
import { NotificationToast } from './NotificationToast';
import { applyTicketReplyNotification } from './ticketReplyUpdates';

const RECONNECT_DELAY_MS = 5000;

export const NotificationProvider = ({ children }: { children: ReactNode }) => {
  const { user, status } = useAuth();
  const { consent } = useNotificationConsent();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [toast, setToast] = useState<TicketReplyNotification | null>(null);
  const dedupeRef = useRef(new NotificationDedupe());
  const toastTimerRef = useRef<number | null>(null);
  const consentRef = useRef(consent);
  consentRef.current = consent;

  const clearToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const handleMessage = useCallback((body: string) => {
    const notification = parseTicketReplyNotification(body);
    if (!notification) return;
    if (!dedupeRef.current.accept(notification)) return;

    void applyTicketReplyNotification(queryClient, notification);
    if (!canShowNotificationToast(consentRef.current)) return;

    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    setToast(notification);
    toastTimerRef.current = window.setTimeout(() => {
      setToast((current) => (current?.eventId === notification.eventId ? null : current));
      toastTimerRef.current = null;
    }, NOTIFICATION_TOAST_DURATION_MS);
  }, [queryClient]);

  const handleMessageRef = useRef(handleMessage);
  handleMessageRef.current = handleMessage;

  const active = status === 'authenticated' && user?.role === 'CUSTOMER';
  const userId = user?.id ?? null;

  useEffect(() => {
    clearToast();
  }, [active, userId, clearToast]);

  useEffect(() => {
    if (!active || userId === null) return undefined;
    const token = sessionStore.get()?.accessToken;
    if (!token) return undefined;

    let subscription: StompSubscription | null = null;
    const client = new Client({
      brokerURL: env.wsUrl,
      connectHeaders: { Authorization: `Bearer ${token}` },
      reconnectDelay: RECONNECT_DELAY_MS,
      heartbeatIncoming: 10_000,
      heartbeatOutgoing: 10_000,
      connectionTimeout: 10_000,
      debug: () => {},
    });
    client.onConnect = () => {
      try {
        subscription?.unsubscribe();
      } catch {
        // The previous connection may already be gone.
      }
      subscription = client.subscribe(TICKET_REPLIES_SUBSCRIPTION, (message: IMessage) => {
        handleMessageRef.current(message.body);
      });
    };
    client.onStompError = () => {
      void client.deactivate();
    };
    client.activate();

    return () => {
      try {
        subscription?.unsubscribe();
      } catch {
        // Ignore cleanup errors on closed connections.
      }
      subscription = null;
      void client.deactivate();
    };
  }, [active, userId]);

  useEffect(() => () => {
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
  }, []);

  return (
    <>
      {children}
      {toast && (
        <NotificationToast
          notification={toast}
          onOpen={() => {
            navigate(`/tickets/${toast.ticketId}`);
            clearToast();
          }}
        />
      )}
    </>
  );
};
