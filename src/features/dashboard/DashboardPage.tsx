import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { queryKeys } from '@/api/queryKeys';
import { useAuth, usePermission } from '@/auth';
import { TicketPriorityBadge, TicketStatusBadge } from '@/components/domain/Badges';
import {
  BuildingIcon, CheckCircleIcon, FileTextIcon, TicketIcon, UsersIcon, InboxIcon, AlertCircleIcon, type IconComponent,
} from '@/components/ui/icons';
import { Card, PageHeader } from '@/components/ui/Layout';
import { LoadingBlock } from '@/components/ui/Spinner';
import { EmptyState, ErrorState } from '@/components/ui/StateViews';
import { fa } from '@/i18n/fa';
import { dashboardService } from '@/services';
import { ticketPriorityTone, ticketStatusTone } from '@/theme/tones';
import type { Tone } from '@/theme';
import { TICKET_PRIORITIES, TICKET_STATUSES } from '@/types';
import { formatJalaliDateTime, formatNumber } from '@/utils/format';

import { ExpertWorkloadReport } from './ExpertWorkloadReport';

interface Kpi { key: string; label: string; value: number; tone: Tone; icon: IconComponent }

const KpiGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: ${({ theme }) => theme.spacing[4]};
  margin-block-end: ${({ theme }) => theme.spacing[5]};
`;

const KpiCard = styled(Card)<{ $tone: Tone }>`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[4]};
  .icon { display: grid; place-items: center; flex: none; width: 48px; height: 48px; border-radius: ${({ theme }) => theme.radius.lg}; background: ${({ theme, $tone }) => theme.tones[$tone].bg}; color: ${({ theme, $tone }) => theme.tones[$tone].fg}; }
  .value { font-size: ${({ theme }) => theme.typography.size['2xl']}; font-weight: ${({ theme }) => theme.typography.weight.bold}; line-height: 1.2; }
  .label { color: ${({ theme }) => theme.colors.textMuted}; font-size: ${({ theme }) => theme.typography.size.sm}; }
`;

const Columns = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.spacing[5]};
  ${({ theme }) => theme.media.up.lg} { grid-template-columns: 1fr 1fr; }
`;

const Heading = styled.h2`font-size: ${({ theme }) => theme.typography.size.lg}; margin-block-end: ${({ theme }) => theme.spacing[4]};`;

const BarRow = styled.div<{ $tone: Tone; $pct: number }>`
  display: grid;
  grid-template-columns: 110px 1fr 44px;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[3]};
  margin-block-end: ${({ theme }) => theme.spacing[3]};
  font-size: ${({ theme }) => theme.typography.size.sm};
  .track { height: 10px; border-radius: ${({ theme }) => theme.radius.pill}; background: ${({ theme }) => theme.colors.surfaceAlt}; overflow: hidden; }
  .fill { height: 100%; width: ${({ $pct }) => $pct}%; border-radius: inherit; background: ${({ theme, $tone }) => theme.tones[$tone].fg}; }
  .count { text-align: end; color: ${({ theme }) => theme.colors.textSecondary}; }
`;

const RecentItem = styled(Link)`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing[2]};
  padding: ${({ theme }) => `${theme.spacing[3]} 0`};
  border-block-end: 1px solid ${({ theme }) => theme.colors.border};
  color: ${({ theme }) => theme.colors.textPrimary};
  &:last-child { border-block-end: 0; }
  &:hover { color: ${({ theme }) => theme.colors.brand}; }
  .title { font-weight: ${({ theme }) => theme.typography.weight.medium}; }
  .meta { color: ${({ theme }) => theme.colors.textMuted}; font-size: ${({ theme }) => theme.typography.size.xs}; }
  .badges { display: flex; gap: ${({ theme }) => theme.spacing[2]}; }
`;

const Bars = ({ rows, total }: { rows: Array<{ key: string; label: string; value: number; tone: Tone }>; total: number }) => (
  <div>
    {rows.map((row) => (
      <BarRow key={row.key} $tone={row.tone} $pct={total === 0 ? 0 : Math.round((row.value / total) * 100)}>
        <span>{row.label}</span>
        <div className="track"><div className="fill" /></div>
        <span className="count">{formatNumber(row.value)}</span>
      </BarRow>
    ))}
  </div>
);

