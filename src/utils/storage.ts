import initialTicketsData from '../data/tickets.json';
import type { HistoryEvent, Ticket, TicketPriority, TicketStatus } from '../types/ticket';

export const STORAGE_KEY = 'support_tickets_data_v1';

const VALID_STATUSES = new Set<string>(['open', 'in_progress', 'closed']);
const VALID_PRIORITIES = new Set<string>(['low', 'medium', 'high']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidStatus(value: unknown): value is TicketStatus {
  return typeof value === 'string' && VALID_STATUSES.has(value);
}

function isValidPriority(value: unknown): value is TicketPriority {
  return typeof value === 'string' && VALID_PRIORITIES.has(value);
}

function isValidHistoryEvent(value: unknown): value is HistoryEvent {
  if (!isRecord(value)) return false;
  if (typeof value.id !== 'string' || typeof value.createdAt !== 'string') {
    return false;
  }
  switch (value.type) {
    case 'note_added':
      return typeof value.text === 'string';
    case 'status_changed':
      return isValidStatus(value.from) && isValidStatus(value.to);
    case 'priority_changed':
      return isValidPriority(value.from) && isValidPriority(value.to);
    default:
      return false;
  }
}

export function isValidTicket(value: unknown): value is Ticket {
  if (!isRecord(value)) return false;
  const validId = typeof value.id === 'number' || typeof value.id === 'string';
  if (!validId) return false;
  if (
    typeof value.title !== 'string' ||
    typeof value.requester !== 'string' ||
    typeof value.createdAt !== 'string' ||
    typeof value.description !== 'string'
  ) {
    return false;
  }
  if (!isValidStatus(value.status) || !isValidPriority(value.priority)) {
    return false;
  }
  if (!Array.isArray(value.history) || !value.history.every(isValidHistoryEvent)) {
    return false;
  }
  return true;
}

export function getInitialTickets(): Ticket[] {
  return structuredClone(initialTicketsData) as Ticket[];
}

export type StorageLoadResult =
  | { status: 'ok'; tickets: Ticket[] }
  | { status: 'corrupted'; tickets: [] };

export function loadTicketsFromStorage(): StorageLoadResult {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return { status: 'ok', tickets: getInitialTickets() };
  }

  if (raw === null) {
    const initial = getInitialTickets();
    saveTicketsToStorage(initial);
    return { status: 'ok', tickets: initial };
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.every(isValidTicket)) {
      return { status: 'corrupted', tickets: [] };
    }
    return { status: 'ok', tickets: parsed };
  } catch {
    return { status: 'corrupted', tickets: [] };
  }
}

export function saveTicketsToStorage(tickets: Ticket[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tickets));
  } catch {
    // Ignore storage quota or private-mode errors so UI keeps working
  }
}

export function resetTicketsStorage(): Ticket[] {
  const initial = getInitialTickets();
  saveTicketsToStorage(initial);
  return initial;
}
