import { useMemo } from 'react';
import type { PermissionKey } from '@/types';
import { useAuth } from './useAuth';

export interface PermissionApi {
  can: (permission: PermissionKey) => boolean;
  canAny: (permissions: readonly PermissionKey[]) => boolean;
  canAll: (permissions: readonly PermissionKey[]) => boolean;
}

/** The permission engine entry point – components never look at roles, only at permission keys. */
export const usePermission = (): PermissionApi => {
  const { permissions } = useAuth();
  return useMemo<PermissionApi>(
    () => ({
      can: (permission) => permissions.has(permission),
      canAny: (list) => list.some((p) => permissions.has(p)),
      canAll: (list) => list.every((p) => permissions.has(p)),
    }),
    [permissions],
  );
};
