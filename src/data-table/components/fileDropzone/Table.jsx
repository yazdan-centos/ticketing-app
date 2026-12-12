import React from 'react';
import Spinner from './Spinner.jsx';
import EmptyState from './EmptyState.jsx';

function cx(...classes) {
  return classes.filter(Boolean).join(' ');
}

function SortIcon({ direction }) {
  const upOpacity = direction === 'desc' ? 0.3 : direction === 'asc' ? 1 : 0.4;
  const downOpacity = direction === 'asc' ? 0.3 : direction === 'desc' ? 1 : 0.4;
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
      <path d="M8 9l4-4 4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity={upOpacity} />
      <path d="M8 15l4 4 4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity={downOpacity} />
    </svg>
  );
}

/**
 * Table - a generic data table with sorting, loading, empty and clickable-row states.
 *
 * Props:
 * - columns: Array<{
 *     key: string,
 *     header: ReactNode,
 *     render?: (row, index) => ReactNode,   // defaults to row[key]
 *     align?: 'left' | 'right' | 'center',
 *     width?: string | number,
 *     sortable?: boolean,
 *   }> (required)
 * - data: Array<object> (required)
 * - rowKey: string | (row) => string|number - defaults to row.id ?? index
 * - isLoading: boolean - shows a centered spinner instead of rows
 * - emptyTitle, emptyDescription: strings shown via EmptyState when data is empty
 * - sortBy: string - key of the currently sorted column
 * - sortDirection: 'asc' | 'desc'
 * - onSortChange: (key) => void - called when a sortable column header is clicked
 * - onRowClick: (row, index) => void
 *
 * Usage:
 *   <Table
 *     columns={[
 *       { key: 'name', header: 'Name', sortable: true },
 *       { key: 'status', header: 'Status', render: (row) => <StatusBadge value={row.status} /> },
 *     ]}
 *     data={users}
 *     rowKey="id"
 *     sortBy={sortBy}
 *     sortDirection={sortDirection}
 *     onSortChange={handleSortChange}
 *     onRowClick={(row) => navigate(`/users/${row.id}`)}
 *   />
 */
export default function Table({
  columns = [],
  data = [],
  rowKey,
  isLoading = false,
  emptyTitle = 'No results',
  emptyDescription = 'There is no data to show yet.',
  sortBy,
  sortDirection,
  onSortChange,
  onRowClick,
  className = '',
}) {
  const getRowKey = (row, index) => {
    if (typeof rowKey === 'function') return rowKey(row);
    if (typeof rowKey === 'string') return row[rowKey];
    return row.id ?? index;
  };

  return (
    <div className={cx('w-full overflow-x-auto rounded-lg border border-slate-200', className)}>
      <table className="w-full min-w-full divide-y divide-slate-200 text-left text-sm">
        <thead className="bg-slate-50">
          <tr>
            {columns.map((column) => {
              const isSortable = Boolean(column.sortable && onSortChange);
              const isActive = sortBy === column.key;
              return (
                <th
                  key={column.key}
                  scope="col"
                  style={column.width ? { width: column.width } : undefined}
                  className={cx(
                    'px-4 py-3 font-medium text-slate-500',
                    column.align === 'right' && 'text-right',
                    column.align === 'center' && 'text-center'
                  )}
                >
                  {isSortable ? (
                    <button
                      type="button"
                      onClick={() => onSortChange(column.key)}
                      className="inline-flex items-center gap-1 rounded hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    >
                      {column.header}
                      <SortIcon direction={isActive ? sortDirection : undefined} />
                    </button>
                  ) : (
                    column.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {isLoading ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-12 text-center">
                <Spinner size="md" className="text-slate-400" />
              </td>
            </tr>
          ) : data.length === 0 ? (
            <tr>
              <td colSpan={columns.length}>
                <EmptyState title={emptyTitle} description={emptyDescription} />
              </td>
            </tr>
          ) : (
            data.map((row, index) => (
              <tr
                key={getRowKey(row, index)}
                onClick={onRowClick ? () => onRowClick(row, index) : undefined}
                className={cx(onRowClick && 'cursor-pointer hover:bg-slate-50')}
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={cx(
                      'px-4 py-3 text-slate-700',
                      column.align === 'right' && 'text-right',
                      column.align === 'center' && 'text-center'
                    )}
                  >
                    {column.render ? column.render(row, index) : row[column.key]}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
