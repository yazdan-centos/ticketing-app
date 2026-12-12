import type {
  ColumnFilter,
  ColumnType,
  DateFilter,
  DateOperator,
  FilterKind,
  FilterOperator,
  NumberFilter,
  NumberOperator,
  StringFilter,
  StringOperator,
} from '../types';
import { coerceNumber, toLatinDigits } from './numberFormat';
import { isoToEpochDay, toIsoDate } from './jalaliDate';

export const STRING_OPERATORS: readonly StringOperator[] = [
  'contains',
  'doesNotContain',
  'startsWith',
  'endsWith',
  'equals',
  'isEmpty',
  'isNotEmpty',
];

export const NUMBER_OPERATORS: readonly NumberOperator[] = [
  'equals',
  'notEquals',
  'greaterThan',
  'greaterThanOrEqual',
  'lessThan',
  'lessThanOrEqual',
  'between',
  'notBetween',
];

export const DATE_OPERATORS: readonly DateOperator[] = ['equals', 'before', 'after', 'between'];

export function filterKindOf(type: ColumnType): FilterKind {
  switch (type) {
    case 'number':
    case 'currency':
      return 'number';
    case 'date':
      return 'date';
    case 'string':
    case 'custom':
      return 'string';
  }
}

export function getOperatorsForKind(kind: FilterKind): readonly FilterOperator[] {
  switch (kind) {
    case 'string':
      return STRING_OPERATORS;
    case 'number':
      return NUMBER_OPERATORS;
    case 'date':
      return DATE_OPERATORS;
  }
}

/** Operator list derived strictly from the column type. */
export function getOperatorsForColumnType(type: ColumnType): readonly FilterOperator[] {
  return getOperatorsForKind(filterKindOf(type));
}

export function isStringOperator(operator: FilterOperator): operator is StringOperator {
  return (STRING_OPERATORS as readonly FilterOperator[]).includes(operator);
}

export function isNumberOperator(operator: FilterOperator): operator is NumberOperator {
  return (NUMBER_OPERATORS as readonly FilterOperator[]).includes(operator);
}

export function isDateOperator(operator: FilterOperator): operator is DateOperator {
  return (DATE_OPERATORS as readonly FilterOperator[]).includes(operator);
}

/** Number of input values an operator needs: 0 (hide input), 1, or 2 (min/max). */
export function getOperatorArity(operator: FilterOperator): 0 | 1 | 2 {
  switch (operator) {
    case 'isEmpty':
    case 'isNotEmpty':
      return 0;
    case 'between':
    case 'notBetween':
      return 2;
    default:
      return 1;
  }
}

export function createEmptyFilter(key: string, kind: FilterKind): ColumnFilter {
  switch (kind) {
    case 'string':
      return { key, kind, operator: 'contains', value: '' };
    case 'number':
      return { key, kind, operator: 'equals', value: null, valueTo: null };
    case 'date':
      return { key, kind, operator: 'equals', value: null, valueTo: null };
  }
}

/** A filter with missing operands is ignored (all rows pass). */
export function isFilterComplete(filter: ColumnFilter): boolean {
  const arity = getOperatorArity(filter.operator);
  if (arity === 0) return true;
  switch (filter.kind) {
    case 'string':
      return filter.value.trim() !== '';
    case 'number':
    case 'date':
      return arity === 1 ? filter.value !== null : filter.value !== null && filter.valueTo !== null;
  }
}

/** Case-insensitive, Persian-aware text normalization (ي/ك unification, digits to Latin). */
export function normalizeText(input: string): string {
  return toLatinDigits(input)
    .replace(/\u064A/g, '\u06CC')
    .replace(/\u0643/g, '\u06A9')
    .replace(/[\u064B-\u065F\u0640]/g, '')
    .toLowerCase()
    .trim();
}

function evaluateString(filter: StringFilter, formattedText: string): boolean {
  const text = normalizeText(formattedText);
  const query = normalizeText(filter.value);
  switch (filter.operator) {
    case 'contains':
      return text.includes(query);
    case 'doesNotContain':
      return !text.includes(query);
    case 'startsWith':
      return text.startsWith(query);
    case 'endsWith':
      return text.endsWith(query);
    case 'equals':
      return text === query;
    case 'isEmpty':
      return text === '';
    case 'isNotEmpty':
      return text !== '';
  }
}

function evaluateNumber(filter: NumberFilter, rawValue: unknown): boolean {
  const n = coerceNumber(rawValue);
  const a = filter.value;
  const b = filter.valueTo;
  if (n === null) return filter.operator === 'notEquals' || filter.operator === 'notBetween';
  if (a === null) return true;
  switch (filter.operator) {
    case 'equals':
      return n === a;
    case 'notEquals':
      return n !== a;
    case 'greaterThan':
      return n > a;
    case 'greaterThanOrEqual':
      return n >= a;
    case 'lessThan':
      return n < a;
    case 'lessThanOrEqual':
      return n <= a;
    case 'between':
    case 'notBetween': {
      if (b === null) return true;
      const inside = n >= Math.min(a, b) && n <= Math.max(a, b);
      return filter.operator === 'between' ? inside : !inside;
    }
  }
}

function toEpochDay(value: unknown): number | null {
  const iso = toIsoDate(value);
  return iso === null ? null : isoToEpochDay(iso);
}

function evaluateDate(filter: DateFilter, rawValue: unknown): boolean {
  const day = toEpochDay(rawValue);
  if (day === null) return false;
  const a = filter.value === null ? null : isoToEpochDay(filter.value);
  if (a === null) return true;
  switch (filter.operator) {
    case 'equals':
      return day === a;
    case 'before':
      return day < a;
    case 'after':
      return day > a;
    case 'between': {
      const b = filter.valueTo === null ? null : isoToEpochDay(filter.valueTo);
      if (b === null) return true;
      return day >= Math.min(a, b) && day <= Math.max(a, b);
    }
  }
}

/**
 * Evaluates one filter against one cell.
 * @param rawValue the raw cell value (used by number/date filters)
 * @param formattedText the displayed text (used by string filters)
 */
export function evaluateFilter(filter: ColumnFilter, rawValue: unknown, formattedText: string): boolean {
  if (!isFilterComplete(filter)) return true;
  switch (filter.kind) {
    case 'string':
      return evaluateString(filter, formattedText);
    case 'number':
      return evaluateNumber(filter, rawValue);
    case 'date':
      return evaluateDate(filter, rawValue);
  }
}
