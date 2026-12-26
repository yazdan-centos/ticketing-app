import type { Role, Ticket } from '@/types';

export interface TicketViewer {
  id: number;
  fullName?: string | null;
  role: Role | string;
}

export type TicketInfoTicket = Pick<
  Ticket,
  | 'status'
  | 'priority'
  | 'categoryName'
  | 'customerName'
  | 'contractId'
  | 'contractCode'
  | 'assigneeId'
  | 'assigneeName'
  | 'createdById'
  | 'createdByName'
>;

export interface TicketInfoPresentationInput {
  ticket: TicketInfoTicket;
  viewer: TicketViewer | null | undefined;
  unassignedLabel: string;
  emptyValue: string;
  placeholders?: readonly string[];
}

export interface TicketInfoPresentation {
  isCustomer: boolean;
  showStatus: boolean;
  showPriority: boolean;
  showCustomer: boolean;
  showContract: boolean;
  contractValue: string | null;
  showAssignee: boolean;
  assigneeValue: string | null;
  showCreatedBy: boolean;
  createdByValue: string | null;
  showManagementControls: boolean;
  showInternalNotes: boolean;
}

const GENERIC_PLACEHOLDERS = ['', '-', '–', '—', 'n/a', 'na', 'null', 'undefined', 'unassigned', 'none'];

const normalize = (value: string | null | undefined): string => (value ?? '').trim();

export const isCustomerViewer = (viewer: Pick<TicketViewer, 'role'> | null | undefined): boolean =>
  viewer?.role === 'CUSTOMER';

export const isMeaningfulValue = (
  value: string | null | undefined,
  placeholders: readonly string[] = [],
): boolean => {
  const normalized = normalize(value).toLowerCase();
  if (GENERIC_PLACEHOLDERS.includes(normalized)) return false;
  return !placeholders.some((placeholder) => normalize(placeholder).toLowerCase() === normalized);
};

const customerAssigneeName = (
  ticket: TicketInfoTicket,
  placeholders: readonly string[],
): string | null => {
  if (ticket.assigneeId == null) return null;
  return isMeaningfulValue(ticket.assigneeName, placeholders) ? normalize(ticket.assigneeName) : null;
};

const customerContractCode = (
  ticket: TicketInfoTicket,
  placeholders: readonly string[],
): string | null => {
  if (ticket.contractId == null) return null;
  return isMeaningfulValue(ticket.contractCode, placeholders) ? normalize(ticket.contractCode) : null;
};

export const isTicketCreator = (
  ticket: Pick<Ticket, 'createdById' | 'createdByName'>,
  viewer: Pick<TicketViewer, 'id' | 'fullName'> | null | undefined,
): boolean => {
  if (!viewer) return false;
  if (ticket.createdById != null && viewer.id != null) return ticket.createdById === viewer.id;
  const creator = normalize(ticket.createdByName).toLowerCase();
  const viewerName = normalize(viewer.fullName).toLowerCase();
  return creator !== '' && creator === viewerName;
};

export const buildTicketInfoPresentation = ({
  ticket,
  viewer,
  unassignedLabel,
  emptyValue,
  placeholders = [],
}: TicketInfoPresentationInput): TicketInfoPresentation => {
  const isCustomer = isCustomerViewer(viewer);

  if (!isCustomer) {
    return {
      isCustomer,
      showStatus: true,
      showPriority: true,
      showCustomer: true,
      showContract: true,
      contractValue: ticket.contractCode ?? emptyValue,
      showAssignee: true,
      assigneeValue: ticket.assigneeName ?? unassignedLabel,
      showCreatedBy: true,
      createdByValue: ticket.createdByName,
      showManagementControls: true,
      showInternalNotes: true,
    };
  }

  const allPlaceholders = [unassignedLabel, emptyValue, ...placeholders];
  const assignee = customerAssigneeName(ticket, allPlaceholders);
  const contract = customerContractCode(ticket, allPlaceholders);
  const showCreatedBy = !isTicketCreator(ticket, viewer);

  return {
    isCustomer,
    showStatus: true,
    showPriority: false,
    showCustomer: false,
    showContract: contract !== null,
    contractValue: contract,
    showAssignee: assignee !== null,
    assigneeValue: assignee,
    showCreatedBy,
    createdByValue: showCreatedBy ? ticket.createdByName : null,
    showManagementControls: false,
    showInternalNotes: false,
  };
};
