import { Breadcrumb, Button, EmptyState } from '@kashi-ui/react';
import { ArrowRight, FileSearch } from 'lucide-react';
import { useLocation, useParams } from 'react-router-dom';
import { TicketDetailsPanel } from '../components/TicketDetailsPanel';
import type {
  Ticket,
  TicketEditValues,
  TicketPriority,
  TicketStatus,
} from '../types/ticket';

interface TicketDetailsPageProps {
  tickets: Ticket[];
  onNavigateBack: (to?: string) => void;
  onStatusChange: (ticketId: Ticket['id'], status: TicketStatus) => void;
  onPriorityChange: (ticketId: Ticket['id'], priority: TicketPriority) => void;
  onSaveEdit: (ticketId: Ticket['id'], values: TicketEditValues) => void;
  onAddNote: (ticketId: Ticket['id'], text: string) => void;
  onEditDirtyChange: (isDirty: boolean) => void;
}

export function TicketDetailsPage({
  tickets,
  onNavigateBack,
  onStatusChange,
  onPriorityChange,
  onSaveEdit,
  onAddNote,
  onEditDirtyChange,
}: TicketDetailsPageProps) {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const backTo =
    (location.state as { backTo?: string } | null)?.backTo || '/';
  const ticket = tickets.find((item) => String(item.id) === String(id)) ?? null;

  if (!ticket) {
    return (
      <div className="mx-auto max-w-2xl py-6">
        <EmptyState
          preset="noResults"
          bordered
          icon={<FileSearch size={36} />}
          title="تیکت مورد نظر پیدا نشد"
          description={`تیکتی با شناسه #${id ?? ''} در سیستم وجود ندارد.`}
          actions={
            <Button
              variant="primary"
              size="sm"
              iconStart={<ArrowRight size={15} />}
              onClick={() => onNavigateBack(backTo)}
            >
              بازگشت به پنل مدیریت تیکت‌ها
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumb
          items={[
            {
              label: (
                <button
                  type="button"
                  onClick={() => onNavigateBack(backTo)}
                  className="cursor-pointer border-0 bg-transparent p-0 text-inherit hover:underline"
                >
                  پنل مدیریت تیکت‌ها
                </button>
              ),
            },
            { label: `تیکت #${ticket.id}` },
          ]}
        />
        <Button
          variant="secondary"
          size="sm"
          iconStart={<ArrowRight size={15} />}
          onClick={() => onNavigateBack(backTo)}
        >
          بازگشت به لیست تیکت‌ها
        </Button>
      </div>

      <TicketDetailsPanel
        ticket={ticket}
        fullPage
        onStatusChange={onStatusChange}
        onPriorityChange={onPriorityChange}
        onSaveEdit={onSaveEdit}
        onAddNote={onAddNote}
        onEditDirtyChange={onEditDirtyChange}
      />
    </div>
  );
}
