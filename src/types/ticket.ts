export type TicketStatus = 'open' | 'in_progress' | 'closed';

export type TicketPriority = 'low' | 'medium' | 'high';

export type SortOrder = 'newest' | 'oldest' | 'priority_high' | 'priority_low';

export interface NoteAddedEvent {
  id: string;
  type: 'note_added';
  createdAt: string;
  text: string;
}

export interface StatusChangedEvent {
  id: string;
  type: 'status_changed';
  createdAt: string;
  from: TicketStatus;
  to: TicketStatus;
}

export interface PriorityChangedEvent {
  id: string;
  type: 'priority_changed';
  createdAt: string;
  from: TicketPriority;
  to: TicketPriority;
}

export type HistoryEvent =
  | NoteAddedEvent
  | StatusChangedEvent
  | PriorityChangedEvent;

export interface Ticket {
  id: number | string;
  title: string;
  requester: string;
  status: TicketStatus;
  createdAt: string;
  description: string;
  priority: TicketPriority;
  history: HistoryEvent[];
}

export interface ListFilterState {
  q: string;
  status: TicketStatus | 'all';
  priority: TicketPriority | 'all';
  sort: SortOrder;
  page: number;
}

export interface TicketFormValues {
  title: string;
  requester: string;
  description: string;
  priority: TicketPriority;
}

export interface TicketEditValues {
  title: string;
  requester: string;
  description: string;
}
