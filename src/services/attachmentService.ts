import { apiClient } from '@/api';
import type { Attachment } from '@/types';

export const attachmentService = {
  async download(ticketId: number, attachment: Attachment) {
    return downloadFile(`/tickets/${ticketId}/attachments/${attachment.id}/download`, attachment.fileName);
  },
  downloadScan(contractId: number, filename: string) {
    return downloadFile(`/contracts/${contractId}/scan/download`, filename);
  },
};

async function downloadFile(path: string, filename: string) {
  const { data } = await apiClient.get<Blob>(path, { responseType: 'blob' });
  const url = URL.createObjectURL(data);
  const link = Object.assign(document.createElement('a'), { href: url, download: filename });
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
