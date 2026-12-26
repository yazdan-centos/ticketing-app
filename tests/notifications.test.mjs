import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NOTIFICATION_CONSENT_COOKIE, NOTIFICATION_CONSENT_MAX_AGE,
  buildNotificationConsentCookie, canShowNotificationToast, parseNotificationConsent,
} from '../src/features/notifications/consent.ts';
import { NOTIFICATION_TOAST_DURATION_MS } from '../src/features/notifications/notificationConstants.ts';
import { resolveWebSocketUrl } from '../src/utils/wsUrl.ts';
import {
  TICKET_REPLIES_SUBSCRIPTION, notificationDedupeKey, parseTicketReplyNotification,
} from '../src/features/notifications/notificationPayload.ts';
import { NotificationDedupe } from '../src/features/notifications/notificationDedupe.ts';
import { queryKeys } from '../src/api/queryKeys.ts';

const notification = {
  eventId: 'evt-1',
  ticketId: 42,
  ticketCode: 'TKT-1042',
  ticketTitle: 'Printer is offline',
  occurredAt: '2026-12-25T10:00:00Z',
};

test('notification consent is only granted by an explicit granted cookie', () => {
  assert.equal(parseNotificationConsent(''), null);
  assert.equal(parseNotificationConsent('other=1'), null);
  assert.equal(parseNotificationConsent(`${NOTIFICATION_CONSENT_COOKIE}=unknown`), null);
  assert.equal(parseNotificationConsent('theme=dark; ticketing_notification_consent=denied'), 'denied');
  assert.equal(parseNotificationConsent('ticketing_notification_consent=granted'), 'granted');
  assert.equal(canShowNotificationToast('granted'), true);
  assert.equal(canShowNotificationToast('denied'), false);
  assert.equal(canShowNotificationToast(null), false);
  assert.equal(NOTIFICATION_TOAST_DURATION_MS, 3000);
});

test('notification consent cookie keeps safe attributes and is separate from auth', () => {
  const insecure = buildNotificationConsentCookie('granted', false);
  assert.match(insecure, new RegExp(`^${NOTIFICATION_CONSENT_COOKIE}=granted;`));
  assert.match(insecure, /Path=\//);
  assert.match(insecure, new RegExp(`Max-Age=${NOTIFICATION_CONSENT_MAX_AGE}`));
  assert.match(insecure, /SameSite=Lax/);
  assert.doesNotMatch(insecure, /Secure/);
  assert.doesNotMatch(insecure, /HttpOnly/);

  const secure = buildNotificationConsentCookie('denied', true);
  assert.match(secure, /; Secure$/);
  assert.match(secure, /SameSite=Lax/);
});

test('WebSocket URL derives from API configuration without hard-coded hosts', () => {
  const http = { protocol: 'http:', host: 'app.test' };
  const https = { protocol: 'https:', host: 'app.test' };
  assert.equal(resolveWebSocketUrl('/api', undefined, http), 'ws://app.test/api/ws');
  assert.equal(resolveWebSocketUrl('/api', undefined, https), 'wss://app.test/api/ws');
  assert.equal(resolveWebSocketUrl('/api/', undefined, http), 'ws://app.test/api/ws');
  assert.equal(resolveWebSocketUrl('http://localhost:8089/api', undefined, https), 'ws://localhost:8089/api/ws');
  assert.equal(resolveWebSocketUrl('/api', '/api/ws', https), 'wss://app.test/api/ws');
  assert.equal(resolveWebSocketUrl('/api', 'wss://socket.test/ws', http), 'wss://socket.test/ws');
  assert.equal(resolveWebSocketUrl('/api', 'https://socket.test/ws', http), 'wss://socket.test/ws');
});

test('notification payload validation rejects malformed and unrelated messages', () => {
  assert.deepEqual(parseTicketReplyNotification(JSON.stringify(notification)), notification);
  assert.equal(parseTicketReplyNotification('not-json'), null);
  assert.equal(parseTicketReplyNotification(null), null);
  assert.equal(parseTicketReplyNotification({ ...notification, ticketId: '42' }), null);
  assert.equal(parseTicketReplyNotification({ ...notification, ticketId: 0 }), null);
  assert.equal(parseTicketReplyNotification({ ...notification, ticketCode: ' ' }), null);
  assert.equal(parseTicketReplyNotification({ ...notification, occurredAt: 'not-a-date' }), null);
  assert.equal(parseTicketReplyNotification({ ...notification, eventId: '' }), null);

  const withInternalData = parseTicketReplyNotification({ ...notification, internal: true, body: 'internal note' });
  assert.deepEqual(withInternalData, notification);
  assert.equal('internal' in withInternalData, false);
  assert.equal('body' in withInternalData, false);
});

test('duplicate deliveries and reconnect replays are suppressed', () => {
  let now = 1_000;
  const dedupe = new NotificationDedupe(5_000, () => now);
  assert.equal(dedupe.accept(notification), true);
  assert.equal(dedupe.accept({ ...notification }), false);
  assert.equal(notificationDedupeKey(notification), 'evt-1');
  assert.equal(dedupe.accept({ ...notification, eventId: 'evt-2' }), true);
  now += 6_000;
  assert.equal(dedupe.accept(notification), true);
});

test('ticket detail query key targets only the notified ticket', () => {
  assert.equal(TICKET_REPLIES_SUBSCRIPTION, '/user/queue/ticket-replies');
  assert.deepEqual(queryKeys.tickets.detail(42), ['tickets', 'detail', 42]);
  assert.notDeepEqual(queryKeys.tickets.detail(42), queryKeys.tickets.detail(43));
  assert.notDeepEqual(queryKeys.tickets.detail(42), queryKeys.tickets.lists());
});
