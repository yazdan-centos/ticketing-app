import { useMemo } from 'react';
import { yupResolver } from '@hookform/resolvers/yup';
import type { UseFormReturn } from 'react-hook-form';
import * as yup from 'yup';
import { ModalForm } from '@/components/form';
import { Checkbox } from '@/components/ui/Checkbox';
import { Input, Textarea } from '@/components/ui/Input';
import { fa } from '@/i18n/fa';
import type { Category, CategoryRequest } from '@/types';
import { v } from '@/utils/validation';

const schema = yup.object({
  name: v.text(80),
  description: v.optionalText(300),
  active: yup.boolean().required(),
});
type CategoryForm = yup.InferType<typeof schema>;
const resolver = yupResolver(schema);

const Fields = ({ form }: { form: UseFormReturn<CategoryForm> }) => {
  const { register, formState: { errors } } = form;
  return (
    <>
      <Input label={fa.categories.name} required error={errors.name?.message} {...register('name')} />
      <Textarea label={fa.categories.description} rows={3} error={errors.description?.message} {...register('description')} />
      <Checkbox label={fa.common.active} {...register('active')} />
    </>
  );
};

interface Props {
  open: boolean;
  category: Category | null;
  onClose: () => void;
  onSubmit: (id: number | null, payload: CategoryRequest) => Promise<unknown>;
}

export const CategoryFormModal = ({ open, category, onClose, onSubmit }: Props) => {
  const defaults = useMemo<CategoryForm>(
    () => ({ name: category?.name ?? '', description: category?.description ?? '', active: category?.active ?? true }),
    [category],
  );
  return (
    <ModalForm<CategoryForm>
      open={open}
      size="sm"
      title={category ? fa.categories.editTitle : fa.categories.createTitle}
      resolver={resolver}
      defaultValues={defaults}
      onClose={onClose}
      onSubmit={(values) => onSubmit(category?.id ?? null, {
        name: values.name, description: values.description || null, active: values.active,
      })}
    >
      {(form) => <Fields form={form} />}
    </ModalForm>
  );
};
