import { useId, useRef, useState } from 'react';
import type { ColumnDef, ColumnFilter, SortDirection, TextDirection } from '../types';
import type { DataTableLabels } from '../locale';
import { resolveLabels } from '../locale';
import { isColumnFilterable, isColumnSortable, resolveAlign } from '../utils/tableLogic';
import { isFilterComplete } from '../utils/filterOperators';
import { ColumnFilterPopover } from './ColumnFilterPopover';
import { FilterIcon, SortIcon } from './icons';

export interface TableColumnHeaderProps<T> {
  column: ColumnDef<T>;
  /** Current sort direction for this column, `null` when unsorted. */
  sortDirection: SortDirection | null;
  /** Triggers the asc -> desc -> none cycle (owned by the state layer). */
  onSortToggle: (key: string) => void;
  filter: ColumnFilter | undefined;
  onFilterApply: (filter: ColumnFilter) => void;
  onFilterClear: (key: string) => void;
  popoverContainer?: HTMLElement | null;
  labels?: Partial<DataTableLabels>;
  dir?: TextDirection;
}

export function TableColumnHeader<T>({
  column,
  sortDirection,
  onSortToggle,
  filter,
  onFilterApply,
  onFilterClear,
  popoverContainer,
  labels,
  dir = 'rtl',
}: TableColumnHeaderProps<T>) {
  const l = resolveLabels(labels);
  const sortable = isColumnSortable(column);
  const filterable = isColumnFilterable(column);
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverId = useId();
  const filterActive = filter !== undefined && isFilterComplete(filter);

  let ariaSort: 'ascending' | 'descending' | 'none' | undefined;
  if (sortable) {
    ariaSort = sortDirection === 'asc' ? 'ascending' : sortDirection === 'desc' ? 'descending' : 'none';
  }

  return (
    <th
      scope="col"
      className={`dt-th dt-align-${resolveAlign(column)}`}
      aria-sort={ariaSort}
      style={{ width: column.width, minWidth: column.minWidth }}
    >
      <div className="dt-th__inner">
        {sortable ? (
          <button
            type="button"
            className="dt-sort-button"
            aria-label={l.sortBy(column.title)}
            data-direction={sortDirection ?? 'none'}
            onClick={() => onSortToggle(column.key)}
          >
            <span className="dt-th__title">{column.title}</span>
            <SortIcon direction={sortDirection} />
          </button>
        ) : (
          <span className="dt-th__title">{column.title}</span>
        )}

        {filterable ? (
          <>
            <button
              ref={triggerRef}
              type="button"
              className="dt-filter-trigger"
              data-active={filterActive}
              aria-label={l.filterColumn(column.title)}
              title={l.filterColumn(column.title)}
              aria-haspopup="dialog"
              aria-expanded={open}
              aria-controls={open ? popoverId : undefined}
              onClick={() => setOpen((current) => !current)}
            >
              <FilterIcon />
            </button>
            {open ? (
              <ColumnFilterPopover
                id={popoverId}
                columnKey={column.key}
                columnTitle={column.title}
                columnType={column.type}
                filter={filter}
                filterOptions={column.filterOptions}
                anchorRef={triggerRef}
                container={popoverContainer}
                labels={labels}
                dir={dir}
                onApply={onFilterApply}
                onClear={() => onFilterClear(column.key)}
                onClose={() => setOpen(false)}
              />
            ) : null}
          </>
        ) : null}
      </div>
    </th>
  );
}
