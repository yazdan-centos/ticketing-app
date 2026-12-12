import { useCallback, useEffect, useReducer, useRef } from 'react';
import { fa } from '@/i18n/fa';

export type UploadStatus = 'ready' | 'queued' | 'uploading' | 'done' | 'error' | 'canceled';

export interface UploadItem {
  id: string;
  file: File;
  status: UploadStatus;
  /** 0–100 */
  progress: number;
  error: string | null;
  /** Refused by validation (type/size/count): shown with its reason, never uploaded, cannot be retried. */
  rejected: boolean;
}

export interface UploadContext {
  signal: AbortSignal;
  /** Report 0–100. */
  onProgress: (percent: number) => void;
}

/** Perform the upload; resolve when finished, reject to mark the file as failed. Honour `signal` to support cancel. */
export type UploadFn = (file: File, context: UploadContext) => Promise<void>;

export interface RejectedFile { file: File; reason: string }

type Action =
  | { type: 'add'; items: UploadItem[] }
  | { type: 'patch'; id: string; patch: Partial<UploadItem> }
  | { type: 'remove'; id: string }
  | { type: 'removeFinished' };

const ACTIVE: readonly UploadStatus[] = ['queued', 'uploading'];

const reducer = (state: UploadItem[], action: Action): UploadItem[] => {
  switch (action.type) {
    case 'add': return [...state, ...action.items];
    case 'patch': return state.map((item) => (item.id === action.id ? { ...item, ...action.patch } : item));
    case 'remove': return state.filter((item) => item.id !== action.id);
    case 'removeFinished': return state.filter((item) => ACTIVE.includes(item.status));
  }
};

const newId = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2);

/**
 * Upload queue with bounded concurrency, per-file progress, cancel and retry.
 * Without an `upload` function files are merely collected (status `ready`).
 */
export const useUploadQueue = (upload: UploadFn | undefined, concurrency: number, onUploaded?: (file: File) => void) => {
  const [items, dispatch] = useReducer(reducer, []);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const uploadRef = useRef(upload);
  uploadRef.current = upload;
  const uploadedRef = useRef(onUploaded);
  uploadedRef.current = onUploaded;
  const started = useRef(new Set<string>());
  const controllers = useRef(new Map<string, AbortController>());

  useEffect(() => {
    const run = uploadRef.current;
    if (!run) return;
    let slots = concurrency - items.filter((item) => item.status === 'uploading').length;

    for (const item of items) {
      if (slots <= 0) break;
      if (item.status !== 'queued' || started.current.has(item.id)) continue;
      slots -= 1;
      started.current.add(item.id);

      const controller = new AbortController();
      controllers.current.set(item.id, controller);
      dispatch({ type: 'patch', id: item.id, patch: { status: 'uploading', progress: 0, error: null } });

      run(item.file, {
        signal: controller.signal,
        onProgress: (percent) => dispatch({ type: 'patch', id: item.id, patch: { progress: Math.min(Math.max(percent, 0), 100) } }),
      })
        .then(() => {
          if (controller.signal.aborted) return;
          dispatch({ type: 'patch', id: item.id, patch: { status: 'done', progress: 100 } });
          uploadedRef.current?.(item.file);
        })
        .catch((error: unknown) => {
          dispatch({
            type: 'patch',
            id: item.id,
            patch: controller.signal.aborted
              ? { status: 'canceled' }
              : { status: 'error', error: error instanceof Error && error.message ? error.message : fa.upload.failed },
          });
        })
        .finally(() => { controllers.current.delete(item.id); });
    }
  }, [items, concurrency]);

  useEffect(() => {
    const active = controllers.current;
    return () => active.forEach((controller) => controller.abort());
  }, []);

  const addFiles = useCallback((files: readonly File[], rejected: readonly RejectedFile[]) => {
    const status: UploadStatus = uploadRef.current ? 'queued' : 'ready';
    dispatch({
      type: 'add',
      items: [
        ...files.map((file): UploadItem => ({ id: newId(), file, status, progress: 0, error: null, rejected: false })),
        ...rejected.map(({ file, reason }): UploadItem => ({ id: newId(), file, status: 'error', progress: 0, error: reason, rejected: true })),
      ],
    });
  }, []);

  const cancel = useCallback((id: string) => {
    controllers.current.get(id)?.abort();
    dispatch({ type: 'patch', id, patch: { status: 'canceled' } });
  }, []);

  const cancelAll = useCallback(() => {
    itemsRef.current.filter((item) => ACTIVE.includes(item.status)).forEach((item) => cancel(item.id));
  }, [cancel]);

  const retry = useCallback((id: string) => {
    started.current.delete(id);
    dispatch({ type: 'patch', id, patch: { status: 'queued', progress: 0, error: null } });
  }, []);

  const remove = useCallback((id: string) => {
    controllers.current.get(id)?.abort();
    started.current.delete(id);
    dispatch({ type: 'remove', id });
  }, []);

  const clearFinished = useCallback(() => dispatch({ type: 'removeFinished' }), []);

  return { items, addFiles, cancel, cancelAll, retry, remove, clearFinished };
};
