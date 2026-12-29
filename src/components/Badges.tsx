import { Badge, type BadgeTone } from '@kashi-ui/react';
import {
  ArrowDown,
  CheckCircle2,
  CircleDot,
  Clock3,
  Flame,
  Minus,
} from 'lucide-react';
import type { ReactNode } from 'react';
import type { TicketPriority, TicketStatus } from '../types/ticket';
import { PRIORITY_LABELS, STATUS_LABELS } from '../utils/labels';

const STATUS_META: Record<
  TicketStatus,
  { tone: BadgeTone; icon: ReactNode; pulse?: boolean }
> = {
  open: {
    tone: 'info',
    icon: <CircleDot size={12} />,
    pulse: true,
  },
  in_progress: {
    tone: 'warning',
    icon: <Clock3 size={12} />,
    pulse: true,
  },
  closed: {
    tone: 'success',
    icon: <CheckCircle2 size={12} />,
  },
};

const PRIORITY_META: Record<
  TicketPriority,
  { tone: BadgeTone; icon: ReactNode }
> = {
  low: {
    tone: 'neutral',
    icon: <ArrowDown size={12} />,
  },
  medium: {
    tone: 'warning',
    icon: <Minus size={12} />,
  },
  high: {
    tone: 'error',
    icon: <Flame size={12} />,
  },
};

export function StatusBadge({ status }: { status: TicketStatus }) {
  const meta = STATUS_META[status];
  return (
    <Badge
      size="sm"
      variant="soft"
      tone={meta.tone}
      dot={Boolean(meta.pulse)}
      pulse={meta.pulse}
      icon={meta.icon}
    >
      {STATUS_LABELS[status]}
    </Badge>
  );
}

export function PriorityBadge({ priority }: { priority: TicketPriority }) {
  const meta = PRIORITY_META[priority];
  return (
    <Badge size="sm" variant="outline" tone={meta.tone} icon={meta.icon}>
      {PRIORITY_LABELS[priority]}
    </Badge>
  );
}
