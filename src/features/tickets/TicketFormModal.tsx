import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { yupResolver } from '@hookform/resolvers/yup';
import type { UseFormReturn } from 'react-hook-form';
import styled from 'styled-components';
import * as yup from 'yup';
import { queryKeys } from '@/api/queryKeys';
import { getErrorMessage } from '@/api/errors';
import { useAuth, usePermission } from '@/auth';
import { FormSection, ModalForm, ReadOnlyField } from '@/components/form';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { FormGrid, Stack } from '@/components/ui/Layout';
import { AsyncSelect } from '@/components/ui/AsyncSelect';
import { Spinner } from '@/components/ui/Spinner';
import { BuildingIcon, FileTextIcon, PaperclipIcon, TicketIcon } from '@/components/ui/icons';
import { FileDropzone } from '@/data-table/components/fileDropzone';
import { categoryOptions, contractOptions, customerOptions, enumLookup, staffOptions } from '@/services/optionsService';
import { contractService } from '@/services';
import { fa } from '@/i18n/fa';
import { TICKET_PRIORITIES, type Contract, type Ticket, type TicketRequest } from '@/types';
import { formatJalaliDate, todayIso } from '@/utils/format';
import {
  ALLOWED_TYPES, ALLOWED_TYPE_LABELS, MAX_ATTACHMENT_FILES, MAX_FILE_BYTES, MAX_FILE_MB, v, validateFile,
} from '@/utils/validation';
import { useTicketMutations } from './useTicketMutations';

const schema = yup.object({
  title: v.text(150),
  description: v.text(4000),
  categoryId: v.requiredId(),
  priority: yup.string().oneOf(TICKET_PRIORITIES).required(),
  customerId: v.requiredId(),
  contractId: v.optionalId(),
  assigneeId: v.optionalId(),
  attachments: yup.array()
    .of(yup.mixed<File>().required())
    .default([])
    .test('attachment-count', fa.tickets.attachmentsTooMany(MAX_ATTACHMENT_FILES), (files) => (files?.length ?? 0) <= MAX_ATTACHMENT_FILES)
    .test('attachment-size', fa.validation.fileTooLarge(MAX_FILE_MB), (files) => (files ?? []).every((file) => file.size <= MAX_FILE_BYTES))
    .test('attachment-type', fa.validation.fileTypeNotAllowed, (files) => (files ?? []).every((file) => validateFile(file) === null)),
});
type TicketForm = yup.InferType<typeof schema>;
const resolver = yupResolver(schema);

/** A contract counts as active while today falls inside its inclusive start/end range. */
const isContractActive = (contract: Contract, today: string): boolean =>
  contract.startDate <= today && today <= contract.endDate;

const StatusRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[3]};
  padding: ${({ theme }) => `${theme.spacing[3]} ${theme.spacing[4]}`};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: ${({ theme }) => theme.typography.size.sm};
`;

const ContractPeriod = styled.span`
  display: block;
  margin-block-start: 2px;
  font-size: ${({ theme }) => theme.typography.size.xs};
  font-weight: ${({ theme }) => theme.typography.weight.regular};
  color: ${({ theme }) => theme.colors.textMuted};
`;

const UploadStatus = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[2]};
  padding: ${({ theme }) => theme.spacing[2]};
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme }) => theme.tones.info.bg};
  color: ${({ theme }) => theme.tones.info.fg};
  font-size: ${({ theme }) => theme.typography.size.sm};
`;

const FieldError = styled.p`
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) => theme.colors.danger};
  line-height: 1.6;
`;

interface CustomerContractStatusProps {
  customerId: number | null;
}

