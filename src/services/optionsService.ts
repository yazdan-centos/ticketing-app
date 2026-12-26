import { apiClient } from '@/api/client';
import { queryKeys } from '@/api/queryKeys';
import { categoryService, contractService, customerService, userService } from './basicDataServices';

type EnumLookup = 'statuses' | 'contract-statuses' | 'priorities' | 'roles' | 'user-statuses';

export interface SelectOption<T extends string | number = string | number> {
  label: string;
  value: T;
}

async function enumOptions(name: EnumLookup): Promise<SelectOption<string>[]> {
  const { data } = await apiClient.get<unknown>(`/options/${name}`);
  if (!Array.isArray(data)) throw new Error('Expected an option list');
  return data.map((item: unknown) => {
    if (!item || typeof item !== 'object' || !('value' in item)) throw new Error('Invalid option');
    const { value } = item;
    const legacyLabel = 'lable' in item ? item.lable : undefined;
    const labelValue = 'label' in item ? item.label : undefined;
    const text = legacyLabel ?? labelValue;
    if (typeof text !== 'string' || typeof value !== 'string') throw new Error('Invalid option');
    return { label: text, value };
  });
}

export const contractOptions = (customerId: number | undefined) => ({
  queryKey: queryKeys.contracts.options({ customerId }),
  queryFn: async () => (await contractService.listAll({ customerId })).map(c => ({
    label: `${c.code} — ${c.title}`, value: c.id,
  })),
});

export const categoryOptions = {
  queryKey: queryKeys.categories.options(),
  queryFn: async () => (await categoryService.listAll()).map(c => ({ label: c.name, value: c.id })),
};

export const customerOptions = {
  queryKey: queryKeys.customers.options(),
  queryFn: async () => (await customerService.listAll()).map(c => ({ label: c.name, value: c.id })),
};

export const staffOptions = {
  queryKey: queryKeys.users.options({ active: true }),
  queryFn: async () => (await userService.listAll({ active: true }))
    .filter(u => u.role !== 'CUSTOMER').map(u => ({ label: u.fullName, value: u.id })),
};

export const enumLookup = (name: EnumLookup) => ({
  queryKey: ['options', name],
  queryFn: () => enumOptions(name),
});
