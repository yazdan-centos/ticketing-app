import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import styled from 'styled-components';
import { controlStyles, describedBy, Field, useFieldIds, type FieldChromeProps } from '@/components/ui/Field';

/* ---------- Section card ---------- */

const Section = styled.section`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing[4]};
  padding: ${({ theme }) => theme.spacing[5]};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radius.lg};
  background: ${({ theme }) => theme.colors.bg};
`;

const SectionHead = styled.div`
  display: flex;
  align-items: flex-start;
  gap: ${({ theme }) => theme.spacing[3]};
`;

const SectionIcon = styled.span`
  display: grid;
  place-items: center;
  flex: none;
  width: 34px;
  height: 34px;
  border-radius: ${({ theme }) => theme.radius.md};
  border: 1px solid ${({ theme }) => theme.tones.brand.border};
  background: ${({ theme }) => theme.tones.brand.bg};
  color: ${({ theme }) => theme.tones.brand.fg};
`;

const SectionTitle = styled.h3`
  font-size: ${({ theme }) => theme.typography.size.md};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  color: ${({ theme }) => theme.colors.textPrimary};
  line-height: 1.5;
`;

const SectionHint = styled.p`
  margin-block-start: 2px;
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) => theme.colors.textMuted};
  line-height: 1.6;
`;

export interface FormSectionProps {
  icon?: ReactNode;
  title: string;
  hint?: string;
  children: ReactNode;
}

/** A titled, softly recessed group of related fields inside a modal form. */
export const FormSection = ({ icon, title, hint, children }: FormSectionProps) => (
  <Section>
    <SectionHead>
      {icon && <SectionIcon aria-hidden="true">{icon}</SectionIcon>}
      <div>
        <SectionTitle>{title}</SectionTitle>
        {hint && <SectionHint>{hint}</SectionHint>}
      </div>
    </SectionHead>
    {children}
  </Section>
);

/* ---------- Switch-style checkbox card ---------- */

const SwitchCard = styled.label`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[4]};
  padding: ${({ theme }) => `${theme.spacing[3]} ${theme.spacing[4]}`};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme }) => theme.colors.surface};
  cursor: pointer;
  transition:
    border-color ${({ theme }) => theme.transition.fast},
    box-shadow ${({ theme }) => theme.transition.fast},
    background ${({ theme }) => theme.transition.fast};

  &:hover { border-color: ${({ theme }) => theme.colors.borderStrong}; }
  &:has(input:checked) {
    border-color: ${({ theme }) => theme.tones.brand.border};
    background: ${({ theme }) => theme.colors.surface};
  }
  &:has(input:focus-visible) { box-shadow: ${({ theme }) => theme.shadow.focus}; }
  &:has(input:disabled) { opacity: 0.6; cursor: not-allowed; }
`;

const SwitchText = styled.span`
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1;
  min-width: 0;
`;

const SwitchLabel = styled.span`
  font-size: ${({ theme }) => theme.typography.size.sm};
  font-weight: ${({ theme }) => theme.typography.weight.medium};
  color: ${({ theme }) => theme.colors.textPrimary};
  line-height: 1.5;
`;

const SwitchHint = styled.span`
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) => theme.colors.textMuted};
  line-height: 1.6;
`;

const SwitchTrack = styled.input.attrs({ type: 'checkbox' })`
  appearance: none;
  position: relative;
  flex: none;
  width: 40px;
  height: 22px;
  margin: 0;
  border: 0;
  border-radius: ${({ theme }) => theme.radius.pill};
  background: ${({ theme }) => theme.colors.borderStrong};
  cursor: pointer;
  transition: background ${({ theme }) => theme.transition.base};

  &::after {
    content: '';
    position: absolute;
    inset-block-start: 3px;
    inset-inline-start: 3px;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.25);
    transition: transform ${({ theme }) => theme.transition.base};
  }
  &:checked { background: ${({ theme }) => theme.colors.brand}; }
  &:checked::after { transform: translateX(-18px); }
  &:dir(ltr):checked::after { transform: translateX(18px); }
  &:focus-visible { outline: none; box-shadow: ${({ theme }) => theme.shadow.focus}; }
  &:disabled { cursor: not-allowed; }
`;

