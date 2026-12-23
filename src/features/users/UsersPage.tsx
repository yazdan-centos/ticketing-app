import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import { Can, useAuth } from '@/auth';
import { ActiveBadge, RoleBadge } from '@/components/domain/Badges';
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
import { enumLookup } from '@/services/optionsService';
import { fa } from '@/i18n/fa';
import { userService } from '@/services';
import { type User } from '@/types';
import { UserFormModal } from './UserFormModal';


export const UsersPage = () => {
  const { user: me } = useAuth();
  const dialogs = useEntityDialogs<User>();
  const query = useQuery({
    queryKey: queryKeys.users.table(),
    queryFn: () => userService.listAll(),
  });
  const { create, update, remove } = useCrudMutations({
    service: userService,
    rootKey: queryKeys.users.all,
    entityLabel: fa.entities.user,
    alsoInvalidate: [queryKeys.dashboard.workloads, queryKeys.tickets.all, queryKeys.permissions.all],
  });

  const columns: ColumnDef<User>[] = [
    {
      key: 'fullName', title: fa.users.fullName, type: 'string', sortable: true, searchable: true, format: (_, row) => [row.fullName, row.username].join(' '),
      render: (_, u) => (<><strong>{u.fullName}</strong><div className="ltr" style={{ fontSize: '0.75rem', opacity: 0.7 }}>{u.username}</div></>),
    },
    { key: 'email', title: fa.users.email, type: 'string', sortable: true, searchable: true, render: (_, u) => <span className="ltr">{u.email}</span> },
    { key: 'role', filterOptions: enumLookup('roles'), filterValue: row => row.role, title: fa.users.role, type: 'custom', sortable: true, searchable: true, format: (_, row) => fa.roles[row.role], align: 'center', render: (_, u) => <RoleBadge role={u.role} /> },
    { key: 'customerName', title: fa.users.customer, type: 'string', sortable: true, searchable: true, render: (_, u) => u.customerName ?? '—' },
    { key: 'active', filterOptions: enumLookup('user-statuses'), filterValue: row => String(row.active), title: fa.common.status, type: 'custom', sortable: true, searchable: true, format: (_, row) => row.active ? fa.common.active : fa.common.inactive, align: 'center', render: (_, u) => <ActiveBadge active={u.active} /> },
    {
      key: 'actions', title: fa.common.actions, type: 'custom', align: 'end', width: '110px',
      render: (_, u) => (
        <RowActions>
          <Can permission="users.edit">
            <IconButton label={fa.common.edit} onClick={() => dialogs.openEdit(u)}><EditIcon /></IconButton>
          </Can>
          <Can permission="users.delete">
            {u.id !== me?.id && <IconButton label={fa.common.delete} tone="danger" onClick={() => dialogs.askDelete(u)}><TrashIcon /></IconButton>}
          </Can>
        </RowActions>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title={fa.users.title}
        actions={<Can permission="users.create"><Button icon={<PlusIcon />} onClick={dialogs.openCreate}>{fa.users.newUser}</Button></Can>}
      />
      <Card $padded={false}>
        <DataTable
          className="dt-root--embedded"
          pageSizeOptions={[10, 20, 50]}
          columns={columns}
          data={query.data ?? []}
          getRowId={(u) => u.id}
          ariaLabel={fa.users.title}
          loading={query.isPending}
          updating={query.isFetching && !query.isPending}
          {...listTableStatus(query, fa.users.empty)}
        />
      </Card>

      <UserFormModal
        open={dialogs.form.open}
        user={dialogs.form.entity}
        onClose={dialogs.closeForm}
        onSubmit={(id, payload) => (id === null ? create.mutateAsync(payload) : update.mutateAsync({ id, payload }))}
      />
      <ConfirmDialog
        open={dialogs.deleteTarget !== null}
        title={fa.users.deleteTitle}
        message={dialogs.deleteTarget ? fa.users.deleteConfirm(dialogs.deleteTarget.fullName) : ''}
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
