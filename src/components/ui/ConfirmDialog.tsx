import { useState, type ReactNode } from 'react';
import { fa } from '@/i18n/fa';
import { Button } from './Button';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  busy?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export const ConfirmDialog = ({
  open, title, message, confirmLabel = fa.common.confirm, cancelLabel = fa.common.cancel,
  tone = 'danger', busy = false, onConfirm, onCancel,
}: ConfirmDialogProps) => {
  const [pending, setPending] = useState(false);
  const isBusy = busy || pending;

  const confirm = async () => {
    setPending(true);
    try { await onConfirm(); } finally { setPending(false); }
  };

  return (
    <Modal
      open={open}
      size="sm"
      title={title}
      onClose={onCancel}
      busy={isBusy}
      footer={(
        <>
          <Button variant="secondary" onClick={onCancel} disabled={isBusy}>{cancelLabel}</Button>
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} loading={isBusy} onClick={() => { void confirm(); }}>
            {confirmLabel}
          </Button>
        </>
      )}
    >
      <p>{message}</p>
    </Modal>
  );
};
