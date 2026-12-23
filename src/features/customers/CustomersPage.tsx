import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import { Can } from '@/auth';
import { ActiveBadge } from '@/components/domain/Badges';
import { Button, IconButton } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EditIcon, PlusIcon, TrashIcon } from '@/components/ui/icons';
import { Card, PageHeader } from '@/components/ui/Layout';
import { RowActions } from '@/components/ui/Table';
import { DataTable } from '@/data-table/DataTable';
import { listTableStatus } from '@/features/common/listTableStatus';
import type { ColumnDef } from '@/data-table/types';
import { useEntityDialogs } from '@/features/common/useEntityDialogs';
import { useCrudMutations } from '@/hooks';
import { fa } from '@/i18n/fa';
import { customerService } from '@/services';
import type { Customer } from '@/types';
import { formatJalaliDate } from '@/utils/format';
import { CustomerFormModal } from './CustomerFormModal';

export const CustomersPage = () => {
  const dialogs = useEntityDialogs<Customer>();
  const query = useQuery({
    queryKey: queryKeys.customers.table(),
    queryFn: () => customerService.listAll(),
  });
  const { create, update, remove } = useCrudMutations({
    service: customerService,
    rootKey: queryKeys.customers.all,
    entityLabel: fa.entities.customer,
    alsoInvalidate: [queryKeys.contracts.all, queryKeys.users.all, queryKeys.tickets.all],
  });

  const columns: ColumnDef<Customer>[] = [
    { key: 'name', title: fa.customers.name, type: 'string', sortable: true, searchable: true, render: (_, c) => <strong>{c.name}</strong> },
    { key: 'contactName', title: fa.customers.contactName, type: 'string', sortable: true, searchable: true, render: (_, c) => c.contactName },
    { key: 'phone', title: fa.customers.phone, type: 'string', sortable: true, searchable: true, render: (_, c) => <span className="ltr">{c.phone}</span> },
    { key: 'email', title: fa.customers.email, type: 'string', sortable: true, searchable: true, render: (_, c) => <span className="ltr">{c.email}</span> },
    { key: 'createdAt', title: fa.common.createdAt, type: 'date', sortable: true, searchable: true, render: (_, c) => formatJalaliDate(c.createdAt) },
    { key: 'active', title: fa.common.status, type: 'custom', sortable: true, searchable: true, format: (_, row) => row.active ? fa.common.active : fa.common.inactive, align: 'center', render: (_, c) => <ActiveBadge active={c.active} /> },
    {
      key: 'actions', title: fa.common.actions, type: 'custom', align: 'end', width: '110px',
      render: (_, c) => (
        <RowActions>
          <Can permission="customers.edit">
            <IconButton label={fa.common.edit} onClick={() => dialogs.openEdit(c)}><EditIcon /></IconButton>
          </Can>
          <Can permission="customers.delete">
            <IconButton label={fa.common.delete} tone="danger" onClick={() => dialogs.askDelete(c)}><TrashIcon /></IconButton>
          </Can>
        </RowActions>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title={fa.customers.title}
        actions={<Can permission="customers.create"><Button icon={<PlusIcon />} onClick={dialogs.openCreate}>{fa.customers.newCustomer}</Button></Can>}
      />
      <Card $padded={false}>
        <DataTable
          className="dt-root--embedded"
          pageSizeOptions={[10, 20, 50]}
          columns={columns}
          data={query.data ?? []}
          getRowId={(c) => c.id}
          ariaLabel={fa.customers.title}
          loading={query.isPending}
          updating={query.isFetching && !query.isPending}
          {...listTableStatus(query, fa.customers.empty)}
        />
      </Card>

      <CustomerFormModal
        open={dialogs.form.open}
        customer={dialogs.form.entity}
        onClose={dialogs.closeForm}
        onSubmit={(id, payload) => (id === null ? create.mutateAsync(payload) : update.mutateAsync({ id, payload }))}
      />
      <ConfirmDialog
        open={dialogs.deleteTarget !== null}
        title={fa.customers.deleteTitle}
        message={dialogs.deleteTarget ? fa.customers.deleteConfirm(dialogs.deleteTarget.name) : ''}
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
