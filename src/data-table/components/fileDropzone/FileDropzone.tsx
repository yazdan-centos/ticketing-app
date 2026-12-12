import { useEffect, useRef, useState, type ClipboardEvent, type DragEvent, type MouseEvent as ReactMouseEvent } from 'react';
import styled, { css, keyframes } from 'styled-components';
import { fa } from '@/i18n/fa';
import { Button, IconButton } from '@/components/ui/Button';
import { CloseIcon, PlusIcon } from '@/components/ui/icons';
import { CheckIcon, FolderIcon, RetryIcon, UploadCloudIcon } from './dropzoneIcons';
import { FileTypeIcon } from './FileTypeIcon';
import {
  collectDroppedFiles, formatBytes, formatPercent, isJunkFile, matchesAccept,
} from './fileUtils';
import { useUploadQueue, type RejectedFile, type UploadFn, type UploadItem } from './useUploadQueue';

/* ------------------------------ animations ------------------------------ */
const float = keyframes`0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); }`;
const bounce = keyframes`0%, 100% { transform: translateY(0) scale(1.08); } 50% { transform: translateY(-10px) scale(1.12); }`;
const march = keyframes`to { background-position: 16px 0, -16px 100%, 0 -16px, 100% 16px; }`;
const rowIn = keyframes`from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: none; }`;
const stripes = keyframes`to { background-position: 28px 0; }`;
const pop = keyframes`0% { transform: scale(0.4); } 70% { transform: scale(1.15); } 100% { transform: scale(1); }`;

/* -------------------------------- styles -------------------------------- */
const Root = styled.div<{ $dragging: boolean; $disabled: boolean }>`
  position: relative;
  overflow: hidden;
  border: 1px solid ${({ theme, $dragging }) => ($dragging ? theme.colors.brand : theme.colors.border)};
  border-radius: ${({ theme }) => theme.radius.lg};
  background: ${({ theme }) => theme.colors.bg};
  box-shadow: ${({ $dragging, theme }) => ($dragging ? theme.shadow.focus : 'none')};
  transition: border-color ${({ theme }) => theme.transition.fast}, box-shadow ${({ theme }) => theme.transition.fast};
  ${({ $disabled }) => $disabled && 'opacity: 0.6; pointer-events: none;'}
`;

const Toolbar = styled.div<{ $percent: number; $showProgress: boolean }>`
  position: relative;
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[3]};
  min-height: 56px;
  padding-inline: ${({ theme }) => theme.spacing[3]};
  background: ${({ theme }) => theme.colors.surface};
  border-block-end: 1px solid ${({ theme }) => theme.colors.border};
  &::after {
    content: '';
    position: absolute;
    inset-inline-start: 0;
    inset-block-end: -1px;
    height: 3px;
    width: ${({ $percent }) => $percent}%;
    background: ${({ theme }) => theme.colors.brand};
    opacity: ${({ $showProgress }) => ($showProgress ? 1 : 0)};
    transition: width 240ms ease, opacity 240ms ease;
  }
`;

const ToolbarText = styled.div`
  flex: 1;
  min-width: 0;
  text-align: center;
  font-weight: ${({ theme }) => theme.typography.weight.medium};
  color: ${({ theme }) => theme.colors.textSecondary};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const EmptyBody = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing[2]};
  min-height: 280px;
  padding: ${({ theme }) => theme.spacing[8]} ${({ theme }) => theme.spacing[4]};
  text-align: center;
  cursor: pointer;
  .cloud { color: ${({ theme }) => theme.colors.borderStrong}; animation: ${float} 3.2s ease-in-out infinite; transition: color ${({ theme }) => theme.transition.base}; }
  &:hover .cloud { color: ${({ theme }) => theme.colors.brand}; }
  h3 { font-size: ${({ theme }) => theme.typography.size.xl}; color: ${({ theme }) => theme.colors.textSecondary}; margin-block-start: ${({ theme }) => theme.spacing[2]}; }
  .or { color: ${({ theme }) => theme.colors.textMuted}; }
  .hint { margin-block-start: ${({ theme }) => theme.spacing[2]}; color: ${({ theme }) => theme.colors.textMuted}; font-size: ${({ theme }) => theme.typography.size.xs}; }
  .actions { display: flex; flex-wrap: wrap; justify-content: center; gap: ${({ theme }) => theme.spacing[2]}; }
`;

const List = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  max-height: 380px;
  overflow-y: auto;
  background: ${({ theme }) => theme.colors.surface};
