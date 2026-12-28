import { useMemo } from 'react';
import { yupResolver } from '@hookform/resolvers/yup';
import type { UseFormReturn } from 'react-hook-form';
import * as yup from 'yup';
import { CheckboxCard, FormSection, ModalForm } from '@/components/form';
import { Input } from '@/components/ui/Input';
import { FormGrid } from '@/components/ui/Layout';
import { AsyncSelect } from '@/components/ui/AsyncSelect';
import { ShieldIcon, UsersIcon } from '@/components/ui/icons';
import { customerOptions } from '@/services/optionsService';
import { fa } from '@/i18n/fa';
import { ROLES, type Role, type User, type UserRequest } from '@/types';
import { v } from '@/utils/validation';

const buildSchema = (isEdit: boolean) => yup.object({
  username: v.username(),
  fullName: v.text(100),
  email: v.email(),
  phone: v.optionalPhone(),
  role: yup.string().oneOf(ROLES).required(),
  active: yup.boolean().required(),
  customerId: v.optionalId().when('role', {
    is: 'CUSTOMER',
    then: (schema) => schema.required(fa.validation.customerRequired),
  }),
  password: isEdit ? v.optionalPassword() : v.password(),
});
type UserForm = yup.InferType<ReturnType<typeof buildSchema>>;

const resolvers = { create: yupResolver(buildSchema(false)), edit: yupResolver(buildSchema(true)) };
const roleOptions = {
  queryKey: ['options', 'roles'],
  queryFn: async () => ROLES.map((value) => ({ label: fa.roles[value], value })),
};

interface FieldsProps {
  form: UseFormReturn<UserForm>;
  isEdit: boolean;
}

const Fields = ({ form, isEdit }: FieldsProps) => {
  const { register, control, watch, formState: { errors } } = form;
  const role = watch('role');
  return (
    <>
      <FormSection
        icon={<UsersIcon size={16} />}
        title={fa.users.personalSection}
        hint={fa.users.personalHint}
      >
        <FormGrid>
          <Input label={fa.users.fullName} required error={errors.fullName?.message} {...register('fullName')} />
          <Input ltr label={fa.users.username} required autoComplete="off" error={errors.username?.message} {...register('username')} />
          <Input ltr type="email" label={fa.users.email} required error={errors.email?.message} {...register('email')} />
          <Input ltr label={fa.users.phone} inputMode="tel" error={errors.phone?.message} {...register('phone')} />
        </FormGrid>
      </FormSection>
      <FormSection
        icon={<ShieldIcon size={16} />}
        title={fa.users.accessSection}
        hint={fa.users.accessHint}
      >
        <FormGrid>
          <AsyncSelect control={control} name="role" label={fa.users.role} required source={roleOptions} />
          {role === 'CUSTOMER' ? (
            <AsyncSelect control={control} name="customerId" label={fa.users.customer} required source={customerOptions} />
          ) : <div />}
        </FormGrid>
      </FormSection>
      <FormSection
        icon={<ShieldIcon size={16} />}
        title={fa.users.securitySection}
        hint={fa.users.securityHint}
      >
        <Input
          ltr
          type="password"
          label={fa.users.password}
          required={!isEdit}
          autoComplete="new-password"
          hint={isEdit ? fa.users.passwordEditHint : undefined}
          error={errors.password?.message}
          {...register('password')}
        />
        <CheckboxCard label={fa.common.active} hint={fa.users.activeHint} {...register('active')} />
      </FormSection>
    </>
  );
};

interface Props {
  open: boolean;
  user: User | null;
  onClose: () => void;
  onSubmit: (id: number | null, payload: UserRequest) => Promise<unknown>;
}

export const UserFormModal = ({ open, user, onClose, onSubmit }: Props) => {
  const isEdit = user !== null;
  const defaults = useMemo<Partial<UserForm>>(() => ({
    username: user?.username ?? '',
    fullName: user?.fullName ?? '',
    email: user?.email ?? '',
    phone: user?.phone ?? '',
    role: user?.role ?? 'EXPERT',
    active: user?.active ?? true,
    customerId: user?.customerId ?? null,
    password: '',
  }), [user]);

  return (
    <ModalForm<UserForm>
      open={open}
      icon={<UsersIcon />}
      title={isEdit ? fa.users.editTitle : fa.users.createTitle}
      resolver={isEdit ? resolvers.edit : resolvers.create}
      defaultValues={defaults}
      onClose={onClose}
      onSubmit={(values) => {
        const role: Role = values.role;
        return onSubmit(user?.id ?? null, {
          ...(user && { version: user.version }),
          username: values.username,
          fullName: values.fullName,
          email: values.email,
          phone: values.phone || null,
          role,
          active: values.active,
          customerId: role === 'CUSTOMER' ? values.customerId : null,
          password: values.password || undefined,
        });
      }}
    >
      {(form) => <Fields form={form} isEdit={isEdit} />}
    </ModalForm>
  );
};
