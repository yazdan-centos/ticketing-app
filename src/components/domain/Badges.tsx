import { fa } from '@/i18n/fa';
import {
  contractStatusTone, roleTone, slaTone, ticketPriorityTone, ticketStatusTone,
} from '@/theme/tones';
import type { ContractStatus, Role, SlaLevel, TicketPriority, TicketStatus } from '@/types';
import { Badge } from '@/components/ui/Badge';

export const TicketStatusBadge = ({ status }: { status: TicketStatus }) => (
  <Badge tone={ticketStatusTone[status]}>{fa.ticketStatus[status]}</Badge>
);
export const TicketPriorityBadge = ({ priority }: { priority: TicketPriority }) => (
  <Badge tone={ticketPriorityTone[priority]}>{fa.ticketPriority[priority]}</Badge>
);
export const ContractStatusBadge = ({ status }: { status: ContractStatus }) => (
  <Badge tone={contractStatusTone[status]}>{fa.contractStatus[status]}</Badge>
);
export const SlaBadge = ({ sla }: { sla: SlaLevel }) => <Badge tone={slaTone[sla]}>{fa.sla[sla]}</Badge>;
export const RoleBadge = ({ role }: { role: Role }) => <Badge tone={roleTone[role]}>{fa.roles[role]}</Badge>;
export const ActiveBadge = ({ active }: { active: boolean }) => (
  <Badge tone={active ? 'success' : 'neutral'}>{active ? fa.common.active : fa.common.inactive}</Badge>
);
