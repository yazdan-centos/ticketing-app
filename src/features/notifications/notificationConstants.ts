import type { NotificationAudience } from '@/types';

/** Toast palette per recipient kind: manager = purple, expert = blue, customer = orange. */
export const NOTIFICATION_TONE_BY_AUDIENCE: Record<NotificationAudience, 'purple' | 'blue' | 'orange'> = {
  MANAGER: 'purple',
  EXPERT: 'blue',
  CUSTOMER: 'orange',
};
