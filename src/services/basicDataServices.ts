import type {
  Category, CategoryFilter, CategoryRequest, Contract, ContractFilter, ContractRequest,
  Customer, CustomerFilter, CustomerRequest, User, UserFilter, UserRequest,
} from '@/types';
import { createCrudService } from './crud';
import { apiClient } from '@/api/client';
import { contractMultipart } from './contractScan';

export const userService = createCrudService<User, UserRequest, UserFilter>('/users');
export const customerService = createCrudService<Customer, CustomerRequest, CustomerFilter>('/customers');
const contracts = createCrudService<Contract, ContractRequest, ContractFilter>('/contracts');
const multipart = { headers: { 'Content-Type': 'multipart/form-data' } };
export const contractService = {
  ...contracts,
  async create({ scan, ...payload }: ContractRequest & { scan?: File }) {
    if (!scan) return contracts.create(payload);
    return (await apiClient.post<Contract>('/contracts', contractMultipart(payload, scan), multipart)).data;
  },
  async update(id: number, { scan, ...payload }: ContractRequest & { scan?: File }) {
    if (!scan) return contracts.update(id, payload);
    return (await apiClient.put<Contract>(`/contracts/${id}`, contractMultipart(payload, scan), multipart)).data;
  },
};
export const categoryService = createCrudService<Category, CategoryRequest, CategoryFilter>('/categories');
