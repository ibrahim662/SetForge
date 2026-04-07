import { format, formatDistanceToNow, parseISO } from 'date-fns';

export function formatDate(date: Date | number | string): string {
  const d = typeof date === 'string' ? parseISO(date) : new Date(date);
  return format(d, 'MMM d, yyyy');
}

export function formatDateShort(date: Date | number | string): string {
  const d = typeof date === 'string' ? parseISO(date) : new Date(date);
  return format(d, 'MMM d');
}

export function formatTimeAgo(date: Date | number | string): string {
  const d = typeof date === 'string' ? parseISO(date) : new Date(date);
  return formatDistanceToNow(d, { addSuffix: true });
}

export function toISODate(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

export function formatDateCompact(date: Date | number | string): string {
  const d = typeof date === 'string' ? parseISO(date) : new Date(date);
  return format(d, 'EEE, MMM d');
}
