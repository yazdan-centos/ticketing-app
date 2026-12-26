import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTicketInfoPresentation, isCustomerViewer, isMeaningfulValue, isTicketCreator,
} from '../src/features/tickets/ticketPresentation.ts';
import { shouldShowRoleLabel } from '../src/utils/userPresentation.ts';

const baseTicket = {
  status: 'IN_PROGRESS',
  priority: 'URGENT',
  categoryName: 'شبکه',
  customerName: 'شرکت نمونه',
  contractId: 12,
  contractCode: 'CNT-1405-12',
  assigneeId: 4,
  assigneeName: 'علی رضایی',
  createdById: 7,
  createdByName: 'زهرا احمدی',
};

const customerViewer = { id: 7, fullName: 'زهرا احمدی', role: 'CUSTOMER' };
const staffViewer = { id: 2, fullName: 'مریم کارشناس', role: 'EXPERT' };
const labels = {
  unassignedLabel: 'تخصیص‌نیافته',
  emptyValue: '—',
  placeholders: ['بدون کارشناس', 'ندارد', 'بدون قرارداد'],
};

test('header hides the Customer role label for the signed-in customer', () => {
  assert.equal(shouldShowRoleLabel('CUSTOMER'), false);
  assert.equal(shouldShowRoleLabel('EXPERT'), true);
  assert.equal(shouldShowRoleLabel('ADMIN'), true);
  assert.equal(shouldShowRoleLabel('MANAGER'), true);
});

test('customer view hides priority, customer name, status controls and internal notes', () => {
  const view = buildTicketInfoPresentation({ ticket: baseTicket, viewer: customerViewer, ...labels });
  assert.equal(view.isCustomer, true);
  assert.equal(view.showStatus, true);
  assert.equal(view.showPriority, false);
  assert.equal(view.showCustomer, false);
  assert.equal(view.showManagementControls, false);
  assert.equal(view.showInternalNotes, false);
});

test('customer view hides an unassigned or placeholder assignee', () => {
  const noAssignee = buildTicketInfoPresentation({
    ticket: { ...baseTicket, assigneeId: null, assigneeName: null },
    viewer: customerViewer,
    ...labels,
  });
  assert.equal(noAssignee.showAssignee, false);
  assert.equal(noAssignee.assigneeValue, null);

  for (const placeholder of ['تخصیص‌نیافته', 'بدون کارشناس', 'Unassigned', '—', '  ']) {
    const view = buildTicketInfoPresentation({
      ticket: { ...baseTicket, assigneeName: placeholder },
      viewer: customerViewer,
      ...labels,
    });
    assert.equal(view.showAssignee, false, `placeholder "${placeholder}" should be hidden`);
  }

  const valid = buildTicketInfoPresentation({
    ticket: { ...baseTicket, assigneeName: ' علی رضایی ' },
    viewer: customerViewer,
    ...labels,
  });
  assert.equal(valid.showAssignee, true);
  assert.equal(valid.assigneeValue, 'علی رضایی');
});

test('customer view hides the created-by row when the viewer created the ticket', () => {
  const self = buildTicketInfoPresentation({ ticket: baseTicket, viewer: customerViewer, ...labels });
  assert.equal(self.showCreatedBy, false);
  assert.equal(self.createdByValue, null);

  const otherCreator = buildTicketInfoPresentation({
    ticket: { ...baseTicket, createdById: 99, createdByName: 'کاربر دیگر' },
    viewer: customerViewer,
    ...labels,
  });
  assert.equal(otherCreator.showCreatedBy, true);
  assert.equal(otherCreator.createdByValue, 'کاربر دیگر');
});

test('customer view keeps only meaningful contract codes', () => {
  const valid = buildTicketInfoPresentation({ ticket: baseTicket, viewer: customerViewer, ...labels });
  assert.equal(valid.showContract, true);
  assert.equal(valid.contractValue, 'CNT-1405-12');

  for (const [contractId, contractCode] of [[null, null], [12, null], [12, '  '], [12, '—'], [null, 'CNT-1']]) {
    const view = buildTicketInfoPresentation({
      ticket: { ...baseTicket, contractId, contractCode },
      viewer: customerViewer,
      ...labels,
    });
    assert.equal(view.showContract, false, `contract ${String(contractId)}/${String(contractCode)} should be hidden`);
  }
});

test('staff view preserves all ticket information and management affordances', () => {
  const view = buildTicketInfoPresentation({ ticket: baseTicket, viewer: staffViewer, ...labels });
  assert.equal(view.isCustomer, false);
  assert.equal(view.showStatus, true);
  assert.equal(view.showPriority, true);
  assert.equal(view.showCustomer, true);
  assert.equal(view.showContract, true);
  assert.equal(view.contractValue, 'CNT-1405-12');
  assert.equal(view.showAssignee, true);
  assert.equal(view.assigneeValue, 'علی رضایی');
  assert.equal(view.showCreatedBy, true);
  assert.equal(view.createdByValue, 'زهرا احمدی');
  assert.equal(view.showManagementControls, true);
  assert.equal(view.showInternalNotes, true);
});

test('staff view keeps existing unassigned and empty-contract placeholders', () => {
  const view = buildTicketInfoPresentation({
    ticket: { ...baseTicket, assigneeId: null, assigneeName: null, contractId: null, contractCode: null },
    viewer: staffViewer,
    ...labels,
  });
  assert.equal(view.showAssignee, true);
  assert.equal(view.assigneeValue, 'تخصیص‌نیافته');
  assert.equal(view.showContract, true);
  assert.equal(view.contractValue, '—');
});

test('viewer and value helpers handle nullish and placeholder input', () => {
  assert.equal(isCustomerViewer(null), false);
  assert.equal(isCustomerViewer(undefined), false);
  assert.equal(isCustomerViewer({ role: 'CUSTOMER' }), true);
  assert.equal(isCustomerViewer({ role: 'ADMIN' }), false);
  assert.equal(isMeaningfulValue('value'), true);
  assert.equal(isMeaningfulValue('—'), false);
  assert.equal(isMeaningfulValue(null), false);
  assert.equal(isTicketCreator(baseTicket, null), false);
});
