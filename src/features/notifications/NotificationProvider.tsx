import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Client, type IMessage, type StompSubscription } from '@stomp/stompjs';
import { sessionStore } from '@/api';
import { useAuth } from '@/auth';
import { env } from '@/config/env';
import type { NotificationAudience, TicketReplyNotification } from '@/types';
import { useNotificationConsent } from './NotificationConsentContext';
import { NotificationDedupe } from './notificationDedupe';
import {
  TICKET_REPLIES_SUBSCRIPTION, parseTicketReplyNotification,
} from './notificationPayload';
import { canNotifyViewer } from './notificationRouting';
import { NotificationToast } from './NotificationToast';
import { applyTicketReplyNotification } from './ticketReplyUpdates';

const RECONNECT_DELAY_MS = 5000;

interface ActiveToast {
  notification: TicketReplyNotification;
  audience: NotificationAudience;
}

export const NotificationProvider = ({ children }: { children: ReactNode }) => {
  const { user, status } = useAuth();
  const { consent } = useNotificationConsent();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [toast, setToast] = useState<ActiveToast | null>(null);
  const dedupeRef = useRef(new NotificationDedupe());
  const consentRef = useRef(consent);
  consentRef.current = consent;
  const userRef = useRef(user);
  userRef.current = user;

  const clearToast = useCallback(() => {
    setToast(null);
  }, []);

  const handleMessage = useCallback((body: string) => {
    const notification = parseTicketReplyNotification(body);
    if (!notification) return;
    if (!dedupeRef.current.accept(notification)) return;

    void applyTicketReplyNotification(queryClient, notification);
    const viewer = userRef.current;
    if (!viewer) return;
    const audience = canNotifyViewer({ id: viewer.id, role: viewer.role }, notification, consentRef.current);
    if (!audience) return;

    setToast({ notification, audience });
  }, [queryClient]);

  const handleMessageRef = useRef(handleMessage);
  handleMessageRef.current = handleMessage;

  const active = status === 'authenticated' && user !== null;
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

  return (
    <>
      {children}
      {toast && (
        <NotificationToast
          notification={toast.notification}
          audience={toast.audience}
          onOpen={() => {
            navigate(`/tickets/${toast.notification.ticketId}`);
            clearToast();
          }}
          onClose={clearToast}
        />
      )}
    </>
  );
};
