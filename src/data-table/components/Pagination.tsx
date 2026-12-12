import { useId, useMemo, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import type { TextDirection } from '../types';
import type { DataTableLabels } from '../locale';
import { resolveLabels } from '../locale';
import { parseLocalizedNumber, sanitizeNumericInput, toPersianDigits } from '../utils/numberFormat';
import { clampPage, getPageCount } from '../utils/paginationLogic';
import { ChevronIcon, DoubleChevronIcon } from './icons';

export interface PaginationProps {
  /** Zero-based current page. */
  page: number;
  pageSize: number;
  totalCount: number;
  onPageChange: (page: number) => void;
  /** When provided, a page-size selector is rendered. */
  onPageSizeChange?: (pageSize: number) => void;
  pageSizeOptions?: ReadonlyArray<number>;
  showJump?: boolean;
  disabled?: boolean;
  labels?: Partial<DataTableLabels>;
  dir?: TextDirection;
  className?: string;
}

const DEFAULT_PAGE_SIZES: ReadonlyArray<number> = [10, 20, 50, 100];

export function Pagination({
  page,
  pageSize,
  totalCount,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = DEFAULT_PAGE_SIZES,
  showJump = true,
  disabled = false,
  labels,
  dir = 'rtl',
  className,
}: PaginationProps) {
  const l = resolveLabels(labels);
  const uid = useId();
  const [jump, setJump] = useState('');
  const [invalid, setInvalid] = useState(false);

  const pageCount = getPageCount(totalCount, pageSize);
  const current = clampPage(page, pageCount);
  const from = totalCount === 0 ? 0 : current * pageSize + 1;
  const to = Math.min(totalCount, (current + 1) * pageSize);
  const atStart = disabled || current <= 0;
  const atEnd = disabled || current >= pageCount - 1;

  const sizes = useMemo(
    () =>
      pageSizeOptions.includes(pageSize)
        ? [...pageSizeOptions]
        : [...pageSizeOptions, pageSize].sort((a, b) => a - b),
    [pageSizeOptions, pageSize],
  );

  const handleJumpChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const cleaned = sanitizeNumericInput(event.target.value);
    if (cleaned !== null && /^\d*$/.test(cleaned)) {
      setJump(cleaned);
      setInvalid(false);
    }
  };

  const handleJumpSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const target = parseLocalizedNumber(jump);
    if (target === null || !Number.isInteger(target) || target < 1 || target > pageCount) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    setJump('');
    onPageChange(target - 1);
  };

  return (
    <nav className={`dt-pagination ${className ?? ''}`} aria-label={l.paginationLabel} dir={dir}>
      {onPageSizeChange ? (
        <div className="dt-pagination__size">
          <label htmlFor={`${uid}-size`}>{l.rowsPerPage}</label>
          <select
            id={`${uid}-size`}
            className="dt-select"
            value={pageSize}
            disabled={disabled}
            onChange={(event) => onPageSizeChange(Number(event.target.value))}
          >
            {sizes.map((size) => (
              <option key={size} value={size}>
                {toPersianDigits(size)}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      <p className="dt-pagination__range">
        {l.showingRange(toPersianDigits(from), toPersianDigits(to), toPersianDigits(totalCount))}
      </p>

      <div className="dt-pagination__controls">
        <button type="button" className="dt-btn dt-btn--icon" aria-label={l.firstPage} title={l.firstPage} disabled={atStart} onClick={() => onPageChange(0)}>
          <DoubleChevronIcon direction="start" />
        </button>
        <button type="button" className="dt-btn dt-btn--icon" aria-label={l.prevPage} title={l.prevPage} disabled={atStart} onClick={() => onPageChange(current - 1)}>
          <ChevronIcon direction="start" />
        </button>
        <span className="dt-pagination__page" aria-current="page">
          {l.page(toPersianDigits(current + 1), toPersianDigits(pageCount))}
        </span>
        <button type="button" className="dt-btn dt-btn--icon" aria-label={l.nextPage} title={l.nextPage} disabled={atEnd} onClick={() => onPageChange(current + 1)}>
          <ChevronIcon direction="end" />
        </button>
        <button type="button" className="dt-btn dt-btn--icon" aria-label={l.lastPage} title={l.lastPage} disabled={atEnd} onClick={() => onPageChange(pageCount - 1)}>
          <DoubleChevronIcon direction="end" />
        </button>
      </div>

      {showJump ? (
        <form className="dt-pagination__jump" onSubmit={handleJumpSubmit}>
          <label htmlFor={`${uid}-jump`}>{l.jumpToPage}</label>
          <input
            id={`${uid}-jump`}
            className="dt-input dt-input--compact"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={toPersianDigits(jump)}
            disabled={disabled}
            aria-invalid={invalid}
            aria-describedby={invalid ? `${uid}-jump-error` : undefined}
            onChange={handleJumpChange}
          />
          <button type="submit" className="dt-btn" disabled={disabled || jump === ''}>
            {l.go}
          </button>
          {invalid ? (
            <span id={`${uid}-jump-error`} className="dt-error" role="alert">
              {l.invalidPage}
            </span>
          ) : null}
        </form>
      ) : null}
    </nav>
  );
}
