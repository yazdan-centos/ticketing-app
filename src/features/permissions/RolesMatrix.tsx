import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import styled from 'styled-components';
import { getErrorMessage } from '@/api/errors';
import { queryKeys } from '@/api/queryKeys';
import { useAuth, usePermission } from '@/auth';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Layout';
import { LoadingBlock } from '@/components/ui/Spinner';
import { ErrorState } from '@/components/ui/StateViews';
import { useToast } from '@/components/ui/ToastContext';
import { fa } from '@/i18n/fa';
import { permissionService } from '@/services';
import { ALL_PERMISSIONS, ROLES, type PermissionKey, type Role, type RolePermissionsDto } from '@/types';
import { PermissionMatrixTable, type MatrixColumn } from './PermissionMatrixTable';

type Draft = Record<Role, ReadonlySet<PermissionKey>>;

const toDraft = (data: readonly RolePermissionsDto[]): Draft => {
  const of = (role: Role): ReadonlySet<PermissionKey> =>
    new Set<PermissionKey>(data.find((d) => d.role === role)?.permissions ?? []);
  // Explicit keys: adding a Role to the union becomes a compile error here.
  return { ADMIN: of('ADMIN'), MANAGER: of('MANAGER'), EXPERT: of('EXPERT'), CUSTOMER: of('CUSTOMER') };
};

const sameSet = (a: ReadonlySet<PermissionKey>, b: ReadonlySet<PermissionKey>): boolean =>
  a.size === b.size && [...a].every((key) => b.has(key));

const Footer = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[3]};
  padding: ${({ theme }) => theme.spacing[4]};
  border-block-start: 1px solid ${({ theme }) => theme.colors.border};
  .hint { margin-inline-end: auto; font-size: ${({ theme }) => theme.typography.size.sm}; color: ${({ theme }) => theme.colors.textMuted}; }
`;

export const RolesMatrix = () => {
  const queryClient = useQueryClient();
  const toast = useToast();
  const { refreshUser } = useAuth();
  const { can } = usePermission();
  const canEdit = can('permissions.edit');
  const query = useQuery({ queryKey: queryKeys.permissions.roles, queryFn: permissionService.listRoles });
  const [draft, setDraft] = useState<Draft | null>(null);

  useEffect(() => { if (query.data) setDraft(toDraft(query.data)); }, [query.data]);

  const server = query.data ? toDraft(query.data) : null;
  const changedRoles = draft && server ? ROLES.filter((role) => !sameSet(draft[role], server[role])) : [];

  const save = useMutation({
    mutationFn: async () => {
      if (!draft || !canEdit) return;
      await Promise.all(changedRoles.map((role) => permissionService.updateRole(role, {
        permissions: ALL_PERMISSIONS.filter((key) => draft[role].has(key)),
      })));
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.permissions.all });
      await refreshUser(); // the signed-in admin's own permissions may have changed
      toast.success(fa.toast.permissionsSaved);
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });

  if (query.isPending || !draft) return <LoadingBlock />;
  if (query.isError) return <ErrorState onRetry={() => { void query.refetch(); }} />;

  const toggle = (role: Role, key: PermissionKey, value: boolean) =>
    setDraft((current) => {
      if (!current) return current;
      const next = new Set(current[role]);
      if (value) next.add(key); else next.delete(key);
      return { ...current, [role]: next };
    });

  const columns: MatrixColumn[] = ROLES.map((role) => ({
    id: role,
    header: fa.roles[role],
    has: (key) => draft[role].has(key),
    onToggle: canEdit ? (key, value) => toggle(role, key, value) : undefined,
    isLocked: role === 'ADMIN' ? (key) => key.startsWith('permissions.') : undefined,
  }));

  return (
    <Card $padded={false}>
      <PermissionMatrixTable columns={columns} />
      <Footer>
        <span className="hint">{changedRoles.length > 0 ? fa.common.unsavedChanges : fa.permissions.adminLocked}</span>
        <Button variant="secondary" disabled={!canEdit || changedRoles.length === 0 || save.isPending} onClick={() => setDraft(server)}>
          {fa.permissions.discardChanges}
        </Button>
        <Button disabled={!canEdit || changedRoles.length === 0} loading={save.isPending} onClick={() => save.mutate()}>
          {fa.permissions.saveChanges}
        </Button>
      </Footer>
    </Card>
  );
};