/** Read-only contract status for customer users: loaded from the server when the form opens. */
const CustomerContractStatus = ({ customerId }: CustomerContractStatusProps) => {
  const query = useQuery({
    queryKey: queryKeys.contracts.list({ customerId: customerId ?? undefined }),
    queryFn: () => contractService.listAll({ customerId: customerId ?? undefined }),
    enabled: customerId !== null,
    staleTime: 60_000,
  });

  if (customerId === null) {
    return <Alert tone="info">{fa.tickets.noActiveContract}</Alert>;
  }
  if (query.isPending) {
    return (
      <StatusRow>
        <Spinner size={18} label={fa.tickets.contractChecking} />
        <span>{fa.tickets.contractChecking}</span>
      </StatusRow>
    );
  }
  if (query.isError) {
    return (
      <Stack $gap={2}>
        <Alert tone="danger">{`${fa.tickets.contractLoadError} ${getErrorMessage(query.error)}`}</Alert>
        <div>
          <Button size="sm" variant="secondary" onClick={() => void query.refetch()}>{fa.common.retry}</Button>
        </div>
      </Stack>
    );
  }

  const today = todayIso();
  const activeContract = query.data.find((contract) => isContractActive(contract, today));
  if (!activeContract) {
    return <Alert tone="info">{fa.tickets.noActiveContract}</Alert>;
  }

  return (
    <ReadOnlyField label={fa.tickets.activeContract} icon={<FileTextIcon size={18} />}>
      <span className="ltr">{activeContract.code}</span> — {activeContract.title}
      <ContractPeriod>
        {fa.tickets.contractPeriod}: {formatJalaliDate(activeContract.startDate)} تا {formatJalaliDate(activeContract.endDate)}
      </ContractPeriod>
    </ReadOnlyField>
  );
};

interface FieldsProps {
  form: UseFormReturn<TicketForm>;
  showCustomer: boolean;
  showAssignee: boolean;
  isCustomer: boolean;
  showAttachments: boolean;
  uploadProgress: number | null;
  customerId: number | null;
}

const Fields = ({
  form, showCustomer, showAssignee, isCustomer, showAttachments, uploadProgress, customerId,
}: FieldsProps) => {
  const { register, control, watch, setValue, getValues, formState: { errors, isSubmitting } } = form;
  const selectedCustomerId = watch('customerId');
  const hasCustomer = typeof selectedCustomerId === 'number' && Number.isFinite(selectedCustomerId);
  const attachments = watch('attachments') ?? [];

  // FileDropzone manages its own list; mirror the usable files into the form so submit/validation can see them.
  const syncAttachments = (files: File[]) => {
    const previous = getValues('attachments') ?? [];
    const unchanged = previous.length === files.length && previous.every((file, index) => file === files[index]);
    if (unchanged) return;
    setValue('attachments', files, { shouldDirty: true, shouldValidate: Boolean(errors.attachments) });
  };
  const uploading = attachments.length > 0 && (uploadProgress ?? 0) < 100;

  return (
    <>
      {isCustomer && (
        <FormSection
          icon={<BuildingIcon size={16} />}
          title={fa.tickets.customerInfo}
          hint={fa.tickets.customerInfoHint}
        >
          <CustomerContractStatus customerId={customerId} />
        </FormSection>
      )}
      <FormSection
        icon={<FileTextIcon size={16} />}
        title={fa.tickets.detailsSection}
        hint={fa.tickets.detailsHint}
      >
        <FormGrid>
          <div className="span-2">
            <Input label={fa.tickets.subject} required error={errors.title?.message} {...register('title')} />
          </div>
          <div className="span-2">
            <Textarea label={fa.tickets.description} required rows={5} error={errors.description?.message} {...register('description')} />
          </div>
        </FormGrid>
      </FormSection>
      <FormSection
        icon={<TicketIcon size={16} />}
        title={fa.tickets.routingSection}
        hint={isCustomer ? fa.tickets.routingHintCustomer : fa.tickets.routingHint}
      >
        <FormGrid>
          <AsyncSelect control={control} name="categoryId" label={fa.tickets.category} required source={categoryOptions} />
          {!isCustomer && (
            <AsyncSelect control={control} name="priority" label={fa.tickets.priority} required source={enumLookup('priorities')} />
          )}
          {showCustomer && (
            <AsyncSelect control={control} name="customerId" label={fa.tickets.customer} required source={customerOptions}
              onValueChange={() => setValue('contractId', null, { shouldDirty: true })} />
          )}
          {!isCustomer && (
            <AsyncSelect control={control} name="contractId" label={fa.tickets.contract} placeholder={fa.tickets.noContract}
              source={contractOptions(hasCustomer ? selectedCustomerId : undefined)} disabled={!hasCustomer} />
          )}
          {showAssignee && (
            <AsyncSelect control={control} name="assigneeId" label={fa.tickets.assignee}
              placeholder={fa.common.unassigned} source={staffOptions} />
          )}
        </FormGrid>
      </FormSection>
      {showAttachments && (
        <FormSection
          icon={<PaperclipIcon size={16} />}
          title={fa.tickets.attachmentsSection}
          hint={fa.tickets.attachmentsHint(MAX_ATTACHMENT_FILES, MAX_FILE_MB, ALLOWED_TYPE_LABELS)}
        >
          <fieldset disabled={isSubmitting} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
            <FileDropzone
              accept={ALLOWED_TYPES}
              maxFiles={MAX_ATTACHMENT_FILES}
              maxFileSize={MAX_FILE_BYTES}
              disabled={isSubmitting}
              onFilesChange={syncAttachments}
            />
          </fieldset>
          {errors.attachments?.message && <FieldError role="alert">{errors.attachments.message}</FieldError>}
          {isSubmitting && (
            <UploadStatus role="status" aria-live="polite">
              <Spinner size={16} />
              <span>
                {uploading
                  ? fa.tickets.attachmentsUploading(uploadProgress ?? 0)
                  : fa.tickets.ticketSubmitting}
              </span>
            </UploadStatus>
          )}
        </FormSection>
      )}
    </>
  );
};

