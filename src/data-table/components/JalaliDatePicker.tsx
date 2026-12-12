import { useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import type { TextDirection } from '../types';
import type { DataTableLabels } from '../locale';
import { resolveLabels } from '../locale';
import { toPersianDigits } from '../utils/numberFormat';
import {
  JALALI_MONTH_NAMES,
  JALALI_WEEKDAY_NAMES,
  JALALI_WEEKDAY_SHORT,
  addJalaliDays,
  addJalaliMonths,
  buildMonthGrid,
  isValidJalaliDate,
  isoToJalali,
  jalaliMonthLength,
  jalaliToIso,
  todayIso,
  weekdayIndex,
} from '../utils/jalaliDate';
import type { JalaliDate } from '../utils/jalaliDate';
import { ChevronIcon, DoubleChevronIcon } from './icons';

export interface JalaliDatePickerProps {
  /** Selected date as ISO `YYYY-MM-DD`, or `null`. */
  value: string | null;
  /** Receives an ISO `YYYY-MM-DD` string, or `null` when cleared. */
  onChange: (iso: string | null) => void;
  /** Called after a day is chosen, "today" is used, or the value is cleared. */
  onClose?: () => void;
  /** Move keyboard focus into the day grid on mount. */
  autoFocus?: boolean;
  labels?: Partial<DataTableLabels>;
  dir?: TextDirection;
}

const FALLBACK_TODAY: JalaliDate = { year: 1400, month: 1, day: 1 };

type PickerView = 'days' | 'months';

export function JalaliDatePicker({ value, onChange, onClose, autoFocus = false, labels, dir = 'rtl' }: JalaliDatePickerProps) {
  const l = resolveLabels(labels);
  const today = useMemo<JalaliDate>(() => isoToJalali(todayIso()) ?? FALLBACK_TODAY, []);
  const selected = useMemo<JalaliDate | null>(() => (value ? isoToJalali(value) : null), [value]);

  const [focusDate, setFocusDate] = useState<JalaliDate>(selected ?? today);
  const [view, setView] = useState<PickerView>('days');
  const gridRef = useRef<HTMLTableElement>(null);
  const shouldFocusGrid = useRef(autoFocus);

  useEffect(() => {
    if (shouldFocusGrid.current && view === 'days') {
      gridRef.current?.querySelector<HTMLButtonElement>('button[tabindex="0"]')?.focus();
      shouldFocusGrid.current = false;
    }
  }, [focusDate, view]);

  const weeks = useMemo(() => buildMonthGrid(focusDate.year, focusDate.month), [focusDate.year, focusDate.month]);
  const monthName = JALALI_MONTH_NAMES[focusDate.month - 1] ?? '';
  const yearText = toPersianDigits(focusDate.year);

  const moveTo = (next: JalaliDate, focusGrid: boolean): void => {
    if (!isValidJalaliDate(next)) return;
    shouldFocusGrid.current = focusGrid;
    setFocusDate(next);
  };

  const shiftMonths = (delta: number, focusGrid: boolean): void => {
    const target = addJalaliMonths(focusDate.year, focusDate.month, delta);
    const day = Math.min(focusDate.day, jalaliMonthLength(target.year, target.month));
    moveTo({ year: target.year, month: target.month, day }, focusGrid);
  };

  const finish = (iso: string | null): void => {
    onChange(iso);
    onClose?.();
  };

  const handleGridKeyDown = (event: KeyboardEvent<HTMLTableElement>): void => {
    const rtl = dir === 'rtl';
    switch (event.key) {
      case 'ArrowRight':
        moveTo(addJalaliDays(focusDate, rtl ? -1 : 1), true);
        break;
      case 'ArrowLeft':
        moveTo(addJalaliDays(focusDate, rtl ? 1 : -1), true);
        break;
      case 'ArrowDown':
        moveTo(addJalaliDays(focusDate, 7), true);
        break;
      case 'ArrowUp':
        moveTo(addJalaliDays(focusDate, -7), true);
        break;
      case 'Home':
        moveTo(addJalaliDays(focusDate, -weekdayIndex(focusDate)), true);
        break;
      case 'End':
        moveTo(addJalaliDays(focusDate, 6 - weekdayIndex(focusDate)), true);
        break;
      case 'PageUp':
        shiftMonths(event.shiftKey ? -12 : -1, true);
        break;
      case 'PageDown':
        shiftMonths(event.shiftKey ? 12 : 1, true);
        break;
      default:
        return;
    }
    event.preventDefault();
  };

  const isSelected = (day: number): boolean =>
    selected !== null && selected.year === focusDate.year && selected.month === focusDate.month && selected.day === day;
  const isToday = (day: number): boolean =>
    today.year === focusDate.year && today.month === focusDate.month && today.day === day;

  return (
    <div className="dt-datepicker" role="group" aria-label={l.datePicker} dir={dir}>
      <div className="dt-datepicker__nav">
        <button type="button" className="dt-btn dt-btn--icon" aria-label={l.prevYear} title={l.prevYear} onClick={() => shiftMonths(-12, false)}>
          <DoubleChevronIcon direction="start" />
        </button>
        <button type="button" className="dt-btn dt-btn--icon" aria-label={l.prevMonth} title={l.prevMonth} onClick={() => shiftMonths(-1, false)}>
          <ChevronIcon direction="start" />
        </button>
        <button
          type="button"
          className="dt-datepicker__title"
          aria-label={`${l.chooseMonth}: ${monthName} ${yearText}`}
          aria-expanded={view === 'months'}
          onClick={() => setView((current) => (current === 'days' ? 'months' : 'days'))}
        >
          {monthName} {yearText}
        </button>
        <button type="button" className="dt-btn dt-btn--icon" aria-label={l.nextMonth} title={l.nextMonth} onClick={() => shiftMonths(1, false)}>
          <ChevronIcon direction="end" />
        </button>
        <button type="button" className="dt-btn dt-btn--icon" aria-label={l.nextYear} title={l.nextYear} onClick={() => shiftMonths(12, false)}>
          <DoubleChevronIcon direction="end" />
        </button>
      </div>

      {view === 'months' ? (
        <div className="dt-datepicker__months" role="group" aria-label={l.chooseMonth}>
          {JALALI_MONTH_NAMES.map((name, index) => (
            <button
              key={name}
              type="button"
              className="dt-datepicker__month"
              aria-pressed={focusDate.month === index + 1}
              onClick={() => {
                const day = Math.min(focusDate.day, jalaliMonthLength(focusDate.year, index + 1));
                moveTo({ year: focusDate.year, month: index + 1, day }, false);
                setView('days');
              }}
            >
              {name}
            </button>
          ))}
        </div>
      ) : (
        <table
          ref={gridRef}
          className="dt-datepicker__grid"
          role="grid"
          aria-label={`${monthName} ${yearText}`}
          onKeyDown={handleGridKeyDown}
        >
          <thead>
            <tr>
              {JALALI_WEEKDAY_SHORT.map((short, index) => (
                <th key={short} scope="col" abbr={JALALI_WEEKDAY_NAMES[index]}>
                  {short}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map((week, weekIndex) => (
              <tr key={weekIndex}>
                {week.map((day, dayIndex) => (
                  <td key={dayIndex} role="gridcell" aria-selected={day !== null ? isSelected(day) : undefined}>
                    {day !== null ? (
                      <button
                        type="button"
                        className={[
                          'dt-datepicker__day',
                          isSelected(day) ? 'is-selected' : '',
                          isToday(day) ? 'is-today' : '',
                          dayIndex === 6 ? 'is-holiday' : '',
                        ].join(' ')}
                        tabIndex={day === focusDate.day ? 0 : -1}
                        aria-current={isToday(day) ? 'date' : undefined}
                        aria-label={`${toPersianDigits(day)} ${monthName} ${yearText}`}
                        onClick={() => finish(jalaliToIso({ year: focusDate.year, month: focusDate.month, day }))}
                      >
                        {toPersianDigits(day)}
                      </button>
                    ) : null}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <div className="dt-datepicker__footer">
        <button type="button" className="dt-btn" onClick={() => finish(jalaliToIso(today))}>
          {l.today}
        </button>
        <button type="button" className="dt-btn" onClick={() => finish(null)}>
          {l.clear}
        </button>
      </div>
    </div>
  );
}
