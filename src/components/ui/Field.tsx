import { useId, type ReactNode } from 'react';
import styled, { css } from 'styled-components';
import { fa } from '@/i18n/fa';

/** Shared look of text-like controls (input / select / textarea). */
export const controlStyles = css<{ $invalid?: boolean }>`
  width: 100%;
  min-height: 44px;
  padding-inline: ${({ theme }) => theme.spacing[3]};
  padding-block: ${({ theme }) => theme.spacing[2]};
  border: 1px solid ${({ theme, $invalid }) => ($invalid ? theme.colors.danger : theme.colors.border)};
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.textPrimary};
  transition:
    border-color ${({ theme }) => theme.transition.fast},
    box-shadow ${({ theme }) => theme.transition.fast},
    background ${({ theme }) => theme.transition.fast};

  &::placeholder { color: ${({ theme }) => theme.colors.textMuted}; }
  &:hover:not(:disabled) {
    border-color: ${({ theme, $invalid }) => ($invalid ? theme.colors.danger : theme.colors.borderStrong)};
  }
  &:focus {
    outline: none;
    border-color: ${({ theme, $invalid }) => ($invalid ? theme.colors.danger : theme.colors.brand)};
    box-shadow: ${({ theme, $invalid }) => ($invalid ? `0 0 0 3px ${theme.tones.danger.border}` : theme.shadow.focus)};
  }
  &:disabled {
    background: ${({ theme }) => theme.colors.surfaceAlt};
    color: ${({ theme }) => theme.colors.textMuted};
    cursor: not-allowed;
  }
`;

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing[2]};
  min-width: 0;
`;

const Label = styled.label`
  font-size: ${({ theme }) => theme.typography.size.sm};
  font-weight: ${({ theme }) => theme.typography.weight.medium};
  color: ${({ theme }) => theme.colors.textSecondary};
  line-height: 1.5;
`;

const Mark = styled.span`
  color: ${({ theme }) => theme.colors.danger};
  margin-inline-start: ${({ theme }) => theme.spacing[1]};
`;

const Hint = styled.p`
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) => theme.colors.textMuted};
  line-height: 1.6;
`;

const ErrorText = styled.p`
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) => theme.colors.danger};
  line-height: 1.6;
`;

export interface FieldChromeProps {
  label?: string;
  error?: string;
  hint?: string;
  required?: boolean;
}

export interface FieldIds { id: string; hintId: string; errorId: string }

/** Stable ids shared by the control and its label/hint/error (a11y wiring). */
export const useFieldIds = (explicitId?: string): FieldIds => {
  const generated = useId();
  const id = explicitId ?? generated;
  return { id, hintId: `${id}-hint`, errorId: `${id}-error` };
};

/** `aria-describedby` for a control given which helper texts are rendered. */
export const describedBy = ({ hintId, errorId }: FieldIds, props: FieldChromeProps): string | undefined => {
  const ids = [props.error ? errorId : null, props.hint ? hintId : null].filter(Boolean);
  return ids.length > 0 ? ids.join(' ') : undefined;
};

interface FieldProps extends FieldChromeProps {
  ids: FieldIds;
  children: ReactNode;
}

export const Field = ({ ids, label, error, hint, required, children }: FieldProps) => (
  <Wrapper>
    {label && (
      <Label htmlFor={ids.id}>
        {label}
        {required && (
          <Mark aria-hidden="true">*</Mark>
        )}
        {required && <span className="sr-only"> ({fa.common.required})</span>}
      </Label>
    )}
    {children}
    {error ? <ErrorText id={ids.errorId} role="alert">{error}</ErrorText> : hint ? <Hint id={ids.hintId}>{hint}</Hint> : null}
  </Wrapper>
);
