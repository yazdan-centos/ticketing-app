import { useMemo } from 'react';
import { yupResolver } from '@hookform/resolvers/yup';
import type { UseFormReturn } from 'react-hook-form';
import * as yup from 'yup';
import { CheckboxCard, FormSection, ModalForm } from '@/components/form';
import { Input, Textarea } from '@/components/ui/Input';
import { Stack } from '@/components/ui/Layout';
import { TagIcon } from '@/components/ui/icons';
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
    <FormSection
      icon={<TagIcon size={16} />}
      title={fa.categories.infoSection}
      hint={fa.categories.infoHint}
    >
      <Stack $gap={4}>
        <Input label={fa.categories.name} required error={errors.name?.message} {...register('name')} />
        <Textarea label={fa.categories.description} rows={3} error={errors.description?.message} {...register('description')} />
        <CheckboxCard label={fa.common.active} hint={fa.categories.activeHint} {...register('active')} />
      </Stack>
    </FormSection>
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
      icon={<TagIcon />}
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
