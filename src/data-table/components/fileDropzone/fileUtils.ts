import { fa } from '@/i18n/fa';

export type FileCategory = 'image' | 'zip' | 'pdf' | 'doc' | 'sheet' | 'text' | 'video' | 'audio' | 'other';

const BY_EXTENSION: Readonly<Record<string, FileCategory>> = {
  zip: 'zip', rar: 'zip', '7z': 'zip', gz: 'zip', tar: 'zip', tgz: 'zip',
  png: 'image', jpg: 'image', jpeg: 'image', gif: 'image', webp: 'image', svg: 'image', bmp: 'image', avif: 'image',
  pdf: 'pdf',
  doc: 'doc', docx: 'doc', odt: 'doc', rtf: 'doc',
  xls: 'sheet', xlsx: 'sheet', csv: 'sheet', ods: 'sheet',
  txt: 'text', log: 'text', md: 'text', json: 'text', xml: 'text',
  mp4: 'video', mov: 'video', mkv: 'video', webm: 'video',
  mp3: 'audio', wav: 'audio', ogg: 'audio', m4a: 'audio',
};

export const extensionOf = (name: string): string => {
  const dot = name.lastIndexOf('.');
  return dot > 0 && dot < name.length - 1 ? name.slice(dot + 1).toLowerCase() : '';
};

export const classifyFile = (file: Pick<File, 'name' | 'type'>): FileCategory => {
  const byExtension = BY_EXTENSION[extensionOf(file.name)];
  if (byExtension) return byExtension;
  if (file.type.startsWith('image/')) return 'image';
  if (file.type.startsWith('video/')) return 'video';
  if (file.type.startsWith('audio/')) return 'audio';
  if (file.type === 'application/pdf') return 'pdf';
  if (/zip|compressed|tar|rar/.test(file.type)) return 'zip';
  if (file.type.startsWith('text/')) return 'text';
  return 'other';
};

/** `accept` rules follow the HTML attribute: `.pdf`, `image/*`, `application/pdf`. Empty list = everything. */
export const matchesAccept = (file: Pick<File, 'name' | 'type'>, accept: readonly string[]): boolean => {
  if (accept.length === 0) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return accept.some((raw) => {
    const rule = raw.trim().toLowerCase();
    if (rule.startsWith('.')) return name.endsWith(rule);
    if (rule.endsWith('/*')) return type.startsWith(rule.slice(0, -1));
    return type === rule;
  });
};

/** OS metadata files that sneak in when a folder is dropped. */
export const isJunkFile = (name: string): boolean =>
  name.startsWith('.') || ['thumbs.db', 'desktop.ini'].includes(name.toLowerCase());

const sizeFormat = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 1 });
const percentFormat = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 1 });

/** 14680064 → «۱۴ مگابایت» */
export const formatBytes = (bytes: number): string => {
  const units = fa.upload.units;
  if (!Number.isFinite(bytes) || bytes <= 0) return `${sizeFormat.format(0)} ${units[0]}`;
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${sizeFormat.format(bytes / 1024 ** exponent)} ${units[exponent]}`;
};

/** 12.6 → «۱۲٫۶٪» */
export const formatPercent = (percent: number): string => `${percentFormat.format(percent)}٪`;

const readFileEntry = (entry: FileSystemFileEntry): Promise<File> =>
  new Promise((resolve, reject) => { entry.file(resolve, reject); });

const readDirectoryBatch = (reader: FileSystemDirectoryReader): Promise<FileSystemEntry[]> =>
  new Promise((resolve, reject) => { reader.readEntries(resolve, reject); });

const walk = async (entry: FileSystemEntry, out: File[]): Promise<void> => {
  if (entry.isFile) {
    out.push(await readFileEntry(entry as FileSystemFileEntry));
    return;
  }
  if (entry.isDirectory) {
    const reader = (entry as FileSystemDirectoryEntry).createReader();
    // `readEntries` returns at most ~100 entries per call – keep reading until it comes back empty.
    for (;;) {
      const batch = await readDirectoryBatch(reader);
      if (batch.length === 0) break;
      for (const child of batch) await walk(child, out);
    }
  }
};

/**
 * Files from a drop event, including everything inside dropped folders.
 * The DataTransfer is only valid synchronously, so entries are captured before the first `await`.
 */
export const collectDroppedFiles = async (transfer: DataTransfer): Promise<File[]> => {
  const fallback = Array.from(transfer.files);
  const entries = Array.from(transfer.items)
    .filter((item) => item.kind === 'file')
    .map((item) => item.webkitGetAsEntry?.() ?? null);

  if (entries.length === 0 || entries.some((entry) => entry === null)) return fallback;

  const out: File[] = [];
  for (const entry of entries) {
    if (entry) await walk(entry, out);
  }
  return out;
};
