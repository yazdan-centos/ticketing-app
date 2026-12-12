import { fa } from '@/i18n/fa';
import type { PermissionKey } from '@/types';
import {
  BuildingIcon, DashboardIcon, FileTextIcon, ShieldIcon, TagIcon, TicketIcon, UsersIcon, type IconComponent,
} from '@/components/ui/icons';

export type NavGroupKey = 'main' | 'basicData' | 'accessControl';

export interface NavItem {
  key: string;
  path: string;
  label: string;
  icon: IconComponent;
  /** Needed both to see the menu entry and to open the route (`<ProtectedRoute permission>`). */
  permission: PermissionKey;
  group: NavGroupKey;
}

/** Single source of truth for menu entries AND route guards. */
export const NAV_ITEMS: readonly NavItem[] = [
  { key: 'dashboard', path: '/', label: fa.nav.dashboard, icon: DashboardIcon, permission: 'dashboard.view', group: 'main' },
  { key: 'tickets', path: '/tickets', label: fa.nav.tickets, icon: TicketIcon, permission: 'tickets.view', group: 'main' },
  { key: 'users', path: '/users', label: fa.nav.users, icon: UsersIcon, permission: 'users.view', group: 'basicData' },
  { key: 'customers', path: '/customers', label: fa.nav.customers, icon: BuildingIcon, permission: 'customers.view', group: 'basicData' },
  { key: 'contracts', path: '/contracts', label: fa.nav.contracts, icon: FileTextIcon, permission: 'contracts.view', group: 'basicData' },
  { key: 'categories', path: '/categories', label: fa.nav.categories, icon: TagIcon, permission: 'categories.view', group: 'basicData' },
  { key: 'permissions', path: '/permissions', label: fa.nav.permissions, icon: ShieldIcon, permission: 'permissions.manage', group: 'accessControl' },
];

const GROUP_TITLES: Record<NavGroupKey, string | null> = {
  main: null,
  basicData: fa.nav.basicData,
  accessControl: fa.nav.accessControl,
};

export interface NavGroup { key: NavGroupKey; title: string | null; items: NavItem[] }

/** Dynamic navigation: only entries the current user holds the permission for. */
export const getVisibleNavGroups = (can: (permission: PermissionKey) => boolean): NavGroup[] =>
  (Object.keys(GROUP_TITLES) as NavGroupKey[])
    .map((key) => ({ key, title: GROUP_TITLES[key], items: NAV_ITEMS.filter((item) => item.group === key && can(item.permission)) }))
    .filter((group) => group.items.length > 0);

export const findNavItem = (pathname: string): NavItem | undefined =>
  NAV_ITEMS.find((item) => (item.path === '/' ? pathname === '/' : pathname === item.path || pathname.startsWith(`${item.path}/`)));
