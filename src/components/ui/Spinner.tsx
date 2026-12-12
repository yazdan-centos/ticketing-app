import styled, { keyframes } from 'styled-components';
import { fa } from '@/i18n/fa';

const spin = keyframes`to { transform: rotate(360deg); }`;

const Ring = styled.span<{ $size: number }>`
  display: inline-block;
  flex: none;
  width: ${({ $size }) => $size}px;
  height: ${({ $size }) => $size}px;
  border-radius: 50%;
  border: 2px solid currentColor;
  border-inline-end-color: transparent;
  animation: ${spin} 0.7s linear infinite;
`;

export const Spinner = ({ size = 18, label }: { size?: number; label?: string }) => (
  <Ring $size={size} role="status" aria-label={label ?? fa.common.loading} />
);

const Block = styled.div<{ $fullPage: boolean }>`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing[3]};
  padding: ${({ theme }) => theme.spacing[10]};
  color: ${({ theme }) => theme.colors.textMuted};
  ${({ $fullPage }) => $fullPage && 'min-height: 100vh;'}
`;

/** Centered loading indicator for panels (`fullPage` for the initial session check). */
export const LoadingBlock = ({ fullPage = false, label }: { fullPage?: boolean; label?: string }) => (
  <Block $fullPage={fullPage}>
    <Spinner size={22} label={label} />
    <span>{label ?? fa.common.loading}</span>
  </Block>
);
