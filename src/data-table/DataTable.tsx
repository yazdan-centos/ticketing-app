import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { ColumnDef, FilterState, RowId, SortState, TextDirection } from './types';
import type { DataTableLabels } from './locale';
import { resolveLabels } from './locale';
import { useTableState } from './hooks/useTableState';
import { deriveRows, getVisibleColumns } from './utils/tableLogic';
import { clampPage, getPageCount, paginateRows } from './utils/paginationLogic';
import { toPersianDigits } from './utils/numberFormat';
import { TableHeader } from './components/TableHeader';
import { TableBody } from './components/TableBody';
import { Pagination } from './components/Pagination';

export interface DataTableProps<T> {
  columns: ReadonlyArray<ColumnDef<T>>;
  data: ReadonlyArray<T>;
  getRowId: (row: T, index: number) => RowId;

  /** Visible caption. If omitted, `ariaLabel` (or a default Persian label) names the table. */
  caption?: string;
  ariaLabel?: string;
  selectable?: boolean;
  /**
   * Rendered between the status bar and the table when `selectable` (e.g. `<BulkActionsBar />`).
   * It replaces the plain "N rows selected" footer, and is always present so it never shifts the layout.
   */
  bulkActions?: ReactNode;
  /** Names a row for assistive tech, e.g. `(row) => row.customer`. Appended to the row checkbox label. */
  getRowLabel?: (row: T) => string;
  /** First load: no rows yet, so the body renders placeholder rows to keep its height. */
  loading?: boolean;
  /**
   * A refetch is in flight. The previous rows stay on screen; the status bar
   * shows the refreshing message. Nothing above the table is inserted.
   */
  updating?: boolean;
  /** Overrides the status text, e.g. a short API error message. */
  statusMessage?: string;
  /** Rendered at the end of the (always present) status bar, e.g. a retry button. */
  statusAction?: ReactNode;
  hidePagination?: boolean;
  pageSizeOptions?: ReadonlyArray<number>;
  labels?: Partial<DataTableLabels>;
  dir?: TextDirection;
  className?: string;
  /** Makes each data row clickable (e.g. open a detail page). */
  onRowClick?: (row: T) => void;

  /**
   * Server-side mode: `data` is already filtered/sorted/paged by the server and is rendered as-is.
   * Provide `totalCount` for pagination.
   */
  manual?: boolean;
  totalCount?: number;

  // Each slice is independently controlled (value prop) or uncontrolled (default prop).
  sort?: SortState;
  defaultSort?: SortState;
  onSortChange?: (sort: SortState) => void;

  filters?: FilterState;
  defaultFilters?: FilterState;
  onFilterChange?: (filters: FilterState) => void;