export interface CheckboxCardProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
  hint?: string;
  /** Accessible name when no visible label is shown. */
  ariaLabel?: string;
}

/** A full-width card with a switch, replacing a bare checkbox in forms. */
export const CheckboxCard = forwardRef<HTMLInputElement, CheckboxCardProps>(
  ({ label, hint, ariaLabel, ...rest }, ref) => (
    <SwitchCard>
      <SwitchText>
        <SwitchLabel>{label}</SwitchLabel>
        {hint && <SwitchHint>{hint}</SwitchHint>}
      </SwitchText>
      <SwitchTrack ref={ref} aria-label={ariaLabel} {...rest} />
    </SwitchCard>
  ),
);
CheckboxCard.displayName = 'CheckboxCard';

/* ---------- File input ---------- */

const FileControl = styled.input<{ $invalid?: boolean }>`
  ${controlStyles}
  padding-inline: ${({ theme }) => theme.spacing[2]};
  padding-block: ${({ theme }) => theme.spacing[2]};
  cursor: pointer;
  line-height: 1.6;

  &::file-selector-button {
    margin-inline-end: ${({ theme }) => theme.spacing[3]};
    padding: ${({ theme }) => `${theme.spacing[2]} ${theme.spacing[4]}`};
    border: 1px solid ${({ theme }) => theme.colors.border};
    border-radius: ${({ theme }) => theme.radius.sm};
    background: ${({ theme }) => theme.colors.surfaceAlt};
    color: ${({ theme }) => theme.colors.textPrimary};
    font: inherit;
    font-size: ${({ theme }) => theme.typography.size.sm};
    font-weight: ${({ theme }) => theme.typography.weight.medium};
    cursor: pointer;
    transition:
      background ${({ theme }) => theme.transition.fast},
      border-color ${({ theme }) => theme.transition.fast};
  }
  &:hover::file-selector-button { border-color: ${({ theme }) => theme.colors.brand}; }
`;

export interface FileInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>, FieldChromeProps {}

export const FileInput = forwardRef<HTMLInputElement, FileInputProps>(
  ({ label, error, hint, required, id, ...rest }, ref) => {
    const ids = useFieldIds(id);
    return (
      <Field ids={ids} label={label} error={error} hint={hint} required={required}>
        <FileControl
          ref={ref}
          id={ids.id}
          type="file"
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
FileInput.displayName = 'FileInput';

/* ---------- Read-only info field ---------- */

const InfoBox = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[3]};
  min-height: 44px;
  padding: ${({ theme }) => `${theme.spacing[2]} ${theme.spacing[3]}`};
  border: 1px dashed ${({ theme }) => theme.colors.borderStrong};
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme }) => theme.colors.surface};
`;

const InfoIcon = styled.span`
  display: grid;
  place-items: center;
  flex: none;
  color: ${({ theme }) => theme.colors.textMuted};
`;

const InfoText = styled.div`
  display: flex;
  flex-direction: column;
  min-width: 0;
`;

const InfoLabel = styled.span`
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) => theme.colors.textMuted};
`;

const InfoValue = styled.span`
  font-size: ${({ theme }) => theme.typography.size.md};
  font-weight: ${({ theme }) => theme.typography.weight.medium};
  color: ${({ theme }) => theme.colors.textPrimary};
  overflow-wrap: anywhere;
`;

export interface ReadOnlyFieldProps {
  label: string;
  icon?: ReactNode;
  children: ReactNode;
}

/** A label + value pair for data that cannot be edited in the form. */
export const ReadOnlyField = ({ label, icon, children }: ReadOnlyFieldProps) => (
  <div>
    <InfoBox>
      {icon && <InfoIcon aria-hidden="true">{icon}</InfoIcon>}
      <InfoText>
        <InfoLabel>{label}</InfoLabel>
        <InfoValue>{children}</InfoValue>
      </InfoText>
    </InfoBox>
  </div>
);
