import type { ColumnDef } from '../types';
import { formatCell, getCellValue, resolveAlign } from '../utils/tableLogic';

export interface TableCellProps<T> {
  column: ColumnDef<T>;
  row: T;
}

/**
 * `format` runs first and produces the display string. If `render` exists it receives the raw
 * value and row; when it returns `null`/`undefined`, the formatted string is shown instead.
 */
export function TableCell<T>({ column, row }: TableCellProps<T>) {
  const value = getCellValue(row, column.key);
  const formatted = formatCell(column, row);
  const rendered = column.render ? column.render(value, row) : undefined;
  const content = rendered === undefined || rendered === null ? formatted : rendered;

  return <td className={`dt-td dt-align-${resolveAlign(column)} dt-type-${column.type}`}>{content}</td>;
}
