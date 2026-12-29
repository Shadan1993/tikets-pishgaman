import { Button, Dialog, Input, Select, Textarea } from '@kashi-ui/react';
import { FileText, Flag, PlusCircle, TicketPlus, User } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { TicketFormValues, TicketPriority } from '../types/ticket';
import { PRIORITY_LABELS, PRIORITY_OPTIONS } from '../utils/labels';
import { ConfirmDialog } from './ConfirmDialog';

interface CreateTicketModalProps {
  isOpen: boolean;
  onCreate: (values: TicketFormValues) => void;
  onClose: () => void;
}

interface FormErrors {
  title?: string;
  requester?: string;
  description?: string;
}

export function CreateTicketModal({
  isOpen,
  onCreate,
  onClose,
}: CreateTicketModalProps) {
  const [title, setTitle] = useState('');
  const [requester, setRequester] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TicketPriority>('medium');
  const [errors, setErrors] = useState<FormErrors>({});
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);

  const titleInputRef = useRef<HTMLInputElement>(null);

  const isDirty =
    title !== '' ||
    requester !== '' ||
    description !== '' ||
    priority !== 'medium';

  const resetForm = useCallback(() => {
    setTitle('');
    setRequester('');
    setDescription('');
    setPriority('medium');
    setErrors({});
    setShowDiscardConfirm(false);
  }, []);

  useEffect(() => {
    if (isOpen) {
      resetForm();
    }
  }, [isOpen, resetForm]);

  const handleRequestClose = useCallback(() => {
    if (isDirty) {
      setShowDiscardConfirm(true);
    } else {
      onClose();
    }
  }, [isDirty, onClose]);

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

    onCreate({
      title: title.trim(),
      requester: requester.trim(),
      description: description.trim(),
      priority,
    });
    resetForm();
  };

  return (
    <>
      <Dialog
        open={isOpen}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) handleRequestClose();
        }}
        title="ثبت تیکت جدید"
        description="اطلاعات درخواست پشتیبانی را وارد کنید. وضعیت اولیه تیکت «باز» خواهد بود."
        icon={<TicketPlus size={20} />}
        size="md"
        initialFocus={titleInputRef}
        closeLabel="بستن فرم ثبت تیکت"
        footer={
          <div className="flex w-full items-center justify-end gap-2">
            <Button variant="secondary" onClick={handleRequestClose}>
              انصراف
            </Button>
            <Button
              type="submit"
              form="create-ticket-form"
              variant="primary"
              iconStart={<PlusCircle size={16} />}
            >
              ثبت تیکت
            </Button>
          </div>
        }
      >
        <form
          id="create-ticket-form"
          onSubmit={handleSubmit}
          noValidate
          className="space-y-4"
        >
          <Input
            ref={titleInputRef}
            id="new-ticket-title"
            label="عنوان تیکت"
            required
            placeholder="مثلاً: خطا در ثبت سفارش"
            addonStart={<FileText size={16} />}
            value={title}
            error={errors.title ? <span role="alert">{errors.title}</span> : undefined}
            onChange={(e) => {
              setTitle(e.target.value);
              if (errors.title)
                setErrors((prev) => ({ ...prev, title: undefined }));
            }}
          />

          <Input
            id="new-ticket-requester"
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
            id="new-ticket-priority"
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
            id="new-ticket-description"
            label="توضیحات"
            required
            rows={4}
            autoResize
            placeholder="شرح کامل مشکل یا درخواست..."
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
        </form>
      </Dialog>

      {showDiscardConfirm && (
        <ConfirmDialog
          isOpen
          title="تغییرات ذخیره نشده"
          message="اطلاعاتی در فرم ثبت تیکت وارد کرده‌اید که هنوز ذخیره نشده است. آیا مطمئن هستید که می‌خواهید فرم را ببندید؟"
          confirmLabel="بستن بدون ذخیره"
          cancelLabel="ادامه ثبت"
          tone="danger"
          onConfirm={() => {
            setShowDiscardConfirm(false);
            resetForm();
            onClose();
          }}
          onCancel={() => setShowDiscardConfirm(false)}
        />
      )}
    </>
  );
}
