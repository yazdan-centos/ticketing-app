import type {
  Category, CategoryFilter, CategoryRequest, Contract, ContractFilter, ContractRequest,
  Customer, CustomerFilter, CustomerRequest, User, UserFilter, UserRequest,
} from '@/types';
import { createCrudService } from './crud';

export const userService = createCrudService<User, UserRequest, UserFilter>('/users');
export const customerService = createCrudService<Customer, CustomerRequest, CustomerFilter>('/customers');
export const contractService = createCrudService<Contract, ContractRequest, ContractFilter>('/contracts');
export const categoryService = createCrudService<Category, CategoryRequest, CategoryFilter>('/categories');
