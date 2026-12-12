import styled from 'styled-components';

/* ---------- styled table primitives (used by the permission matrix) ---------- */
export const TableScroller = styled.div`overflow-x: auto;`;

export const Table = styled.table`
  min-width: 640px;
  font-size: ${({ theme }) => theme.typography.size.sm};
`;

export const Th = styled.th<{ $align?: 'start' | 'center' | 'end'; $width?: string }>`
  padding: ${({ theme }) => `${theme.spacing[3]} ${theme.spacing[4]}`};
  text-align: ${({ $align = 'start' }) => $align};
  width: ${({ $width }) => $width ?? 'auto'};
  background: ${({ theme }) => theme.colors.bg};
  color: ${({ theme }) => theme.colors.textSecondary};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  white-space: nowrap;
  border-block-end: 1px solid ${({ theme }) => theme.colors.border};
`;

export const Tr = styled.tr<{ $clickable?: boolean }>`
  border-block-end: 1px solid ${({ theme }) => theme.colors.border};
  &:last-child { border-block-end: 0; }
  ${({ $clickable, theme }) => $clickable && `cursor: pointer; &:hover { background: ${theme.colors.brandSoft}; }`}
`;

export const Td = styled.td<{ $align?: 'start' | 'center' | 'end' }>`
  padding: ${({ theme }) => `${theme.spacing[3]} ${theme.spacing[4]}`};
  text-align: ${({ $align = 'start' }) => $align};
  vertical-align: middle;
`;

export const RowActions = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 2px;
`;
