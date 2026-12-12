import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import styled, { keyframes } from 'styled-components';
import { fa } from '@/i18n/fa';
import { IconButton } from './Button';
import { CloseIcon } from './icons';

export type ModalSize = 'sm' | 'md' | 'lg';

const WIDTH: Record<ModalSize, string> = { sm: '440px', md: '620px', lg: '860px' };
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/* Module-level coordination so nested modals (e.g. confirm over a form) behave: top-most handles ESC, scroll unlocks last. */
const stack: number[] = [];
let lockCount = 0;
let sequence = 0;

const lockScroll = () => { lockCount += 1; document.body.classList.add('scroll-locked'); };
const unlockScroll = () => { lockCount = Math.max(lockCount - 1, 0); if (lockCount === 0) document.body.classList.remove('scroll-locked'); };

const focusables = (root: HTMLElement | null): HTMLElement[] =>
  root ? Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null) : [];

const fade = keyframes`from { opacity: 0; } to { opacity: 1; }`;
const pop = keyframes`from { opacity: 0; transform: translateY(12px) scale(0.98); } to { opacity: 1; transform: none; }`;

const Backdrop = styled.div`
  position: fixed;
  inset: 0;
  z-index: ${({ theme }) => theme.zIndex.modal};
  display: flex;
  align-items: center;
  justify-content: center;
  padding: ${({ theme }) => theme.spacing[4]};
  background: ${({ theme }) => theme.colors.overlay};
  animation: ${fade} 140ms ease-out;
  ${({ theme }) => theme.media.down.sm} { align-items: flex-end; padding: 0; }
`;

const Dialog = styled.div<{ $size: ModalSize }>`
  display: flex;
  flex-direction: column;
  width: min(${({ $size }) => WIDTH[$size]}, 100%);
  max-height: min(90vh, 100%);
  background: ${({ theme }) => theme.colors.surface};
  border-radius: ${({ theme }) => theme.radius.xl};
  box-shadow: ${({ theme }) => theme.shadow.lg};
  animation: ${pop} 180ms ease-out;
  &:focus { outline: none; }
  ${({ theme }) => theme.media.down.sm} {
    max-height: 94vh;
    border-end-start-radius: 0;
    border-end-end-radius: 0;
  }
`;

const Header = styled.header`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing[4]};
  padding: ${({ theme }) => `${theme.spacing[5]} ${theme.spacing[6]}`};
  border-block-end: 1px solid ${({ theme }) => theme.colors.border};
  h2 { font-size: ${({ theme }) => theme.typography.size.xl}; }
  p { margin-block-start: ${({ theme }) => theme.spacing[1]}; color: ${({ theme }) => theme.colors.textMuted}; font-size: ${({ theme }) => theme.typography.size.sm}; }
`;

const Body = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: ${({ theme }) => theme.spacing[6]};
`;

const Footer = styled.footer`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: ${({ theme }) => theme.spacing[3]};
  padding: ${({ theme }) => `${theme.spacing[4]} ${theme.spacing[6]}`};
  border-block-start: 1px solid ${({ theme }) => theme.colors.border};
  background: ${({ theme }) => theme.colors.bg};
  border-end-start-radius: ${({ theme }) => theme.radius.xl};
  border-end-end-radius: ${({ theme }) => theme.radius.xl};
`;

export interface ModalProps {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  size?: ModalSize;
  /** While busy (e.g. submitting) ESC / backdrop / ✕ do nothing. */
  busy?: boolean;
  closeOnBackdrop?: boolean;
}

export const Modal = ({
  open, title, description, onClose, children, footer, size = 'md', busy = false, closeOnBackdrop = true,
}: ModalProps) => {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const pressedOnBackdrop = useRef(false);
  const onCloseRef = useRef(onClose);
  const busyRef = useRef(busy);
  onCloseRef.current = onClose;
  busyRef.current = busy;

  useEffect(() => {
    if (!open) return undefined;
    sequence += 1;
    const id = sequence;
    stack.push(id);
    lockScroll();
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const onKeyDown = (event: KeyboardEvent) => {
      if (stack[stack.length - 1] !== id) return;
      if (event.key === 'Escape') {
        event.stopPropagation();
        if (!busyRef.current) onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = focusables(dialogRef.current);
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) { event.preventDefault(); return; }
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKeyDown);

    const frame = window.requestAnimationFrame(() => {
      (focusables(bodyRef.current)[0] ?? focusables(dialogRef.current)[0] ?? dialogRef.current)?.focus();
    });

    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener('keydown', onKeyDown);
      stack.splice(stack.indexOf(id), 1);
      unlockScroll();
      previouslyFocused?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <Backdrop
      onMouseDown={(event) => { pressedOnBackdrop.current = event.target === event.currentTarget; }}
      onClick={(event) => {
        // Only a full press+release on the backdrop closes (avoids closing after a text-selection drag).
        if (pressedOnBackdrop.current && event.target === event.currentTarget && closeOnBackdrop && !busy) onClose();
        pressedOnBackdrop.current = false;
      }}
    >
      <Dialog ref={dialogRef} $size={size} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>
        <Header>
          <div>
            <h2 id={titleId}>{title}</h2>
            {description && <p>{description}</p>}
          </div>
          <IconButton label={fa.common.close} onClick={onClose} disabled={busy}><CloseIcon /></IconButton>
        </Header>
        <Body ref={bodyRef}>{children}</Body>
        {footer && <Footer>{footer}</Footer>}
      </Dialog>
    </Backdrop>,
    document.body,
  );
};
