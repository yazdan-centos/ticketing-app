import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { NAV_ITEMS } from '@/app/navigation';
import { usePermission } from '@/auth';
import { ForbiddenPage } from './ErrorPages';

/** `/` shows the dashboard, or the first section the user may open when `dashboard.view` was revoked. */
export const HomeRoute = ({ dashboard }: { dashboard: ReactNode }) => {
  const { can } = usePermission();
  if (can('dashboard.view')) return <>{dashboard}</>;
  const first = NAV_ITEMS.find((item) => can(item.permission));
  return first ? <Navigate to={first.path} replace /> : <ForbiddenPage />;
};
