import { Badge, Button, Card, Select } from '@kashi-ui/react';
import { CheckCheck, CheckCircle2, X } from 'lucide-react';
import { useState } from 'react';
import type { TicketStatus } from '../types/ticket';
import { STATUS_LABELS, STATUS_OPTIONS } from '../utils/labels';

interface BulkActionBarProps {
  selectedCount: number;
  onRequestBulkStatusChange: (targetStatus: TicketStatus) => void;
  onClearSelection: () => void;
}

export function BulkActionBar({
  selectedCount,
  onRequestBulkStatusChange,
  onClearSelection,
}: BulkActionBarProps) {
  const [targetStatus, setTargetStatus] = useState<TicketStatus>('closed');

  if (selectedCount === 0) return null;

  return (
    <Card
      as="div"
      variant="filled"
      padding="sm"
      role="region"
      aria-label="عملیات گروهی"
      className="mb-4 border-[var(--k-firoozeh-300)] bg-[var(--k-firoozeh-50)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <CheckCheck
            size={18}
            className="text-[var(--k-firoozeh-700)]"
            aria-hidden="true"
          />
          <Badge tone="brand" variant="solid" size="md">
            {selectedCount.toLocaleString('fa-IR')} تیکت انتخاب شده
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2">
            <label
              htmlFor="bulk-status-select"
              className="text-xs font-semibold text-[var(--k-text-primary)]"
            >
              تغییر وضعیت به:
            </label>
            <div className="w-40">
              <Select
                native
                id="bulk-status-select"
                size="sm"
                value={targetStatus}
                onChange={(e) =>
                  setTargetStatus(e.target.value as TicketStatus)
                }
                options={STATUS_OPTIONS.map((status) => ({
                  value: status,
                  label: STATUS_LABELS[status],
                }))}
              />
            </div>
          </div>

          <Button
            variant="primary"
            size="sm"
            iconStart={<CheckCircle2 size={15} />}
            onClick={() => onRequestBulkStatusChange(targetStatus)}
          >
            اعمال تغییر گروهی
          </Button>

          <Button
            variant="ghost"
            size="sm"
            iconStart={<X size={15} />}
            onClick={onClearSelection}
          >
            لغو انتخاب
          </Button>
        </div>
      </div>
    </Card>
  );
}
