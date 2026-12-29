import { Badge, Button, Card, CardBody, Input, Select } from '@kashi-ui/react';
import {
  ArrowUpDown,
  Filter,
  Flag,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import type { RefObject } from 'react';
import type {
  ListFilterState,
  SortOrder,
  TicketPriority,
  TicketStatus,
} from '../types/ticket';
import {
  PRIORITY_LABELS,
  PRIORITY_OPTIONS,
  SORT_LABELS,
  STATUS_LABELS,
  STATUS_OPTIONS,
} from '../utils/labels';

interface TicketFiltersProps {
  filters: ListFilterState;
  totalCount: number;
  searchInputRef?: RefObject<HTMLInputElement | null>;
  onSearchChange: (q: string) => void;
  onStatusChange: (status: TicketStatus | 'all') => void;
  onPriorityChange: (priority: TicketPriority | 'all') => void;
  onSortChange: (sort: SortOrder) => void;
  onClearFilters: () => void;
}

export function TicketFilters({
  filters,
  totalCount,
  searchInputRef,
  onSearchChange,
  onStatusChange,
  onPriorityChange,
  onSortChange,
  onClearFilters,
}: TicketFiltersProps) {
  const hasActiveFilters =
    filters.q.trim() !== '' ||
    filters.status !== 'all' ||
    filters.priority !== 'all';

  return (
    <Card
      as="section"
      variant="outlined"
      padding="md"
      className="mb-4 shadow-xs"
      aria-label="جست‌وجو و فیلتر تیکت‌ها"
    >
      <CardBody className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[1.8fr_1fr_1fr_1fr]">
          <Input
            ref={searchInputRef}
            id="search-tickets"
            type="search"
            label={
              <span className="inline-flex items-center gap-1.5">
                <Search size={14} className="text-[var(--k-firoozeh-600)]" />
                جست‌وجو بر اساس عنوان
              </span>
            }
            placeholder="مثلاً: ورود به حساب..."
            value={filters.q}
            onChange={(e) => onSearchChange(e.target.value)}
            addonStart={<Search size={16} />}
            clearable
            onClear={() => onSearchChange('')}
          />

          <Select
            native
            id="filter-status"
            label={
              <span className="inline-flex items-center gap-1.5">
                <Filter size={14} className="text-[var(--k-firoozeh-600)]" />
                وضعیت
              </span>
            }
            value={filters.status}
            onChange={(e) =>
              onStatusChange(e.target.value as TicketStatus | 'all')
            }
            options={[
              { value: 'all', label: 'همه وضعیت‌ها' },
              ...STATUS_OPTIONS.map((status) => ({
                value: status,
                label: STATUS_LABELS[status],
              })),
            ]}
          />

          <Select
            native
            id="filter-priority"
            label={
              <span className="inline-flex items-center gap-1.5">
                <Flag size={14} className="text-[var(--k-firoozeh-600)]" />
                اولویت
              </span>
            }
            value={filters.priority}
            onChange={(e) =>
              onPriorityChange(e.target.value as TicketPriority | 'all')
            }
            options={[
              { value: 'all', label: 'همه اولویت‌ها' },
              ...PRIORITY_OPTIONS.map((priority) => ({
                value: priority,
                label: PRIORITY_LABELS[priority],
              })),
            ]}
          />

          <Select
            native
            id="sort-tickets"
            label={
              <span className="inline-flex items-center gap-1.5">
                <ArrowUpDown
                  size={14}
                  className="text-[var(--k-firoozeh-600)]"
                />
                مرتب‌سازی
              </span>
            }
            value={filters.sort}
            onChange={(e) => onSortChange(e.target.value as SortOrder)}
            options={[
              { value: 'newest', label: SORT_LABELS.newest },
              { value: 'oldest', label: SORT_LABELS.oldest },
              { value: 'priority_high', label: SORT_LABELS.priority_high },
              { value: 'priority_low', label: SORT_LABELS.priority_low },
            ]}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--k-border-secondary)] pt-3">
          <p
            className="m-0 flex items-center gap-2 text-sm text-[var(--k-text-secondary)]"
            aria-live="polite"
          >
            <SlidersHorizontal
              size={15}
              className="text-[var(--k-firoozeh-600)]"
              aria-hidden="true"
            />
            <span>
              تعداد کل نتایج:{' '}
              <Badge tone="brand" variant="soft" size="sm">
                {totalCount.toLocaleString('fa-IR')} تیکت
              </Badge>
            </span>
          </p>

          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              iconStart={<RotateCcw size={14} />}
              onClick={onClearFilters}
            >
              پاک کردن جست‌وجو و فیلترها
            </Button>
          )}
        </div>
      </CardBody>
    </Card>
  );
}
