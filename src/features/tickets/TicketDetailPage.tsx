import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useParams } from 'react-router-dom';
import { yupResolver } from '@hookform/resolvers/yup';
import { useQuery } from '@tanstack/react-query';
import styled from 'styled-components';
import * as yup from 'yup';
import { ApiRequestError } from '@/api/errors';
import { queryKeys } from '@/api/queryKeys';
import { Can, useAuth, usePermission } from '@/auth';
import { RoleBadge, ChatWaitingStateBadge, TicketPriorityBadge, TicketStatusBadge } from '@/components/domain/Badges';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EditIcon } from '@/components/ui/icons';
import { Textarea } from '@/components/ui/Input';
import { Card, PageHeader } from '@/components/ui/Layout';
import { Select } from '@/components/ui/Select';
import { LoadingBlock } from '@/components/ui/Spinner';
import { EmptyState, ErrorState } from '@/components/ui/StateViews';
import { useDisclosure } from '@/hooks';
import { staffOptions } from '@/services/optionsService';
import { fa } from '@/i18n/fa';
import { ticketService } from '@/services';
import type { TicketComment, TicketDetail } from '@/types';
import { formatJalaliDateTime } from '@/utils/format';
import { FileDropzone, formatBytes } from '@/data-table/components/fileDropzone';
import { attachmentService } from '@/services/attachmentService';
import { useToast } from '@/components/ui/ToastContext';
import { getErrorMessage } from '@/api/errors';
import {
  ALLOWED_TYPES, ALLOWED_TYPE_LABELS, MAX_ATTACHMENT_FILES, MAX_COMMENT_LENGTH, MAX_FILE_BYTES, MAX_FILE_MB, v,
} from '@/utils/validation';
import { TicketFormModal } from './TicketFormModal';
import { buildTicketInfoPresentation, isCustomerViewer } from './ticketPresentation';
import {
  canAssignTicket, canCloseTicket, canResolveTicket, isClosedStatus, showChatWaitingState,
} from './ticketLifecycle';
import { useTicketMutations } from './useTicketMutations';

const Layout = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.spacing[5]};
  ${({ theme }) => theme.media.up.lg} { grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); align-items: start; }
`;
const Column = styled.div`display: grid; gap: ${({ theme }) => theme.spacing[5]};`;
const Heading = styled.h2`font-size: ${({ theme }) => theme.typography.size.lg}; margin-block-end: ${({ theme }) => theme.spacing[4]};`;
const Hint = styled.p`font-size: ${({ theme }) => theme.typography.size.xs}; color: ${({ theme }) => theme.colors.textMuted}; margin-block-end: ${({ theme }) => theme.spacing[3]};`;

const Description = styled.p`white-space: pre-wrap; line-height: ${({ theme }) => theme.typography.lineHeight.relaxed};`;

const Facts = styled.dl`
  display: grid;
  grid-template-columns: auto 1fr;
  gap: ${({ theme }) => `${theme.spacing[2]} ${theme.spacing[4]}`};
  font-size: ${({ theme }) => theme.typography.size.sm};
  dt { color: ${({ theme }) => theme.colors.textMuted}; }
  dd { margin: 0; text-align: end; }
`;

const Bubble = styled.article<{ $internal: boolean; $staff: boolean }>`
  padding: ${({ theme }) => theme.spacing[4]};
  margin-block-end: ${({ theme }) => theme.spacing[3]};
  border: 1px solid ${({ theme, $internal }) => ($internal ? theme.tones.warning.border : theme.colors.border)};
  border-radius: ${({ theme }) => theme.radius.lg};
  background: ${({ theme, $internal, $staff }) => ($internal ? theme.tones.warning.bg : $staff ? theme.colors.bg : theme.colors.surface)};
  header { display: flex; flex-wrap: wrap; align-items: center; gap: ${({ theme }) => theme.spacing[2]}; margin-block-end: ${({ theme }) => theme.spacing[2]}; font-size: ${({ theme }) => theme.typography.size.sm}; }
  time { margin-inline-start: auto; color: ${({ theme }) => theme.colors.textMuted}; font-size: ${({ theme }) => theme.typography.size.xs}; }
  p { white-space: pre-wrap; }
