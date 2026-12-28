import styled, { keyframes } from 'styled-components';
import { CloseIcon } from '@/components/ui/icons';
import { fa } from '@/i18n/fa';
import type { NotificationAudience, TicketReplyNotification } from '@/types';
import { NOTIFICATION_TONE_BY_AUDIENCE } from './notificationConstants';

const slideIn = keyframes`from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; }`;

const Viewport = styled.div`
  position: fixed;
  left: ${({ theme }) => theme.spacing[4]};
  bottom: ${({ theme }) => theme.spacing[4]};
  z-index: ${({ theme }) => theme.zIndex.toast};
  width: min(380px, calc(100vw - 2rem));
  pointer-events: none;
`;

const Card = styled.div<{ $tone: 'purple' | 'blue' | 'orange' }>`
  pointer-events: auto;
  display: flex;
  align-items: flex-start;
  gap: ${({ theme }) => theme.spacing[2]};
  width: 100%;
  padding: ${({ theme }) => `${theme.spacing[3]} ${theme.spacing[4]}`};
  border: 1px solid ${({ theme, $tone }) => theme.tones[$tone].border};
  border-inline-start: 4px solid ${({ theme, $tone }) => theme.tones[$tone].fg};
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme, $tone }) => theme.tones[$tone].bg};
  color: ${({ theme, $tone }) => theme.tones[$tone].fg};
  box-shadow: ${({ theme }) => theme.shadow.lg};
  font-size: ${({ theme }) => theme.typography.size.sm};
  animation: ${slideIn} 180ms ease-out;
`;

const OpenButton = styled.button`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: ${({ theme }) => theme.spacing[1]};
  padding: 0;
  border: 0;
  border-radius: ${({ theme }) => theme.radius.sm};
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: start;
  cursor: pointer;
  &:focus-visible { outline: none; box-shadow: ${({ theme }) => theme.shadow.focus}; }
`;

const CloseButton = styled.button`
  flex: none;
  display: grid;
  place-items: center;
  padding: 2px;
  border: 0;
  border-radius: ${({ theme }) => theme.radius.sm};
  background: transparent;
  color: inherit;
  cursor: pointer;
  opacity: 0.8;
  &:hover { opacity: 1; }
  &:focus-visible { outline: none; box-shadow: ${({ theme }) => theme.shadow.focus}; }
`;

const Title = styled.span`
  font-weight: ${({ theme }) => theme.typography.weight.medium};
`;

const Meta = styled.span`
  opacity: 0.8;
  font-size: ${({ theme }) => theme.typography.size.xs};
`;

interface Props {
  notification: TicketReplyNotification;
  audience: NotificationAudience;
  onOpen: () => void;
  onClose: () => void;
}

export const NotificationToast = ({ notification, audience, onOpen, onClose }: Props) => {
  const title = audience === 'CUSTOMER'
    ? fa.notifications.newReply(notification.ticketCode)
    : fa.notifications.customerReply(notification.ticketCode);
  return (
    <Viewport aria-live="polite" aria-atomic="true">
      <Card $tone={NOTIFICATION_TONE_BY_AUDIENCE[audience]} role="status">
        <OpenButton
          type="button"
          onClick={onOpen}
          aria-label={`${title} — ${notification.ticketTitle}. ${fa.notifications.viewTicket}`}
        >
          <Title>{title}</Title>
          {notification.ticketTitle && <Meta>{notification.ticketTitle}</Meta>}
          <Meta>{fa.notifications.viewTicket}</Meta>
        </OpenButton>
        <CloseButton type="button" onClick={onClose} aria-label={fa.notifications.dismiss}>
          <CloseIcon size={14} />
        </CloseButton>
      </Card>
    </Viewport>
  );
};