interface Props { open: boolean; ticket: Ticket | null; onClose: () => void }

export const TicketFormModal = ({ open, ticket, onClose }: Props) => {
  const { user } = useAuth();
  const { can } = usePermission();
  const { create, update } = useTicketMutations();
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  // A customer-organisation user always files tickets for their own organisation.
  const fixedCustomerId = user?.customerId ?? null;
  const isCustomer = user?.role === 'CUSTOMER' || fixedCustomerId !== null;
  const showCustomer = fixedCustomerId === null && can('customers.view');
  const showAssignee = can('tickets.assign');
  const showAttachments = isCustomer && ticket === null;

  const defaults = useMemo<Partial<TicketForm>>(() => ({
    title: ticket?.title ?? '',
    description: ticket?.description ?? '',
    categoryId: ticket?.categoryId,
    priority: ticket?.priority ?? 'MEDIUM',
    customerId: ticket?.customerId ?? fixedCustomerId ?? undefined,
    contractId: ticket?.contractId ?? null,
    assigneeId: ticket?.assigneeId ?? null,
    attachments: [],
  }), [ticket, fixedCustomerId]);

  return (
    <ModalForm<TicketForm>
      open={open}
      size="lg"
      icon={<TicketIcon />}
      title={ticket ? fa.tickets.editTitle : fa.tickets.createTitle}
      resolver={resolver}
      defaultValues={defaults}
      onClose={onClose}
      onSubmit={(values) => {
        const payload: TicketRequest = {
          title: values.title,
          description: values.description,
          priority: values.priority,
          categoryId: values.categoryId,
          customerId: values.customerId,
          contractId: values.contractId,
          assigneeId: values.assigneeId,
        };
        return ticket
          ? update.mutateAsync({ id: ticket.id, payload })
          : (() => {
              const files = showAttachments ? (values.attachments ?? []) : [];
              if (files.length > 0) setUploadProgress(0);
              return create.mutateAsync({
                payload,
                files,
                onProgress: files.length > 0 ? setUploadProgress : undefined,
              }).finally(() => setUploadProgress(null));
            })();
      }}
    >
      {(form) => (
        <Fields
          form={form}
          showCustomer={showCustomer}
          showAssignee={showAssignee}
          isCustomer={isCustomer}
          showAttachments={showAttachments}
          uploadProgress={uploadProgress}
          customerId={fixedCustomerId}
        />
      )}
    </ModalForm>
  );
};