export const DashboardPage = () => {
  const { user } = useAuth();
  const { can, canAll } = usePermission();
  const query = useQuery({ queryKey: queryKeys.dashboard.stats, queryFn: dashboardService.getStats });

  if (query.isPending) return <LoadingBlock />;
  if (query.isError) return <ErrorState onRetry={() => { void query.refetch(); }} />;
  const stats = query.data;

  // Role-aware: cards depend on permissions (and the server returns `null` counts the caller may not see).
  const kpis: Kpi[] = [
    { key: 'total', label: fa.dashboard.totalTickets, value: stats.totalTickets, tone: 'info', icon: TicketIcon },
    { key: 'open', label: fa.dashboard.openTickets, value: stats.openTickets, tone: 'warning', icon: InboxIcon },
    ...(can('tickets.assign') ? [{ key: 'unassigned', label: fa.dashboard.unassignedTickets, value: stats.unassignedTickets, tone: 'danger' as Tone, icon: AlertCircleIcon }] : []),
    ...(can('tickets.changeStatus') ? [{ key: 'mine', label: fa.dashboard.assignedToMe, value: stats.assignedToMe, tone: 'brand' as Tone, icon: UsersIcon }] : []),
    { key: 'resolved', label: fa.dashboard.resolvedTickets, value: stats.resolvedTickets, tone: 'success', icon: CheckCircleIcon },
    ...(stats.activeCustomers !== null ? [{ key: 'customers', label: fa.dashboard.activeCustomers, value: stats.activeCustomers, tone: 'neutral' as Tone, icon: BuildingIcon }] : []),
    ...(stats.activeContracts !== null ? [{ key: 'contracts', label: fa.dashboard.activeContracts, value: stats.activeContracts, tone: 'neutral' as Tone, icon: FileTextIcon }] : []),
  ];

  return (
    <>
      <PageHeader title={fa.dashboard.title} subtitle={user ? fa.dashboard.welcome(user.fullName) : undefined} />

      <KpiGrid>
        {kpis.map((kpi) => (
          <KpiCard key={kpi.key} $tone={kpi.tone}>
            <span className="icon"><kpi.icon size={24} /></span>
            <div>
              <div className="value">{formatNumber(kpi.value)}</div>
              <div className="label">{kpi.label}</div>
            </div>
          </KpiCard>
        ))}
      </KpiGrid>

      <Columns>
        <Card>
          <Heading>{fa.dashboard.statusBreakdown}</Heading>
          <Bars
            total={stats.totalTickets}
            rows={TICKET_STATUSES.map((status) => ({ key: status, label: fa.ticketStatus[status], value: stats.byStatus[status], tone: ticketStatusTone[status] }))}
          />
          <Heading>{fa.dashboard.priorityBreakdown}</Heading>
          <Bars
            total={stats.totalTickets}
            rows={TICKET_PRIORITIES.map((priority) => ({ key: priority, label: fa.ticketPriority[priority], value: stats.byPriority[priority], tone: ticketPriorityTone[priority] }))}
          />
        </Card>

        <Card>
          <Heading>{fa.dashboard.recentTickets}</Heading>
          {stats.recentTickets.length === 0 ? (
            <EmptyState title={fa.dashboard.emptyRecent} />
          ) : (
            stats.recentTickets.map((ticket) => (
              <RecentItem key={ticket.id} to={`/tickets/${ticket.id}`}>
                <div>
                  <div className="title">{ticket.title}</div>
                  <div className="meta"><span className="ltr">{ticket.code}</span> · {ticket.customerName} · {formatJalaliDateTime(ticket.createdAt)}</div>
                </div>
                <div className="badges">
                  <TicketPriorityBadge priority={ticket.priority} />
                  <TicketStatusBadge status={ticket.status} />
                </div>
              </RecentItem>
            ))
          )}
          {can('tickets.view') && <p style={{ marginBlockStart: '1rem' }}><Link to="/tickets">{fa.dashboard.viewAll}</Link></p>}
        </Card>
      </Columns>
      {(user?.role === 'MANAGER' || user?.role === 'ADMIN') &&
        canAll(['dashboard.view', 'tickets.view', 'tickets.viewAll', 'users.view']) && <ExpertWorkloadReport />}
    </>
  );
};
