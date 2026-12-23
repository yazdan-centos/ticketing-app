import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import { Can } from '@/auth';
import { ContractStatusBadge, SlaBadge } from '@/components/domain/Badges';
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
import { contractService } from '@/services';
import { type Contract } from '@/types';
import { formatJalaliDate } from '@/utils/format';
import { ContractFormModal } from './ContractFormModal';


export const ContractsPage = () => {
  const dialogs = useEntityDialogs<Contract>();
  const query = useQuery({
    queryKey: queryKeys.contracts.table(),
    queryFn: () => contractService.listAll(),
  });
  const { create, update, remove } = useCrudMutations({
    service: contractService,
    rootKey: queryKeys.contracts.all,
    entityLabel: fa.entities.contract,
    alsoInvalidate: [queryKeys.tickets.all],
  });

  const columns: ColumnDef<Contract>[] = [
    { key: 'code', title: fa.contracts.code, type: 'string', sortable: true, searchable: true, render: (_, c) => <span className="ltr">{c.code}</span> },
    { key: 'title', title: fa.contracts.contractTitle, type: 'string', sortable: true, searchable: true, render: (_, c) => <strong>{c.title}</strong> },
    { key: 'customerName', title: fa.contracts.customer, type: 'string', sortable: true, searchable: true, render: (_, c) => c.customerName },
    { key: 'startDate', title: fa.contracts.startDate, type: 'date', sortable: true, searchable: true, render: (_, c) => formatJalaliDate(c.startDate) },
    { key: 'endDate', title: fa.contracts.endDate, type: 'date', sortable: true, searchable: true, render: (_, c) => formatJalaliDate(c.endDate) },
    { key: 'sla', title: fa.contracts.sla, type: 'custom', sortable: true, searchable: true, format: (_, row) => fa.sla[row.sla], align: 'center', render: (_, c) => <SlaBadge sla={c.sla} /> },
    { key: 'status', title: fa.common.status, type: 'custom', sortable: true, searchable: true, format: (_, row) => fa.contractStatus[row.status], align: 'center', render: (_, c) => <ContractStatusBadge status={c.status} /> },
    {
      key: 'actions', title: fa.common.actions, type: 'custom', align: 'end', width: '110px',
      render: (_, c) => (
        <RowActions>
          <Can permission="contracts.edit">
            <IconButton label={fa.common.edit} onClick={() => dialogs.openEdit(c)}><EditIcon /></IconButton>
          </Can>
          <Can permission="contracts.delete">
            <IconButton label={fa.common.delete} tone="danger" onClick={() => dialogs.askDelete(c)}><TrashIcon /></IconButton>
          </Can>
        </RowActions>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title={fa.contracts.title}
        actions={<Can permission="contracts.create"><Button icon={<PlusIcon />} onClick={dialogs.openCreate}>{fa.contracts.newContract}</Button></Can>}
      />
      <Card $padded={false}>
        <DataTable
          className="dt-root--embedded"
          pageSizeOptions={[10, 20, 50]}
          columns={columns}
          data={query.data ?? []}
          getRowId={(c) => c.id}
          ariaLabel={fa.contracts.title}
          loading={query.isPending}
          updating={query.isFetching && !query.isPending}
          {...listTableStatus(query, fa.contracts.empty)}
        />
      </Card>

      <ContractFormModal
        open={dialogs.form.open}
        contract={dialogs.form.entity}
        onClose={dialogs.closeForm}
        onSubmit={(id, payload) => (id === null ? create.mutateAsync(payload) : update.mutateAsync({ id, payload }))}
      />
      <ConfirmDialog
        open={dialogs.deleteTarget !== null}
        title={fa.contracts.deleteTitle}
        message={dialogs.deleteTarget ? fa.contracts.deleteConfirm(dialogs.deleteTarget.code) : ''}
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
