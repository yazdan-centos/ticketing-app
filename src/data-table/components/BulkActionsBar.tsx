import { useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import type { DataTableLabels } from '../locale';
import { resolveLabels } from '../locale';
import { toPersianDigits } from '../utils/numberFormat';
import { EXPORT_FORMATS } from '../utils/exportUtils';
import type { ExportFormat } from '../utils/exportUtils';
import type { BulkBusyState } from '../hooks/useBulkActions';

export interface BulkActionsBarProps {
  selectedCount: number;
  busy?: BulkBusyState;
  /** Called after the user confirms. Omit to hide the delete button. */
  onDelete?: () => void;
  /** Omit to hide the export menu. */
  onExport?: (format: ExportFormat) => void;
  onClearSelection?: () => void;
  exportFormats?: ReadonlyArray<ExportFormat>;
  /** Selected rows the user cannot currently see (filtered out); the confirm dialog warns about them. */
  hiddenCount?: number;
  labels?: Partial<DataTableLabels>;
}

export function BulkActionsBar({
  selectedCount,
  busy = null,
  onDelete,
  onExport,
  onClearSelection,
  exportFormats = EXPORT_FORMATS,
  hiddenCount = 0,
  labels,
}: BulkActionsBarProps) {
  const l = resolveLabels(labels);
  const empty = selectedCount === 0;
  const blocked = empty || busy !== null;

  // ---- delete confirmation (native <dialog>: modal, focus trap, Esc and focus return built in) ----
  const dialogRef = useRef<HTMLDialogElement>(null);
  const deleteButtonRef = useRef<HTMLButtonElement>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const titleId = useId();
  const messageId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (confirmOpen && !dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    } else if (!confirmOpen && dialog.open) {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
      deleteButtonRef.current?.focus();
    }
  }, [confirmOpen]);

  // ---- export menu (WAI-ARIA menu button) ----
  const menuId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [pendingFocus, setPendingFocus] = useState<'first' | 'last' | null>(null);

  useEffect(() => {
    if (!menuOpen || pendingFocus === null) return;
    const items = itemRefs.current.filter((item): item is HTMLButtonElement => item !== null);
    (pendingFocus === 'first' ? items[0] : items[items.length - 1])?.focus();
    setPendingFocus(null);
  }, [menuOpen, pendingFocus]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const close = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [menuOpen]);

  // The selection can be cleared (e.g. after an export) while the menu is open.
  useEffect(() => {
    if (blocked) setMenuOpen(false);
  }, [blocked]);

  const closeMenu = (returnFocus: boolean) => {
    setMenuOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  };

  const onTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (blocked) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setMenuOpen(true);
      setPendingFocus(event.key === 'ArrowDown' ? 'first' : 'last');
    }
  };

  const onMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const items = itemRefs.current.filter((item): item is HTMLButtonElement => item !== null);
    const current = items.indexOf(document.activeElement as HTMLButtonElement);
    const focusAt = (index: number) => {
      event.preventDefault();
      items[(index + items.length) % items.length]?.focus();
    };
    switch (event.key) {
      case 'ArrowDown':
        focusAt(current + 1);
        break;
      case 'ArrowUp':
        focusAt(current - 1);
        break;
      case 'Home':
        focusAt(0);
        break;
      case 'End':
        focusAt(items.length - 1);
        break;
      case 'Escape':
        event.preventDefault();
        closeMenu(true);
        break;
      case 'Tab':
        setMenuOpen(false); // let the browser move focus on
        break;
    }
  };

  return (
    <div className="dt-bulk" role="toolbar" aria-label={l.bulkActionsLabel}>
      <span className="dt-bulk__count" data-empty={empty}>
        {l.selectedCount(toPersianDigits(selectedCount))}
      </span>

      {onDelete ? (
        <button
          ref={deleteButtonRef}
          type="button"
          className="dt-btn dt-btn--danger"
          aria-disabled={blocked}
          aria-haspopup="dialog"
          onClick={() => {
            if (!blocked) setConfirmOpen(true);
          }}
        >
          {l.deleteSelected}
        </button>
      ) : null}

      {onExport ? (
        <div className="dt-bulk__menu" ref={wrapperRef}>
          <button
            ref={triggerRef}
            type="button"
            className="dt-btn"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-controls={menuOpen ? menuId : undefined}
            aria-disabled={blocked}
            onKeyDown={onTriggerKeyDown}
            onClick={() => {
              if (blocked) return;
              setMenuOpen((open) => !open);
              setPendingFocus('first');
            }}
          >
            {l.exportSelected}
            <span aria-hidden="true">▾</span>
          </button>
          {menuOpen ? (
            <div id={menuId} role="menu" aria-label={l.exportSelected} className="dt-bulk__list" onKeyDown={onMenuKeyDown}>
              {exportFormats.map((format, index) => (
                <button
                  key={format}
                  ref={(node) => {
                    itemRefs.current[index] = node;
                  }}
                  type="button"
                  role="menuitem"
                  tabIndex={-1}
                  className="dt-bulk__item"
                  onClick={() => {
                    closeMenu(true);
                    onExport(format);
                  }}
                >
                  {l.exportFormatLabels[format]}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {onClearSelection ? (
        <button type="button" className="dt-btn" aria-disabled={blocked} onClick={() => !blocked && onClearSelection()}>
          {l.clearSelection}
        </button>
      ) : null}

      {/* Announces that an operation started; the result is announced by the app's toast. */}
      <span className="dt-sr-only" role="status">
        {busy ? l.working : ''}
      </span>

      <dialog
        ref={dialogRef}
        className="dt-dialog"
        role="alertdialog"
        aria-labelledby={titleId}
        aria-describedby={messageId}
        onCancel={(event) => {
          event.preventDefault(); // state owns open/closed
          setConfirmOpen(false);
        }}
      >
        <h2 id={titleId} className="dt-dialog__title">
          {l.confirmDeleteTitle}
        </h2>
        <p id={messageId} className="dt-dialog__message">
          {l.confirmDeleteMessage(toPersianDigits(selectedCount))}
          {hiddenCount > 0 ? ` ${l.confirmDeleteHidden(toPersianDigits(hiddenCount))}` : ''}
        </p>
        <div className="dt-dialog__actions">
          {/* Cancel first in DOM order: it receives initial focus, the safe default for a destructive action. */}
          <button type="button" className="dt-btn" onClick={() => setConfirmOpen(false)}>
            {l.cancel}
          </button>
          <button
            type="button"
            className="dt-btn dt-btn--danger"
            onClick={() => {
              setConfirmOpen(false);
              onDelete?.();
            }}
          >
            {l.confirmDelete}
          </button>
        </div>
      </dialog>
    </div>
  );
}
