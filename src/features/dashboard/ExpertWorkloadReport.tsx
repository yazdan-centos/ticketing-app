import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { queryKeys } from '@/api/queryKeys';
import { ActiveBadge, TicketPriorityBadge, TicketStatusBadge } from '@/components/domain/Badges';
import { Card } from '@/components/ui/Layout';
import { LoadingBlock } from '@/components/ui/Spinner';
import { EmptyState, ErrorState } from '@/components/ui/StateViews';
import { Table, TableScroller, Td, Th, Tr } from '@/components/ui/Table';
import { fa } from '@/i18n/fa';
import { dashboardService } from '@/services';
import { formatNumber } from '@/utils/format';

const Report = styled(Card)`
  margin-block-start: ${({ theme }) => theme.spacing[5]};
  h2 { font-size: ${({ theme }) => theme.typography.size.lg}; }
  details { border-block-end: 1px solid ${({ theme }) => theme.colors.border}; }
  details:last-child { border: 0; }
  summary { cursor: pointer; padding-block: ${({ theme }) => theme.spacing[3]}; }
  summary > span { display: inline-flex; flex-wrap: wrap; align-items: center; gap: ${({ theme }) => theme.spacing[2]}; }
  bdi, small { color: ${({ theme }) => theme.colors.textSecondary}; }
`;

export function ExpertWorkloadReport() {
  const query = useQuery({ queryKey: queryKeys.dashboard.workloads, queryFn: dashboardService.getExpertWorkloads });
  return (
    <Report aria-labelledby="expert-workloads-title">
      <h2 id="expert-workloads-title">{fa.dashboard.workloads}</h2>
      {query.isPending ? <LoadingBlock /> : query.isError ? <ErrorState onRetry={() => void query.refetch()} /> :
        query.data.length === 0 ? <EmptyState title={fa.dashboard.noExperts} /> :
        query.data.map(expert => (
          <details key={expert.expertId}>
            <summary>
              <span>
                <strong>{expert.fullName}</strong>
                <bdi dir="ltr">{expert.username}</bdi>
                <ActiveBadge active={expert.active} />
                <small>{formatNumber(expert.tickets.length)} {fa.dashboard.activeTickets}</small>
              </span>
            </summary>
            {expert.tickets.length === 0 ? <EmptyState title={fa.dashboard.noAssignedTickets} /> : (
              <TableScroller>
                <Table aria-label={expert.fullName}>
                  <thead><Tr>
                    <Th>{fa.tickets.code}</Th><Th>{fa.tickets.subject}</Th><Th>{fa.tickets.customer}</Th>
                    <Th>{fa.tickets.status}</Th><Th>{fa.tickets.priority}</Th>
                  </Tr></thead>
                  <tbody>{expert.tickets.map(ticket => (
                    <Tr key={ticket.id}>
                      <Td><bdi dir="ltr">{ticket.code}</bdi></Td>
                      <Td><Link to={`/tickets/${ticket.id}`}>{ticket.title}</Link></Td>
                      <Td>{ticket.customerName}</Td>
                      <Td><TicketStatusBadge status={ticket.status} /></Td>
                      <Td><TicketPriorityBadge priority={ticket.priority} /></Td>
                    </Tr>
                  ))}</tbody>
                </Table>
              </TableScroller>
            )}
          </details>
        ))}
    </Report>
  );
}
