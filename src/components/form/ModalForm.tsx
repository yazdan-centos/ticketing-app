import { useEffect, useId, useState, type ReactNode } from 'react';
import {
  useForm, type DefaultValues, type FieldValues, type Path, type Resolver, type UseFormReturn,
} from 'react-hook-form';
import styled from 'styled-components';
import { getErrorMessage, getFieldErrors } from '@/api/errors';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Modal, type ModalSize } from '@/components/ui/Modal';
import { LoadingBlock } from '@/components/ui/Spinner';
import { fa } from '@/i18n/fa';

export interface ModalFormProps<TForm extends FieldValues, TResult = unknown> {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  /** e.g. `yupResolver(schema)`. Forms should be typed as `yup.InferType<typeof schema>`. */
  resolver: Resolver<TForm>;
  /** Values applied every time the modal opens (create defaults, or the entity being edited). */
  defaultValues: DefaultValues<TForm>;
  /** Persist the values (typically a React Query `mutateAsync`, which also invalidates caches). Throw to keep the modal open. */
  onSubmit: (values: TForm) => Promise<TResult>;
  onSuccess?: (result: TResult) => void;
  closeOnSuccess?: boolean;
  submitLabel?: string;
  size?: ModalSize;
  /** Show a spinner instead of the fields (e.g. while an entity is being fetched). */
  isLoading?: boolean;
  /** Change it to re-apply `defaultValues` while open (e.g. when the fetched entity arrives). */
  resetKey?: string | number;
  children: (form: UseFormReturn<TForm>) => ReactNode;
}

const UnsavedHint = styled.span`
  margin-inline-end: auto;
  font-size: ${({ theme }) => theme.typography.size.sm};
  color: ${({ theme }) => theme.tones.warning.fg};
`;

const Fields = styled.div`display: flex; flex-direction: column; gap: ${({ theme }) => theme.spacing[4]};`;

/**
 * The form lives in an inner component that is mounted only while the modal is open, so react-hook-form
 * state is created fresh on every open and discarded on close (reset-on-open/close by construction).
 */
const ModalFormBody = <TForm extends FieldValues, TResult>({
  title, description, onClose, resolver, defaultValues, onSubmit, onSuccess, closeOnSuccess = true, submitLabel = fa.common.save,
  size = 'md', isLoading = false, resetKey, children,
}: Omit<ModalFormProps<TForm, TResult>, 'open'>) => {
  const formId = useId();
  const form = useForm<TForm>({ resolver, defaultValues, mode: 'onTouched' });
  const { isDirty, isSubmitting } = form.formState;
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  useEffect(() => {
    if (resetKey !== undefined) form.reset(defaultValues);
    // Only an explicit key change re-applies defaults; the object identity of `defaultValues` is irrelevant.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey]);

  const requestClose = () => {
    if (isSubmitting) return;
    if (isDirty) setConfirmDiscard(true);
    else onClose();
  };

  const submit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      const result = await onSubmit(values);
      onSuccess?.(result);
      if (closeOnSuccess) onClose();
    } catch (error: unknown) {
      // Server-side validation → attach to the matching field; anything else → banner.
      const known = Object.keys(form.getValues());
      let mapped = 0;
      Object.entries(getFieldErrors(error)).forEach(([name, message]) => {
        if (known.includes(name)) {
          form.setError(name as Path<TForm>, { type: 'server', message });
          mapped += 1;
        }
      });
      setFormError(mapped > 0 ? fa.errors.validation : getErrorMessage(error));
    }
  });

  return (
    <>
      <Modal
        open
        size={size}
        title={title}
        description={description}
        onClose={requestClose}
        busy={isSubmitting}
        closeOnBackdrop={!isDirty}
        footer={(
          <>
            {isDirty && !isSubmitting && <UnsavedHint>{fa.common.unsavedChanges}</UnsavedHint>}
            <Button variant="secondary" onClick={requestClose} disabled={isSubmitting}>{fa.common.cancel}</Button>
            <Button type="submit" form={formId} loading={isSubmitting} disabled={isLoading}>
              {isSubmitting ? fa.common.saving : submitLabel}
            </Button>
          </>
        )}
      >
        <form id={formId} onSubmit={(event) => { void submit(event); }} noValidate>
          <Fields>
            {formError && <Alert tone="danger">{formError}</Alert>}
            {isLoading ? <LoadingBlock /> : children(form)}
          </Fields>
        </form>
      </Modal>
      <ConfirmDialog
        open={confirmDiscard}
        title={fa.common.unsavedChanges}
        message={fa.common.unsavedChangesConfirm}
        confirmLabel={fa.common.close}
        onCancel={() => setConfirmDiscard(false)}
        onConfirm={() => { setConfirmDiscard(false); onClose(); }}
      />
    </>
  );
};

export const ModalForm = <TForm extends FieldValues, TResult = unknown>({
  open, ...props
}: ModalFormProps<TForm, TResult>) => (open ? <ModalFormBody<TForm, TResult> {...props} /> : null);