  /** Zero-based page index. */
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

export function DataTable<T>(props: DataTableProps<T>) {
  const {
    columns,
    data,
    getRowId,
    caption,
    ariaLabel,
    selectable = false,
    bulkActions,
    getRowLabel,
    loading = false,
    updating = false,
    statusMessage,
    statusAction,
    hidePagination = false,
    pageSizeOptions,
    labels,
    dir = 'rtl',
    className,
    onRowClick,
    manual = false,
    totalCount,
  } = props;

  const l = resolveLabels(labels);
  const {
    state,
    toggleSort,
    setColumnFilter,
    clearColumnFilter,
    clearAllFilters,
    setPage,
    setPageSize,
    toggleRow,
    setRowsSelected,
  } = useTableState({
    sort: props.sort,
    defaultSort: props.defaultSort,
    onSortChange: props.onSortChange,
    filters: props.filters,
    defaultFilters: props.defaultFilters,
    onFilterChange: props.onFilterChange,
    page: props.page,
    defaultPage: props.defaultPage,
    onPageChange: props.onPageChange,
    pageSize: props.pageSize,
    defaultPageSize: props.defaultPageSize,
    onPageSizeChange: props.onPageSizeChange,
    selection: props.selection,
    defaultSelection: props.defaultSelection,
    onSelectionChange: props.onSelectionChange,
  });

  const [rootElement, setRootElement] = useState<HTMLDivElement | null>(null);
  const visibleColumns = useMemo(() => getVisibleColumns(columns), [columns]);

  const processed = useMemo<ReadonlyArray<T>>(
    () => (manual ? data : deriveRows(data, columns, { sort: state.sort, filters: state.filters })),
    [manual, data, columns, state.sort, state.filters],
  );

  const total = manual ? (totalCount ?? data.length) : processed.length;
  const pageCount = getPageCount(total, state.pageSize);
  const page = clampPage(state.page, pageCount);

  const pageRows = useMemo<ReadonlyArray<T>>(
    () => (manual ? data : paginateRows(processed, page, state.pageSize)),
    [manual, data, processed, page, state.pageSize],
  );

  // Keep the stored page valid (e.g. after a filter shrinks the result set).
  useEffect(() => {
    if (!manual && state.page !== page) setPage(page);
  }, [manual, state.page, page, setPage]);

  const indexOffset = page * state.pageSize;
  const selectedSet = useMemo<ReadonlySet<RowId>>(() => new Set(state.selection), [state.selection]);
  const pageIds = useMemo(
    () => pageRows.map((row, index) => getRowId(row, indexOffset + index)),
    [pageRows, getRowId, indexOffset],
  );
  const allSelected = pageIds.length > 0 && pageIds.every((id) => selectedSet.has(id));
  const someSelected = !allSelected && pageIds.some((id) => selectedSet.has(id));

  const accessibleName = caption ?? ariaLabel ?? l.tableLabel;
  const summary = total === 0 ? '' : l.resultCount(toPersianDigits(total));
  const statusText =
    statusMessage ??
    (loading && pageRows.length === 0 ? l.loading : updating ? l.refreshing : summary);

  return (
    <div ref={setRootElement} className={`dt-root ${className ?? ''}`} dir={dir}>
      {/*
        Always rendered, so the message swap never changes the layout around the
        table. `aria-live` keeps the row count and the refresh state announced.
      */}
      <div className="dt-status">
        <span className="dt-status__message" role="status" aria-atomic="true" title={statusText || undefined}>
          {statusText}
        </span>
        {statusAction ? <span className="dt-status__action">{statusAction}</span> : null}
        <button
          type="button"
          className="dt-btn dt-status__action"
          onClick={clearAllFilters}
          disabled={Object.keys(state.filters).length === 0}
        >
          {l.clearAllFilters}
        </button>
      </div>
      {selectable && bulkActions ? bulkActions : null}
      <div className="dt-scroll" role="region" aria-label={accessibleName} tabIndex={0}>
        <table className="dt-table" aria-label={caption ? undefined : accessibleName} aria-busy={loading}>
          {caption ? <caption className="dt-caption">{caption}</caption> : null}
          <TableHeader<T>
            columns={visibleColumns}
            sort={state.sort}
            filters={state.filters}
            onSortToggle={toggleSort}
            onFilterApply={setColumnFilter}
            onFilterClear={clearColumnFilter}
            selectable={selectable}
            allSelected={allSelected}
            someSelected={someSelected}
            onToggleAll={(checked) => setRowsSelected(pageIds, checked)}
            popoverContainer={rootElement}
            labels={labels}
            dir={dir}
          />
          <TableBody<T>
            rows={pageRows}
            columns={visibleColumns}
            getRowId={getRowId}
            getRowLabel={getRowLabel}
            indexOffset={indexOffset}
            selectable={selectable}
            selectedIds={selectedSet}
            onToggleRow={toggleRow}
            loading={loading}
            skeletonRowCount={state.pageSize}
            onRowClick={onRowClick}
            labels={labels}
          />
        </table>
      </div>

      {selectable && !bulkActions && state.selection.length > 0 ? (
        <div className="dt-selection-bar">{l.selectedCount(toPersianDigits(state.selection.length))}</div>
      ) : null}

      {hidePagination ? null : (
        <Pagination
          page={page}
          pageSize={state.pageSize}
          totalCount={total}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          pageSizeOptions={pageSizeOptions}
          labels={labels}
          dir={dir}
        />
      )}
    </div>
  );
}
