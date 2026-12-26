import type { TicketReplyNotification } from '@/types';

/** Suppresses duplicate deliveries and reconnect replays for a bounded window. */
export class NotificationDedupe {
  private readonly seen = new Map<string, number>();
  private readonly ttlMs: number;
  private readonly now: () => number;

  constructor(ttlMs = 5 * 60_000, now: () => number = () => Date.now()) {
    this.ttlMs = ttlMs;
    this.now = now;
  }

  accept(notification: TicketReplyNotification): boolean {
    const key = notification.eventId || `${notification.ticketId}:${notification.occurredAt}`;
    const timestamp = this.now();
    for (const [seenKey, seenAt] of this.seen) {
      if (timestamp - seenAt > this.ttlMs) this.seen.delete(seenKey);
    }
    if (this.seen.has(key)) return false;
    this.seen.set(key, timestamp);
    return true;
  }
}
