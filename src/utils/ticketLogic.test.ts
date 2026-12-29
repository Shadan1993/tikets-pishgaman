import { describe, expect, it } from 'vitest';
import type { Ticket } from '../types/ticket';
import {
  applyBulkStatusChange,
  applyTicketPriorityChange,
  applyTicketStatusChange,
  filterAndSortTickets,
  paginateTickets,
  sortHistoryNewestFirst,
} from './ticketLogic';

const sampleTickets: Ticket[] = [
  {
    id: 1,
    title: 'خطا در ورود به حساب',
    requester: 'سارا احمدی',
    status: 'open',
    priority: 'high',
    createdAt: '2026-12-20',
    description: 'توضیحات ۱',
    history: [
      {
        id: 'h1',
        type: 'note_added',
        createdAt: '2026-12-20T09:00:00+03:30',
        text: 'یادداشت قدیمی‌تر',
      },
      {
        id: 'h2',
        type: 'priority_changed',
        createdAt: '2026-12-20T10:00:00+03:30',
        from: 'medium',
        to: 'high',
      },
    ],
  },
  {
    id: 2,
    title: 'تأخیر در ارسال کد ورود',
    requester: 'علی رضایی',
    status: 'in_progress',
    priority: 'medium',
    createdAt: '2026-12-21',
    description: 'توضیحات ۲',
    history: [],
  },
  {
    id: 3,
    title: 'رفع مشکل ورود در موبایل',
    requester: 'مریم محمدی',
    status: 'closed',
    priority: 'low',
    createdAt: '2026-12-22',
    description: 'توضیحات ۳',
    history: [],
  },
];

describe('ticketLogic', () => {
  it('filters by title, status, and priority simultaneously and sorts by createdAt', () => {
    const result = filterAndSortTickets(sampleTickets, {
      q: 'ورود',
      status: 'open',
      priority: 'high',
      sort: 'newest',
    });

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe(1);
  });

  it('does not add a history event when status or priority is set to the same value', () => {
    const statusRes = applyTicketStatusChange(sampleTickets[0], 'open');
    expect(statusRes.changed).toBe(false);
    expect(statusRes.ticket.history).toHaveLength(2);

    const priorityRes = applyTicketPriorityChange(sampleTickets[0], 'high');
    expect(priorityRes.changed).toBe(false);
    expect(priorityRes.ticket.history).toHaveLength(2);
  });

  it('sorts history from newest to oldest', () => {
    const sorted = sortHistoryNewestFirst(sampleTickets[0].history);
    expect(sorted.map((h) => h.id)).toEqual(['h2', 'h1']);
  });

  it('sorts tickets by priority high-to-low and low-to-high', () => {
    const highFirst = filterAndSortTickets(sampleTickets, {
      q: '',
      status: 'all',
      priority: 'all',
      sort: 'priority_high',
    });
    expect(highFirst.map((t) => t.priority)).toEqual(['high', 'medium', 'low']);

    const lowFirst = filterAndSortTickets(sampleTickets, {
      q: '',
      status: 'all',
      priority: 'all',
      sort: 'priority_low',
    });
    expect(lowFirst.map((t) => t.priority)).toEqual(['low', 'medium', 'high']);
  });

  it('clamps pagination to the last valid page when requested page exceeds totalPages', () => {
    const paginated = paginateTickets(sampleTickets, 5, 2);
    expect(paginated.totalPages).toBe(2);
    expect(paginated.effectivePage).toBe(2);
    expect(paginated.items).toHaveLength(1);
  });

  it('applies bulk status change only to selected tickets whose status differs', () => {
    const selected = new Set<Ticket['id']>([1, 3]);
    const res = applyBulkStatusChange(
      sampleTickets,
      selected,
      'closed',
      '2026-12-29T12:00:00+03:30'
    );

    expect(res.changedCount).toBe(1);
    expect(res.alreadyTargetCount).toBe(1);

    const t1 = res.nextTickets.find((t) => t.id === 1)!;
    const t2 = res.nextTickets.find((t) => t.id === 2)!;
    const t3 = res.nextTickets.find((t) => t.id === 3)!;

    expect(t1.status).toBe('closed');
    expect(t1.history).toHaveLength(3);
    expect(t1.history[2]).toMatchObject({
      type: 'status_changed',
      from: 'open',
      to: 'closed',
    });

    // Unselected ticket unchanged
    expect(t2.status).toBe('in_progress');
    expect(t2.history).toHaveLength(0);

    // Already closed ticket gets no duplicate event
    expect(t3.status).toBe('closed');
    expect(t3.history).toHaveLength(0);
  });
});
