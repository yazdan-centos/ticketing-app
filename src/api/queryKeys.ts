import type {
  CategoryFilter, ContractFilter, CustomerFilter, TicketFilter, UserFilter,
} from '@/types';

const entityKeys = <F extends object>(scope: string) => ({
  all: [scope] as const,
  table: () => [scope, 'list', 'table'] as const,
  lists: () => [scope, 'list'] as const,
  list: (filter: F) => [scope, 'list', filter] as const,
  /** Non-paged lookups used by <Select> inputs. */
  options: (filter?: Partial<F>) => [scope, 'options', filter ?? {}] as const,
  detail: (id: number) => [scope, 'detail', id] as const,
});

/** Centralised React Query keys – always invalidate through these, never with ad-hoc arrays. */
export const queryKeys = {
  auth: { me: ['auth', 'me'] as const },
  dashboard: { workloads: ['dashboard', 'expert-workloads'] as const, stats: ['dashboard', 'stats'] as const },
  tickets: entityKeys<TicketFilter>('tickets'),
  users: entityKeys<UserFilter>('users'),
  customers: entityKeys<CustomerFilter>('customers'),
  contracts: entityKeys<ContractFilter>('contracts'),
  categories: entityKeys<CategoryFilter>('categories'),
  permissions: {
    all: ['permissions'] as const,
    roles: ['permissions', 'roles'] as const,
    user: (userId: number) => ['permissions', 'user', userId] as const,
  },
} as const;
