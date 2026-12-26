export interface TicketReplyNotification {
  eventId: string;
  ticketId: number;
  ticketCode: string;
  ticketTitle: string;
  /** ISO-8601 instant assigned by the server. */
  occurredAt: string;
}
