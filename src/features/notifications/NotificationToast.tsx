import styled, { keyframes } from 'styled-components';
import { fa } from '@/i18n/fa';
import type { TicketReplyNotification } from '@/types';

const slideIn = keyframes`from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; }`;

const Viewport = styled.div`
  position: fixed;
  left: ${({ theme }) => theme.spacing[4]};
  bottom: ${({ theme }) => theme.spacing[4]};
  z-index: ${({ theme }) => theme.zIndex.toast};
  width: min(380px, calc(100vw - 2rem));
  pointer-events: none;
`;

const ToastButton = styled.button`
  pointer-events: auto;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: ${({ theme }) => theme.spacing[1]};
  padding: ${({ theme }) => `${theme.spacing[3]} ${theme.spacing[4]}`};
  border: 1px solid ${({ theme }) => theme.tones.info.border};
  border-inline-start-width: 4px;
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.textPrimary};
  box-shadow: ${({ theme }) => theme.shadow.lg};
  font: inherit;
  font-size: ${({ theme }) => theme.typography.size.sm};
  text-align: start;
  cursor: pointer;
  animation: ${slideIn} 180ms ease-out;
  &:hover { border-color: ${({ theme }) => theme.tones.info.fg}; }
  &:focus-visible { outline: none; box-shadow: ${({ theme }) => theme.shadow.focus}; }
`;

const Title = styled.span`
  font-weight: ${({ theme }) => theme.typography.weight.medium};
`;

const Meta = styled.span`
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: ${({ theme }) => theme.typography.size.xs};
`;

interface Props {
  notification: TicketReplyNotification;
  onOpen: () => void;
}

export const NotificationToast = ({ notification, onOpen }: Props) => (
  <Viewport aria-live="polite" aria-atomic="true">
    <ToastButton
      type="button"
      onClick={onOpen}
      aria-label={`${fa.notifications.newReply(notification.ticketCode)} — ${notification.ticketTitle}. ${fa.notifications.viewTicket}`}
    >
      <Title>{fa.notifications.newReply(notification.ticketCode)}</Title>
      {notification.ticketTitle && <Meta>{notification.ticketTitle}</Meta>}
      <Meta>{fa.notifications.viewTicket}</Meta>
    </ToastButton>
  </Viewport>
);
