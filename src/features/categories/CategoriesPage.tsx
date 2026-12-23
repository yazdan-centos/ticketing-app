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
import { categoryService } from '@/services';
import type { Category } from '@/types';
import { CategoryFormModal } from './CategoryFormModal';

export const CategoriesPage = () => {
  const dialogs = useEntityDialogs<Category>();
  const query = useQuery({
    queryKey: queryKeys.categories.table(),
    queryFn: () => categoryService.listAll(),
  });
  const { create, update, remove } = useCrudMutations({
    service: categoryService,
    rootKey: queryKeys.categories.all,
    entityLabel: fa.entities.category,
    alsoInvalidate: [queryKeys.tickets.all],
  });

  const columns: ColumnDef<Category>[] = [
    { key: 'name', title: fa.categories.name, type: 'string', sortable: true, searchable: true, render: (_, c) => <strong>{c.name}</strong> },
    { key: 'description', title: fa.categories.description, type: 'string', sortable: true, searchable: true, render: (_, c) => c.description ?? '—' },
    { key: 'active', title: fa.common.status, type: 'custom', sortable: true, searchable: true, format: (_, row) => row.active ? fa.common.active : fa.common.inactive, align: 'center', render: (_, c) => <ActiveBadge active={c.active} /> },
    {
      key: 'actions', title: fa.common.actions, type: 'custom', align: 'end', width: '110px',
      render: (_, c) => (
        <RowActions>
          <Can permission="categories.edit">
            <IconButton label={fa.common.edit} onClick={() => dialogs.openEdit(c)}><EditIcon /></IconButton>
          </Can>
          <Can permission="categories.delete">
            <IconButton label={fa.common.delete} tone="danger" onClick={() => dialogs.askDelete(c)}><TrashIcon /></IconButton>
          </Can>
        </RowActions>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title={fa.categories.title}
        actions={<Can permission="categories.create"><Button icon={<PlusIcon />} onClick={dialogs.openCreate}>{fa.categories.newCategory}</Button></Can>}
      />
      <Card $padded={false}>
        <DataTable
          className="dt-root--embedded"
          pageSizeOptions={[10, 20, 50]}
          columns={columns}
          data={query.data ?? []}
          getRowId={(c) => c.id}
          ariaLabel={fa.categories.title}
          loading={query.isPending}
          updating={query.isFetching && !query.isPending}
          {...listTableStatus(query, fa.categories.empty)}
        />
      </Card>

      <CategoryFormModal
        open={dialogs.form.open}
        category={dialogs.form.entity}
        onClose={dialogs.closeForm}
        onSubmit={(id, payload) => (id === null ? create.mutateAsync(payload) : update.mutateAsync({ id, payload }))}
      />
      <ConfirmDialog
        open={dialogs.deleteTarget !== null}
        title={fa.categories.deleteTitle}
        message={dialogs.deleteTarget ? fa.categories.deleteConfirm(dialogs.deleteTarget.name) : ''}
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
