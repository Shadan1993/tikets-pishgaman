import type { SortOrder, TicketPriority, TicketStatus } from '../types/ticket';

export const STATUS_LABELS: Record<TicketStatus, string> = {
  open: 'باز',
  in_progress: 'در حال بررسی',
  closed: 'بسته',
};

export const PRIORITY_LABELS: Record<TicketPriority, string> = {
  low: 'کم',
  medium: 'متوسط',
  high: 'زیاد',
};

export const SORT_LABELS: Record<SortOrder, string> = {
  newest: 'جدیدترین (تاریخ ثبت)',
  oldest: 'قدیمی‌ترین (تاریخ ثبت)',
  priority_high: 'بالاترین اولویت',
  priority_low: 'کمترین اولویت',
};

export const STATUS_OPTIONS: TicketStatus[] = ['open', 'in_progress', 'closed'];
export const PRIORITY_OPTIONS: TicketPriority[] = ['low', 'medium', 'high'];

/**
 * Parses a date or ISO datetime string into a millisecond timestamp.
 * Date-only values (YYYY-MM-DD) are anchored to Tehran midnight (+03:30)
 * so they compare consistently against full ISO timestamps.
 */
export function parseTimestamp(value: string): number {
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? `${value}T00:00:00+03:30`
    : value;
  const time = Date.parse(normalized);
  return Number.isNaN(time) ? 0 : time;
}

export function formatTicketDate(value: string): string {
  const time = parseTimestamp(value);
  if (!time) return value;
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date(time));
  } catch {
    return value;
  }
}

export function formatHistoryDateTime(value: string): string {
  const time = parseTimestamp(value);
  if (!time) return value;
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(time));
  } catch {
    return value;
  }
}
