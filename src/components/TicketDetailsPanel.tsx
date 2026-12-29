import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Divider,
  Input,
  Select,
  Textarea,
  Timeline,
  type TimelineItem,
} from '@kashi-ui/react';
import {
  ArrowLeft,
  ArrowUpLeft,
  Calendar,
  Edit3,
  FileText,
  Flag,
  History,
  MessageSquare,
  MessageSquarePlus,
  RefreshCw,
  Save,
  Tag,
  Ticket as TicketIcon,
  User,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type {
  HistoryEvent,
  Ticket,
  TicketEditValues,
  TicketPriority,
  TicketStatus,
} from '../types/ticket';
import {
  PRIORITY_LABELS,
  PRIORITY_OPTIONS,
  STATUS_LABELS,
  STATUS_OPTIONS,
  formatHistoryDateTime,
  formatTicketDate,
} from '../utils/labels';
import { sortHistoryNewestFirst } from '../utils/ticketLogic';
import { PriorityBadge, StatusBadge } from './Badges';
import { ConfirmDialog } from './ConfirmDialog';

interface TicketDetailsPanelProps {
  ticket: Ticket | null;
  fullPage?: boolean;
  onClose?: () => void;
  onStatusChange: (ticketId: Ticket['id'], status: TicketStatus) => void;
  onPriorityChange: (ticketId: Ticket['id'], priority: TicketPriority) => void;
  onSaveEdit: (ticketId: Ticket['id'], values: TicketEditValues) => void;
  onAddNote: (ticketId: Ticket['id'], text: string) => void;
  onEditDirtyChange: (isDirty: boolean) => void;
}

interface EditErrors {
  title?: string;
  requester?: string;
  description?: string;
}

function mapEventToTimelineItem(event: HistoryEvent): TimelineItem {
  const timeNode = (
    <time dateTime={event.createdAt}>
      {formatHistoryDateTime(event.createdAt)}
    </time>
  );

  switch (event.type) {
    case 'status_changed':
      return {
        id: event.id,
        tone: 'brand',
        icon: <RefreshCw size={12} />,
        title: `تغییر وضعیت از «${STATUS_LABELS[event.from]}» به «${STATUS_LABELS[event.to]}»`,
        time: timeNode,
        content: (
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-[var(--k-text-tertiary)]">مقدار قبلی:</span>
            <StatusBadge status={event.from} />
            <ArrowLeft
              size={12}
              className="text-[var(--k-text-tertiary)]"
              aria-hidden="true"
            />
            <span className="text-[var(--k-text-tertiary)]">مقدار جدید:</span>
            <StatusBadge status={event.to} />
          </div>
        ),
      };
    case 'priority_changed':
      return {
        id: event.id,
        tone: 'warning',
        icon: <Flag size={12} />,
        title: `تغییر اولویت از «${PRIORITY_LABELS[event.from]}» به «${PRIORITY_LABELS[event.to]}»`,
        time: timeNode,
        content: (
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-[var(--k-text-tertiary)]">مقدار قبلی:</span>
            <PriorityBadge priority={event.from} />
            <ArrowLeft
              size={12}
              className="text-[var(--k-text-tertiary)]"
              aria-hidden="true"
            />
            <span className="text-[var(--k-text-tertiary)]">مقدار جدید:</span>
            <PriorityBadge priority={event.to} />
          </div>
        ),
      };
    case 'note_added':
      return {
        id: event.id,
        tone: 'success',
        icon: <MessageSquare size={12} />,
        title: `یادداشت داخلی: ${event.text}`,
        time: timeNode,
      };
  }
}

export function TicketDetailsPanel({
  ticket,
  fullPage = false,
  onClose,
  onStatusChange,
  onPriorityChange,
  onSaveEdit,
  onAddNote,
  onEditDirtyChange,
}: TicketDetailsPanelProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftRequester, setDraftRequester] = useState('');
  const [draftDescription, setDraftDescription] = useState('');
  const [editErrors, setEditErrors] = useState<EditErrors>({});
  const [showCancelEditConfirm, setShowCancelEditConfirm] = useState(false);

  const [noteText, setNoteText] = useState('');
  const [noteError, setNoteError] = useState<string | undefined>();

  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const editTitleInputRef = useRef<HTMLInputElement>(null);

  const isEditDirty =
    Boolean(ticket) &&
    isEditing &&
    (draftTitle !== ticket!.title ||
      draftRequester !== ticket!.requester ||
      draftDescription !== ticket!.description);

  useEffect(() => {
    onEditDirtyChange(isEditDirty);
  }, [isEditDirty, onEditDirtyChange]);

  useEffect(() => {
    setIsEditing(false);
    setEditErrors({});
    setShowCancelEditConfirm(false);
    setNoteText('');
    setNoteError(undefined);
    if (ticket) {
      setDraftTitle(ticket.title);
      setDraftRequester(ticket.requester);
      setDraftDescription(ticket.description);
    }
  }, [ticket?.id]);

  useEffect(() => {
    if (ticket && !fullPage) {
      queueMicrotask(() => {
        closeButtonRef.current?.focus();
      });
    }
  }, [ticket?.id, fullPage]);

  useEffect(() => {
    if (!ticket || fullPage || !onClose) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !showCancelEditConfirm) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [ticket, fullPage, showCancelEditConfirm, onClose]);

  if (!ticket) {
    return null;
  }

  const startEditing = () => {
    setDraftTitle(ticket.title);
    setDraftRequester(ticket.requester);
    setDraftDescription(ticket.description);
    setEditErrors({});
    setIsEditing(true);
    queueMicrotask(() => {
      editTitleInputRef.current?.focus();
    });
  };

  const handleCancelEditRequest = () => {
    if (isEditDirty) {
      setShowCancelEditConfirm(true);
    } else {
      setIsEditing(false);
      setEditErrors({});
    }
  };

  const handleSaveEdit = (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: EditErrors = {};
    if (!draftTitle.trim()) {
      nextErrors.title =
        'عنوان تیکت الزامی است و نمی‌تواند فقط شامل فاصله باشد.';
    }
    if (!draftRequester.trim()) {
      nextErrors.requester =
        'نام درخواست‌دهنده الزامی است و نمی‌تواند فقط شامل فاصله باشد.';
    }
    if (!draftDescription.trim()) {
      nextErrors.description =
        'توضیحات تیکت الزامی است و نمی‌تواند فقط شامل فاصله باشد.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setEditErrors(nextErrors);
      return;
    }

    onSaveEdit(ticket.id, {
      title: draftTitle.trim(),
      requester: draftRequester.trim(),
      description: draftDescription.trim(),
    });
    setIsEditing(false);
    setEditErrors({});
  };

  const handleNoteSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!noteText.trim()) {
      setNoteError('یادداشت خالی یا فقط شامل فاصله قابل ثبت نیست.');
      return;
    }
    onAddNote(ticket.id, noteText.trim());
    setNoteText('');
    setNoteError(undefined);
  };

  const sortedHistory = sortHistoryNewestFirst(ticket.history);
  const timelineItems = sortedHistory.map(mapEventToTimelineItem);

  return (
    <>
      <Card
        as={fullPage ? 'section' : 'aside'}
        variant={fullPage ? 'outlined' : 'elevated'}
        padding="md"
        aria-label={`جزئیات تیکت ${ticket.title}`}
        className={
          fullPage
            ? 'rounded-xl shadow-xs'
            : 'h-full max-h-screen overflow-y-auto rounded-none lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:rounded-xl'
        }
      >
        <CardHeader
          className="pb-3"
          actions={
            <div className="flex items-center gap-1">
              {!fullPage && (
                <Link
                  to={`/tickets/${ticket.id}`}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--k-border-secondary)] px-2 py-1 text-xs font-medium text-[var(--k-firoozeh-700)] no-underline transition-colors hover:bg-[var(--k-firoozeh-50)]"
                >
                  <span>صفحه کامل</span>
                  <ArrowUpLeft size={13} aria-hidden="true" />
                </Link>
              )}
              {!fullPage && onClose && (
                <Button
                  ref={closeButtonRef as React.Ref<HTMLButtonElement>}
                  variant="ghost"
                  size="sm"
                  iconOnly
                  aria-label="بستن جزئیات تیکت"
                  onClick={onClose}
                >
                  <X size={18} />
                </Button>
              )}
            </div>
          }
        >
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                tone="brand"
                variant="soft"
                size="sm"
                icon={<TicketIcon size={12} />}
              >
                تیکت #{ticket.id}
              </Badge>
              <span className="inline-flex items-center gap-1 text-xs text-[var(--k-text-tertiary)]">
                <Calendar size={12} aria-hidden="true" />
                ثبت: {formatTicketDate(ticket.createdAt)}
              </span>
            </div>
            <h2 className="m-0 text-base font-bold leading-snug text-[var(--k-text-primary)] sm:text-lg">
              {ticket.title}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={ticket.status} />
              <PriorityBadge priority={ticket.priority} />
            </div>
          </div>
        </CardHeader>

        <CardBody className="space-y-5">
          <div className="grid grid-cols-1 gap-3 rounded-lg border border-[var(--k-border-secondary)] bg-[var(--k-bg-secondary)] p-3 sm:grid-cols-2">
            <Select
              native
              id="detail-status-select"
              size="sm"
              label={
                <span className="inline-flex items-center gap-1.5">
                  <Tag size={13} className="text-[var(--k-firoozeh-600)]" />
                  تغییر وضعیت
                </span>
              }
              value={ticket.status}
              onChange={(e) =>
                onStatusChange(ticket.id, e.target.value as TicketStatus)
              }
              options={STATUS_OPTIONS.map((status) => ({
                value: status,
                label: STATUS_LABELS[status],
              }))}
            />

            <Select
              native
              id="detail-priority-select"
              size="sm"
              label={
                <span className="inline-flex items-center gap-1.5">
                  <Flag size={13} className="text-[var(--k-firoozeh-600)]" />
                  تغییر اولویت
                </span>
              }
              value={ticket.priority}
              onChange={(e) =>
                onPriorityChange(ticket.id, e.target.value as TicketPriority)
              }
              options={PRIORITY_OPTIONS.map((priority) => ({
                value: priority,
                label: PRIORITY_LABELS[priority],
              }))}
            />
          </div>

          <Divider />

          <section aria-label="اطلاعات تیکت" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="m-0 flex items-center gap-1.5 text-sm font-bold text-[var(--k-text-primary)]">
                <FileText
                  size={15}
                  className="text-[var(--k-firoozeh-600)]"
                  aria-hidden="true"
                />
                اطلاعات و توضیحات
              </h3>
              {!isEditing && (
                <Button
                  variant="secondary"
                  size="xs"
                  iconStart={<Edit3 size={13} />}
                  onClick={startEditing}
                >
                  ویرایش تیکت
                </Button>
              )}
            </div>

            {!isEditing ? (
              <div className="space-y-3 rounded-lg border border-[var(--k-border-secondary)] bg-[var(--k-bg-primary)] p-3">
                <div className="flex items-center gap-2 text-sm">
                  <User
                    size={14}
                    className="text-[var(--k-text-tertiary)]"
                    aria-hidden="true"
                  />
                  <span className="font-medium text-[var(--k-text-tertiary)]">
                    درخواست‌دهنده:
                  </span>
                  <span className="font-semibold text-[var(--k-text-primary)]">
                    {ticket.requester}
                  </span>
                </div>
                <div className="space-y-1 text-sm">
                  <span className="block font-medium text-[var(--k-text-tertiary)]">
                    توضیحات:
                  </span>
                  <p className="m-0 whitespace-pre-wrap break-words leading-relaxed text-[var(--k-text-primary)]">
                    {ticket.description}
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSaveEdit} noValidate className="space-y-3">
                <Input
                  ref={editTitleInputRef}
                  id="edit-ticket-title"
                  label="عنوان تیکت"
                  required
                  value={draftTitle}
                  error={
                    editErrors.title ? (
                      <span role="alert">{editErrors.title}</span>
                    ) : undefined
                  }
                  onChange={(e) => {
                    setDraftTitle(e.target.value);
                    if (editErrors.title)
                      setEditErrors((prev) => ({ ...prev, title: undefined }));
                  }}
                />

                <Input
                  id="edit-ticket-requester"
                  label="نام درخواست‌دهنده"
                  required
                  value={draftRequester}
                  error={
                    editErrors.requester ? (
                      <span role="alert">{editErrors.requester}</span>
                    ) : undefined
                  }
                  onChange={(e) => {
                    setDraftRequester(e.target.value);
                    if (editErrors.requester)
                      setEditErrors((prev) => ({
                        ...prev,
                        requester: undefined,
                      }));
                  }}
                />

                <Textarea
                  id="edit-ticket-description"
                  label="توضیحات"
                  required
                  rows={3}
                  autoResize
                  value={draftDescription}
                  error={
                    editErrors.description ? (
                      <span role="alert">{editErrors.description}</span>
                    ) : undefined
                  }
                  onChange={(e) => {
                    setDraftDescription(e.target.value);
                    if (editErrors.description)
                      setEditErrors((prev) => ({
                        ...prev,
                        description: undefined,
                      }));
                  }}
                />

                <div className="flex items-center justify-end gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleCancelEditRequest}
                  >
                    انصراف
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    iconStart={<Save size={14} />}
                  >
                    ذخیره
                  </Button>
                </div>
              </form>
            )}
          </section>

          <Divider />

          <section aria-label="ثبت یادداشت داخلی" className="space-y-3">
            <h3 className="m-0 flex items-center gap-1.5 text-sm font-bold text-[var(--k-text-primary)]">
              <MessageSquarePlus
                size={15}
                className="text-[var(--k-firoozeh-600)]"
                aria-hidden="true"
              />
              یادداشت داخلی
            </h3>
            <form onSubmit={handleNoteSubmit} noValidate className="space-y-2">
              <Textarea
                id="internal-note-input"
                label="متن یادداشت داخلی"
                rows={2}
                autoResize
                placeholder="یادداشت خود را برای تیم پشتیبانی بنویسید..."
                value={noteText}
                error={noteError ? <span role="alert">{noteError}</span> : undefined}
                onChange={(e) => {
                  setNoteText(e.target.value);
                  if (noteError) setNoteError(undefined);
                }}
              />
              <div className="flex justify-end">
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  iconStart={<MessageSquarePlus size={14} />}
                >
                  ثبت یادداشت
                </Button>
              </div>
            </form>
          </section>

          <Divider />

          <section aria-label="تاریخچه تیکت" className="space-y-3">
            <h3 className="m-0 flex items-center gap-1.5 text-sm font-bold text-[var(--k-text-primary)]">
              <History
                size={15}
                className="text-[var(--k-firoozeh-600)]"
                aria-hidden="true"
              />
              تاریخچه رویدادها
            </h3>
            {timelineItems.length === 0 ? (
              <p className="m-0 text-xs text-[var(--k-text-tertiary)]">
                هنوز رویدادی برای این تیکت ثبت نشده است.
              </p>
            ) : (
              <Timeline variant="compact" items={timelineItems} />
            )}
          </section>
        </CardBody>
      </Card>

      {showCancelEditConfirm && (
        <ConfirmDialog
          isOpen
          title="انصراف از ویرایش"
          message="تغییراتی در فرم ویرایش ایجاد کرده‌اید که ذخیره نشده‌اند. آیا مطمئن هستید که می‌خواهید ویرایش را لغو کنید؟"
          confirmLabel="لغو تغییرات"
          cancelLabel="ادامه ویرایش"
          tone="danger"
          onConfirm={() => {
            setShowCancelEditConfirm(false);
            setIsEditing(false);
            setEditErrors({});
            setDraftTitle(ticket.title);
            setDraftRequester(ticket.requester);
            setDraftDescription(ticket.description);
          }}
          onCancel={() => setShowCancelEditConfirm(false)}
        />
      )}
    </>
  );
}
