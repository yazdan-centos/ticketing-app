/**
 * Single source of truth for permission keys ("module.action").
 * The Spring Boot backend should expose the same keys as authorities.
 */
export const PERMISSION_MODULES = {
  dashboard: ['view'],
  tickets: ['view', 'viewAll', 'create', 'edit', 'delete', 'assign', 'changeStatus', 'comment', 'internalNotes'],
  users: ['view', 'create', 'edit', 'delete'],
  customers: ['view', 'create', 'edit', 'delete'],
  contracts: ['view', 'create', 'edit', 'delete'],
  categories: ['view', 'create', 'edit', 'delete'],
  permissions: ['view', 'create', 'edit', 'delete'],
} as const;

type Modules = typeof PERMISSION_MODULES;

export type PermissionModule = keyof Modules;
export type PermissionKey = { [M in PermissionModule]: `${M}.${Modules[M][number]}` }[PermissionModule];

export const PERMISSION_MODULE_LIST = Object.keys(PERMISSION_MODULES) as PermissionModule[];

export const permissionKey = (module: PermissionModule, action: string): PermissionKey =>
  `${module}.${action}` as PermissionKey;

export const actionsOf = (module: PermissionModule): readonly string[] => PERMISSION_MODULES[module];

export const ALL_PERMISSIONS: readonly PermissionKey[] = PERMISSION_MODULE_LIST.flatMap((module) =>
  actionsOf(module).map((action) => permissionKey(module, action)),
);


export const isPermissionKey = (value: string): value is PermissionKey =>
  (ALL_PERMISSIONS as readonly string[]).includes(value);
