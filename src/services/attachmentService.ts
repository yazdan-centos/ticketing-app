import { apiClient } from '@/api';
import type { Attachment } from '@/types';

export const attachmentService = {
  async download(ticketId: number, attachment: Attachment) {
    const { data } = await apiClient.get<Blob>(`/tickets/${ticketId}/attachments/${attachment.id}/download`, { responseType: 'blob' });
    const url = URL.createObjectURL(data);
    const link = Object.assign(document.createElement('a'), { href: url, download: attachment.fileName });
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
};
