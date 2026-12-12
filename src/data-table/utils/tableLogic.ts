import type {
  ColumnDef,
  ColumnFilter,
  ColumnType,
  FilterState,
  PageRequest,
  SortDirection,
  SortState,
  TableState,
} from '../types';
import { coerceNumber, formatCurrency, formatNumber } from './numberFormat';
import { formatJalali, isoToEpochDay, toIsoDate } from './jalaliDate';
import { evaluateFilter, isFilterComplete } from './filterOperators';

let faCollator: Intl.Collator | null = null;

/** Persian collation: `new Intl.Collator('fa', { sensitivity: 'base' })` (created lazily, cached). */
export function getFaCollator(): Intl.Collator {
  if (faCollator === null) faCollator = new Intl.Collator('fa', { sensitivity: 'base' });
  return faCollator;
}

export function isColumnSortable<T>(column: ColumnDef<T>): boolean {
  return column.sortable === true;
}

/** `filterable` defaults to `searchable ?? false`. */
export function isColumnFilterable<T>(column: ColumnDef<T>): boolean {
  return column.filterable ?? column.searchable ?? false;
}

export function getVisibleColumns<T>(columns: ReadonlyArray<ColumnDef<T>>): ColumnDef<T>[] {
  return columns.filter((column) => column.hidden !== true);
}

export function resolveAlign<T>(column: ColumnDef<T>): 'start' | 'center' | 'end' {
  if (column.align) return column.align;
  return column.type === 'number' || column.type === 'currency' ? 'end' : 'start';
}

/** Reads a column value; synthetic columns (`actions`, ...) simply yield `undefined`. */
export function getCellValue<T>(row: T, key: string): unknown {
  return (row as Record<string, unknown>)[key];
}

function countDecimals(value: number): number {
  const text = String(value);
  const dot = text.indexOf('.');
  if (dot === -1 || text.includes('e')) return 0;
  return Math.min(text.length - dot - 1, 6);
}

export function defaultFormat(type: ColumnType, value: unknown): string {
  if (value === null || value === undefined) return '';
  switch (type) {
    case 'number': {
      const n = coerceNumber(value);
      return n === null ? String(value) : formatNumber(n, { fractionDigits: countDecimals(n) });
    }
    case 'currency': {
      const n = coerceNumber(value);
      return n === null ? String(value) : formatCurrency(n, { fractionDigits: countDecimals(n) });
    }
    case 'date': {
      const iso = toIsoDate(value);
      return iso === null ? String(value) : formatJalali(iso);
    }
    case 'string':
    case 'custom':
      return String(value);
  }
}

/** Formatted text of a cell. `column.format` wins; otherwise a type-based default. */
export function formatCell<T>(column: ColumnDef<T>, row: T): string {
  const value = getCellValue(row, column.key);
  return column.format ? column.format(value, row) : defaultFormat(column.type, value);
}

function isEmptyValue(value: unknown): boolean {
  return value === null || value === undefined || value === '';
}

function toEpochDay(value: unknown): number | null {
  const iso = toIsoDate(value);
  return iso === null ? null : isoToEpochDay(iso);
}

function compareDefault(type: ColumnType, a: unknown, b: unknown): number {
  if (type === 'number' || type === 'currency') {
    const x = coerceNumber(a);
    const y = coerceNumber(b);
    if (x !== null && y !== null) return x < y ? -1 : x > y ? 1 : 0;
  } else if (type === 'date') {
    const x = toEpochDay(a);
    const y = toEpochDay(b);
    if (x !== null && y !== null) return x - y;
  }
  return getFaCollator().compare(String(a), String(b));
}

/** Stable sort. Empty values always sort last regardless of direction. */
export function sortRows<T>(rows: ReadonlyArray<T>, column: ColumnDef<T>, direction: SortDirection): T[] {
  const sign = direction === 'asc' ? 1 : -1;
  const custom = column.sortComparator;
  const indexed = rows.map((row, index) => ({ row, index }));
  indexed.sort((x, y) => {
    let result: number;
    if (custom) {
      result = sign * custom(x.row, y.row);
    } else {
      const a = getCellValue(x.row, column.key);
      const b = getCellValue(y.row, column.key);
      const aEmpty = isEmptyValue(a);
      const bEmpty = isEmptyValue(b);
      if (aEmpty || bEmpty) {
        result = aEmpty && bEmpty ? 0 : aEmpty ? 1 : -1;
      } else {
        result = sign * compareDefault(column.type, a, b);
      }
    }
    return result !== 0 ? result : x.index - y.index;
  });
  return indexed.map((entry) => entry.row);
}

/** 3-state cycle: asc -> desc -> none. Clicking a different column starts at asc. */
export function nextSortState(current: SortState, key: string): SortState {
  if (current === null || current.key !== key) return { key, direction: 'asc' };
  if (current.direction === 'asc') return { key, direction: 'desc' };
  return null;
}

/** Filters across columns combine with AND. */
export function filterRows<T>(
  rows: ReadonlyArray<T>,
  columns: ReadonlyArray<ColumnDef<T>>,
  filters: FilterState,
): T[] {
  const active: Array<{ filter: ColumnFilter; column: ColumnDef<T> }> = [];
  for (const filter of Object.values(filters)) {
    const column = columns.find((candidate) => candidate.key === filter.key);
    if (column && isFilterComplete(filter)) active.push({ filter, column });
  }
  if (active.length === 0) return [...rows];
  return rows.filter((row) =>
    active.every(({ filter, column }) =>
      evaluateFilter(filter, getCellValue(row, column.key), filter.kind === 'string' ? (column.filterValue?.(row) ?? formatCell(column, row)) : ''),
    ),
  );
}

export function deriveRows<T>(
  rows: ReadonlyArray<T>,
  columns: ReadonlyArray<ColumnDef<T>>,
  state: Pick<TableState, 'sort' | 'filters'>,
): T[] {
  const filtered = filterRows(rows, columns, state.filters);
  const sort = state.sort;
  if (sort === null) return filtered;
  const column = columns.find((candidate) => candidate.key === sort.key);
  if (!column || !isColumnSortable(column)) return filtered;
  return sortRows(filtered, column, sort.direction);
}

export function listActiveFilters(filters: FilterState): ColumnFilter[] {
  return Object.values(filters).filter(isFilterComplete);
}

/** Maps table state onto Spring Boot `Pageable` query parameters. */
export function toPageRequest(state: Pick<TableState, 'sort' | 'page' | 'pageSize'>): PageRequest {
  return {
    page: state.page,
    size: state.pageSize,
    sort: state.sort ? [`${state.sort.key},${state.sort.direction}`] : [],
  };
}
