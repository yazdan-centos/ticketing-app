import { useMemo } from 'react';
import { yupResolver } from '@hookform/resolvers/yup';
import { Controller, type UseFormReturn } from 'react-hook-form';
import * as yup from 'yup';
import { ModalForm } from '@/components/form';
import { Input } from '@/components/ui/Input';
import { JalaliDateInput } from '@/components/ui/JalaliDateInput';
import { FormGrid } from '@/components/ui/Layout';
import { Select } from '@/components/ui/Select';
import { AsyncSelect } from '@/components/ui/AsyncSelect';
import { customerOptions, enumLookup } from '@/services/optionsService';
import { fa } from '@/i18n/fa';
import { CONTRACT_STATUSES, SLA_LEVELS, type Contract, type ContractRequest } from '@/types';
import { v } from '@/utils/validation';

const schema = yup.object({
  code: v.text(40),
  title: v.text(150),
  customerId: v.requiredId(),
  startDate: v.isoDate(),
  endDate: v.isoDate().test(
    'after-start', fa.validation.endBeforeStart,
    (value, context) => !value || !context.parent.startDate || value >= context.parent.startDate,
  ),
  sla: yup.string().oneOf(SLA_LEVELS).required(),
  status: yup.string().oneOf(CONTRACT_STATUSES).required(),
});
type ContractForm = yup.InferType<typeof schema>;
const resolver = yupResolver(schema);

const slaOptions = SLA_LEVELS.map((value) => ({ value, label: fa.sla[value] }));

const Fields = ({ form }: { form: UseFormReturn<ContractForm> }) => {
  const { register, control, trigger, formState: { errors, touchedFields } } = form;
  return (
    <FormGrid>
      <Input ltr label={fa.contracts.code} required error={errors.code?.message} {...register('code')} />
      <Input label={fa.contracts.contractTitle} required error={errors.title?.message} {...register('title')} />
      <AsyncSelect control={control} name="customerId" label={fa.contracts.customer} required source={customerOptions} />
      <Select label={fa.contracts.sla} required placeholder={false} options={slaOptions} error={errors.sla?.message} {...register('sla')} />
      <Controller
        control={control}
        name="startDate"
        render={({ field }) => (
          <JalaliDateInput
            label={fa.contracts.startDate}
            required
            name={field.name}
            value={field.value ?? ''}
            onChange={(iso) => { field.onChange(iso); if (touchedFields.endDate) void trigger('endDate'); }}
            onBlur={field.onBlur}
            error={errors.startDate?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="endDate"
        render={({ field }) => (
          <JalaliDateInput
            label={fa.contracts.endDate}
            required
            name={field.name}
            value={field.value ?? ''}
            onChange={field.onChange}
            onBlur={field.onBlur}
            error={errors.endDate?.message}
          />
        )}
      />
      <div className="span-2">
        <AsyncSelect control={control} name="status" label={fa.contracts.status} required source={enumLookup('contract-statuses')} />
      </div>
    </FormGrid>
  );
};

interface Props {
  open: boolean;
  contract: Contract | null;
  onClose: () => void;
  onSubmit: (id: number | null, payload: ContractRequest) => Promise<unknown>;
}

export const ContractFormModal = ({ open, contract, onClose, onSubmit }: Props) => {
  const defaults = useMemo<Partial<ContractForm>>(() => ({
    code: contract?.code ?? '',
    title: contract?.title ?? '',
    customerId: contract?.customerId,
    startDate: contract?.startDate ?? '',
    endDate: contract?.endDate ?? '',
    sla: contract?.sla ?? 'STANDARD',
    status: contract?.status ?? 'ACTIVE',
  }), [contract]);

  return (
    <ModalForm<ContractForm>
      open={open}
      title={contract ? fa.contracts.editTitle : fa.contracts.createTitle}
      resolver={resolver}
      defaultValues={defaults}
      onClose={onClose}
      onSubmit={(values) => onSubmit(contract?.id ?? null, {
        code: values.code, title: values.title, customerId: values.customerId, startDate: values.startDate,
        endDate: values.endDate, sla: values.sla, status: values.status,
      })}
    >
      {(form) => <Fields form={form} />}
    </ModalForm>
  );
};
