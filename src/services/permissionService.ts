import { apiClient } from '@/api/client';
import type {
  Role, RolePermissionsDto, UpdateRolePermissionsRequest, UpdateUserPermissionsRequest, UserPermissionsDto,
} from '@/types';

export const permissionService = {
  listRoles: async (): Promise<RolePermissionsDto[]> =>
    (await apiClient.get<RolePermissionsDto[]>('/permissions/roles')).data,
  updateRole: async (role: Role, payload: UpdateRolePermissionsRequest): Promise<RolePermissionsDto> =>
    (await apiClient.put<RolePermissionsDto>(`/permissions/roles/${role}`, payload)).data,
  getUser: async (userId: number): Promise<UserPermissionsDto> =>
    (await apiClient.get<UserPermissionsDto>(`/permissions/users/${userId}`)).data,
  updateUser: async (userId: number, payload: UpdateUserPermissionsRequest): Promise<UserPermissionsDto> =>
    (await apiClient.put<UserPermissionsDto>(`/permissions/users/${userId}`, payload)).data,
};
