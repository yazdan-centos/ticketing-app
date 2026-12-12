import type * as React from 'react';
import type { SelectOption } from '@/services/optionsService';

export interface FilterOptions {
  queryKey: readonly unknown[];
  queryFn: () => Promise<SelectOption[]>;
}

export type ColumnType = 'string' | 'number' | 'currency' | 'date' | 'custom';

export interface ColumnDef<T> {
  /**
   * Field name on the row, or a synthetic key (e.g. `actions`) when the column only renders content.
   * Synthetic columns should set `sortable: false` and cannot be filtered by the server.
   */
  key: string;
  title: string;
  type: ColumnType;
  sortable?: boolean;
  searchable?: boolean;
  filterable?: boolean;
  filterOptions?: FilterOptions;
  filterValue?: (row: T) => string;
  render?: (value: unknown, row: T) => React.ReactNode;
  format?: (value: unknown, row: T) => string;
  align?: 'start' | 'center' | 'end';
  width?: string | number;
  minWidth?: string | number;
  hidden?: boolean;
  sortComparator?: (a: T, b: T) => number;
}

export type RowId = string | number;
export type TextDirection = 'rtl' | 'ltr';

/** Minimal structural ref type compatible with React 18 and 19 ref objects. */
export interface RefLike<E> {
  readonly current: E | null;
}

export type SortDirection = 'asc' | 'desc';

export interface SortDescriptor {
  readonly key: string;
  readonly direction: SortDirection;
}

/** `null` means "no sorting". */
export type SortState = SortDescriptor | null;

export type StringOperator =
  | 'contains'
  | 'doesNotContain'
  | 'startsWith'
  | 'endsWith'
  | 'equals'
  | 'isEmpty'
  | 'isNotEmpty';

export type NumberOperator =
  | 'equals'
  | 'notEquals'
  | 'greaterThan'
  | 'greaterThanOrEqual'
  | 'lessThan'
  | 'lessThanOrEqual'
  | 'between'
  | 'notBetween';

export type DateOperator = 'equals' | 'before' | 'after' | 'between';

export type FilterOperator = StringOperator | NumberOperator | DateOperator;

/** The UI/logic family a column type maps to (`currency` -> number, `custom` -> string). */
export type FilterKind = 'string' | 'number' | 'date';

export interface StringFilter {
  readonly key: string;
  readonly kind: 'string';
  readonly operator: StringOperator;
  readonly value: string;
}

export interface NumberFilter {
  readonly key: string;
  readonly kind: 'number';
  readonly operator: NumberOperator;
  readonly value: number | null;
  readonly valueTo: number | null;
}

/** Dates are ISO `YYYY-MM-DD` strings (Gregorian). Jalali is a display concern only. */
export interface DateFilter {
  readonly key: string;
  readonly kind: 'date';
  readonly operator: DateOperator;
  readonly value: string | null;
  readonly valueTo: string | null;
}

export type ColumnFilter = StringFilter | NumberFilter | DateFilter;

/** One filter per column key: "within the same column only the last applied filter is active". */
export type FilterState = Readonly<Record<string, ColumnFilter>>;

export interface TableState {
  readonly sort: SortState;
  readonly filters: FilterState;
  /** Zero-based, matching Spring `Pageable`. */
  readonly page: number;
  readonly pageSize: number;
  readonly selection: ReadonlyArray<RowId>;
}

/** Shape that maps directly onto Spring Boot `Pageable` query params. */
export interface PageRequest {
  page: number;
  size: number;
  /** e.g. `["amount,desc"]` */
  sort: string[];
}
