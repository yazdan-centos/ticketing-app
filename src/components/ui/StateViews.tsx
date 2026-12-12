import type { ReactNode } from 'react';
import styled from 'styled-components';
import { fa } from '@/i18n/fa';
import { Button } from './Button';
import { AlertCircleIcon, InboxIcon } from './icons';

const Box = styled.div<{ $danger?: boolean }>`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[2]};
  padding: ${({ theme }) => `${theme.spacing[10]} ${theme.spacing[4]}`};
  text-align: center;
  color: ${({ theme }) => theme.colors.textMuted};
  svg { color: ${({ theme, $danger }) => ($danger ? theme.colors.danger : theme.colors.borderStrong)}; }
  h3 { color: ${({ theme }) => theme.colors.textPrimary}; font-size: ${({ theme }) => theme.typography.size.lg}; margin-block-start: ${({ theme }) => theme.spacing[2]}; }
  p { max-width: 420px; font-size: ${({ theme }) => theme.typography.size.sm}; }
`;

const Actions = styled.div`margin-block-start: ${({ theme }) => theme.spacing[3]};`;

export const EmptyState = ({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) => (
  <Box>
    <InboxIcon size={44} strokeWidth={1.5} />
    <h3>{title}</h3>
    {hint && <p>{hint}</p>}
    {action && <Actions>{action}</Actions>}
  </Box>
);

export const ErrorState = ({ title = fa.table.errorTitle, hint = fa.table.errorHint, onRetry }: {
  title?: string; hint?: string; onRetry?: () => void;
}) => (
  <Box $danger role="alert">
    <AlertCircleIcon size={44} strokeWidth={1.5} />
    <h3>{title}</h3>
    <p>{hint}</p>
    {onRetry && <Actions><Button variant="secondary" onClick={onRetry}>{fa.common.retry}</Button></Actions>}
  </Box>
);
