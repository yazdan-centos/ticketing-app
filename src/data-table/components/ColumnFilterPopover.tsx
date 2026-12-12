import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { ChangeEvent, ClipboardEvent, FormEvent } from 'react';
import { useForm } from 'react-hook-form';
import { AsyncSelect } from '@/components/ui/AsyncSelect';
import { createPortal } from 'react-dom';
import type {
  ColumnFilter,
  ColumnType,
  FilterKind,
  FilterOptions,
  FilterOperator,
  RefLike,
  TextDirection,
} from '../types';
import type { DataTableLabels } from '../locale';
import { resolveLabels } from '../locale';
import {
  filterKindOf,
  getOperatorArity,
  getOperatorsForKind,
  isDateOperator,
  isFilterComplete,
  isNumberOperator,
  isStringOperator,
} from '../utils/filterOperators';
import { parseLocalizedNumber, sanitizeNumericInput, toPersianDigits } from '../utils/numberFormat';
import { formatJalali } from '../utils/jalaliDate';
import { JalaliDatePicker } from './JalaliDatePicker';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { CalendarIcon, CloseIcon } from './icons';

export interface ColumnFilterPopoverProps {
  columnKey: string;
  columnTitle: string;
  filterOptions?: FilterOptions;
  columnType: ColumnType;
  /** Current filter on this column (used to prefill the form). */
  filter: ColumnFilter | undefined;
  /** The trigger element; used for positioning, outside-click detection, and focus return. */
  anchorRef: RefLike<HTMLElement>;
  /** Positioned ancestor to portal into (keeps `--dt-*` variables in scope). Falls back to `document.body`. */
  container?: HTMLElement | null;
  onApply: (filter: ColumnFilter) => void;
  onClear: () => void;
  onClose: () => void;
  labels?: Partial<DataTableLabels>;
  dir?: TextDirection;
  id?: string;
}

interface Draft {
  operator: FilterOperator;
  text: string;
  from: string;
  to: string;
  dateFrom: string | null;
  dateTo: string | null;
}

type PickerField = 'from' | 'to';

function numberToText(value: number | null): string {
  return value === null ? '' : String(value);
}

function createDraft(kind: FilterKind, filter: ColumnFilter | undefined): Draft {
  const base: Draft = {
    operator: getOperatorsForKind(kind)[0],
    text: '',
    from: '',
    to: '',
    dateFrom: null,
    dateTo: null,
  };
  if (!filter || filter.kind !== kind) return base;
  switch (filter.kind) {
    case 'string':
      return { ...base, operator: filter.operator, text: filter.value };
    case 'number':
      return { ...base, operator: filter.operator, from: numberToText(filter.value), to: numberToText(filter.valueTo) };
    case 'date':
      return { ...base, operator: filter.operator, dateFrom: filter.value, dateTo: filter.valueTo };
  }
}

function buildFilter(key: string, kind: FilterKind, draft: Draft): ColumnFilter {
  const arity = getOperatorArity(draft.operator);
  switch (kind) {
    case 'string':
      return {
        key,
        kind: 'string',
        operator: isStringOperator(draft.operator) ? draft.operator : 'contains',
        value: arity === 0 ? '' : draft.text,
      };
    case 'number':
      return {
        key,
        kind: 'number',
        operator: isNumberOperator(draft.operator) ? draft.operator : 'equals',
        value: arity >= 1 ? parseLocalizedNumber(draft.from) : null,
        valueTo: arity === 2 ? parseLocalizedNumber(draft.to) : null,
      };
    case 'date':
      return {
        key,
        kind: 'date',
        operator: isDateOperator(draft.operator) ? draft.operator : 'equals',
        value: arity >= 1 ? draft.dateFrom : null,
        valueTo: arity === 2 ? draft.dateTo : null,
      };
  }
}

interface NumericInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}

