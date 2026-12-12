import { useMemo } from 'react';
import { yupResolver } from '@hookform/resolvers/yup';
import type { UseFormReturn } from 'react-hook-form';
import * as yup from 'yup';
import { ModalForm } from '@/components/form';
import { Checkbox } from '@/components/ui/Checkbox';
import { Input, Textarea } from '@/components/ui/Input';
import { FormGrid } from '@/components/ui/Layout';
import { fa } from '@/i18n/fa';
import type { Customer, CustomerRequest } from '@/types';
import { v } from '@/utils/validation';

const schema = yup.object({
  name: v.text(120),
  contactName: v.text(100),
  phone: v.phone(),
  email: v.email(),
  address: v.optionalText(300),
  active: yup.boolean().required(),
});
type CustomerForm = yup.InferType<typeof schema>;
const resolver = yupResolver(schema);

const Fields = ({ form }: { form: UseFormReturn<CustomerForm> }) => {
  const { register, formState: { errors } } = form;
  return (
    <FormGrid>
      <Input label={fa.customers.name} required error={errors.name?.message} {...register('name')} />
      <Input label={fa.customers.contactName} required error={errors.contactName?.message} {...register('contactName')} />
      <Input ltr label={fa.customers.phone} required inputMode="tel" error={errors.phone?.message} {...register('phone')} />
      <Input ltr type="email" label={fa.customers.email} required error={errors.email?.message} {...register('email')} />
      <div className="span-2">
        <Textarea label={fa.customers.address} rows={3} error={errors.address?.message} {...register('address')} />
      </div>
      <div className="span-2"><Checkbox label={fa.common.active} {...register('active')} /></div>
    </FormGrid>
  );
};

interface Props {
  open: boolean;
  customer: Customer | null;
  onClose: () => void;
  onSubmit: (id: number | null, payload: CustomerRequest) => Promise<unknown>;
}

export const CustomerFormModal = ({ open, customer, onClose, onSubmit }: Props) => {
  const defaults = useMemo<CustomerForm>(() => ({
    name: customer?.name ?? '',
    contactName: customer?.contactName ?? '',
    phone: customer?.phone ?? '',
    email: customer?.email ?? '',
    address: customer?.address ?? '',
    active: customer?.active ?? true,
  }), [customer]);

  return (
    <ModalForm<CustomerForm>
      open={open}
      title={customer ? fa.customers.editTitle : fa.customers.createTitle}
      resolver={resolver}
      defaultValues={defaults}
      onClose={onClose}
      onSubmit={(values) => onSubmit(customer?.id ?? null, {
        name: values.name, contactName: values.contactName, phone: values.phone, email: values.email,
        address: values.address || null, active: values.active,
      })}
    >
      {(form) => <Fields form={form} />}
    </ModalForm>
  );
};
