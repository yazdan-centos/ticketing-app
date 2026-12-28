import type { NotificationAudience, Role, TicketReplyNotification } from '@/types';
import type { NotificationConsent } from './consent';

export interface NotificationViewer {
  id: number;
  role: Role;
}

/**
 * Decides which audience the signed-in viewer belongs to for a notification.
 * - Customers hear about staff replies (legacy events without authorRole assumed staff replies).
 * - Experts hear about customer replies only on tickets assigned to them.
 * - Managers and admins hear about customer replies on unassigned or HIGH/URGENT tickets.
 */
export const resolveNotificationAudience = (
  viewer: NotificationViewer,
  notification: TicketReplyNotification,
): NotificationAudience | null => {
  if (viewer.role === 'CUSTOMER') {
    return notification.authorRole === 'CUSTOMER' ? null : 'CUSTOMER';
  }
  if (notification.authorRole !== 'CUSTOMER') return null;
  if (viewer.role === 'EXPERT') {
    return notification.assigneeId === viewer.id ? 'EXPERT' : null;
  }
  const unassigned = notification.assigneeId === null;
  const highPriority = notification.priority === 'HIGH' || notification.priority === 'URGENT';
  return unassigned || highPriority ? 'MANAGER' : null;
};

/** Customer toasts stay behind explicit consent; staff notifications are operational and always shown. */
export const canNotifyViewer = (
  viewer: NotificationViewer,
  notification: TicketReplyNotification,
  consent: NotificationConsent | null,
): NotificationAudience | null => {
  const audience = resolveNotificationAudience(viewer, notification);
  if (!audience) return null;
  if (audience === 'CUSTOMER' && consent !== 'granted') return null;
  return audience;
};
