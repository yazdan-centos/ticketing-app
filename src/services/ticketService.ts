import { apiClient } from '@/api/client';
import type {
  AssignRequest, CommentRequest, PageResponse, Ticket, TicketComment,
  TicketDetail, TicketFilter, TicketRequest,
} from '@/types';
import { cleanParams, collectPages } from './crud';

export const ticketService = {
  list: async (filter?: TicketFilter): Promise<PageResponse<Ticket>> =>
    (await apiClient.get<PageResponse<Ticket>>('/tickets', { params: filter ? cleanParams(filter) : undefined })).data,
  listAll: (): Promise<Ticket[]> => collectPages((page) => ticketService.list({ page, size: 1000 })),
  get: async (id: number): Promise<TicketDetail> => (await apiClient.get<TicketDetail>(`/tickets/${id}`)).data,
  create: async (payload: TicketRequest, files: File[] = [], onProgress?: (percent: number) => void): Promise<TicketDetail> => {
    if (!files.length) return (await apiClient.post<TicketDetail>('/tickets', payload)).data;
    const form = new FormData();
    form.append('ticket', new Blob([JSON.stringify(payload)], { type: 'application/json' }));
    files.forEach(file => form.append('files', file));
    return (await apiClient.post<TicketDetail>('/tickets', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (event) => {
        if (onProgress && event.total) onProgress(Math.round((event.loaded / event.total) * 100));
      },
    })).data;
  },
  update: async (id: number, payload: TicketRequest): Promise<TicketDetail> =>
    (await apiClient.put<TicketDetail>(`/tickets/${id}`, payload)).data,
  remove: async (id: number): Promise<void> => { await apiClient.delete(`/tickets/${id}`); },
  addComment: async (id: number, payload: CommentRequest, files: File[] = []): Promise<TicketComment> => {
    const path = `/tickets/${id}/comments`;
    if (!files.length) return (await apiClient.post<TicketComment>(path, payload)).data;
    const form = new FormData();
    form.append('comment', new Blob([JSON.stringify(payload)], { type: 'application/json' }));
    files.forEach(file => form.append('files', file));
    return (await apiClient.post<TicketComment>(path, form, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
  },
  resolve: async (id: number): Promise<TicketDetail> =>
    (await apiClient.post<TicketDetail>(`/tickets/${id}/resolve`)).data,
  close: async (id: number): Promise<TicketDetail> =>
    (await apiClient.post<TicketDetail>(`/tickets/${id}/close`)).data,
  assign: async (id: number, payload: AssignRequest): Promise<TicketDetail> =>
    (await apiClient.post<TicketDetail>(`/tickets/${id}/assign`, payload)).data,
};
