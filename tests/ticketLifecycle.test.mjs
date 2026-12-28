import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAT_WAITING_STATES, TICKET_STATUSES } from '../src/types/domain.ts';
import {
  canAssignTicket, canCloseTicket, canMutateTicket, canResolveTicket, isClosedStatus, isStaffRole,
  showChatWaitingState,
} from '../src/features/tickets/ticketLifecycle.ts';
import { chatWaitingTone, ticketStatusTone } from '../src/theme/tones.ts';

test('persisted ticket statuses exclude chat waiting states', () => {
  assert.deepEqual([...TICKET_STATUSES], ['OPEN', 'UNASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']);
  assert.deepEqual([...CHAT_WAITING_STATES], ['NONE', 'WAITING_CUSTOMER', 'WAITING_SUPPORT']);
  assert.equal(TICKET_STATUSES.includes('WAITING_CUSTOMER'), false);
  assert.equal(TICKET_STATUSES.includes('WAITING_SUPPORT'), false);
  for (const status of TICKET_STATUSES) assert.ok(ticketStatusTone[status]);
  for (const state of CHAT_WAITING_STATES) assert.ok(chatWaitingTone[state]);
});

test('closed tickets are read-only for every mutation control', () => {
  assert.equal(isClosedStatus('CLOSED'), true);
  assert.equal(isClosedStatus('RESOLVED'), false);
  assert.equal(canMutateTicket('CLOSED'), false);
  assert.equal(canAssignTicket('CLOSED'), false);
  for (const status of TICKET_STATUSES.filter((value) => value !== 'CLOSED')) {
    assert.equal(canMutateTicket(status), true);
    assert.equal(canAssignTicket(status), true);
  }
});

test('resolve and close require a staff role with the changeStatus permission', () => {
  assert.equal(isStaffRole('ADMIN'), true);
  assert.equal(isStaffRole('MANAGER'), true);
  assert.equal(isStaffRole('EXPERT'), true);
  assert.equal(isStaffRole('CUSTOMER'), false);

  for (const status of ['OPEN', 'UNASSIGNED', 'IN_PROGRESS']) {
    assert.equal(canResolveTicket({ status, role: 'EXPERT', canChangeStatus: true }), true);
    assert.equal(canCloseTicket({ status, role: 'EXPERT', canChangeStatus: true }), true);
  }
  assert.equal(canResolveTicket({ status: 'RESOLVED', role: 'EXPERT', canChangeStatus: true }), false);
  assert.equal(canResolveTicket({ status: 'CLOSED', role: 'EXPERT', canChangeStatus: true }), false);
  assert.equal(canCloseTicket({ status: 'RESOLVED', role: 'MANAGER', canChangeStatus: true }), true);
  assert.equal(canCloseTicket({ status: 'CLOSED', role: 'ADMIN', canChangeStatus: true }), false);

  assert.equal(canResolveTicket({ status: 'IN_PROGRESS', role: 'CUSTOMER', canChangeStatus: true }), false);
  assert.equal(canCloseTicket({ status: 'IN_PROGRESS', role: 'CUSTOMER', canChangeStatus: true }), false);
  assert.equal(canResolveTicket({ status: 'IN_PROGRESS', role: 'EXPERT', canChangeStatus: false }), false);
  assert.equal(canCloseTicket({ status: 'IN_PROGRESS', role: 'ADMIN', canChangeStatus: false }), false);
});

test('chat waiting state is displayed separately only while the ticket is in progress', () => {
  assert.equal(showChatWaitingState({ status: 'IN_PROGRESS', chatWaitingState: 'WAITING_CUSTOMER' }), true);
  assert.equal(showChatWaitingState({ status: 'IN_PROGRESS', chatWaitingState: 'WAITING_SUPPORT' }), true);
  assert.equal(showChatWaitingState({ status: 'IN_PROGRESS', chatWaitingState: 'NONE' }), false);
  assert.equal(showChatWaitingState({ status: 'RESOLVED', chatWaitingState: 'WAITING_CUSTOMER' }), false);
  assert.equal(showChatWaitingState({ status: 'CLOSED', chatWaitingState: 'WAITING_SUPPORT' }), false);
});
