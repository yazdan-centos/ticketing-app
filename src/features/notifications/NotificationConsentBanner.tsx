import styled from 'styled-components';
import { useAuth } from '@/auth';
import { Button } from '@/components/ui/Button';
import { fa } from '@/i18n/fa';
import { useNotificationConsent } from './NotificationConsentContext';

const Banner = styled.section`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing[3]};
  margin-block-end: ${({ theme }) => theme.spacing[4]};
  padding: ${({ theme }) => `${theme.spacing[3]} ${theme.spacing[4]}`};
  border: 1px solid ${({ theme }) => theme.tones.info.border};
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme }) => theme.tones.info.bg};
  color: ${({ theme }) => theme.tones.info.fg};
  font-size: ${({ theme }) => theme.typography.size.sm};
`;

const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.spacing[2]};
`;

export const NotificationConsentBanner = () => {
  const { user, status } = useAuth();
  const { consent, grantNotificationConsent, denyNotificationConsent } = useNotificationConsent();
  if (status !== 'authenticated' || user?.role !== 'CUSTOMER' || consent !== null) return null;
  return (
    <Banner role="region" aria-label={fa.notifications.consentRegion}>
      <p>{fa.notifications.consentPrompt}</p>
      <Actions>
        <Button size="sm" onClick={grantNotificationConsent}>{fa.notifications.consentEnable}</Button>
        <Button size="sm" variant="secondary" onClick={denyNotificationConsent}>{fa.notifications.consentDecline}</Button>
      </Actions>
    </Banner>
  );
};
