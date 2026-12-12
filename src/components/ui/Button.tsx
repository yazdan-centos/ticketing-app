import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import styled, { css, type DefaultTheme } from 'styled-components';
import { Spinner } from './Spinner';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md';

const variantStyles = (theme: DefaultTheme, variant: ButtonVariant) => {
  const { colors, tones } = theme;
  switch (variant) {
    case 'primary':
      return css`
        background: ${colors.brand}; color: ${colors.textOnBrand}; border-color: ${colors.brand};
        &:hover:not(:disabled) { background: ${colors.brandHover}; border-color: ${colors.brandHover}; }
        &:active:not(:disabled) { background: ${colors.brandActive}; border-color: ${colors.brandActive}; }
      `;
    case 'danger':
      return css`
        background: ${colors.danger}; color: ${colors.textOnBrand}; border-color: ${colors.danger};
        &:hover:not(:disabled) { background: ${tones.danger.bg}; color: ${tones.danger.fg}; border-color: ${tones.danger.fg}; }
      `;
    case 'secondary':
      return css`
        background: ${colors.surface}; color: ${colors.textPrimary}; border-color: ${colors.borderStrong};
        &:hover:not(:disabled) { background: ${colors.surfaceAlt}; }
      `;
    case 'ghost':
      return css`
        background: transparent; color: ${colors.textSecondary}; border-color: transparent;
        &:hover:not(:disabled) { background: ${colors.surfaceAlt}; color: ${colors.textPrimary}; }
      `;
  }
};

const StyledButton = styled.button<{ $variant: ButtonVariant; $size: ButtonSize; $fullWidth: boolean }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing[2]};
  min-height: ${({ $size }) => ($size === 'sm' ? '34px' : '42px')};
  padding-inline: ${({ theme, $size }) => ($size === 'sm' ? theme.spacing[3] : theme.spacing[5])};
  border: 1px solid transparent;
  border-radius: ${({ theme }) => theme.radius.md};
  font-size: ${({ theme, $size }) => ($size === 'sm' ? theme.typography.size.sm : theme.typography.size.md)};
  font-weight: ${({ theme }) => theme.typography.weight.medium};
  white-space: nowrap;
  width: ${({ $fullWidth }) => ($fullWidth ? '100%' : 'auto')};
  transition: background ${({ theme }) => theme.transition.fast}, border-color ${({ theme }) => theme.transition.fast};
  ${({ theme, $variant }) => variantStyles(theme, $variant)}
  &:disabled { opacity: 0.55; }
`;

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  icon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', loading = false, fullWidth = false, icon, children, disabled, type = 'button', ...rest }, ref) => (
    <StyledButton
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      $variant={variant}
      $size={size}
      $fullWidth={fullWidth}
      {...rest}
    >
      {loading ? <Spinner size={16} /> : icon}
      {children}
    </StyledButton>
  ),
);
Button.displayName = 'Button';

const StyledIconButton = styled.button<{ $tone: 'neutral' | 'danger' }>`
  display: inline-grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border: 0;
  border-radius: ${({ theme }) => theme.radius.md};
  background: transparent;
  color: ${({ theme, $tone }) => ($tone === 'danger' ? theme.colors.danger : theme.colors.textSecondary)};
  transition: background ${({ theme }) => theme.transition.fast};
  &:hover:not(:disabled) {
    background: ${({ theme, $tone }) => ($tone === 'danger' ? theme.tones.danger.bg : theme.colors.surfaceAlt)};
  }
  &:disabled { opacity: 0.5; }
`;

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Required: icon-only buttons need an accessible name. */
  label: string;
  tone?: 'neutral' | 'danger';
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ label, tone = 'neutral', type = 'button', children, ...rest }, ref) => (
    <StyledIconButton ref={ref} type={type} aria-label={label} title={label} $tone={tone} {...rest}>
      {children}
    </StyledIconButton>
  ),
);
IconButton.displayName = 'IconButton';
