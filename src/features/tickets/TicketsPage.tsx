import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { queryKeys } from '@/api/queryKeys';
import { Can, useAuth, usePermission } from '@/auth';
import { ChatWaitingStateBadge, TicketStatusBadge } from '@/components/domain/Badges';
import { Button, IconButton } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EditIcon, EyeIcon, PlusIcon, TrashIcon } from '@/components/ui/icons';
import { Card, PageHeader } from '@/components/ui/Layout';
import { RowActions } from '@/components/ui/Table';
import { DataTable } from '@/data-table/DataTable';
import { listTableStatus } from '@/features/common/listTableStatus';
import type { ColumnDef } from '@/data-table/types';
import { useEntityDialogs } from '@/features/common/useEntityDialogs';
import { categoryOptions, enumLookup } from '@/services/optionsService';
import { fa } from '@/i18n/fa';
import { ticketService } from '@/services';
import type { Ticket } from '@/types';
import { TicketFormModal } from './TicketFormModal';
import { isClosedStatus, showChatWaitingState } from './ticketLifecycle';
import { useTicketMutations } from './useTicketMutations';

export const TicketsPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { can } = usePermission();
  const isCustomer = user?.role === 'CUSTOMER' || (user?.customerId ?? null) !== null;
  const queryClient = useQueryClient();
  const dialogs = useEntityDialogs<Ticket>();
  const { remove } = useTicketMutations();


  const ticketsQuery = {
    queryKey: queryKeys.tickets.table(),
    queryFn: () => ticketService.listAll(),
  };
  const query = useQuery(ticketsQuery);
  const categories = can('categories.view') || can('tickets.create') ? categoryOptions : {
    queryKey: [...queryKeys.tickets.table(), 'categoryOptions'],
    queryFn: async () => {
      const tickets = await queryClient.ensureQueryData(ticketsQuery);
      const names = new Map(tickets.map(ticket => [ticket.categoryId, ticket.categoryName]));
      return Array.from(names, ([value, label]) => ({ value, label }));
    },
  };

  const columns: ColumnDef<Ticket>[] = [
    { key: 'code', title: fa.tickets.code, type: 'string', sortable: true, searchable: true, render: (_, t) => <span className="ltr">{t.code}</span> },
    { key: 'title', title: fa.tickets.subject, width: '40%', type: 'string', sortable: true, searchable: true, render: (_, t) => <strong>{t.title}</strong> },
    ...(isCustomer ? [] : [{ key: 'customerName', title: fa.tickets.customer, type: 'string' as const, sortable: true, searchable: true, render: (_: unknown, t: Ticket) => t.customerName }]),
    { key: 'categoryName', filterOptions: categories, filterValue: row => String(row.categoryId), title: fa.tickets.category, type: 'string', sortable: true, searchable: true },
    { key: 'status', filterOptions: enumLookup('statuses'), filterValue: row => row.status, title: fa.tickets.status, type: 'custom', sortable: true, searchable: true, format: (_, row) => fa.ticketStatus[row.status], align: 'center', render: (_, t) => (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', justifyContent: 'center' }}>
        <TicketStatusBadge status={t.status} />
        {showChatWaitingState(t) && <ChatWaitingStateBadge state={t.chatWaitingState} />}
      </div>
    ) },
    {
      key: 'actions', title: fa.common.actions, type: 'custom', align: 'end', width: '130px',
      render: (_, t) => (
        <RowActions onClick={(event) => event.stopPropagation()}>
          <IconButton label={fa.common.view} onClick={() => navigate(`/tickets/${t.id}`)}><EyeIcon /></IconButton>
          {!isClosedStatus(t.status) && (
            <>
              <Can permission="tickets.edit"><IconButton label={fa.common.edit} onClick={() => dialogs.openEdit(t)}><EditIcon /></IconButton></Can>
              <Can permission="tickets.delete"><IconButton label={fa.common.delete} tone="danger" onClick={() => dialogs.askDelete(t)}><TrashIcon /></IconButton></Can>
            </>
          )}
        </RowActions>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title={fa.tickets.title}
        actions={<Can permission="tickets.create"><Button icon={<PlusIcon />} onClick={dialogs.openCreate}>{fa.tickets.newTicket}</Button></Can>}
      />

      <Card $padded={false}>
        <DataTable
          className="dt-root--embedded"
          pageSizeOptions={[10, 20, 50]}
          columns={columns}
          data={query.data ?? []}
          getRowId={(t) => t.id}
          ariaLabel={fa.tickets.title}
          loading={query.isPending}
          updating={query.isFetching && !query.isPending}
          onRowClick={(t) => navigate(`/tickets/${t.id}`)}
          {...listTableStatus(query, `${fa.tickets.empty} ${fa.tickets.emptyHint}`)}
        />
      </Card>

      <TicketFormModal open={dialogs.form.open} ticket={dialogs.form.entity} onClose={dialogs.closeForm} />
      <ConfirmDialog
        open={dialogs.deleteTarget !== null}
        title={fa.tickets.deleteTitle}
        message={dialogs.deleteTarget ? fa.tickets.deleteConfirm(dialogs.deleteTarget.code) : ''}
        confirmLabel={fa.common.delete}
        onCancel={dialogs.cancelDelete}
        onConfirm={async () => {
          if (!dialogs.deleteTarget) return;
          try { await remove.mutateAsync(dialogs.deleteTarget.id); } catch { /* toast shown by the hook */ }
          dialogs.cancelDelete();
        }}
      />
    </>
  );
};
