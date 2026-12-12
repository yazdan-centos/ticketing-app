import { useCallback, useMemo, useRef, useState } from 'react';
import type { ColumnFilter, FilterState, RowId, SortState, TableState } from '../types';
import { nextSortState } from '../utils/tableLogic';

export interface UseTableStateOptions {
  sort?: SortState;
  defaultSort?: SortState;
  onSortChange?: (sort: SortState) => void;

  filters?: FilterState;
  defaultFilters?: FilterState;
  onFilterChange?: (filters: FilterState) => void;

  /** Zero-based. */
  page?: number;
  defaultPage?: number;
  onPageChange?: (page: number) => void;

  pageSize?: number;
  defaultPageSize?: number;
  onPageSizeChange?: (pageSize: number) => void;

  selection?: ReadonlyArray<RowId>;
  defaultSelection?: ReadonlyArray<RowId>;
  onSelectionChange?: (selection: ReadonlyArray<RowId>) => void;
}

export interface TableStateApi {
  state: TableState;
  setSort: (sort: SortState) => void;
  toggleSort: (key: string) => void;
  setFilters: (filters: FilterState) => void;
  setColumnFilter: (filter: ColumnFilter) => void;
  clearColumnFilter: (key: string) => void;
  clearAllFilters: () => void;
  setPage: (page: number) => void;
  setPageSize: (pageSize: number) => void;
  setSelection: (selection: ReadonlyArray<RowId>) => void;
  toggleRow: (id: RowId, selected: boolean) => void;
  setRowsSelected: (ids: ReadonlyArray<RowId>, selected: boolean) => void;
}

/**
 * Each slice is independently controlled: pass the value prop to control it,
 * omit it (use `default*`) to let the hook own it. `undefined` = uncontrolled;
 * `null` for `sort` is a valid controlled "no sort".
 */
function useControllable<V>(
  controlled: V | undefined,
  defaultValue: V,
  onChange: ((value: V) => void) | undefined,
): readonly [V, (next: V) => void] {
  const [internal, setInternal] = useState<V>(defaultValue);
  const isControlled = controlled !== undefined;
  const value: V = controlled !== undefined ? controlled : internal;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const set = useCallback(
    (next: V) => {
      if (!isControlled) setInternal(next);
      onChangeRef.current?.(next);
    },
    [isControlled],
  );

  return [value, set] as const;
}

const EMPTY_FILTERS: FilterState = {};
const EMPTY_SELECTION: ReadonlyArray<RowId> = [];

export function useTableState(options: UseTableStateOptions = {}): TableStateApi {
  const [sort, setSort] = useControllable<SortState>(options.sort, options.defaultSort ?? null, options.onSortChange);
  const [filters, setFilters] = useControllable<FilterState>(
    options.filters,
    options.defaultFilters ?? EMPTY_FILTERS,
    options.onFilterChange,
  );
  const [page, setPage] = useControllable<number>(options.page, options.defaultPage ?? 0, options.onPageChange);
  const [pageSize, setPageSizeRaw] = useControllable<number>(
    options.pageSize,
    options.defaultPageSize ?? 10,
    options.onPageSizeChange,
  );
  const [selection, setSelection] = useControllable<ReadonlyArray<RowId>>(
    options.selection,
    options.defaultSelection ?? EMPTY_SELECTION,
    options.onSelectionChange,
  );

  const resetPage = useCallback(() => {
    if (page !== 0) setPage(0);
  }, [page, setPage]);

  const toggleSort = useCallback(
    (key: string) => {
      setSort(nextSortState(sort, key));
      resetPage();
    },
    [sort, setSort, resetPage],
  );

  const setColumnFilter = useCallback(
    (filter: ColumnFilter) => {
      // Keyed by column: applying replaces any previous filter on that column.
      setFilters({ ...filters, [filter.key]: filter });
      resetPage();
    },
    [filters, setFilters, resetPage],
  );

  const clearColumnFilter = useCallback(
    (key: string) => {
      if (!(key in filters)) return;
      const next: Record<string, ColumnFilter> = { ...filters };
      delete next[key];
      setFilters(next);
      resetPage();
    },
    [filters, setFilters, resetPage],
  );

  const clearAllFilters = useCallback(() => {
    setFilters(EMPTY_FILTERS);
    resetPage();
  }, [setFilters, resetPage]);

  const setPageSize = useCallback(
    (next: number) => {
      setPageSizeRaw(next);
      resetPage();
    },
    [setPageSizeRaw, resetPage],
  );

  const setRowsSelected = useCallback(
    (ids: ReadonlyArray<RowId>, selected: boolean) => {
      const next = new Set<RowId>(selection);
      for (const id of ids) {
        if (selected) next.add(id);
        else next.delete(id);
      }
      setSelection(Array.from(next));
    },
    [selection, setSelection],
  );

  const toggleRow = useCallback(
    (id: RowId, selected: boolean) => setRowsSelected([id], selected),
    [setRowsSelected],
  );

  const state = useMemo<TableState>(
    () => ({ sort, filters, page, pageSize, selection }),
    [sort, filters, page, pageSize, selection],
  );

  return {
    state,
    setSort,
    toggleSort,
    setFilters,
    setColumnFilter,
    clearColumnFilter,
    clearAllFilters,
    setPage,
    setPageSize,
    setSelection,
    toggleRow,
    setRowsSelected,
  };
}