`;

const Row = styled.li<{ $status: UploadItem['status']; $progress: number }>`
  position: relative;
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[3]};
  padding: ${({ theme }) => `${theme.spacing[3]} ${theme.spacing[4]}`};
  border-block-end: 1px solid ${({ theme }) => theme.colors.border};
  animation: ${rowIn} 220ms ease-out;
  .name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: ${({ theme }) => theme.typography.weight.medium}; }
  .sub { font-size: ${({ theme }) => theme.typography.size.sm}; color: ${({ theme }) => theme.colors.textMuted}; }
  .sub.active { color: ${({ theme }) => theme.colors.brand}; font-weight: ${({ theme }) => theme.typography.weight.medium}; }
  .sub.error { color: ${({ theme }) => theme.colors.danger}; }
  .meta { min-width: 0; }
  .actions { display: flex; align-items: center; gap: 2px; }
  &::after {
    content: '';
    position: absolute;
    inset-inline-start: 0;
    inset-block-end: -1px;
    height: 2px;
    width: ${({ $progress }) => $progress}%;
    background: ${({ theme }) => theme.colors.brand};
    transition: width 240ms ease, opacity 300ms ease;
    opacity: ${({ $status }) => ($status === 'uploading' ? 1 : 0)};
    ${({ $status, theme }) => $status === 'uploading' && css`
      background-image: repeating-linear-gradient(-45deg, rgba(255,255,255,0.28) 0 7px, transparent 7px 14px);
      background-color: ${theme.colors.brand};
      background-size: 28px 100%;
      animation: ${stripes} 700ms linear infinite;
    `}
  }
  opacity: ${({ $status }) => ($status === 'canceled' ? 0.6 : 1)};
`;

const DoneBadge = styled.span`
  display: inline-grid;
  place-items: center;
  width: 24px;
  height: 24px;
  margin-inline: 5px;
  border-radius: 50%;
  background: ${({ theme }) => theme.tones.success.fg};
  color: #fff;
  animation: ${pop} 320ms ease-out;
`;

const MiniDrop = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing[2]};
  padding: ${({ theme }) => theme.spacing[4]};
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: ${({ theme }) => theme.typography.size.sm};
  cursor: pointer;
  &:hover { background: ${({ theme }) => theme.colors.brandSoft}; }
`;

const Overlay = styled.div<{ $visible: boolean }>`
  position: absolute;
  inset: 0;
  z-index: 3;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing[3]};
  pointer-events: none;
  background: ${({ theme }) => `${theme.palette.primary[50]}F2`};
  color: ${({ theme }) => theme.colors.brand};
  font-size: ${({ theme }) => theme.typography.size.xl};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  opacity: ${({ $visible }) => ($visible ? 1 : 0)};
  visibility: ${({ $visible }) => ($visible ? 'visible' : 'hidden')};
  transition: opacity 160ms ease, visibility 160ms;
  svg { animation: ${bounce} 900ms ease-in-out infinite; }
  &::before {
    content: '';
    position: absolute;
    inset: 10px;
    border-radius: ${({ theme }) => theme.radius.md};
    --dash: ${({ theme }) => theme.colors.brand};
    background-image:
      linear-gradient(90deg, var(--dash) 50%, transparent 50%),
      linear-gradient(90deg, var(--dash) 50%, transparent 50%),
      linear-gradient(0deg, var(--dash) 50%, transparent 50%),
      linear-gradient(0deg, var(--dash) 50%, transparent 50%);
    background-repeat: repeat-x, repeat-x, repeat-y, repeat-y;
    background-size: 16px 2px, 16px 2px, 2px 16px, 2px 16px;
    background-position: 0 0, 0 100%, 0 0, 100% 0;
    animation: ${march} 500ms linear infinite;
  }
`;

/* ------------------------------ item row ------------------------------ */
interface ItemRowProps {
  item: UploadItem;
  canRetry: boolean;
  onCancel: () => void;
  onRetry: () => void;
  onRemove: () => void;
}

const statusLine = (item: UploadItem): { text: string; className: string } => {
  switch (item.status) {
    case 'uploading': return { text: formatPercent(item.progress), className: 'sub active' };
    case 'queued': return { text: fa.upload.queued, className: 'sub' };
    case 'canceled': return { text: fa.upload.canceled, className: 'sub' };
    case 'error': return { text: item.error ?? fa.upload.failed, className: 'sub error' };
    default: return { text: formatBytes(item.file.size), className: 'sub' };
  }
};

const ItemRow = ({ item, canRetry, onCancel, onRetry, onRemove }: ItemRowProps) => {
  const line = statusLine(item);
  const inFlight = item.status === 'uploading' || item.status === 'queued';
  return (
    <Row $status={item.status} $progress={item.progress}>
      <FileTypeIcon file={item.file} />
      <div className="meta">
        <div className="name" title={item.file.name}>{item.file.name}</div>
        <div className={line.className}>{line.text}</div>
      </div>
      <div className="actions">
        {item.status === 'done' && (
          <DoneBadge title={fa.upload.uploaded}><CheckIcon size={14} strokeWidth={3} /></DoneBadge>
        )}
        {inFlight && <IconButton label={fa.upload.cancel} onClick={onCancel}><CloseIcon /></IconButton>}
        {item.status === 'error' && canRetry && !item.rejected && (
          <IconButton label={fa.upload.retry} onClick={onRetry}><RetryIcon /></IconButton>
        )}
        {(item.status === 'error' || item.status === 'canceled' || item.status === 'ready') && (
          <IconButton label={fa.upload.remove} onClick={onRemove}><CloseIcon /></IconButton>
        )}
      </div>
    </Row>
  );
};

