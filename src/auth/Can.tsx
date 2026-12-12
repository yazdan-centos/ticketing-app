import type { ReactNode } from 'react';
import type { PermissionKey } from '@/types';
import { usePermission } from './usePermission';

interface CanProps {
  /** Single required permission. */
  permission?: PermissionKey;
  /** At least one of these. */
  anyOf?: readonly PermissionKey[];
  /** Every one of these. */
  allOf?: readonly PermissionKey[];
  fallback?: ReactNode;
  children: ReactNode;
}

/** Renders children only when ALL provided conditions hold. */
export const Can = ({ permission, anyOf, allOf, fallback = null, children }: CanProps) => {
  const { can, canAny, canAll } = usePermission();
  const allowed =
    (permission === undefined || can(permission)) &&
    (anyOf === undefined || canAny(anyOf)) &&
    (allOf === undefined || canAll(allOf));
  return <>{allowed ? children : fallback}</>;
};
