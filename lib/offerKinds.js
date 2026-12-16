import { formatDate } from '@/lib/format';

export const KINDS = {
  discount: 'Discount',
  credits: 'Free credits',
  trial: 'Free trial',
  free: 'Free access',
  launch: 'New launch',
  other: 'Offer',
};
export const KIND_IDS = Object.keys(KINDS);

const DAY = 86400000;

// Whole days left, counting the end date itself. null means "no end date", negative means ended.
export function daysLeft(o, now = Date.now()) {
  if (!o.ends_on) return null;
  return Math.ceil((new Date(`${o.ends_on}T23:59:59Z`).getTime() - now) / DAY);
}

export const isActive = (o, now = Date.now()) => {
  const d = daysLeft(o, now);
  return d == null || d >= 0;
};

export function endLabel(o, now = Date.now()) {
  const d = daysLeft(o, now);
  if (d == null) return 'No end date listed';
  if (d < 0) return `Ended ${formatDate(o.ends_on)}`;
  if (d === 0) return 'Ends today';
  if (d === 1) return 'Ends tomorrow';
  if (d <= 14) return `${d} days left`;
  return `Ends ${formatDate(o.ends_on)}`;
}
