import type {
  HistoryEvent,
  ListFilterState,
  Ticket,
  TicketPriority,
  TicketStatus,
} from '../types/ticket';
import { parseTimestamp } from './labels';

export const PAGE_SIZE = 10;

export function doesTicketMatchFilters(
  ticket: Ticket,
  filters: Pick<ListFilterState, 'q' | 'status' | 'priority'>
): boolean {
  const normalizedQuery = filters.q.trim().toLowerCase();
  if (normalizedQuery && !ticket.title.toLowerCase().includes(normalizedQuery)) {
    return false;
  }
  if (filters.status !== 'all' && ticket.status !== filters.status) {
    return false;
  }
  if (filters.priority !== 'all' && ticket.priority !== filters.priority) {
    return false;
  }
  return true;
}

function compareTicketIds(a: Ticket['id'], b: Ticket['id']): number {
  const numA = Number(a);
  const numB = Number(b);
  if (Number.isFinite(numA) && Number.isFinite(numB)) {
    return numA - numB;
  }
  return String(a).localeCompare(String(b));
}

const PRIORITY_WEIGHT: Record<TicketPriority, number> = {
  low: 1,
  medium: 2,
  high: 3,
};

export function filterAndSortTickets(
  tickets: Ticket[],
  filters: Pick<ListFilterState, 'q' | 'status' | 'priority' | 'sort'>
): Ticket[] {
  const filtered = tickets.filter((ticket) => doesTicketMatchFilters(ticket, filters));
  return filtered.sort((a, b) => {
    if (filters.sort === 'priority_high' || filters.sort === 'priority_low') {
      const priorityDiff =
        PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
      if (priorityDiff !== 0) {
        return filters.sort === 'priority_high' ? -priorityDiff : priorityDiff;
      }
      // Tie-break priority sort by newest date, then id
      const timeDiff = parseTimestamp(b.createdAt) - parseTimestamp(a.createdAt);
      if (timeDiff !== 0) return timeDiff;
      return -compareTicketIds(a.id, b.id);
    }

    const timeDiff = parseTimestamp(a.createdAt) - parseTimestamp(b.createdAt);
    if (timeDiff !== 0) {
      return filters.sort === 'newest' ? -timeDiff : timeDiff;
    }
    const idDiff = compareTicketIds(a.id, b.id);
    return filters.sort === 'newest' ? -idDiff : idDiff;
  });
}

export interface PaginatedResult<T> {
  items: T[];
  totalCount: number;
  totalPages: number;
  effectivePage: number;
}

export function paginateTickets(
  sortedTickets: Ticket[],
  requestedPage: number,
  pageSize = PAGE_SIZE
): PaginatedResult<Ticket> {
  const totalCount = sortedTickets.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const effectivePage = Math.min(Math.max(1, requestedPage), totalPages);
  const start = (effectivePage - 1) * pageSize;
  return {
    items: sortedTickets.slice(start, start + pageSize),
    totalCount,
    totalPages,
    effectivePage,
  };
}

export function sortHistoryNewestFirst(history: HistoryEvent[]): HistoryEvent[] {
  return history
    .map((event, index) => ({ event, index }))
    .sort((a, b) => {
      const timeDiff =
        parseTimestamp(b.event.createdAt) - parseTimestamp(a.event.createdAt);
      if (timeDiff !== 0) return timeDiff;
      return b.index - a.index;
    })
    .map((entry) => entry.event);
}

export function generateNextTicketId(tickets: Ticket[]): number {
  const maxNumericId = tickets.reduce((max, ticket) => {
    const num = Number(ticket.id);
    return Number.isFinite(num) && num > max ? num : max;
  }, 0);
  return maxNumericId + 1;
}

export function generateEventId(ticket: Ticket): string {
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${ticket.id}-${ticket.history.length + 1}-${Date.now()}-${suffix}`;
}

export function applyTicketStatusChange(
  ticket: Ticket,
  nextStatus: TicketStatus,
  nowIso = new Date().toISOString()
): { ticket: Ticket; changed: boolean } {
  if (ticket.status === nextStatus) {
    return { ticket, changed: false };
  }
  const event: HistoryEvent = {
    id: generateEventId(ticket),
    type: 'status_changed',
    createdAt: nowIso,
    from: ticket.status,
    to: nextStatus,
  };
  return {
    changed: true,
    ticket: {
      ...ticket,
      status: nextStatus,
      history: [...ticket.history, event],
    },
  };
}

export function applyTicketPriorityChange(
  ticket: Ticket,
  nextPriority: TicketPriority,
  nowIso = new Date().toISOString()
): { ticket: Ticket; changed: boolean } {
  if (ticket.priority === nextPriority) {
    return { ticket, changed: false };
  }
  const event: HistoryEvent = {
    id: generateEventId(ticket),
    type: 'priority_changed',
    createdAt: nowIso,
    from: ticket.priority,
    to: nextPriority,
  };
  return {
    changed: true,
    ticket: {
      ...ticket,
      priority: nextPriority,
      history: [...ticket.history, event],
    },
  };
}

export function applyTicketNote(
  ticket: Ticket,
  rawNote: string,
  nowIso = new Date().toISOString()
): Ticket {
  const trimmed = rawNote.trim();
  if (!trimmed) {
    return ticket;
  }
  const event: HistoryEvent = {
    id: generateEventId(ticket),
    type: 'note_added',
    createdAt: nowIso,
    text: trimmed,
  };
  return {
    ...ticket,
    history: [...ticket.history, event],
  };
}

export function applyBulkStatusChange(
  tickets: Ticket[],
  selectedIds: ReadonlySet<Ticket['id']>,
  targetStatus: TicketStatus,
  nowIso = new Date().toISOString()
): { nextTickets: Ticket[]; changedCount: number; alreadyTargetCount: number } {
  let changedCount = 0;
  let alreadyTargetCount = 0;

  const nextTickets = tickets.map((ticket) => {
    if (!selectedIds.has(ticket.id)) {
      return ticket;
    }
    const result = applyTicketStatusChange(ticket, targetStatus, nowIso);
    if (result.changed) {
      changedCount += 1;
    } else {
      alreadyTargetCount += 1;
    }
    return result.ticket;
  });

  return { nextTickets, changedCount, alreadyTargetCount };
}
