import type { ListFilterState, SortOrder, TicketPriority, TicketStatus } from '../types/ticket';

export const DEFAULT_FILTER_STATE: ListFilterState = {
  q: '',
  status: 'all',
  priority: 'all',
  sort: 'newest',
  page: 1,
};

function parseStatus(raw: string | null): TicketStatus | 'all' {
  if (raw === 'open' || raw === 'in_progress' || raw === 'closed') {
    return raw;
  }
  return 'all';
}

function parsePriority(raw: string | null): TicketPriority | 'all' {
  if (raw === 'low' || raw === 'medium' || raw === 'high') {
    return raw;
  }
  return 'all';
}

function parseSort(raw: string | null): SortOrder {
  if (
    raw === 'oldest' ||
    raw === 'priority_high' ||
    raw === 'priority_low'
  ) {
    return raw;
  }
  return 'newest';
}

function parsePage(raw: string | null): number {
  if (!raw) return 1;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
}

export function parseFilterStateFromSearch(search: string): ListFilterState {
  const params = new URLSearchParams(search);
  return {
    q: params.get('q') ?? '',
    status: parseStatus(params.get('status')),
    priority: parsePriority(params.get('priority')),
    sort: parseSort(params.get('sort')),
    page: parsePage(params.get('page')),
  };
}

export function buildSearchFromFilterState(state: ListFilterState): string {
  const params = new URLSearchParams();
  if (state.q !== '') {
    params.set('q', state.q);
  }
  if (state.status !== 'all') {
    params.set('status', state.status);
  }
  if (state.priority !== 'all') {
    params.set('priority', state.priority);
  }
  if (state.sort !== 'newest') {
    params.set('sort', state.sort);
  }
  if (state.page > 1) {
    params.set('page', String(state.page));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export function syncUrlWithFilterState(
  state: ListFilterState,
  mode: 'push' | 'replace' = 'push'
): void {
  const nextSearch = buildSearchFromFilterState(state);
  if (window.location.search === nextSearch) {
    return;
  }
  const nextUrl = `${window.location.pathname}${nextSearch}${window.location.hash}`;
  if (mode === 'push') {
    window.history.pushState(null, '', nextUrl);
  } else {
    window.history.replaceState(null, '', nextUrl);
  }
}