/* ------------------------------ component ------------------------------ */
export interface FileDropzoneProps {
  /** Uploads each accepted file (progress 0–100 + abort signal). Omit to only collect files via `onFilesChange`. */
  upload?: UploadFn;
  /** HTML-style rules: `.pdf`, `image/*`, `application/pdf`. */
  accept?: readonly string[];
  /** Bytes per file. */
  maxFileSize?: number;
  /** Total files allowed in the list. */
  maxFiles?: number;
  multiple?: boolean;
  /** Accept dropped / picked folders (all files inside are added). */
  allowFolders?: boolean;
  /** Parallel uploads. */
  concurrency?: number;
  disabled?: boolean;
  title?: string;
  hint?: string;
  /** Files that are currently ready/uploaded (not failed, canceled or rejected). */
  onFilesChange?: (files: File[]) => void;
  onUploaded?: (file: File) => void;
  className?: string;
}

export const FileDropzone = ({
  upload, accept = [], maxFileSize, maxFiles, multiple = true, allowFolders = true, concurrency = 3,
  disabled = false, title = fa.upload.title, hint, onFilesChange, onUploaded, className,
}: FileDropzoneProps) => {
  const queue = useUploadQueue(upload, concurrency, onUploaded);
  const { items } = queue;
  const [dragging, setDragging] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const depth = useRef(0);
  const fileInput = useRef<HTMLInputElement>(null);
  const folderInput = useRef<HTMLInputElement | null>(null);

  /* ---- derived state ---- */
  const countable = items.filter((item) => !item.rejected && item.status !== 'canceled');
  const totalBytes = countable.reduce((sum, item) => sum + item.file.size, 0);
  const loadedBytes = countable.reduce(
    (sum, item) => sum + (item.status === 'done' ? item.file.size : (item.file.size * item.progress) / 100), 0,
  );
  const active = items.some((item) => item.status === 'uploading' || item.status === 'queued');
  const percent = totalBytes === 0 ? 0 : (loadedBytes / totalBytes) * 100;
  const allDone = countable.length > 0 && countable.every((item) => item.status === 'done');
  const limit = multiple ? maxFiles : 1;
  const effectiveHint = hint ?? (maxFileSize ? fa.upload.maxSize(formatBytes(maxFileSize)) : undefined);

  /* ---- notify parent about the usable files ---- */
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const onFilesChangeRef = useRef(onFilesChange);
  onFilesChangeRef.current = onFilesChange;
  const usable = (item: UploadItem): boolean => !item.rejected && (item.status === 'ready' || item.status === 'done');
  const usableKey = items.filter(usable).map((item) => item.id).join('|');
  useEffect(() => {
    onFilesChangeRef.current?.(itemsRef.current.filter(usable).map((item) => item.file));
  }, [usableKey]);

  /* ---- screen-reader announcement when a batch completes ---- */
  const wasActive = useRef(false);
  useEffect(() => {
    if (wasActive.current && !active && allDone) setAnnouncement(fa.upload.allDone);
    wasActive.current = active;
  }, [active, allDone]);

  /* ---- adding files ---- */
  const addFiles = (incoming: readonly File[]) => {
    const files = incoming.filter((file) => !isJunkFile(file.name));
    if (files.length === 0) return;

    const used = items.filter((item) => !item.rejected && item.status !== 'canceled').length;
    let slots = limit === undefined ? Number.POSITIVE_INFINITY : limit - used;
    const accepted: File[] = [];
    const rejected: RejectedFile[] = [];

    for (const file of files) {
      if (!matchesAccept(file, accept)) rejected.push({ file, reason: fa.upload.fileTypeNotAllowed });
      else if (maxFileSize !== undefined && file.size > maxFileSize) rejected.push({ file, reason: fa.upload.fileTooLarge(formatBytes(maxFileSize)) });
      else if (slots <= 0 && limit !== undefined) rejected.push({ file, reason: fa.upload.tooManyFiles(limit) });
      else { accepted.push(file); slots -= 1; }
    }

    queue.addFiles(accepted, rejected);
    setAnnouncement(accepted.length > 0 ? fa.upload.added(accepted.length) : '');
  };

  /* ---- drag & drop ---- */
  const hasFiles = (event: DragEvent): boolean => Array.from(event.dataTransfer.types).includes('Files');

  const onDragEnter = (event: DragEvent) => {
    if (disabled || !hasFiles(event)) return;
    event.preventDefault();
    depth.current += 1;
    setDragging(true);
  };
  const onDragOver = (event: DragEvent) => {
    if (disabled || !hasFiles(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  };
  const onDragLeave = (event: DragEvent) => {
    if (!hasFiles(event)) return;
    depth.current = Math.max(depth.current - 1, 0);
    if (depth.current === 0) setDragging(false);
  };
  const onDrop = (event: DragEvent) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    depth.current = 0;
    setDragging(false);
    if (disabled) return;
    // Entries must be captured synchronously, inside the event handler.
    const pending: Promise<File[]> = allowFolders ? collectDroppedFiles(event.dataTransfer) : Promise.resolve(Array.from(event.dataTransfer.files));
    void pending.then(addFiles);
  };

  const onPaste = (event: ClipboardEvent) => {
    const files = Array.from(event.clipboardData.files);
    if (files.length === 0 || disabled) return;
    event.preventDefault();
    addFiles(files);
  };

  const openPicker = () => fileInput.current?.click();
  const openFolderPicker = () => folderInput.current?.click();
  const clickBackground = (event: ReactMouseEvent) => {
    if (!(event.target as HTMLElement).closest('button')) openPicker();
  };

  const toolbarText = items.length === 0
    ? title
    : active
      ? fa.upload.totalProgress(formatBytes(loadedBytes), formatBytes(totalBytes))
      : upload && allDone
        ? `${formatBytes(totalBytes)} · ${fa.upload.allDone}`
        : fa.upload.summary(countable.length, formatBytes(totalBytes));

  return (
    <Root
      className={className}
      $dragging={dragging}
      $disabled={disabled}
      role="group"
      aria-label={title}
      onDragEnter={onDragEnter}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      onPaste={onPaste}
    >
      <Toolbar $percent={percent} $showProgress={Boolean(upload) && active}>
        <IconButton label={fa.upload.addFiles} onClick={openPicker}><PlusIcon size={22} /></IconButton>
        <ToolbarText>{toolbarText}</ToolbarText>
        {active ? (
          <Button size="sm" variant="secondary" onClick={queue.cancelAll}>{fa.upload.cancelAll}</Button>
        ) : items.length > 0 ? (
          <Button size="sm" variant="ghost" onClick={queue.clearFinished}>{fa.upload.clearList}</Button>
        ) : null}
      </Toolbar>

      {items.length === 0 ? (
        <EmptyBody onClick={clickBackground}>
          <UploadCloudIcon className="cloud" size={84} strokeWidth={1.4} />
          <h3>{allowFolders ? fa.upload.headline : fa.upload.headlineFilesOnly}</h3>
          <span className="or">{fa.upload.or}</span>
          <div className="actions">
            <Button onClick={openPicker}>{fa.upload.browse}</Button>
            {allowFolders && (
              <Button variant="secondary" icon={<FolderIcon size={16} />} onClick={openFolderPicker}>{fa.upload.browseFolder}</Button>
            )}
          </div>
          {effectiveHint && <span className="hint">{effectiveHint}</span>}
        </EmptyBody>
      ) : (
        <>
          <List aria-label={title}>
            {items.map((item) => (
              <ItemRow
                key={item.id}
                item={item}
                canRetry={Boolean(upload)}
                onCancel={() => queue.cancel(item.id)}
                onRetry={() => queue.retry(item.id)}
                onRemove={() => queue.remove(item.id)}
              />
            ))}
          </List>
          <MiniDrop onClick={clickBackground}>
            <UploadCloudIcon size={20} />
            <span>{fa.upload.moreFiles}</span>
            <Button size="sm" variant="secondary" onClick={openPicker}>{fa.upload.browse}</Button>
            {effectiveHint && <span>· {effectiveHint}</span>}
          </MiniDrop>
        </>
      )}

      <Overlay $visible={dragging} aria-hidden="true">
        <UploadCloudIcon size={56} strokeWidth={1.6} />
        <span>{fa.upload.releaseToAdd}</span>
      </Overlay>

      <input
        ref={fileInput}
        type="file"
        hidden
        multiple={multiple}
        accept={accept.length > 0 ? accept.join(',') : undefined}
        disabled={disabled}
        onChange={(event) => { addFiles(Array.from(event.target.files ?? [])); event.target.value = ''; }}
      />
      {allowFolders && (
        <input
          ref={(element) => { folderInput.current = element; element?.setAttribute('webkitdirectory', ''); }}
          type="file"
          hidden
          multiple
          disabled={disabled}
          onChange={(event) => { addFiles(Array.from(event.target.files ?? [])); event.target.value = ''; }}
        />
      )}

      <div className="sr-only" role="status" aria-live="polite">{announcement}</div>
    </Root>
  );
};
