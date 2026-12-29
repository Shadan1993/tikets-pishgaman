import {
  Button,
  Card,
  CardBody,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
  Textarea,
} from '@kashi-ui/react';
import {
  ArrowRight,
  FileText,
  Flag,
  Send,
  TicketPlus,
  User,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { TicketFormValues, TicketPriority } from '../types/ticket';
import { PRIORITY_LABELS, PRIORITY_OPTIONS } from '../utils/labels';

interface SubmitTicketPageProps {
  onCreateTicket: (values: TicketFormValues) => void;
  onNavigateBack: () => void;
  onDirtyChange: (isDirty: boolean) => void;
}

interface FormErrors {
  title?: string;
  requester?: string;
  description?: string;
}

export function SubmitTicketPage({
  onCreateTicket,
  onNavigateBack,
  onDirtyChange,
}: SubmitTicketPageProps) {
  const [title, setTitle] = useState('');
  const [requester, setRequester] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TicketPriority>('medium');
  const [errors, setErrors] = useState<FormErrors>({});

  const titleInputRef = useRef<HTMLInputElement>(null);

  const isDirty =
    title !== '' ||
    requester !== '' ||
    description !== '' ||
    priority !== 'medium';

  useEffect(() => {
    onDirtyChange(isDirty);
    return () => onDirtyChange(false);
  }, [isDirty, onDirtyChange]);

  useEffect(() => {
    titleInputRef.current?.focus();
  }, []);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: FormErrors = {};

    if (!title.trim()) {
      nextErrors.title =
        'لطفاً عنوان تیکت را وارد کنید (مقدار فقط شامل فاصله معتبر نیست).';
    }
    if (!requester.trim()) {
      nextErrors.requester =
        'لطفاً نام درخواست‌دهنده را وارد کنید (مقدار فقط شامل فاصله معتبر نیست).';
    }
    if (!description.trim()) {
      nextErrors.description =
        'لطفاً توضیحات تیکت را وارد کنید (مقدار فقط شامل فاصله معتبر نیست).';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onDirtyChange(false);
    onCreateTicket({
      title: title.trim(),
      requester: requester.trim(),
      description: description.trim(),
      priority,
    });
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4 flex items-center justify-between gap-2">
        <Button
          variant="ghost"
          size="sm"
          iconStart={<ArrowRight size={16} />}
          onClick={onNavigateBack}
        >
          ورود به پنل مدیریت تیکت‌ها
        </Button>
      </div>

      <Card variant="outlined" padding="lg" className="shadow-xs">
        <CardHeader className="pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--k-firoozeh-100)] text-[var(--k-firoozeh-700)]">
              <TicketPlus size={20} aria-hidden="true" />
            </div>
            <div>
              <CardTitle as="h2" className="m-0 text-lg font-bold">
                ثبت تیکت جدید توسط کاربر
              </CardTitle>
              <CardDescription className="m-0 mt-0.5 text-sm">
                پس از ثبت درخواست، به صورت خودکار وارد پنل مدیریت تیکت‌ها می‌شوید.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardBody>
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Input
              ref={titleInputRef}
              id="page-ticket-title"
              label="عنوان تیکت"
              required
              placeholder="مثلاً: خطا در پرداخت آنلاین"
              addonStart={<FileText size={16} />}
              value={title}
              error={
                errors.title ? <span role="alert">{errors.title}</span> : undefined
              }
              onChange={(e) => {
                setTitle(e.target.value);
                if (errors.title)
                  setErrors((prev) => ({ ...prev, title: undefined }));
              }}
            />

            <Input
              id="page-ticket-requester"
              label="نام درخواست‌دهنده"
              required
              placeholder="مثلاً: سارا احمدی"
              addonStart={<User size={16} />}
              value={requester}
              error={
                errors.requester ? (
                  <span role="alert">{errors.requester}</span>
                ) : undefined
              }
              onChange={(e) => {
                setRequester(e.target.value);
                if (errors.requester)
                  setErrors((prev) => ({ ...prev, requester: undefined }));
              }}
            />

            <Select
              native
              id="page-ticket-priority"
              label={
                <span className="inline-flex items-center gap-1.5">
                  <Flag size={14} className="text-[var(--k-firoozeh-600)]" />
                  اولویت
                </span>
              }
              value={priority}
              onChange={(e) => setPriority(e.target.value as TicketPriority)}
              options={PRIORITY_OPTIONS.map((item) => ({
                value: item,
                label: PRIORITY_LABELS[item],
              }))}
            />

            <Textarea
              id="page-ticket-description"
              label="توضیحات"
              required
              rows={5}
              autoResize
              placeholder="مشکل یا درخواست خود را با جزئیات بنویسید..."
              value={description}
              error={
                errors.description ? (
                  <span role="alert">{errors.description}</span>
                ) : undefined
              }
              onChange={(e) => {
                setDescription(e.target.value);
                if (errors.description)
                  setErrors((prev) => ({ ...prev, description: undefined }));
              }}
            />

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--k-border-secondary)] pt-4">
              <Button variant="secondary" onClick={onNavigateBack}>
                انصراف و ورود به پنل
              </Button>
              <Button
                type="submit"
                variant="primary"
                iconStart={<Send size={16} />}
              >
                ثبت تیکت و ورود به پنل
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
