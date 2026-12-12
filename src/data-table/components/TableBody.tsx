import type { ColumnDef, RowId } from '../types';
import type { DataTableLabels } from '../locale';
import { resolveLabels } from '../locale';
import { TableCell } from './TableCell';

export interface TableBodyProps<T> {
  rows: ReadonlyArray<T>;
  columns: ReadonlyArray<ColumnDef<T>>;
  getRowId: (row: T, index: number) => RowId;
  /** Appended to the row checkbox label so each checkbox has a distinct accessible name. */
  getRowLabel?: (row: T) => string;
  /** Index of the first row in the overall dataset (page * pageSize). */
  indexOffset?: number;
  selectable?: boolean;
  selectedIds?: ReadonlySet<RowId>;
  onToggleRow?: (id: RowId, selected: boolean) => void;
  loading?: boolean;
  /** Placeholder rows rendered while `loading` and no data exists yet. */
  skeletonRowCount?: number;
  /** Makes the whole row clickable (e.g. open a detail page). */
  onRowClick?: (row: T) => void;
  labels?: Partial<DataTableLabels>;
}

export function TableBody<T>({
  rows,
  columns,
  getRowId,
  getRowLabel,
  indexOffset = 0,
  selectable = false,
  selectedIds,
  onToggleRow,
  loading = false,
  skeletonRowCount,
  onRowClick,
  labels,
}: TableBodyProps<T>) {
  const l = resolveLabels(labels);
  const columnSpan = Math.max(1, columns.length + (selectable ? 1 : 0));

  if (rows.length === 0 && loading) {
    // Same row count as a full page, so the table keeps its height and nothing
    // below it moves when the first response arrives.
    const placeholders = Math.max(1, Math.trunc(skeletonRowCount ?? 1));
    return (
      <tbody className="dt-tbody" aria-hidden="true">
        {Array.from({ length: placeholders }, (_, index) => (
          <tr key={`skeleton-${index}`} className="dt-tr dt-tr--skeleton">
            {selectable ? <td className="dt-td dt-td--select" /> : null}
            {columns.map((column) => (
              <td key={column.key} className="dt-td">
                <span className="dt-skeleton" />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    );
  }

  if (rows.length === 0) {
    return (
      <tbody className="dt-tbody">
        <tr className="dt-tr dt-tr--empty">
          <td className="dt-td dt-empty" colSpan={columnSpan}>{l.emptyState}</td>
        </tr>
      </tbody>
    );
  }

  return (
    <tbody className="dt-tbody">
      {rows.map((row, index) => {
        const id = getRowId(row, indexOffset + index);
        const selected = selectedIds?.has(id) ?? false;
        return (
          <tr
            key={String(id)}
            className={`dt-tr ${onRowClick ? 'dt-tr--clickable' : ''}`}
            data-selected={selected}
            onClick={onRowClick ? () => onRowClick(row) : undefined}
          >
            {selectable ? (
              <td className="dt-td dt-td--select" onClick={(event) => event.stopPropagation()}>
                <input
                  type="checkbox"
                  className="dt-checkbox"
                  aria-label={getRowLabel ? `${l.selectRow} ${getRowLabel(row)}` : l.selectRow}
                  checked={selected}
                  onChange={(event) => onToggleRow?.(id, event.target.checked)}
                />
              </td>
            ) : null}
            {columns.map((column) => (
              <TableCell<T> key={column.key} column={column} row={row} />
            ))}
          </tr>
        );
      })}
    </tbody>
  );
}