function NumericInput({ id, label, value, onChange }: NumericInputProps) {
  const handleChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const cleaned = sanitizeNumericInput(event.target.value);
    if (cleaned !== null) onChange(cleaned);
  };
  const handlePaste = (event: ClipboardEvent<HTMLInputElement>): void => {
    if (sanitizeNumericInput(event.clipboardData.getData('text')) === null) event.preventDefault();
  };
  return (
    <div className="dt-popover__field">
      <label className="dt-popover__label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        className="dt-input"
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={toPersianDigits(value).replace('.', '٫')}
        onChange={handleChange}
        onPaste={handlePaste}
      />
    </div>
  );
}

export function ColumnFilterPopover({
  columnKey,
  columnTitle,
  filterOptions,
  columnType,
  filter,
  anchorRef,
  container,
  onApply,
  onClear,
  onClose,
  labels,
  dir = 'rtl',
  id,
}: ColumnFilterPopoverProps) {
  const l = resolveLabels(labels);
  const uid = useId();
  const kind = filterKindOf(columnType);
  const operators = getOperatorsForKind(kind);

  const [draft, setDraft] = useState<Draft>(() => createDraft(kind, filter));
  const [openField, setOpenField] = useState<PickerField | null>(null);

  const popoverRef = useRef<HTMLDivElement>(null);
  const fromButtonRef = useRef<HTMLButtonElement>(null);
  const toButtonRef = useRef<HTMLButtonElement>(null);
  const restoreFieldRef = useRef<PickerField | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const arity = getOperatorArity(draft.operator);
  const optionForm = useForm<{ value: string | number | null }>({
    defaultValues: { value: filter?.kind === 'string' ? filter.value : null },
  });
  const selected = optionForm.watch('value');
  const candidate: ColumnFilter = filterOptions
    ? { key: columnKey, kind: 'string', operator: 'equals', value: String(selected ?? '') }
    : buildFilter(columnKey, kind, draft);
  const canApply = isFilterComplete(candidate);

  const closePicker = (field: PickerField): void => {
    restoreFieldRef.current = field;
    setOpenField(null);
  };

  useFocusTrap(popoverRef, {
    active: true,
    returnFocusTo: anchorRef,
    onEscape: () => {
      if (openField !== null) closePicker(openField);
      else onClose();
    },
  });

  // Return focus to the date field button after the inline picker closes.
  useEffect(() => {
    if (openField === null && restoreFieldRef.current !== null) {
      const target = restoreFieldRef.current === 'from' ? fromButtonRef.current : toButtonRef.current;
      target?.focus();
      restoreFieldRef.current = null;
    }
  }, [openField]);

  // Positioning (direct style writes so the first paint is already placed).
  useLayoutEffect(() => {
    const place = (): void => {
      const element = popoverRef.current;
      const anchor = anchorRef.current;
      if (!element || !anchor) return;
      const anchorRect = anchor.getBoundingClientRect();
      const origin = container
        ? container.getBoundingClientRect()
        : { top: 0, left: 0, width: window.innerWidth };
      element.style.position = container ? 'absolute' : 'fixed';
      const width = element.offsetWidth;
      const rawLeft = (dir === 'rtl' ? anchorRect.right - width : anchorRect.left) - origin.left;
      const left = Math.max(0, Math.min(rawLeft, origin.width - width));
      element.style.left = `${left}px`;
      element.style.top = `${anchorRect.bottom - origin.top + 4}px`;
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [anchorRef, container, dir]);

  // Outside click closes.
  useEffect(() => {
    const handlePointerDown = (event: PointerEvent): void => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (popoverRef.current?.contains(target) || anchorRef.current?.contains(target)) return;
      onCloseRef.current();
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [anchorRef]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (!canApply) return;
    onApply(candidate);
    onClose();
  };

  const handleClear = (): void => {
    onClear();
    onClose();
  };

  const renderDateField = (field: PickerField, label: string) => {
    const iso = field === 'from' ? draft.dateFrom : draft.dateTo;
    const buttonRef = field === 'from' ? fromButtonRef : toButtonRef;
    return (
      <div className="dt-popover__field" key={field}>
        <span className="dt-popover__label" id={`${uid}-${field}-label`}>
          {label}
        </span>
        <button
          type="button"
          ref={buttonRef}
          className="dt-field-button"
          aria-labelledby={`${uid}-${field}-label ${uid}-${field}-value`}
          aria-expanded={openField === field}
          onClick={() => setOpenField((current) => (current === field ? null : field))}
        >
          <CalendarIcon />
          <span id={`${uid}-${field}-value`}>{iso ? formatJalali(iso) : l.selectDate}</span>
        </button>
      </div>
    );
  };

  const titleId = `${uid}-title`;
  const operatorId = `${uid}-operator`;
  const target = container ?? document.body;

  const popover = (
    <div
      ref={popoverRef}
      id={id}
      className="dt-popover"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      dir={dir}
      tabIndex={-1}
    >
      <div className="dt-popover__header">
        <h2 className="dt-popover__title" id={titleId}>
          {l.filterColumn(columnTitle)}
        </h2>
        <button type="button" className="dt-btn dt-btn--icon" aria-label={l.close} title={l.close} onClick={onClose}>
          <CloseIcon />
        </button>
      </div>

      <form className="dt-popover__body" onSubmit={handleSubmit}>
        {filterOptions ? (
          <AsyncSelect control={optionForm.control} name="value" label={columnTitle} source={filterOptions} menuPosition="fixed" />
        ) : (
          <div className="dt-popover__field">
            <label className="dt-popover__label" htmlFor={operatorId}>
              {l.operator}
            </label>
            <select
              id={operatorId}
              className="dt-select"
              value={draft.operator}
              onChange={(event) => {
                const next = operators.find((operator) => operator === event.target.value);
                if (next !== undefined) {
                  setOpenField(null);
                  setDraft((current) => ({ ...current, operator: next }));
                }
              }}
            >
              {operators.map((operator) => (
                <option key={operator} value={operator}>
                  {l.operators[operator]}
                </option>
              ))}
            </select>
          </div>
        )}

        {!filterOptions && kind === 'string' && arity === 1 ? (
          <div className="dt-popover__field">
            <label className="dt-popover__label" htmlFor={`${uid}-text`}>
              {l.value}
            </label>
            <input
              id={`${uid}-text`}
              className="dt-input"
              type="text"
              autoComplete="off"
              value={draft.text}
              onChange={(event) => setDraft((current) => ({ ...current, text: event.target.value }))}
            />
          </div>
        ) : null}

        {kind === 'number' && arity === 1 ? (
          <NumericInput
            id={`${uid}-from`}
            label={l.value}
            value={draft.from}
            onChange={(value) => setDraft((current) => ({ ...current, from: value }))}
          />
        ) : null}

        {kind === 'number' && arity === 2 ? (
          <>
            <NumericInput
              id={`${uid}-from`}
              label={l.min}
              value={draft.from}
              onChange={(value) => setDraft((current) => ({ ...current, from: value }))}
            />
            <NumericInput
              id={`${uid}-to`}
              label={l.max}
              value={draft.to}
              onChange={(value) => setDraft((current) => ({ ...current, to: value }))}
            />
          </>
        ) : null}

        {kind === 'date' && arity === 1 ? renderDateField('from', l.date) : null}
        {kind === 'date' && arity === 2 ? (
          <>
            {renderDateField('from', l.dateFrom)}
            {renderDateField('to', l.dateTo)}
          </>
        ) : null}

        {kind === 'date' && openField !== null ? (
          <JalaliDatePicker
            key={`calendar-${openField}`}
            value={openField === 'from' ? draft.dateFrom : draft.dateTo}
            autoFocus
            dir={dir}
            labels={labels}
            onChange={(iso) =>
              setDraft((current) => (openField === 'from' ? { ...current, dateFrom: iso } : { ...current, dateTo: iso }))
            }
            onClose={() => closePicker(openField)}
          />
        ) : null}

        <div className="dt-popover__footer">
          <button type="submit" className="dt-btn dt-btn--primary" disabled={!canApply}>
            {l.apply}
          </button>
          <button type="button" className="dt-btn" onClick={handleClear}>
            {l.removeFilter}
          </button>
        </div>
      </form>
    </div>
  );

  return createPortal(popover, target);
}
