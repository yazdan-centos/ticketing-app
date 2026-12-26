import { useMemo } from 'react';
import { yupResolver } from '@hookform/resolvers/yup';
import type { UseFormReturn } from 'react-hook-form';
import * as yup from 'yup';
import { CheckboxCard, FormSection, ModalForm } from '@/components/form';
import { Input, Textarea } from '@/components/ui/Input';
import { FormGrid } from '@/components/ui/Layout';
import { BuildingIcon, InfoIcon } from '@/components/ui/icons';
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
    <>
      <FormSection
        icon={<BuildingIcon size={16} />}
        title={fa.customers.orgSection}
        hint={fa.customers.orgHint}
      >
        <FormGrid>
          <Input label={fa.customers.name} required error={errors.name?.message} {...register('name')} />
          <Input label={fa.customers.contactName} required error={errors.contactName?.message} {...register('contactName')} />
        </FormGrid>
        <CheckboxCard label={fa.common.active} hint={fa.customers.activeHint} {...register('active')} />
      </FormSection>
      <FormSection
        icon={<InfoIcon size={16} />}
        title={fa.customers.contactSection}
        hint={fa.customers.contactHint}
      >
        <FormGrid>
          <Input ltr label={fa.customers.phone} required inputMode="tel" error={errors.phone?.message} {...register('phone')} />
          <Input ltr type="email" label={fa.customers.email} required error={errors.email?.message} {...register('email')} />
          <div className="span-2">
            <Textarea label={fa.customers.address} rows={3} error={errors.address?.message} {...register('address')} />
          </div>
        </FormGrid>
      </FormSection>
    </>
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
      icon={<BuildingIcon />}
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
