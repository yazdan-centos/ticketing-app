import { useCallback, useRef, useState } from 'react';
import type { ColumnDef, RowId } from '../types';
import type { DataTableLabels } from '../locale';
import { resolveLabels } from '../locale';
import { toPersianDigits } from '../utils/numberFormat';
import { exportRows } from '../utils/exportUtils';
import type { ExportFormat, ExportOptions } from '../utils/exportUtils';

export interface BulkDeleteResult {
  /** Ids that could not be deleted. They stay selected so the user can retry. */
  failedIds?: ReadonlyArray<RowId>;
}

export interface BulkNotification {
  variant: 'success' | 'error' | 'info';
  message: string;
}

export interface UseBulkActionsOptions<T> {
  columns: ReadonlyArray<ColumnDef<T>>;
  /** From `useSelectedRows`. */
  selectedRows: ReadonlyArray<T>;
  missingIds: ReadonlyArray<RowId>;
  /** The same selection state that is passed to `DataTable`. */
  selection: ReadonlyArray<RowId>;
  setSelection: (selection: ReadonlyArray<RowId>) => void;
  /**
   * Performs the deletion. Resolve with nothing when every row was deleted, resolve with
   * `{ failedIds }` for a partial failure, reject when nothing could be deleted.
   */
  onDelete?: (rows: ReadonlyArray<T>) => Promise<BulkDeleteResult | void>;
  /** Plug in the app's toast, e.g. `showToast`. */
  notify?: (notification: BulkNotification) => void;
  exportOptions?: ExportOptions;
  labels?: Partial<DataTableLabels>;
}

export type BulkBusyState = 'delete' | 'export' | null;

export interface BulkActionsApi {
  busy: BulkBusyState;
  deleteSelected: () => Promise<void>;
  exportSelected: (format: ExportFormat) => Promise<void>;
}

export function useBulkActions<T>(options: UseBulkActionsOptions<T>): BulkActionsApi {
  const [busy, setBusy] = useState<BulkBusyState>(null);
  // A ref (not just state) so two quick clicks in the same tick cannot start two operations.
  const running = useRef(false);
  // Always read the latest options without re-creating the callbacks on every selection change.
  const latest = useRef(options);
  latest.current = options;

  const run = useCallback(async (kind: Exclude<BulkBusyState, null>, task: () => Promise<void>) => {
    if (running.current) return;
    running.current = true;
    setBusy(kind);
    try {
      await task();
    } finally {
      running.current = false;
      setBusy(null);
    }
  }, []);

  const deleteSelected = useCallback(
    () =>
      run('delete', async () => {
        const { selectedRows, missingIds, selection, setSelection, onDelete, notify, labels } = latest.current;
        const l = resolveLabels(labels);
        if (!onDelete) return;

        if (selectedRows.length === 0) {
          // Everything selected has vanished: nothing to delete, so just drop the stale ids.
          if (missingIds.length > 0) setSelection([]);
          notify?.({ variant: 'info', message: l.deleteEmpty });
          return;
        }

        try {
          const result = await onDelete(selectedRows);
          const failed = new Set<RowId>(result?.failedIds ?? []);
          if (failed.size === 0) {
            setSelection([]);
            notify?.({ variant: 'success', message: l.deleteSuccess(toPersianDigits(selectedRows.length)) });
            return;
          }
          // Partial failure: keep only what failed, never silently report full success.
          const stillSelected = selection.filter((id) => failed.has(id));
          setSelection(stillSelected);
          const done = Math.max(0, selectedRows.length - failed.size);
          notify?.({
            variant: 'error',
            message: l.deletePartial(toPersianDigits(done), toPersianDigits(failed.size)),
          });
        } catch {
          notify?.({ variant: 'error', message: l.deleteFailed });
        }
      }),
    [run],
  );

  const exportSelected = useCallback(
    (format: ExportFormat) =>
      run('export', async () => {
        const { selectedRows, missingIds, columns, setSelection, notify, labels, exportOptions } = latest.current;
        const l = resolveLabels(labels);

        if (selectedRows.length === 0) {
          if (missingIds.length > 0) setSelection([]);
          notify?.({ variant: 'error', message: l.exportEmpty });
          return;
        }

        const formatLabel = l.exportFormatLabels[format];
        try {
          await exportRows(format, selectedRows, columns, exportOptions);
        } catch {
          // Selection is kept so the user can retry or pick another format.
          notify?.({ variant: 'error', message: l.exportFailed(formatLabel) });
          return;
        }

        setSelection([]);
        notify?.({
          variant: 'success',
          message:
            missingIds.length === 0
              ? l.exportSuccess(toPersianDigits(selectedRows.length), formatLabel)
              : l.exportPartial(
                  toPersianDigits(selectedRows.length),
                  toPersianDigits(missingIds.length),
                  formatLabel,
                ),
        });
      }),
    [run],
  );

  return { busy, deleteSelected, exportSelected };
}
