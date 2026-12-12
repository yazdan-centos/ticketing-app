import { apiClient } from '@/api/client';
import type { DashboardStats, ExpertWorkload } from '@/types';

export const dashboardService = {
  getExpertWorkloads: async () => (await apiClient.get<ExpertWorkload[]>('/dashboard/expert-workloads')).data,
  getStats: async (): Promise<DashboardStats> => (await apiClient.get<DashboardStats>('/dashboard/stats')).data,
};
