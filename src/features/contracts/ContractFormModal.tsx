import { useMemo } from 'react';
import { yupResolver } from '@hookform/resolvers/yup';
import { Controller, type UseFormReturn } from 'react-hook-form';
import * as yup from 'yup';
import { CheckboxCard, FileInput, FormSection, ModalForm, ReadOnlyField } from '@/components/form';
import { getErrorMessage } from '@/api/errors';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/ToastContext';
import { attachmentService } from '@/services/attachmentService';
import { Input } from '@/components/ui/Input';
import { JalaliDateInput } from '@/components/ui/JalaliDateInput';
import { FormGrid } from '@/components/ui/Layout';
import { AsyncSelect } from '@/components/ui/AsyncSelect';
import { BuildingIcon, FileTextIcon, InfoIcon } from '@/components/ui/icons';
import { customerOptions } from '@/services/optionsService';
import { isContractScan, maxScanBytes } from '@/services/contractScan';
import { fa } from '@/i18n/fa';
import type { Contract, ContractRequest, ContractStatus } from '@/types';
import { todayIso } from '@/utils/format';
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
  suspended: yup.boolean().required(),
  scan: yup.mixed<File>().nullable().defined().test('scan', async (file, context) => {
    if (!file) return true;
    if (file.size > maxScanBytes) return context.createError({ message: fa.contracts.scanTooLarge });
    return (await isContractScan(file)) || context.createError({ message: fa.contracts.scanInvalid });
  }),
});
type ContractForm = yup.InferType<typeof schema>;
const resolver = yupResolver(schema);

const resolveStatus = ({ suspended, startDate, endDate }: ContractForm): ContractStatus => {
  if (suspended) return 'SUSPENDED';
  const today = todayIso();
  return startDate <= today && today <= endDate ? 'ACTIVE' : 'EXPIRED';
};

const Fields = ({ form, contract }: { form: UseFormReturn<ContractForm>; contract: Contract | null }) => {
  const toast = useToast();
  const filename = contract?.scanFilename;
  const { register, control, trigger, formState: { errors, touchedFields } } = form;
  return (
    <>
      <FormSection
        icon={<FileTextIcon size={16} />}
        title={fa.contracts.infoSection}
        hint={fa.contracts.infoHint}
      >
        <FormGrid>
          <Input ltr label={fa.contracts.code} required error={errors.code?.message} {...register('code')} />
          <Input label={fa.contracts.contractTitle} required error={errors.title?.message} {...register('title')} />
          <div className="span-2">
            {contract ? (
              <ReadOnlyField label={fa.contracts.customer} icon={<BuildingIcon size={18} />}>
                <bdi>{contract.customerName}</bdi>
              </ReadOnlyField>
            ) : (
              <AsyncSelect control={control} name="customerId" label={fa.contracts.customer} required source={customerOptions} />
            )}
          </div>
        </FormGrid>
      </FormSection>
      <FormSection
        icon={<InfoIcon size={16} />}
        title={fa.contracts.periodSection}
        hint={fa.contracts.periodHint}
      >
        <FormGrid>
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
        </FormGrid>
      </FormSection>
      <FormSection
        icon={<FileTextIcon size={16} />}
        title={fa.contracts.docsSection}
        hint={fa.contracts.docsHint}
      >
        <FormGrid>
          <div className="span-2">
            <Controller
              name="scan"
              control={control}
              render={({ field }) => (
                <FileInput
                  accept=".pdf,.jpg"
                  label={fa.contracts.scan}
                  hint={fa.contracts.scanHint}
                  error={errors.scan?.message}
                  name={field.name}
                  ref={field.ref}
                  onBlur={field.onBlur}
                  onChange={(event) => {
                    field.onChange(event.target.files?.[0] ?? null);
                    void trigger('scan');
                  }}
                />
              )}
            />
            {contract && filename && (
              <Button
                variant="ghost"
                size="sm"
                style={{ textDecoration: 'underline', marginBlockStart: '0.25rem' }}
                onClick={() => void attachmentService.downloadScan(contract.id, filename)
                  .catch(error => toast.error(getErrorMessage(error)))}
              >
                {fa.contracts.downloadScan}
              </Button>
            )}
          </div>
        </FormGrid>
        <CheckboxCard label={fa.contractStatus.SUSPENDED} hint={fa.contracts.suspendedHint} {...register('suspended')} />
      </FormSection>
    </>
  );
};

interface Props {
  open: boolean;
  contract: Contract | null;
  onClose: () => void;
  onSubmit: (id: number | null, payload: ContractRequest & { scan?: File }) => Promise<Contract>;
}

export const ContractFormModal = ({ open, contract, onClose, onSubmit }: Props) => {
  const defaults = useMemo<Partial<ContractForm>>(() => ({
    code: contract?.code ?? '',
    title: contract?.title ?? '',
    customerId: contract?.customerId,
    startDate: contract?.startDate ?? '',
    endDate: contract?.endDate ?? '',
    suspended: contract?.status === 'SUSPENDED',
    scan: null,
  }), [contract]);

  return (
    <ModalForm<ContractForm, Contract>
      open={open}
      icon={<FileTextIcon />}
      title={contract ? fa.contracts.editTitle : fa.contracts.createTitle}
      resolver={resolver}
      defaultValues={defaults}
      onClose={onClose}
      onSubmit={(values) => onSubmit(contract?.id ?? null, {
        code: values.code, title: values.title, customerId: contract?.customerId ?? values.customerId, startDate: values.startDate,
        endDate: values.endDate, sla: contract?.sla ?? 'STANDARD', status: resolveStatus(values),
        ...(values.scan && { scan: values.scan }),
      })}
    >
      {(form) => <Fields form={form} contract={contract} />}
    </ModalForm>
  );
};
