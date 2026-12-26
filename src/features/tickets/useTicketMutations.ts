import { useMutation, useQueryClient } from '@tanstack/react-query';
import { getErrorMessage } from '@/api/errors';
import { queryKeys } from '@/api/queryKeys';
import { useToast } from '@/components/ui/ToastContext';
import { fa } from '@/i18n/fa';
import { ticketService } from '@/services';
import type { CommentRequest, TicketRequest, TicketStatus } from '@/types';

/** Ticket mutations: every write refreshes the ticket lists/detail and the dashboard counters. */
export const useTicketMutations = () => {
  const queryClient = useQueryClient();
  const toast = useToast();

  const refresh = async (): Promise<void> => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.tickets.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.stats }),
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.workloads }),
    ]);
  };

  const create = useMutation({
    mutationFn: ({ payload, files, onProgress }: {
      payload: TicketRequest; files?: File[]; onProgress?: (percent: number) => void;
    }) => ticketService.create(payload, files, onProgress),
    onSuccess: async () => { await refresh(); toast.success(fa.toast.created(fa.entities.ticket)); },
  });

  const update = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: TicketRequest }) => ticketService.update(id, payload),
    onSuccess: async () => { await refresh(); toast.success(fa.toast.updated(fa.entities.ticket)); },
  });

  const remove = useMutation({
    mutationFn: (id: number) => ticketService.remove(id),
    onSuccess: async () => { await refresh(); toast.success(fa.toast.deleted(fa.entities.ticket)); },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });

  const addComment = useMutation({
    mutationFn: ({ id, payload, files }: { id: number; payload: CommentRequest; files?: File[] }) => ticketService.addComment(id, payload, files),
    onSuccess: async () => { await refresh(); toast.success(fa.toast.commentAdded); },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });

  const changeStatus = useMutation({
    mutationFn: ({ id, status }: { id: number; status: TicketStatus }) => ticketService.changeStatus(id, { status }),
    onSuccess: async () => { await refresh(); toast.success(fa.toast.statusChanged); },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });

  const assign = useMutation({
    mutationFn: ({ id, assigneeId }: { id: number; assigneeId: number | null }) => ticketService.assign(id, { assigneeId }),
    onSuccess: async () => { await refresh(); toast.success(fa.toast.assigned); },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });

  return { create, update, remove, addComment, changeStatus, assign };
};
