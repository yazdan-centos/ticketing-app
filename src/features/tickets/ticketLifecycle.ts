import type { Role, TicketStatus } from '@/types';

export const isClosedStatus = (status: TicketStatus): boolean => status === 'CLOSED';

export const isStaffRole = (role: Role | string | null | undefined): boolean =>
  role === 'ADMIN' || role === 'MANAGER' || role === 'EXPERT';

export const canMutateTicket = (status: TicketStatus): boolean => !isClosedStatus(status);

export const canAssignTicket = (status: TicketStatus): boolean => !isClosedStatus(status);

export const canResolveTicket = ({
  status, role, canChangeStatus,
}: {
  status: TicketStatus;
  role: Role | string | null | undefined;
  canChangeStatus: boolean;
}): boolean => canChangeStatus && isStaffRole(role)
  && (status === 'OPEN' || status === 'UNASSIGNED' || status === 'IN_PROGRESS');

export const canCloseTicket = ({
  status, role, canChangeStatus,
}: {
  status: TicketStatus;
  role: Role | string | null | undefined;
  canChangeStatus: boolean;
}): boolean => canChangeStatus && isStaffRole(role) && !isClosedStatus(status);

export const showChatWaitingState = (
  ticket: { status: TicketStatus; chatWaitingState: string },
): boolean => ticket.status === 'IN_PROGRESS' && ticket.chatWaitingState !== 'NONE';
