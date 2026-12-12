import { useMemo } from 'react';
import { yupResolver } from '@hookform/resolvers/yup';
import type { UseFormReturn } from 'react-hook-form';
import * as yup from 'yup';
import { useAuth, usePermission } from '@/auth';
import { ModalForm } from '@/components/form';
import { Input, Textarea } from '@/components/ui/Input';
import { FormGrid } from '@/components/ui/Layout';
import { AsyncSelect } from '@/components/ui/AsyncSelect';
import { categoryOptions, contractOptions, customerOptions, enumLookup, staffOptions } from '@/services/optionsService';
import { fa } from '@/i18n/fa';
import { TICKET_PRIORITIES, type Ticket, type TicketRequest } from '@/types';
import { v } from '@/utils/validation';
import { useTicketMutations } from './useTicketMutations';

const schema = yup.object({
  title: v.text(150),
  description: v.text(4000),
  categoryId: v.requiredId(),
  priority: yup.string().oneOf(TICKET_PRIORITIES).required(),
  customerId: v.requiredId(),
  contractId: v.optionalId(),
  assigneeId: v.optionalId(),
});
type TicketForm = yup.InferType<typeof schema>;
const resolver = yupResolver(schema);


interface FieldsProps {
  form: UseFormReturn<TicketForm>;
  showCustomer: boolean;
  showAssignee: boolean;
}

const Fields = ({ form, showCustomer, showAssignee }: FieldsProps) => {
  const { register, control, watch, setValue, formState: { errors } } = form;
  const customerId = watch('customerId');
  const hasCustomer = typeof customerId === 'number' && Number.isFinite(customerId);

  return (
    <FormGrid>
      <div className="span-2">
        <Input label={fa.tickets.subject} required error={errors.title?.message} {...register('title')} />
      </div>
      <div className="span-2">
        <Textarea label={fa.tickets.description} required rows={5} error={errors.description?.message} {...register('description')} />
      </div>
      <AsyncSelect control={control} name="categoryId" label={fa.tickets.category} required source={categoryOptions} />
      <AsyncSelect control={control} name="priority" label={fa.tickets.priority} required source={enumLookup('priorities')} />
      {showCustomer && (
        <AsyncSelect control={control} name="customerId" label={fa.tickets.customer} required source={customerOptions}
          onValueChange={() => setValue('contractId', null, { shouldDirty: true })} />
      )}
      <AsyncSelect control={control} name="contractId" label={fa.tickets.contract} placeholder={fa.tickets.noContract}
        source={contractOptions(hasCustomer ? customerId : undefined)} disabled={!hasCustomer} />
      {showAssignee && (
        <AsyncSelect control={control} name="assigneeId" label={fa.tickets.assignee}
          placeholder={fa.common.unassigned} source={staffOptions} />
      )}
    </FormGrid>
  );
};

interface Props { open: boolean; ticket: Ticket | null; onClose: () => void }

export const TicketFormModal = ({ open, ticket, onClose }: Props) => {
  const { user } = useAuth();
  const { can } = usePermission();
  const { create, update } = useTicketMutations();

  // A customer-organisation user always files tickets for their own organisation.
  const fixedCustomerId = user?.customerId ?? null;
  const showCustomer = fixedCustomerId === null && can('customers.view');
  const showAssignee = can('tickets.assign');

  const defaults = useMemo<Partial<TicketForm>>(() => ({
    title: ticket?.title ?? '',
    description: ticket?.description ?? '',
    categoryId: ticket?.categoryId,
    priority: ticket?.priority ?? 'MEDIUM',
    customerId: ticket?.customerId ?? fixedCustomerId ?? undefined,
    contractId: ticket?.contractId ?? null,
    assigneeId: ticket?.assigneeId ?? null,
  }), [ticket, fixedCustomerId]);

  return (
    <ModalForm<TicketForm>
      open={open}
      size="lg"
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
        return ticket ? update.mutateAsync({ id: ticket.id, payload }) : create.mutateAsync(payload);
      }}
    >
      {(form) => <Fields form={form} showCustomer={showCustomer} showAssignee={showAssignee} />}
    </ModalForm>
  );
};
