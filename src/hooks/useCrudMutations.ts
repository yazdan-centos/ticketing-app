import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { getErrorMessage } from '@/api/errors';
import { useToast } from '@/components/ui/ToastContext';
import { fa } from '@/i18n/fa';
import type { CrudService } from '@/services/crud';
import type { PageParams } from '@/types';

interface Options<T, Req, F extends PageParams> {
  service: CrudService<T, Req, F>;
  /** Root key of the entity (`queryKeys.users.all`) – every list/detail/option query under it is invalidated. */
  rootKey: QueryKey;
  /** Persian entity name used in toasts (`fa.entities.user`). */
  entityLabel: string;
  /** Other caches that depend on this entity (e.g. contracts when a customer is renamed). */
  alsoInvalidate?: readonly QueryKey[];
}

/**
 * A custom hook that provides CRUD mutation functions (create, update, remove) for a given entity.
 * It automatically invalidates the relevant queries and shows success/error toasts.
 * @template T The type of the entity.
 * @template Req The type of the request payload for create/update operations.
 * @template F The type of the page parameters for list/detail queries (default is PageParams).
 * @param options Configuration options for the hook, including the service, root query key, entity label, and additional queries to invalidate.
 * @returns An object containing the mutation functions: create, update, and remove.
 */
export const useCrudMutations = <T, Req, F extends PageParams = PageParams>({
  service, rootKey, entityLabel, alsoInvalidate = [],
}: Options<T, Req, F>) => {
  const queryClient = useQueryClient();
  const toast = useToast();

  const invalidate = async (): Promise<void> => {
    await Promise.all([rootKey, ...alsoInvalidate].map((queryKey) => queryClient.invalidateQueries({ queryKey })));
  };

  const create = useMutation({
    mutationFn: (payload: Req) => service.create(payload),
    onSuccess: async () => { await invalidate(); toast.success(fa.toast.created(entityLabel)); },
  });

  const update = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Req }) => service.update(id, payload),
    onSuccess: async () => { await invalidate(); toast.success(fa.toast.updated(entityLabel)); },
  });

  const remove = useMutation({
    mutationFn: (id: number) => service.remove(id),
    onSuccess: async () => { await invalidate(); toast.success(fa.toast.deleted(entityLabel)); },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });

  return { create, update, remove };
};
