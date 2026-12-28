import type { Tone } from './theme';
import type { ChatWaitingState, ContractStatus, Role, SlaLevel, TicketPriority, TicketStatus } from '@/types';

/** Maps domain enums to Badge tones (keeps colour decisions out of components). */
export const ticketStatusTone: Record<TicketStatus, Tone> = {
  OPEN: 'info',
  UNASSIGNED: 'warning',
  IN_PROGRESS: 'brand',
  RESOLVED: 'success',
  CLOSED: 'neutral',
};

export const chatWaitingTone: Record<ChatWaitingState, Tone> = {
  NONE: 'neutral',
  WAITING_CUSTOMER: 'warning',
  WAITING_SUPPORT: 'info',
};

export const ticketPriorityTone: Record<TicketPriority, Tone> = {
  LOW: 'neutral',
  MEDIUM: 'info',
  HIGH: 'warning',
  URGENT: 'danger',
};

export const contractStatusTone: Record<ContractStatus, Tone> = {
  ACTIVE: 'success',
  SUSPENDED: 'warning',
  EXPIRED: 'neutral',
};

export const slaTone: Record<SlaLevel, Tone> = { BASIC: 'neutral', STANDARD: 'info', PREMIUM: 'brand' };

export const roleTone: Record<Role, Tone> = { ADMIN: 'brand', MANAGER: 'warning', EXPERT: 'info', CUSTOMER: 'neutral' };
