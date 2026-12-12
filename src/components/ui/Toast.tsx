import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import styled, { keyframes } from 'styled-components';
import { fa } from '@/i18n/fa';
import { CloseIcon } from './icons';
import { ToastContext, type ToastApi } from './ToastContext';

type ToastTone = 'success' | 'danger' | 'info';
interface ToastItem { id: number; tone: ToastTone; message: string }

const slideIn = keyframes`from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; }`;

const Viewport = styled.div`
  position: fixed;
  inset-inline-end: ${({ theme }) => theme.spacing[4]};
  inset-block-end: ${({ theme }) => theme.spacing[4]};
  z-index: ${({ theme }) => theme.zIndex.toast};
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing[2]};
  width: min(380px, calc(100vw - 2rem));
  pointer-events: none;
`;

const Item = styled.div<{ $tone: ToastTone }>`
  pointer-events: auto;
  display: flex;
  align-items: flex-start;
  gap: ${({ theme }) => theme.spacing[3]};
  padding: ${({ theme }) => `${theme.spacing[3]} ${theme.spacing[4]}`};
  border: 1px solid ${({ theme, $tone }) => theme.tones[$tone].border};
  border-inline-start-width: 4px;
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.textPrimary};
  box-shadow: ${({ theme }) => theme.shadow.lg};
  font-size: ${({ theme }) => theme.typography.size.sm};
  animation: ${slideIn} 180ms ease-out;
  p { flex: 1; }
`;

const Dismiss = styled.button`
  display: grid;
  place-items: center;
  border: 0;
  background: transparent;
  color: ${({ theme }) => theme.colors.textMuted};
  padding: 2px;
  border-radius: ${({ theme }) => theme.radius.sm};
  &:hover { color: ${({ theme }) => theme.colors.textPrimary}; }
`;

const DURATION: Record<ToastTone, number> = { success: 4000, info: 4000, danger: 7000 };

export const ToastProvider = ({ children }: { children: ReactNode }) => {
  const [items, setItems] = useState<ToastItem[]>([]);
  const timers = useRef(new Map<number, number>());
  const sequence = useRef(0);

  const dismiss = useCallback((id: number) => {
    const timer = timers.current.get(id);
    if (timer !== undefined) window.clearTimeout(timer);
    timers.current.delete(id);
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const push = useCallback((tone: ToastTone, message: string) => {
    sequence.current += 1;
    const id = sequence.current;
    setItems((current) => [...current.slice(-3), { id, tone, message }]);
    timers.current.set(id, window.setTimeout(() => dismiss(id), DURATION[tone]));
  }, [dismiss]);

  useEffect(() => {
    const active = timers.current;
    return () => active.forEach((timer) => window.clearTimeout(timer));
  }, []);

  const api = useMemo<ToastApi>(
    () => ({
      success: (message) => push('success', message),
      error: (message) => push('danger', message),
      info: (message) => push('info', message),
    }),
    [push],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <Viewport aria-live="polite" aria-atomic="false">
        {items.map((item) => (
          <Item key={item.id} $tone={item.tone} role={item.tone === 'danger' ? 'alert' : 'status'}>
            <p>{item.message}</p>
            <Dismiss type="button" aria-label={fa.toast.dismiss} onClick={() => dismiss(item.id)}>
              <CloseIcon size={14} />
            </Dismiss>
          </Item>
        ))}
      </Viewport>
    </ToastContext.Provider>
  );
};
