import type { TicketReplyNotification } from '@/types';

export const TICKET_REPLIES_SUBSCRIPTION = '/user/queue/ticket-replies';

export const parseTicketReplyNotification = (input: unknown): TicketReplyNotification | null => {
  let value = input;
  if (typeof input === 'string') {
    try {
      value = JSON.parse(input);
    } catch {
      return null;
    }
  }
  if (!value || typeof value !== 'object') return null;
  const raw = value as Record<string, unknown>;
  const eventId = typeof raw.eventId === 'string' ? raw.eventId.trim() : '';
  const ticketId = typeof raw.ticketId === 'number' && Number.isInteger(raw.ticketId) && raw.ticketId > 0
    ? raw.ticketId
    : null;
  const ticketCode = typeof raw.ticketCode === 'string' ? raw.ticketCode.trim() : '';
  const ticketTitle = typeof raw.ticketTitle === 'string' ? raw.ticketTitle.trim() : '';
  const occurredAt = typeof raw.occurredAt === 'string' ? raw.occurredAt : '';
  if (!eventId || ticketId === null || !ticketCode || !ticketTitle || Number.isNaN(Date.parse(occurredAt))) {
    return null;
  }
  return { eventId, ticketId, ticketCode, ticketTitle, occurredAt };
};

export const notificationDedupeKey = (notification: TicketReplyNotification): string =>
  notification.eventId || `${notification.ticketId}:${notification.occurredAt}`;
