import type { Role, TicketPriority } from './domain';

export type NotificationAudience = 'CUSTOMER' | 'EXPERT' | 'MANAGER';

export interface TicketReplyNotification {
  eventId: string;
  ticketId: number;
  ticketCode: string;
  ticketTitle: string;
  /** ISO-8601 instant assigned by the server. */
  occurredAt: string;
  /** Role of the reply author. Absent on legacy customer-only events. */
  authorRole?: Role;
  /** Current ticket assignee; null means unassigned. Absent on legacy events. */
  assigneeId?: number | null;
  /** Current ticket priority, used to decide whether managers are notified. */
  priority?: TicketPriority;
}
