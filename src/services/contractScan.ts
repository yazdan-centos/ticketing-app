import type { ContractRequest } from '../types';

export const maxScanBytes = 10 * 1024 * 1024;

export async function isContractScan(file: File): Promise<boolean> {
  const extension = file.name.split('.').pop()?.toLowerCase();
  if (!file.name.includes('.') || !file.size || file.size > maxScanBytes) return false;
  try {
    const header = new Uint8Array(await file.slice(0, 5).arrayBuffer());
    if (extension === 'pdf') {
      return (!file.type || file.type === 'application/pdf') && String.fromCharCode(...header) === '%PDF-';
    }
    return extension === 'jpg' && (!file.type || file.type === 'image/jpeg')
      && header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
  } catch {
    return false;
  }
}

export function contractMultipart(contract: ContractRequest, scan: File): FormData {
  const body = new FormData();
  body.append('contract', new Blob([JSON.stringify(contract)], { type: 'application/json' }));
  body.append('scan', scan);
  return body;
}
