import type { ReactNode } from 'react';
import styled from 'styled-components';
import type { Tone } from '@/theme';
import { AlertCircleIcon, CheckCircleIcon, InfoIcon } from './icons';

const Box = styled.div<{ $tone: Tone }>`
  display: flex;
  align-items: flex-start;
  gap: ${({ theme }) => theme.spacing[3]};
  padding: ${({ theme }) => `${theme.spacing[3]} ${theme.spacing[4]}`};
  border: 1px solid ${({ theme, $tone }) => theme.tones[$tone].border};
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme, $tone }) => theme.tones[$tone].bg};
  color: ${({ theme, $tone }) => theme.tones[$tone].fg};
  font-size: ${({ theme }) => theme.typography.size.sm};
  svg { flex: none; margin-block-start: 3px; }
`;

const icons = { danger: AlertCircleIcon, success: CheckCircleIcon, info: InfoIcon } as const;

export const Alert = ({ tone = 'info', children }: { tone?: 'danger' | 'success' | 'info'; children: ReactNode }) => {
  const Icon = icons[tone];
  return (
    <Box $tone={tone} role={tone === 'danger' ? 'alert' : 'status'}>
      <Icon size={16} />
      <div>{children}</div>
    </Box>
  );
};
