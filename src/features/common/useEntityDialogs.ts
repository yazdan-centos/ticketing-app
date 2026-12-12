import { useCallback, useState } from 'react';

/** Open/close state for the create-edit modal and the delete confirmation of a CRUD screen. */
export const useEntityDialogs = <T>() => {
  const [form, setForm] = useState<{ open: boolean; entity: T | null }>({ open: false, entity: null });
  const [deleteTarget, setDeleteTarget] = useState<T | null>(null);

  const openCreate = useCallback(() => setForm({ open: true, entity: null }), []);
  const openEdit = useCallback((entity: T) => setForm({ open: true, entity }), []);
  const closeForm = useCallback(() => setForm((current) => ({ ...current, open: false })), []);
  const askDelete = useCallback((entity: T) => setDeleteTarget(entity), []);
  const cancelDelete = useCallback(() => setDeleteTarget(null), []);

  return { form, openCreate, openEdit, closeForm, deleteTarget, askDelete, cancelDelete };
};
