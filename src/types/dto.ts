import type {
  AuthUser, ContractStatus, IsoDate, Role, SlaLevel, Ticket, TicketPriority, TicketStatus,
} from './domain';
import type { PermissionKey } from './permissions';

/* ---------- Spring Boot conventions ---------- */

/** Mirrors Spring Data `Page<T>` JSON (0-based `page`). */
export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

/** Mirrors Spring Boot's error body, extended with `fieldErrors` for validation (HTTP 400/422). */
export interface ApiError {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
  fieldErrors?: Record<string, string>;
}

export interface PageParams {
  page?: number;
  size?: number;
  /** Spring style: `field,asc|desc` */
  sort?: string;
  search?: string;
}

/* ---------- Auth ---------- */

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: 'Bearer';
  /** seconds */
  expiresIn: number;
  user: AuthUser;
}

/* ---------- Basic data ---------- */

export interface UserRequest {
  /** Required on update. */
  version?: number;
  username: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: Role;
  active: boolean;
  customerId: number | null;
  /** Required on create; optional on update (blank keeps current). */
  password?: string;
}

export interface CustomerRequest {
  name: string;
  contactName: string;
  phone: string;
  email: string;
  address: string | null;
  active: boolean;
}

export interface ContractRequest {
  code: string;
  title: string;
  customerId: number;
  startDate: IsoDate;
  endDate: IsoDate;
  sla: SlaLevel;
  status: ContractStatus;
}

export interface CategoryRequest {
  name: string;
  description: string | null;
  active: boolean;
}

export interface UserFilter extends PageParams { role?: Role; active?: boolean }
export interface CustomerFilter extends PageParams { active?: boolean }
export interface ContractFilter extends PageParams { customerId?: number; status?: ContractStatus }
export interface CategoryFilter extends PageParams { active?: boolean }

/* ---------- Tickets ---------- */

export interface TicketRequest {
  title: string;
  description: string;
  priority: TicketPriority;
  categoryId: number;
  customerId: number;
  contractId: number | null;
  assigneeId: number | null;
}

export interface TicketFilter extends PageParams {
  status?: TicketStatus;
  priority?: TicketPriority;
  assigneeId?: number;
  customerId?: number;
  contractId?: number;
  categoryId?: number;
  /** ISO dates (Gregorian) – the UI converts from Jalali. */
  createdFrom?: IsoDate;
  createdTo?: IsoDate;
}

export interface CommentRequest { body: string; internal: boolean }
export interface StatusChangeRequest { status: TicketStatus }
export interface AssignRequest { assigneeId: number | null }

/* ---------- Dashboard ---------- */

export interface ExpertWorkload {
  expertId: number;
  username: string;
  fullName: string;
  active: boolean;
  tickets: Ticket[];
}

export interface DashboardStats {
  totalTickets: number;
  openTickets: number;
  unassignedTickets: number;
  assignedToMe: number;
  resolvedTickets: number;
  /** `null` when the caller lacks the matching `*.view` permission. */
  activeCustomers: number | null;
  activeContracts: number | null;
  byStatus: Record<TicketStatus, number>;
  byPriority: Record<TicketPriority, number>;
  recentTickets: Ticket[];
}

/* ---------- Permissions ---------- */

export interface RolePermissionsDto { role: Role; permissions: PermissionKey[] }
export interface UpdateRolePermissionsRequest { permissions: PermissionKey[] }

export interface UserPermissionsDto {
  userId: number;
  fullName: string;
  role: Role;
  rolePermissions: PermissionKey[];
  granted: PermissionKey[];
  revoked: PermissionKey[];
  effective: PermissionKey[];
}
export interface UpdateUserPermissionsRequest { granted: PermissionKey[]; revoked: PermissionKey[] }
