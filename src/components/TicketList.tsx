import { Button, Card, Checkbox, EmptyState } from '@kashi-ui/react';
import {
  ArrowDownWideNarrow,
  ArrowUpDown,
  ArrowUpLeft,
  ArrowUpNarrowWide,
  Calendar,
  FileText,
  Flag,
  Inbox,
  PanelLeftOpen,
  RotateCcw,
  Tag,
  Ticket as TicketIcon,
  User,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import type { SortOrder, Ticket } from '../types/ticket';
import { formatTicketDate } from '../utils/labels';
import { PriorityBadge, StatusBadge } from './Badges';

interface TicketListProps {
  tickets: Ticket[];
  selectedTicketId: Ticket['id'] | null;
  selectedIds: ReadonlySet<Ticket['id']>;
  hasActiveFilters: boolean;
  sort: SortOrder;
  onSortChange: (sort: SortOrder) => void;
  onOpenQuickPreview: (ticketId: Ticket['id'], triggerEl: HTMLElement | null) => void;
  onToggleSelectOne: (ticketId: Ticket['id']) => void;
  onToggleSelectAllOnPage: () => void;
  onClearFilters: () => void;
}

export function TicketList({
  tickets,
  selectedTicketId,
  selectedIds,
  hasActiveFilters,
  sort,
  onSortChange,
  onOpenQuickPreview,
  onToggleSelectOne,
  onToggleSelectAllOnPage,
  onClearFilters,
}: TicketListProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const backTo = `/${location.search}`;

  const selectedOnPageCount = tickets.filter((t) => selectedIds.has(t.id)).length;
  const allOnPageSelected =
    tickets.length > 0 && selectedOnPageCount === tickets.length;
  const someOnPageSelected =
    selectedOnPageCount > 0 && selectedOnPageCount < tickets.length;

  const toggleDateSort = () => {
    onSortChange(sort === 'newest' ? 'oldest' : 'newest');
  };

  const togglePrioritySort = () => {
    onSortChange(sort === 'priority_high' ? 'priority_low' : 'priority_high');
  };

  const handleRowClick = (
    event: React.MouseEvent<HTMLTableRowElement>,
    ticketId: Ticket['id']
  ) => {
    const target = event.target as HTMLElement | null;
    if (!target) return;
    if (target.closest('input, button, a, label, [data-no-row-nav]')) {
      return;
    }
    navigate(`/tickets/${ticketId}`, { state: { backTo } });
  };

  if (tickets.length === 0) {
    return (
      <EmptyState
        preset="noResults"
        bordered
        icon={<Inbox size={36} />}
        title="هیچ تیکتی پیدا نشد"
        description={
          hasActiveFilters
            ? 'با جست‌وجو یا فیلترهای فعلی نتیجه‌ای مطابقت ندارد.'
            : 'در حال حاضر تیکتی برای نمایش وجود ندارد.'
        }
        actions={
          hasActiveFilters ? (
            <Button
              variant="primary"
              size="sm"
              iconStart={<RotateCcw size={15} />}
              onClick={onClearFilters}
            >
              پاک کردن جست‌وجو و فیلترها
            </Button>
          ) : undefined
        }
      />
    );
  }

  return (
    <Card variant="outlined" padding="none" className="overflow-hidden shadow-xs">
      <div className="flex items-center justify-between border-b border-[var(--k-border-secondary)] bg-[var(--k-bg-secondary)] px-4 py-2.5">
        <Checkbox
          checked={allOnPageSelected}
          indeterminate={someOnPageSelected}
          onChange={onToggleSelectAllOnPage}
          label="انتخاب همه در این صفحه"
        />
      </div>

      <div className="overflow-x-auto">
        <table className="ticket-table w-full border-collapse text-start">
          <thead>
            <tr className="border-b border-[var(--k-border-secondary)] bg-[var(--k-bg-secondary)] text-xs font-semibold text-[var(--k-text-tertiary)]">
              <th className="w-11 px-4 py-3">
                <span className="sr-only">انتخاب</span>
              </th>
              <th className="px-4 py-3 text-start">
                <span className="inline-flex items-center gap-1.5">
                  <FileText size={13} />
                  عنوان
                </span>
              </th>
              <th className="px-4 py-3 text-start">
                <span className="inline-flex items-center gap-1.5">
                  <User size={13} />
                  درخواست‌دهنده
                </span>
              </th>
              <th className="px-4 py-3 text-start">
                <span className="inline-flex items-center gap-1.5">
                  <Tag size={13} />
                  وضعیت
                </span>
              </th>
              <th className="px-4 py-3 text-start">
                <button
                  type="button"
                  onClick={togglePrioritySort}
                  className="inline-flex cursor-pointer items-center gap-1.5 border-0 bg-transparent p-0 text-xs font-semibold text-[var(--k-text-tertiary)] transition-colors hover:text-[var(--k-firoozeh-700)]"
                  aria-label="مرتب‌سازی بر اساس اولویت"
                >
                  <Flag size={13} />
                  <span>اولویت</span>
                  {sort === 'priority_high' ? (
                    <ArrowDownWideNarrow
                      size={13}
                      className="text-[var(--k-firoozeh-600)]"
                    />
                  ) : sort === 'priority_low' ? (
                    <ArrowUpNarrowWide
                      size={13}
                      className="text-[var(--k-firoozeh-600)]"
                    />
                  ) : (
                    <ArrowUpDown size={12} className="opacity-60" />
                  )}
                </button>
              </th>
              <th className="px-4 py-3 text-start">
                <button
                  type="button"
                  onClick={toggleDateSort}
                  className="inline-flex cursor-pointer items-center gap-1.5 border-0 bg-transparent p-0 text-xs font-semibold text-[var(--k-text-tertiary)] transition-colors hover:text-[var(--k-firoozeh-700)]"
                  aria-label="مرتب‌سازی بر اساس تاریخ ثبت"
                >
                  <Calendar size={13} />
                  <span>تاریخ ثبت</span>
                  {sort === 'newest' ? (
                    <ArrowDownWideNarrow
                      size={13}
                      className="text-[var(--k-firoozeh-600)]"
                    />
                  ) : sort === 'oldest' ? (
                    <ArrowUpNarrowWide
                      size={13}
                      className="text-[var(--k-firoozeh-600)]"
                    />
                  ) : (
                    <ArrowUpDown size={12} className="opacity-60" />
                  )}
                </button>
              </th>
              <th className="px-3 py-3 text-end">
                <span className="sr-only">عملیات</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {tickets.map((ticket) => {
              const isSelectedForDetail = selectedTicketId === ticket.id;
              const isChecked = selectedIds.has(ticket.id);
              return (
                <tr
                  key={ticket.id}
                  onClick={(e) => handleRowClick(e, ticket.id)}
                  className={`ticket-row cursor-pointer border-b border-[var(--k-border-secondary)] transition-colors last:border-b-0 ${
                    isSelectedForDetail
                      ? 'bg-[var(--k-firoozeh-50)]'
                      : 'hover:bg-[var(--k-bg-hover)]'
                  }`}
                >
                  <td
                    className="col-check px-4 py-3.5 align-middle"
                    data-no-row-nav
                  >
                    <Checkbox
                      checked={isChecked}
                      onChange={() => onToggleSelectOne(ticket.id)}
                      aria-label={`انتخاب تیکت ${ticket.title}`}
                    />
                  </td>
                  <td className="col-title px-4 py-3.5 align-middle">
                    <Link
                      to={`/tickets/${ticket.id}`}
                      state={{ backTo }}
                      className="group inline-flex items-center gap-2 font-semibold text-[var(--k-text-primary)] no-underline transition-colors hover:text-[var(--k-firoozeh-700)]"
                      data-ticket-id={String(ticket.id)}
                    >
                      <span
                        dir="ltr"
                        className="inline-flex items-center gap-1 rounded-md bg-[var(--k-bg-tertiary)] px-1.5 py-0.5 text-xs font-semibold text-[var(--k-text-secondary)] group-hover:bg-[var(--k-firoozeh-100)] group-hover:text-[var(--k-firoozeh-800)]"
                      >
                        <TicketIcon size={11} aria-hidden="true" />#{ticket.id}
                      </span>
                      <span>{ticket.title}</span>
                      <ArrowUpLeft
                        size={13}
                        className="text-[var(--k-text-quaternary)] opacity-0 transition-opacity group-hover:opacity-100"
                        aria-hidden="true"
                      />
                    </Link>
                  </td>
                  <td className="col-requester px-4 py-3.5 align-middle text-sm text-[var(--k-text-secondary)] whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5">
                      <User
                        size={13}
                        className="text-[var(--k-text-tertiary)] md:hidden"
                        aria-hidden="true"
                      />
                      {ticket.requester}
                    </span>
                  </td>
                  <td className="col-status px-4 py-3.5 align-middle">
                    <StatusBadge status={ticket.status} />
                  </td>
                  <td className="col-priority px-4 py-3.5 align-middle">
                    <PriorityBadge priority={ticket.priority} />
                  </td>
                  <td className="col-date px-4 py-3.5 align-middle text-xs text-[var(--k-text-tertiary)] whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar
                        size={12}
                        className="text-[var(--k-text-tertiary)] md:hidden"
                        aria-hidden="true"
                      />
                      {formatTicketDate(ticket.createdAt)}
                    </span>
                  </td>
                  <td
                    className="px-3 py-3.5 align-middle text-end whitespace-nowrap"
                    data-no-row-nav
                  >
                    <Button
                      variant="ghost"
                      size="xs"
                      iconOnly
                      aria-label={`نمای سریع تیکت ${ticket.title}`}
                      aria-current={isSelectedForDetail ? 'true' : undefined}
                      onClick={(e) =>
                        onOpenQuickPreview(ticket.id, e.currentTarget)
                      }
                    >
                      <PanelLeftOpen size={15} />
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
