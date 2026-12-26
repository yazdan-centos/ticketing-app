import type { QueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import type { TicketReplyNotification } from '@/types';

/** Refetches only the affected ticket detail; the server keeps internal notes out of customer payloads. */
export const applyTicketReplyNotification = (
  queryClient: Pick<QueryClient, 'invalidateQueries'>,
  notification: TicketReplyNotification,
): Promise<void> => queryClient.invalidateQueries({
  queryKey: queryKeys.tickets.detail(notification.ticketId),
  exact: true,
});
