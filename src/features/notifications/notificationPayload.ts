import type { Role, TicketPriority, TicketReplyNotification } from '@/types';

export const TICKET_REPLIES_SUBSCRIPTION = '/user/queue/ticket-replies';

const ROLE_VALUES: readonly string[] = ['ADMIN', 'MANAGER', 'EXPERT', 'CUSTOMER'];
const PRIORITY_VALUES: readonly string[] = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

const parseRole = (value: unknown): Role | undefined =>
  typeof value === 'string' && ROLE_VALUES.includes(value) ? (value as Role) : undefined;

const parsePriority = (value: unknown): TicketPriority | undefined =>
  typeof value === 'string' && PRIORITY_VALUES.includes(value) ? (value as TicketPriority) : undefined;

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
  const notification: TicketReplyNotification = { eventId, ticketId, ticketCode, ticketTitle, occurredAt };

  const authorRole = parseRole(raw.authorRole);
  if (authorRole) notification.authorRole = authorRole;

  if (raw.assigneeId === null) {
    notification.assigneeId = null;
  } else if (typeof raw.assigneeId === 'number' && Number.isInteger(raw.assigneeId) && raw.assigneeId > 0) {
    notification.assigneeId = raw.assigneeId;
  }

  const priority = parsePriority(raw.priority);
  if (priority) notification.priority = priority;

  return notification;
};

export const notificationDedupeKey = (notification: TicketReplyNotification): string =>
  notification.eventId || `${notification.ticketId}:${notification.occurredAt}`;
