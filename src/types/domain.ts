import type { PermissionKey } from './permissions';

export const ROLES = ['ADMIN', 'MANAGER', 'EXPERT', 'CUSTOMER'] as const;
export type Role = (typeof ROLES)[number];

export const TICKET_STATUSES = ['OPEN', 'IN_PROGRESS', 'WAITING_CUSTOMER', 'RESOLVED', 'CLOSED'] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export const TICKET_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;
export type TicketPriority = (typeof TICKET_PRIORITIES)[number];

export const CONTRACT_STATUSES = ['ACTIVE', 'SUSPENDED', 'EXPIRED'] as const;
export type ContractStatus = (typeof CONTRACT_STATUSES)[number];

export const SLA_LEVELS = ['BASIC', 'STANDARD', 'PREMIUM'] as const;
export type SlaLevel = (typeof SLA_LEVELS)[number];

/** Allowed status transitions – enforced by UI and mirrored by the backend. */
export const TICKET_TRANSITIONS: Readonly<Record<TicketStatus, readonly TicketStatus[]>> = {
  OPEN: ['IN_PROGRESS', 'WAITING_CUSTOMER', 'RESOLVED', 'CLOSED'],
  IN_PROGRESS: ['WAITING_CUSTOMER', 'RESOLVED', 'CLOSED'],
  WAITING_CUSTOMER: ['IN_PROGRESS', 'RESOLVED', 'CLOSED'],
  RESOLVED: ['IN_PROGRESS', 'CLOSED'],
  CLOSED: ['IN_PROGRESS'],
};

/** Dates are ISO-8601 Gregorian strings on the wire (`yyyy-MM-dd` / ISO instant). Jalali is presentation only. */
export type IsoDate = string;
export type IsoDateTime = string;

export interface User {
  version: number;
  id: number;
  username: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: Role;
  active: boolean;
  /** Set for CUSTOMER users: the organisation they belong to. */
  customerId: number | null;
  customerName: string | null;
  createdAt: IsoDateTime;
}

export interface Customer {
  id: number;
  name: string;
  contactName: string;
  phone: string;
  email: string;
  address: string | null;
  active: boolean;
  createdAt: IsoDateTime;
}

export interface Contract {
  id: number;
  code: string;
  title: string;
  customerId: number;
  customerName: string;
  startDate: IsoDate;
  endDate: IsoDate;
  sla: SlaLevel;
  status: ContractStatus;
  scanFilename: string | null;
  createdAt: IsoDateTime;
}

/** "Categories / Departments" of tickets. */
export interface Category {
  id: number;
  name: string;
  description: string | null;
  active: boolean;
}

export interface Ticket {
  id: number;
  code: string;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  categoryId: number;
  categoryName: string;
  customerId: number;
  customerName: string;
  contractId: number | null;
  contractCode: string | null;
  assigneeId: number | null;
  assigneeName: string | null;
  createdById: number;
  createdByName: string;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export interface TicketComment {
  attachments: Attachment[];
  id: number;
  ticketId: number;
  authorId: number;
  authorName: string;
  authorRole: Role;
  body: string;
  /** Internal notes are visible only to users with `tickets.internalNotes`. */
  internal: boolean;
  createdAt: IsoDateTime;
}

export interface TicketDetail extends Ticket {
  comments: TicketComment[];
}

/** The authenticated principal returned by `/auth/login` and `/auth/me`. */
export interface AuthUser {
  id: number;
  username: string;
  fullName: string;
  role: Role;
  customerId: number | null;
  /** Effective permissions = role defaults + user grants − user revokes. */
  permissions: PermissionKey[];
}
export interface Attachment {
  id: number;
  fileName: string;
  size: number;
}
