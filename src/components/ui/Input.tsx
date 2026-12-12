import { forwardRef, type ReactNode, type InputHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import styled from 'styled-components';
import { controlStyles, describedBy, Field, useFieldIds, type FieldChromeProps } from './Field';

const StyledInput = styled.input<{ $invalid?: boolean }>`${controlStyles}`;
const StyledTextarea = styled.textarea<{ $invalid?: boolean }>`
  ${controlStyles}
  min-height: 96px;
  resize: vertical;
  line-height: ${({ theme }) => theme.typography.lineHeight.normal};
`;

const InputWithAction = styled.div`
  position: relative;
  input { padding-right: 3rem; }
  button { position: absolute; right: 4px; top: 50%; transform: translateY(-50%); }
`;

export interface InputProps extends InputHTMLAttributes<HTMLInputElement>, FieldChromeProps {
  /** Latin content (email, username, codes): renders left-to-right inside the RTL layout. */
  ltr?: boolean;
  action?: ReactNode;
}

/** Works with `register()` (ref-forwarding) and with `<Controller>`. */
export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, required, ltr = false, action, id, className, ...rest }, ref) => {
    const ids = useFieldIds(id);
    const input = (
      <StyledInput
        ref={ref}
        id={ids.id}
        className={ltr ? `ltr ${className ?? ''}` : className}
        $invalid={Boolean(error)}
        aria-invalid={error ? true : undefined}
        aria-required={required || undefined}
        aria-describedby={describedBy(ids, { error, hint })}
        {...rest}
      />
    );
    return (
      <Field ids={ids} label={label} error={error} hint={hint} required={required}>
        {action ? <InputWithAction>{input}{action}</InputWithAction> : input}
      </Field>
    );
  },
);
Input.displayName = 'Input';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement>, FieldChromeProps {}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, hint, required, id, rows = 4, ...rest }, ref) => {
    const ids = useFieldIds(id);
    return (
      <Field ids={ids} label={label} error={error} hint={hint} required={required}>
        <StyledTextarea
          ref={ref}
          id={ids.id}
          rows={rows}
          $invalid={Boolean(error)}
          aria-invalid={error ? true : undefined}
          aria-required={required || undefined}
          aria-describedby={describedBy(ids, { error, hint })}
          {...rest}
        />
      </Field>
    );
  },
);
Textarea.displayName = 'Textarea';
