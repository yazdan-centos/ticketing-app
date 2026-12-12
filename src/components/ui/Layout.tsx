import type { ReactNode } from 'react';
import styled from 'styled-components';
import type { AppTheme } from '@/theme';

export const Card = styled.section<{ $padded?: boolean }>`
  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radius.lg};
  box-shadow: ${({ theme }) => theme.shadow.sm};
  padding: ${({ theme, $padded = true }) => ($padded ? theme.spacing[5] : 0)};
  min-width: 0;
`;

/** Wrapping row of filter controls above a table. */
export const FilterBar = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: ${({ theme }) => theme.spacing[3]};
  align-items: end;
`;

export const Stack = styled.div<{ $gap?: keyof AppTheme['spacing'] }>`
  display: flex;
  flex-direction: column;
  gap: ${({ theme, $gap = 4 }) => theme.spacing[$gap]};
`;

/** Two-column responsive grid for form fields inside modals. */
export const FormGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr;
  gap: ${({ theme }) => theme.spacing[4]};
  ${({ theme }) => theme.media.up.md} { grid-template-columns: 1fr 1fr; }
  .span-2 { grid-column: 1 / -1; }
`;

const HeaderRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing[3]};
  margin-block-end: ${({ theme }) => theme.spacing[5]};
  h1 { font-size: ${({ theme }) => theme.typography.size['2xl']}; }
  p { color: ${({ theme }) => theme.colors.textMuted}; font-size: ${({ theme }) => theme.typography.size.sm}; margin-block-start: ${({ theme }) => theme.spacing[1]}; }
`;

const HeaderActions = styled.div`display: flex; flex-wrap: wrap; gap: ${({ theme }) => theme.spacing[2]};`;

export const PageHeader = ({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) => (
  <HeaderRow>
    <div>
      <h1>{title}</h1>
      {subtitle && <p>{subtitle}</p>}
    </div>
    {actions && <HeaderActions>{actions}</HeaderActions>}
  </HeaderRow>
);
