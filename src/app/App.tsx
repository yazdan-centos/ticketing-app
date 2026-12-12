import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { GuestRoute, ProtectedRoute } from '@/auth';
import { AppLayout } from '@/components/layout/AppLayout';
import { CategoriesPage } from '@/features/categories/CategoriesPage';
import { ContractsPage } from '@/features/contracts/ContractsPage';
import { CustomersPage } from '@/features/customers/CustomersPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { PermissionsPage } from '@/features/permissions/PermissionsPage';
import { TicketsRoutes } from '@/features/tickets/TicketsRoutes';
import { UsersPage } from '@/features/users/UsersPage';
import { NotFoundPage } from '@/pages/ErrorPages';
import { HomeRoute } from '@/pages/HomeRoute';
import { LoginPage } from '@/pages/LoginPage';
import { NAV_ITEMS } from './navigation';

/** Screen per nav key – access is enforced by the permission on the matching NAV_ITEMS entry. */
const SCREENS: Record<string, ReactNode> = {
  dashboard: <DashboardPage />,
  tickets: <TicketsRoutes />,
  users: <UsersPage />,
  customers: <CustomersPage />,
  contracts: <ContractsPage />,
  categories: <CategoriesPage />,
  permissions: <PermissionsPage />,
};

export const App = () => (
  <Routes>
    <Route element={<GuestRoute />}>
      <Route path="/login" element={<LoginPage />} />
    </Route>

    <Route element={<ProtectedRoute />}>
      <Route element={<AppLayout />}>
        <Route index element={<HomeRoute dashboard={SCREENS.dashboard} />} />

        {NAV_ITEMS.filter((item) => item.path !== '/').map((item) => (
          <Route key={item.key} element={<ProtectedRoute permission={item.permission} />}>
            <Route path={`${item.path.slice(1)}/*`} element={SCREENS[item.key]} />
          </Route>
        ))}

        <Route path="home" element={<Navigate to="/" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Route>
  </Routes>
);
