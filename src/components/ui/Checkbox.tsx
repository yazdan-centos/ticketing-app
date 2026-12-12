import { forwardRef, type InputHTMLAttributes } from 'react';
import styled from 'styled-components';

const Label = styled.label`
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[2]};
  cursor: pointer;
  user-select: none;
  font-size: ${({ theme }) => theme.typography.size.md};
  &:has(input:disabled) { cursor: not-allowed; opacity: 0.6; }
`;

const Box = styled.input`
  width: 18px;
  height: 18px;
  margin: 0;
  accent-color: ${({ theme }) => theme.colors.brand};
  cursor: inherit;
`;

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
  /** Accessible name when no visible label is shown (e.g. in a permission matrix cell). */
  ariaLabel?: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(({ label, ariaLabel, ...rest }, ref) => (
  <Label>
    <Box ref={ref} type="checkbox" aria-label={label ? undefined : ariaLabel} {...rest} />
    {label && <span>{label}</span>}
  </Label>
));
Checkbox.displayName = 'Checkbox';