`;

const ButtonRow = styled.div`display: flex; flex-wrap: wrap; gap: ${({ theme }) => theme.spacing[2]};`;
const AssignRow = styled.div`display: grid; gap: ${({ theme }) => theme.spacing[3]};`;
const Counter = styled.p<{ $over: boolean }>`
  margin-block-start: ${({ theme }) => theme.spacing[1]};
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme, $over }) => ($over ? theme.colors.danger : theme.colors.textMuted)};
  text-align: end;
`;

const CommentItem = ({ comment }: { comment: TicketComment }) => {
  const toast = useToast();
  return (
  <Bubble $internal={comment.internal} $staff={comment.authorRole !== 'CUSTOMER'}>
    <header>
      <strong>{comment.authorName}</strong>
      <RoleBadge role={comment.authorRole} />
      {comment.internal && <Badge tone="warning">{fa.tickets.internalBadge}</Badge>}
      <time dateTime={comment.createdAt}>{formatJalaliDateTime(comment.createdAt)}</time>
    </header>
    <p>{comment.body}</p>
    {comment.attachments?.map(file => (
      <Button key={file.id} variant="ghost" size="sm" onClick={() => {
        void attachmentService.download(comment.ticketId, file).catch(error => toast.error(getErrorMessage(error)));
      }}>
        <bdi>{file.fileName}</bdi> · {formatBytes(file.size)}
      </Button>
    ))}
  </Bubble>
  );
};

const composerSchema = yup.object({ body: v.text(MAX_COMMENT_LENGTH) });
type ComposerForm = yup.InferType<typeof composerSchema>;
const composerResolver = yupResolver(composerSchema);

interface ComposerProps { ticketId: number; internal: boolean; placeholder: string; submitLabel: string }

const Composer = ({ ticketId, internal, placeholder, submitLabel }: ComposerProps) => {
  const [files, setFiles] = useState<File[]>([]);
  const [batch, setBatch] = useState(0);
  const { addComment } = useTicketMutations();
  const { register, handleSubmit, reset, watch, formState: { errors, isSubmitting } } = useForm<ComposerForm>({
    resolver: composerResolver,
    defaultValues: { body: '' },
  });
  const textareaId = useId();
  const counterId = useId();
  const bodyLength = (watch('body') ?? '').trim().length;
  const describedByIds = [counterId, errors.body?.message ? `${textareaId}-error` : null].filter(Boolean).join(' ');

  const submit = handleSubmit(async ({ body }) => {
    try {
      await addComment.mutateAsync({ id: ticketId, payload: { body, internal }, files });
      setFiles([]);
      setBatch(previous => previous + 1);
      reset({ body: '' });
    } catch { /* error toast is shown by the mutation hook; keep the text */ }
  });

  return (
    <form onSubmit={(event) => { void submit(event); }} noValidate>
      <Textarea
        id={textareaId}
        aria-label={placeholder}
        aria-describedby={describedByIds}
        placeholder={placeholder}
        rows={3}
        error={errors.body?.message}
        {...register('body')}
      />
      <Counter id={counterId} aria-live="polite" $over={bodyLength > MAX_COMMENT_LENGTH}>
        {fa.tickets.commentCharCount(bodyLength, MAX_COMMENT_LENGTH)}
      </Counter>
      {!internal && (
        <>
          <Hint>{fa.tickets.attachmentsHint(MAX_ATTACHMENT_FILES, MAX_FILE_MB, ALLOWED_TYPE_LABELS)}</Hint>
          <fieldset disabled={isSubmitting} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
            <FileDropzone
              key={batch}
              disabled={isSubmitting}
              accept={ALLOWED_TYPES}
              maxFiles={MAX_ATTACHMENT_FILES}
              maxFileSize={MAX_FILE_BYTES}
              onFilesChange={setFiles}
            />
          </fieldset>
        </>
      )}
      <div style={{ marginBlockStart: '0.75rem' }}>
        <Button type="submit" loading={isSubmitting}>{submitLabel}</Button>
      </div>
    </form>
  );
};

/** Public reply composer (internal notes have their own composer in the notes card). */
const ReplyComposer = ({ ticketId }: { ticketId: number }) => <Composer ticketId={ticketId} internal={false} placeholder={fa.tickets.replyPlaceholder} submitLabel={fa.tickets.sendReply} />;

const Body = ({ ticket }: { ticket: TicketDetail }) => {
  const { user } = useAuth();
  const { can } = usePermission();
  const { resolve, close, assign } = useTicketMutations();
  const editModal = useDisclosure();
  const staff = useQuery({ ...staffOptions, enabled: can('tickets.assign') && !isClosedStatus(ticket.status) });
  const [assigneeDraft, setAssigneeDraft] = useState<string | null>(null);
  const [resolveOpen, setResolveOpen] = useState(false);
  const [closeOpen, setCloseOpen] = useState(false);
  const isCustomer = isCustomerViewer(user);
  const closed = isClosedStatus(ticket.status);
  const info = buildTicketInfoPresentation({
    ticket,
    viewer: user,
    unassignedLabel: fa.common.unassigned,
    emptyValue: '—',
    placeholders: [fa.tickets.unassign, fa.common.none, fa.tickets.noContract],
  });

  const publicComments = ticket.comments.filter((c) => !c.internal);
  const notes = ticket.comments.filter((c) => c.internal);
  const assigneeValue = assigneeDraft ?? String(ticket.assigneeId ?? '');
  const assigneeChanged = assigneeValue !== String(ticket.assigneeId ?? '');
  const canResolve = canResolveTicket({
    status: ticket.status, role: user?.role, canChangeStatus: can('tickets.changeStatus'),
  });
  const canClose = canCloseTicket({
    status: ticket.status, role: user?.role, canChangeStatus: can('tickets.changeStatus'),
  });
  const canAssign = can('tickets.assign') && canAssignTicket(ticket.status);
  const showManagementCard = !closed && (canResolve || canClose || canAssign);

  return (
    <>
      <PageHeader
        title={`${ticket.title}`}
        subtitle={ticket.code}
        actions={(
          <>
            {!closed && (
              <Can permission="tickets.edit">
                <Button variant="secondary" icon={<EditIcon />} onClick={editModal.open}>{fa.common.edit}</Button>
              </Can>
            )}
            <Link to="/tickets">{fa.tickets.backToList}</Link>
          </>
        )}
      />

      {closed && <Alert tone="info">{fa.tickets.closedReadOnly}</Alert>}

      <Layout>
        <Column>
          <Card>
            <Heading>{fa.tickets.description}</Heading>
            <Description>{ticket.description}</Description>
          </Card>

          <Card>
            <Heading>{fa.tickets.conversation}</Heading>
            {publicComments.length === 0 ? (
              <EmptyState
                title={fa.tickets.noComments}
                hint={isCustomer && can('tickets.comment') && !closed ? fa.tickets.noCommentsCustomerHint : undefined}
              />
            ) : publicComments.map((c) => <CommentItem key={c.id} comment={c} />)}
            {!closed && <Can permission="tickets.comment"><ReplyComposer ticketId={ticket.id} /></Can>}
          </Card>

          {!isCustomer && (
            <Can permission="tickets.internalNotes">
              <Card>
                <Heading>{fa.tickets.internalNotes}</Heading>
                <Hint>{fa.tickets.internalHint}</Hint>
                {notes.length === 0 ? <EmptyState title={fa.tickets.noInternalNotes} /> : notes.map((c) => <CommentItem key={c.id} comment={c} />)}
                {!closed && (
                  <Can permission="tickets.comment">
                    <Composer ticketId={ticket.id} internal placeholder={fa.tickets.notePlaceholder} submitLabel={fa.tickets.addNote} />
                  </Can>
                )}
              </Card>
            </Can>
          )}
        </Column>

        <Column>
          <Card>
            <Heading>{fa.tickets.info}</Heading>
            <Facts>
              {info.showStatus && (
                <><dt>{fa.tickets.status}</dt><dd><TicketStatusBadge status={ticket.status} /></dd></>
              )}
              {showChatWaitingState(ticket) && (
                <><dt>{fa.tickets.chatWaitingState}</dt><dd><ChatWaitingStateBadge state={ticket.chatWaitingState} /></dd></>
              )}
              {info.showPriority && (
                <><dt>{fa.tickets.priority}</dt><dd><TicketPriorityBadge priority={ticket.priority} /></dd></>
              )}
              <dt>{fa.tickets.category}</dt><dd>{ticket.categoryName}</dd>
              {info.showCustomer && (
                <><dt>{fa.tickets.customer}</dt><dd>{ticket.customerName}</dd></>
              )}
              {info.showContract && (
                <><dt>{fa.tickets.contract}</dt><dd className="ltr">{info.contractValue}</dd></>
              )}
              {info.showAssignee && (
                <><dt>{fa.tickets.assignee}</dt><dd>{info.assigneeValue}</dd></>
              )}
              {info.showCreatedBy && (
                <><dt>{fa.tickets.createdBy}</dt><dd>{info.createdByValue}</dd></>
              )}
              <dt>{fa.common.createdAt}</dt><dd>{formatJalaliDateTime(ticket.createdAt)}</dd>
              <dt>{fa.common.updatedAt}</dt><dd>{formatJalaliDateTime(ticket.updatedAt)}</dd>
            </Facts>
          </Card>

          {info.showManagementControls && showManagementCard && (
            <Can anyOf={['tickets.changeStatus', 'tickets.assign']}>
              <Card>
                <Heading>{fa.tickets.statusSection}</Heading>
                {(canResolve || canClose) && (
                  <ButtonRow>
                    {canResolve && (
                      <Button
                        size="sm"
                        variant="secondary"
                        loading={resolve.isPending}
                        disabled={resolve.isPending || close.isPending}
                        onClick={() => setResolveOpen(true)}
                      >
                        {fa.tickets.resolveAction}
                      </Button>
                    )}
                    {canClose && (
                      <Button
                        size="sm"
                        variant="danger"
                        loading={close.isPending}
                        disabled={resolve.isPending || close.isPending}
                        onClick={() => setCloseOpen(true)}
                      >
                        {fa.tickets.closeAction}
                      </Button>
                    )}
                  </ButtonRow>
                )}

                {canAssign && (
                  <Can permission="tickets.assign">
                    <AssignRow style={{ marginBlockStart: canResolve || canClose ? '1.25rem' : 0 }}>
                      <Select
                        label={fa.tickets.assign}
                        placeholder={fa.common.unassigned}
                        options={staff.data?.map(({ label, value }) => ({ label, value })) ?? []}
                        value={assigneeValue}
                        onChange={(event) => setAssigneeDraft(event.target.value)}
                      />
                      <div>
                        <Button
                          size="sm"
                          disabled={!assigneeChanged}
                          loading={assign.isPending}
                          onClick={() => assign.mutate(
                            { id: ticket.id, assigneeId: assigneeValue === '' ? null : Number(assigneeValue) },
                            { onSuccess: () => setAssigneeDraft(null) },
                          )}
                        >
                          {fa.tickets.assignAction}
                        </Button>
                      </div>
                    </AssignRow>
                  </Can>
                )}
              </Card>
            </Can>
          )}
        </Column>
      </Layout>
      <TicketFormModal open={editModal.isOpen} ticket={ticket} onClose={editModal.close} />
      <ConfirmDialog
        open={resolveOpen}
        title={fa.tickets.resolveConfirmTitle}
        message={fa.tickets.resolveConfirm(ticket.code)}
        confirmLabel={fa.tickets.resolveAction}
        tone="primary"
        busy={resolve.isPending}
        onCancel={() => setResolveOpen(false)}
        onConfirm={async () => {
          try {
            await resolve.mutateAsync({ id: ticket.id });
            setResolveOpen(false);
          } catch { /* error toast is shown by the mutation hook */ }
        }}
      />
      <ConfirmDialog
        open={closeOpen}
        title={fa.tickets.closeConfirmTitle}
        message={fa.tickets.closeConfirm(ticket.code)}
        confirmLabel={fa.tickets.closeAction}
        tone="danger"
        busy={close.isPending}
        onCancel={() => setCloseOpen(false)}
        onConfirm={async () => {
          try {
            await close.mutateAsync({ id: ticket.id });
            setCloseOpen(false);
          } catch { /* error toast is shown by the mutation hook */ }
        }}
      />
    </>
  );
};

export const TicketDetailPage = () => {
  const { id } = useParams();
  const ticketId = Number(id);
  const valid = Number.isInteger(ticketId) && ticketId > 0;
  const query = useQuery({
    queryKey: queryKeys.tickets.detail(ticketId),
    queryFn: () => ticketService.get(ticketId),
    enabled: valid,
  });

  if (!valid || (query.error instanceof ApiRequestError && query.error.status === 404)) {
    return <ErrorState title={fa.tickets.notFound} hint="" />;
  }
  if (query.isPending) return <LoadingBlock />;
  if (query.isError) return <ErrorState onRetry={() => { void query.refetch(); }} />;
  return <Body key={ticketId} ticket={query.data} />;
};
