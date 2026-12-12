import { useEffect, useRef } from 'react';
import type { ColumnDef, ColumnFilter, FilterState, SortState, TextDirection } from '../types';
import type { DataTableLabels } from '../locale';
import { resolveLabels } from '../locale';
import { TableColumnHeader } from './TableColumnHeader';

export interface TableHeaderProps<T> {
  columns: ReadonlyArray<ColumnDef<T>>;
  sort: SortState;
  filters: FilterState;
  onSortToggle: (key: string) => void;
  onFilterApply: (filter: ColumnFilter) => void;
  onFilterClear: (key: string) => void;
  selectable?: boolean;
  allSelected?: boolean;
  someSelected?: boolean;
  onToggleAll?: (checked: boolean) => void;
  popoverContainer?: HTMLElement | null;
  labels?: Partial<DataTableLabels>;
  dir?: TextDirection;
}

export function TableHeader<T>({
  columns,
  sort,
  filters,
  onSortToggle,
  onFilterApply,
  onFilterClear,
  selectable = false,
  allSelected = false,
  someSelected = false,
  onToggleAll,
  popoverContainer,
  labels,
  dir = 'rtl',
}: TableHeaderProps<T>) {
  const l = resolveLabels(labels);
  const selectRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (selectRef.current) selectRef.current.indeterminate = someSelected;
  }, [someSelected]);

  return (
    <thead className="dt-thead">
      <tr className="dt-tr">
        {selectable ? (
          <th scope="col" className="dt-th dt-th--select">
            <input
              ref={selectRef}
              type="checkbox"
              className="dt-checkbox"
              aria-label={l.selectAll}
              checked={allSelected}
              onChange={(event) => onToggleAll?.(event.target.checked)}
            />
          </th>
        ) : null}
        {columns.map((column) => (
          <TableColumnHeader<T>
            key={column.key}
            column={column}
            sortDirection={sort !== null && sort.key === column.key ? sort.direction : null}
            onSortToggle={onSortToggle}
            filter={filters[column.key]}
            onFilterApply={onFilterApply}
            onFilterClear={onFilterClear}
            popoverContainer={popoverContainer}
            labels={labels}
            dir={dir}
          />
        ))}
      </tr>
    </thead>
  );
}
