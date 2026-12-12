import { apiClient } from '@/api/client';
import type { AuthUser, LoginRequest, LoginResponse } from '@/types';

export const authService = {
  login: async (credentials: LoginRequest): Promise<LoginResponse> =>
    (await apiClient.post<LoginResponse>('/auth/login', credentials)).data,
  me: async (): Promise<AuthUser> => (await apiClient.get<AuthUser>('/auth/me')).data,
};
