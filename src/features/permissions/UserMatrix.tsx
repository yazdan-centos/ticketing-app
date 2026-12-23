import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import styled from 'styled-components';
import { getErrorMessage } from '@/api/errors';
import { queryKeys } from '@/api/queryKeys';
import { useAuth, usePermission } from '@/auth';
import { RoleBadge } from '@/components/domain/Badges';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Layout';
import { Select } from '@/components/ui/Select';
import { LoadingBlock } from '@/components/ui/Spinner';
import { EmptyState, ErrorState } from '@/components/ui/StateViews';
import { useToast } from '@/components/ui/ToastContext';
import { fa } from '@/i18n/fa';
import { permissionService, userService } from '@/services';
import { ALL_PERMISSIONS, type PermissionKey } from '@/types';
import { PermissionMatrixTable, type MatrixColumn } from './PermissionMatrixTable';

const Picker = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: ${({ theme }) => theme.spacing[4]};
  padding: ${({ theme }) => theme.spacing[4]};
  > div:first-child { width: min(360px, 100%); }
`;

const Footer = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[3]};
  padding: ${({ theme }) => theme.spacing[4]};
  border-block-start: 1px solid ${({ theme }) => theme.colors.border};
  .hint { margin-inline-end: auto; font-size: ${({ theme }) => theme.typography.size.sm}; color: ${({ theme }) => theme.colors.textMuted}; }
`;

const sameSet = (a: ReadonlySet<PermissionKey>, b: ReadonlySet<PermissionKey>): boolean =>
  a.size === b.size && [...a].every((key) => b.has(key));

export const UserMatrix = () => {
  const queryClient = useQueryClient();
  const toast = useToast();
  const { refreshUser } = useAuth();
  const { can } = usePermission();
  const canEdit = can('permissions.edit');
  const [userId, setUserId] = useState('');
  const id = userId === '' ? null : Number(userId);

  const users = useQuery({
    queryKey: queryKeys.users.options(),
    queryFn: () => userService.listAll(),
    select: (list) => list.map((u) => ({ value: u.id, label: `${u.fullName} (${fa.roles[u.role]})` })),
  });
  const detail = useQuery({
    queryKey: queryKeys.permissions.user(id ?? 0),
    queryFn: () => permissionService.getUser(id ?? 0),
    enabled: id !== null,
  });

  const [draft, setDraft] = useState<ReadonlySet<PermissionKey>>(new Set());
  useEffect(() => { if (detail.data) setDraft(new Set(detail.data.effective)); }, [detail.data]);

  const roleSet = new Set<PermissionKey>(detail.data?.rolePermissions ?? []);
  const serverSet = new Set<PermissionKey>(detail.data?.effective ?? []);
  const dirty = detail.data ? !sameSet(draft, serverSet) : false;

  const save = useMutation({
    mutationFn: async () => {
      if (!canEdit) return;
      await permissionService.updateUser(id ?? 0, {
        granted: ALL_PERMISSIONS.filter((key) => draft.has(key) && !roleSet.has(key)),
        revoked: ALL_PERMISSIONS.filter((key) => !draft.has(key) && roleSet.has(key)),
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.permissions.all });
      await refreshUser();
      toast.success(fa.toast.permissionsSaved);
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });

  const toggle = (key: PermissionKey, value: boolean) =>
    setDraft((current) => {
      const next = new Set(current);
      if (value) next.add(key); else next.delete(key);
      return next;
    });

  const columns: MatrixColumn[] = [
    { id: 'role', header: fa.permissions.roleDefault, has: (key) => roleSet.has(key) },
    {
      id: 'effective',
      header: fa.permissions.effective,
      has: (key) => draft.has(key),
      onToggle: canEdit ? toggle : undefined,
      isLocked: detail.data?.role === 'ADMIN' ? (key) => key.startsWith('permissions.') : undefined,
    },
  ];

  return (
    <Card $padded={false}>
      <Picker>
        <div>
          <Select
            label={fa.permissions.selectUser}
            options={users.data ?? []}
            value={userId}
            onChange={(event) => setUserId(event.target.value)}
          />
        </div>
        {detail.data && <RoleBadge role={detail.data.role} />}
      </Picker>

      {id === null && <EmptyState title={fa.permissions.selectUserHint} />}
      {id !== null && detail.isPending && <LoadingBlock />}
      {id !== null && detail.isError && <ErrorState onRetry={() => { void detail.refetch(); }} />}

      {id !== null && detail.data && (
        <>
          <PermissionMatrixTable
            columns={columns}
            note={{
              header: fa.permissions.overrideHint,
              render: (key) => {
                if (draft.has(key) && !roleSet.has(key)) return <Badge tone="success">{fa.permissions.granted}</Badge>;
                if (!draft.has(key) && roleSet.has(key)) return <Badge tone="danger">{fa.permissions.revoked}</Badge>;
                return null;
              },
            }}
          />
          <Footer>
            <span className="hint">{dirty ? fa.common.unsavedChanges : ''}</span>
            <Button variant="ghost" disabled={!canEdit || save.isPending} onClick={() => setDraft(new Set(detail.data.rolePermissions))}>
              {fa.permissions.resetOverrides}
            </Button>
            <Button variant="secondary" disabled={!canEdit || !dirty || save.isPending} onClick={() => setDraft(new Set(detail.data.effective))}>
              {fa.permissions.discardChanges}
            </Button>
            <Button disabled={!canEdit || !dirty} loading={save.isPending} onClick={() => save.mutate()}>
              {fa.permissions.saveChanges}
            </Button>
          </Footer>
        </>
      )}
    </Card>
  );
};
