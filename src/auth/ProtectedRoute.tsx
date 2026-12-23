import { matchPath, Navigate, Outlet, useLocation } from 'react-router-dom';
import { LoadingBlock } from '@/components/ui/Spinner';
import { fa } from '@/i18n/fa';
import { ForbiddenPage } from '@/pages/ErrorPages';
import type { PermissionKey } from '@/types';
import { useAuth } from './useAuth';
import { usePermission } from './usePermission';

interface ProtectedRouteProps {
  /** Omit to require authentication only. */
  permission?: PermissionKey;
  anyOf?: readonly PermissionKey[];
}

/** Layout route: login required → then (optionally) a permission. Renders the 403 page in place when missing. */
export const ProtectedRoute = ({ permission, anyOf }: ProtectedRouteProps) => {
  const { status, user } = useAuth();
  const { can, canAny } = usePermission();
  const location = useLocation();

  if (status === 'loading') return <LoadingBlock fullPage label={fa.auth.checkingSession} />;
  if (status === 'unauthenticated') {
    return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }
  if (user?.role === 'CUSTOMER' && !matchPath('/tickets/*', location.pathname)) {
    return <Navigate to="/tickets" replace />;
  }
  if ((permission && !can(permission)) || (anyOf && !canAny(anyOf))) return <ForbiddenPage />;
  return <Outlet />;
};

/** For `/login`: signed-in users are sent to the app instead. */
export const GuestRoute = () => {
  const { status } = useAuth();
  if (status === 'loading') return <LoadingBlock fullPage label={fa.auth.checkingSession} />;
  return status === 'authenticated' ? <Navigate to="/" replace /> : <Outlet />;
};
