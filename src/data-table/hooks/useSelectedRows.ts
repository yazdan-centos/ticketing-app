import { useMemo, useRef } from 'react';
import type { RowId } from '../types';

export interface UseSelectedRowsOptions<T> {
  /** Rows currently loaded: the whole dataset (local) or the current page (`manual`). */
  data: ReadonlyArray<T>;
  /** Must be derived from the row itself (e.g. `row.id`), never from a position. */
  getRowId: (row: T, index: number) => RowId;
  /** The same ids that are passed to `DataTable` as `selection`. */
  selection: ReadonlyArray<RowId>;
  /** Server-side tables only hold one page, so rows are remembered by id while selected. */
  manual?: boolean;
  /** Server-side tables: `page * pageSize`, so `getRowId` receives the same index as the table. */
  indexOffset?: number;
}

export interface SelectedRows<T> {
  /** Rows that still exist and can be acted on. */
  selectedRows: T[];
  /** Selected ids with no matching row any more (deleted elsewhere, or never loaded). */
  missingIds: RowId[];
}

/**
 * Selection stays a plain `RowId[]` owned by `useTableState`. This hook only *resolves* ids to
 * rows when an action needs them, so filtering, sorting and paging cannot change what is selected.
 */
export function useSelectedRows<T>({
  data,
  getRowId,
  selection,
  manual = false,
  indexOffset = 0,
}: UseSelectedRowsOptions<T>): SelectedRows<T> {
  const cache = useRef(new Map<RowId, T>());

  return useMemo(() => {
    const wanted = new Set<RowId>(selection);
    const loaded = new Map<RowId, T>();
    data.forEach((row, index) => {
      const id = getRowId(row, indexOffset + index);
      if (wanted.has(id)) loaded.set(id, row);
    });

    let source: Map<RowId, T> = loaded;
    if (manual) {
      // Fresh rows win; ids that are no longer selected are dropped so the cache cannot grow unbounded.
      // Idempotent, so safe under StrictMode double-rendering.
      const next = new Map<RowId, T>();
      for (const id of wanted) {
        const row = loaded.get(id) ?? cache.current.get(id);
        if (row !== undefined) next.set(id, row);
      }
      cache.current = next;
      source = next;
    }

    const selectedRows: T[] = [];
    const missingIds: RowId[] = [];
    for (const id of selection) {
      const row = source.get(id);
      if (row === undefined) missingIds.push(id);
      else selectedRows.push(row);
    }
    return { selectedRows, missingIds };
  }, [data, getRowId, selection, manual, indexOffset]);
}
