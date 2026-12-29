import { Alert, Badge, Button, Card, CardBody } from '@kashi-ui/react';
import {
  AlertTriangle,
  CheckCircle2,
  CircleDot,
  Clock3,
  Headset,
  LayoutDashboard,
  Plus,
  RotateCcw,
  Ticket as TicketIcon,
  TicketPlus,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { BulkActionBar } from './components/BulkActionBar';
import { ConfirmDialog } from './components/ConfirmDialog';
import { CreateTicketModal } from './components/CreateTicketModal';
import { Pagination } from './components/Pagination';
import { TicketDetailsPanel } from './components/TicketDetailsPanel';
import { TicketFilters } from './components/TicketFilters';
import { TicketList } from './components/TicketList';
import { SubmitTicketPage } from './pages/SubmitTicketPage';
import { TicketDetailsPage } from './pages/TicketDetailsPage';
import type {
  ListFilterState,
  SortOrder,
  Ticket,
  TicketEditValues,
  TicketFormValues,
  TicketPriority,
  TicketStatus,
} from './types/ticket';
import { STATUS_LABELS } from './utils/labels';
import {
  loadTicketsFromStorage,
  resetTicketsStorage,
  saveTicketsToStorage,
} from './utils/storage';
import {
  PAGE_SIZE,
  applyBulkStatusChange,
  applyTicketNote,
  applyTicketPriorityChange,
  applyTicketStatusChange,
  doesTicketMatchFilters,
  filterAndSortTickets,
  generateNextTicketId,
  paginateTickets,
} from './utils/ticketLogic';
import {
  DEFAULT_FILTER_STATE,
  buildSearchFromFilterState,
  parseFilterStateFromSearch,
} from './utils/urlState';

interface FeedbackBanner {
  id: number;
  text: string;
  tone: 'success' | 'info';
}

function TicketsAppShell() {
  const location = useLocation();
  const navigate = useNavigate();

  const [initialStorage] = useState(() => loadTicketsFromStorage());
  const [tickets, setTickets] = useState<Ticket[]>(initialStorage.tickets);
  const [storageCorrupted, setStorageCorrupted] = useState<boolean>(
    initialStorage.status === 'corrupted'
  );

  const [selectedTicketId, setSelectedTicketId] = useState<Ticket['id'] | null>(
    null
  );
  const [selectedIds, setSelectedIds] = useState<Set<Ticket['id']>>(
    () => new Set()
  );

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [hasUnsavedForm, setHasUnsavedForm] = useState(false);
  const [pendingNavAction, setPendingNavAction] = useState<(() => void) | null>(
    null
  );
  const [pendingBulkStatus, setPendingBulkStatus] =
    useState<TicketStatus | null>(null);
  const [feedback, setFeedback] = useState<FeedbackBanner | null>(null);

  const createBtnRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const detailTriggerRef = useRef<HTMLElement | null>(null);
  const lastSearchPushRef = useRef<number>(0);

  const isManagementRoute = location.pathname === '/';
  const isSubmitRoute = location.pathname === '/submit';

  const filters: ListFilterState = useMemo(
    () =>
      isManagementRoute
        ? parseFilterStateFromSearch(location.search)
        : DEFAULT_FILTER_STATE,
    [isManagementRoute, location.search]
  );

  const showFeedback = useCallback(
    (text: string, tone: 'success' | 'info' = 'success') => {
      setFeedback({ id: Date.now(), text, tone });
    },
    []
  );

  const updateFilters = useCallback(
    (
      updater: (prev: ListFilterState) => ListFilterState,
      historyMode: 'push' | 'replace' = 'push',
      clearSelection = true
    ) => {
      const current = parseFilterStateFromSearch(window.location.search);
      const next = updater(current);
      const nextSearch = buildSearchFromFilterState(next);
      if (window.location.search !== nextSearch || location.pathname !== '/') {
        navigate(
          { pathname: '/', search: nextSearch },
          { replace: historyMode === 'replace' }
        );
      }
      if (clearSelection) {
        setSelectedIds(new Set());
      }
    },
    [location.pathname, navigate]
  );

  // Clear selections on browser Back/Forward query change
  useEffect(() => {
    setSelectedIds(new Set());
  }, [location.search, location.pathname]);

  const filteredSortedTickets = useMemo(
    () => filterAndSortTickets(tickets, filters),
    [tickets, filters]
  );

  const paginated = useMemo(
    () => paginateTickets(filteredSortedTickets, filters.page, PAGE_SIZE),
    [filteredSortedTickets, filters.page]
  );

  const statusCounts = useMemo(() => {
    let open = 0;
    let inProgress = 0;
    let closed = 0;
    for (const ticket of tickets) {
      if (ticket.status === 'open') open += 1;
      else if (ticket.status === 'in_progress') inProgress += 1;
      else closed += 1;
    }
    return { total: tickets.length, open, inProgress, closed };
  }, [tickets]);

  useEffect(() => {
    if (isManagementRoute && filters.page !== paginated.effectivePage) {
      updateFilters(
        (prev) => ({ ...prev, page: paginated.effectivePage }),
        'replace',
        true
      );
    }
  }, [isManagementRoute, filters.page, paginated.effectivePage, updateFilters]);

  const selectedTicket = useMemo(
    () => tickets.find((t) => t.id === selectedTicketId) ?? null,
    [tickets, selectedTicketId]
  );

  const hasActiveFilters =
    filters.q.trim() !== '' ||
    filters.status !== 'all' ||
    filters.priority !== 'all';

  const handleSearchChange = useCallback(
    (q: string) => {
      const now = Date.now();
      const shouldPush =
        (filters.q === '' && q !== '') ||
        q === '' ||
        now - lastSearchPushRef.current > 800;
      if (shouldPush) {
        lastSearchPushRef.current = now;
      }
      updateFilters(
        (prev) => ({ ...prev, q, page: 1 }),
        shouldPush ? 'push' : 'replace',
        true
      );
    },
    [filters.q, updateFilters]
  );

  const handleStatusFilterChange = useCallback(
    (status: TicketStatus | 'all') => {
      updateFilters((prev) => ({ ...prev, status, page: 1 }), 'push', true);
    },
    [updateFilters]
  );

  const handlePriorityFilterChange = useCallback(
    (priority: TicketPriority | 'all') => {
      updateFilters((prev) => ({ ...prev, priority, page: 1 }), 'push', true);
    },
    [updateFilters]
  );

  const handleSortChange = useCallback(
    (sort: SortOrder) => {
      updateFilters((prev) => ({ ...prev, sort }), 'push', true);
    },
    [updateFilters]
  );

  const handlePageChange = useCallback(
    (page: number) => {
      updateFilters((prev) => ({ ...prev, page }), 'push', true);
    },
    [updateFilters]
  );

  const handleClearFilters = useCallback(() => {
    updateFilters(
      (prev) => ({
        ...DEFAULT_FILTER_STATE,
        sort: prev.sort,
      }),
      'push',
      true
    );
  }, [updateFilters]);

  const runWithUnsavedGuard = useCallback(
    (action: () => void) => {
      if (hasUnsavedForm) {
        setPendingNavAction(() => action);
      } else {
        action();
      }
    },
    [hasUnsavedForm]
  );

  const navigateWithGuard = useCallback(
    (to: string) => {
      const currentFull = `${location.pathname}${location.search}`;
      if (currentFull === to) return;
      runWithUnsavedGuard(() => {
        setHasUnsavedForm(false);
        navigate(to);
      });
    },
    [location.pathname, location.search, navigate, runWithUnsavedGuard]
  );

  const handleSelectTicket = useCallback(
    (ticketId: Ticket['id'], triggerEl: HTMLElement | null) => {
      if (ticketId === selectedTicketId) return;
      runWithUnsavedGuard(() => {
        detailTriggerRef.current = triggerEl;
        setHasUnsavedForm(false);
        setSelectedTicketId(ticketId);
      });
    },
    [selectedTicketId, runWithUnsavedGuard]
  );

  const restoreFocusAfterDetailsClose = useCallback(() => {
    const triggerEl = detailTriggerRef.current;
    queueMicrotask(() => {
      if (triggerEl && document.contains(triggerEl)) {
        triggerEl.focus();
      } else {
        searchInputRef.current?.focus();
      }
    });
  }, []);

  const handleCloseDetails = useCallback(() => {
    runWithUnsavedGuard(() => {
      setHasUnsavedForm(false);
      setSelectedTicketId(null);
      restoreFocusAfterDetailsClose();
    });
  }, [runWithUnsavedGuard, restoreFocusAfterDetailsClose]);

  const handleOpenCreateModal = useCallback(() => {
    runWithUnsavedGuard(() => {
      setHasUnsavedForm(false);
      setIsCreateModalOpen(true);
    });
  }, [runWithUnsavedGuard]);

  const handleCloseCreateModal = useCallback(() => {
    setIsCreateModalOpen(false);
    queueMicrotask(() => {
      createBtnRef.current?.focus();
    });
  }, []);

  const commitTickets = useCallback((nextTickets: Ticket[]) => {
    setTickets(nextTickets);
    saveTicketsToStorage(nextTickets);
  }, []);

  const createTicket = useCallback(
    (values: TicketFormValues): Ticket => {
      const newTicket: Ticket = {
        id: generateNextTicketId(tickets),
        title: values.title,
        requester: values.requester,
        description: values.description,
        priority: values.priority,
        status: 'open',
        createdAt: new Date().toISOString(),
        history: [],
      };
      const nextTickets = [newTicket, ...tickets];
      commitTickets(nextTickets);
      return newTicket;
    },
    [tickets, commitTickets]
  );

  const handleCreateFromModal = useCallback(
    (values: TicketFormValues) => {
      const newTicket = createTicket(values);
      setIsCreateModalOpen(false);

      const matchesCurrent = doesTicketMatchFilters(newTicket, filters);
      if (matchesCurrent) {
        showFeedback(`تیکت #${newTicket.id} با موفقیت ثبت شد.`);
      } else {
        showFeedback(
          `تیکت #${newTicket.id} با موفقیت ثبت شد، اما با فیلترهای فعال همخوانی ندارد و در لیست فعلی نمایش داده نمی‌شود.`,
          'info'
        );
      }
      queueMicrotask(() => {
        createBtnRef.current?.focus();
      });
    },
    [createTicket, filters, showFeedback]
  );

  const handleCreateFromUserPage = useCallback(
    (values: TicketFormValues) => {
      const newTicket = createTicket(values);
      setHasUnsavedForm(false);
      setSelectedTicketId(newTicket.id);
      navigate('/');
      showFeedback(
        `تیکت #${newTicket.id} با موفقیت ثبت شد و وارد پنل مدیریت تیکت‌ها شدید.`
      );
    },
    [createTicket, navigate, showFeedback]
  );

  const handleTicketStatusChange = useCallback(
    (ticketId: Ticket['id'], nextStatus: TicketStatus) => {
      let didChange = false;
      const nextTickets = tickets.map((ticket) => {
        if (ticket.id !== ticketId) return ticket;
        const result = applyTicketStatusChange(ticket, nextStatus);
        didChange = result.changed;
        return result.ticket;
      });
      if (!didChange) return;
      commitTickets(nextTickets);
      setSelectedIds((prev) => {
        if (!prev.has(ticketId)) return prev;
        const next = new Set(prev);
        next.delete(ticketId);
        return next;
      });
    },
    [tickets, commitTickets]
  );

  const handleTicketPriorityChange = useCallback(
    (ticketId: Ticket['id'], nextPriority: TicketPriority) => {
      let didChange = false;
      const nextTickets = tickets.map((ticket) => {
        if (ticket.id !== ticketId) return ticket;
        const result = applyTicketPriorityChange(ticket, nextPriority);
        didChange = result.changed;
        return result.ticket;
      });
      if (!didChange) return;
      commitTickets(nextTickets);
    },
    [tickets, commitTickets]
  );

  const handleSaveTicketEdit = useCallback(
    (ticketId: Ticket['id'], values: TicketEditValues) => {
      let updatedTicket: Ticket | null = null;
      const nextTickets = tickets.map((ticket) => {
        if (ticket.id !== ticketId) return ticket;
        updatedTicket = {
          ...ticket,
          title: values.title,
          requester: values.requester,
          description: values.description,
        };
        return updatedTicket;
      });
      if (!updatedTicket) return;
      commitTickets(nextTickets);
      setHasUnsavedForm(false);

      const matchesCurrent =
        !isManagementRoute || doesTicketMatchFilters(updatedTicket, filters);
      if (matchesCurrent) {
        showFeedback('تغییرات تیکت با موفقیت ذخیره شد.');
      } else {
        showFeedback(
          'تغییرات تیکت ذخیره شد، اما با فیلترهای فعال همخوانی ندارد و در لیست فعلی نمایش داده نمی‌شود.',
          'info'
        );
      }
    },
    [tickets, isManagementRoute, filters, commitTickets, showFeedback]
  );

  const handleAddNote = useCallback(
    (ticketId: Ticket['id'], text: string) => {
      const nextTickets = tickets.map((ticket) =>
        ticket.id === ticketId ? applyTicketNote(ticket, text) : ticket
      );
      commitTickets(nextTickets);
    },
    [tickets, commitTickets]
  );

  const handleToggleSelectOne = useCallback((ticketId: Ticket['id']) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(ticketId)) {
        next.delete(ticketId);
      } else {
        next.add(ticketId);
      }
      return next;
    });
  }, []);

  const handleToggleSelectAllOnPage = useCallback(() => {
    const pageIds = paginated.items.map((t) => t.id);
    setSelectedIds((prev) => {
      const allSelected =
        pageIds.length > 0 && pageIds.every((id) => prev.has(id));
      if (allSelected) {
        return new Set();
      }
      return new Set(pageIds);
    });
  }, [paginated.items]);

  const handleConfirmBulkStatus = useCallback(() => {
    if (!pendingBulkStatus) return;
    const targetStatus = pendingBulkStatus;
    const { nextTickets, changedCount, alreadyTargetCount } =
      applyBulkStatusChange(tickets, selectedIds, targetStatus);

    commitTickets(nextTickets);
    setSelectedIds(new Set());
    setPendingBulkStatus(null);

    const statusLabel = STATUS_LABELS[targetStatus];
    if (alreadyTargetCount > 0) {
      showFeedback(
        `وضعیت ${changedCount.toLocaleString('fa-IR')} تیکت به «${statusLabel}» تغییر کرد (${alreadyTargetCount.toLocaleString('fa-IR')} تیکت از قبل در این وضعیت بود).`
      );
    } else {
      showFeedback(
        `وضعیت ${changedCount.toLocaleString('fa-IR')} تیکت به «${statusLabel}» تغییر کرد.`
      );
    }
  }, [pendingBulkStatus, tickets, selectedIds, commitTickets, showFeedback]);

  const handleResetCorruptedStorage = useCallback(() => {
    const restored = resetTicketsStorage();
    setTickets(restored);
    setStorageCorrupted(false);
    setSelectedIds(new Set());
    setSelectedTicketId(null);
    showFeedback('داده‌های اولیه با موفقیت بازیابی شدند.');
  }, [showFeedback]);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--k-bg-secondary)] text-[var(--k-text-primary)]">
      <header className="kashi-tile-accent sticky top-0 z-20 border-b border-[var(--k-border-secondary)] backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--k-firoozeh-600)] text-white shadow-sm">
              <Headset size={22} aria-hidden="true" />
            </div>
            <div>
              <h1 className="m-0 text-lg font-extrabold tracking-tight text-[var(--k-text-primary)] sm:text-xl">
                پنل مدیریت تیکت‌های پشتیبانی
              </h1>
              <p className="m-0 mt-0.5 text-xs text-[var(--k-text-tertiary)] sm:text-sm">
                جست‌وجو، ثبت، پیگیری و مدیریت گروهی درخواست‌های پشتیبانی
              </p>
            </div>
          </div>

          {!storageCorrupted && (
            <div className="flex flex-wrap items-center gap-3">
              <nav
                aria-label="ناوبری اصلی"
                className="flex items-center gap-1 rounded-lg border border-[var(--k-border-secondary)] bg-[var(--k-bg-primary)] p-1 shadow-2xs"
              >
                <Button
                  variant={isManagementRoute ? 'primary' : 'ghost'}
                  size="sm"
                  iconStart={<LayoutDashboard size={15} />}
                  aria-current={isManagementRoute ? 'page' : undefined}
                  onClick={() => navigateWithGuard('/')}
                >
                  پنل مدیریت تیکت‌ها
                </Button>
                <Button
                  variant={isSubmitRoute ? 'primary' : 'ghost'}
                  size="sm"
                  iconStart={<TicketPlus size={15} />}
                  aria-current={isSubmitRoute ? 'page' : undefined}
                  onClick={() => navigateWithGuard('/submit')}
                >
                  ثبت تیکت کاربر
                </Button>
              </nav>

              <div className="hidden items-center gap-2 xl:flex">
                <Badge
                  tone="neutral"
                  variant="soft"
                  size="sm"
                  icon={<TicketIcon size={12} />}
                >
                  کل: {statusCounts.total.toLocaleString('fa-IR')}
                </Badge>
                <Badge
                  tone="info"
                  variant="soft"
                  size="sm"
                  dot
                  icon={<CircleDot size={12} />}
                >
                  باز: {statusCounts.open.toLocaleString('fa-IR')}
                </Badge>
                <Badge
                  tone="warning"
                  variant="soft"
                  size="sm"
                  icon={<Clock3 size={12} />}
                >
                  در حال بررسی: {statusCounts.inProgress.toLocaleString('fa-IR')}
                </Badge>
                <Badge
                  tone="success"
                  variant="soft"
                  size="sm"
                  icon={<CheckCircle2 size={12} />}
                >
                  بسته: {statusCounts.closed.toLocaleString('fa-IR')}
                </Badge>
              </div>

              {isManagementRoute && (
                <Button
                  ref={createBtnRef as React.Ref<HTMLButtonElement>}
                  variant="primary"
                  size="md"
                  iconStart={<Plus size={18} />}
                  onClick={handleOpenCreateModal}
                >
                  ثبت تیکت جدید
                </Button>
              )}
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 py-5 sm:px-6">
        {feedback && (
          <Alert
            tone={feedback.tone === 'info' ? 'warning' : 'success'}
            role="status"
            aria-live="polite"
            tinted
            className="mb-4"
            onClose={() => setFeedback(null)}
            closeLabel="بستن پیام"
          >
            {feedback.text}
          </Alert>
        )}

        {storageCorrupted ? (
          <Card variant="outlined" padding="lg" className="mx-auto my-10 max-w-lg">
            <CardBody>
              <Alert
                tone="error"
                role="alert"
                tinted
                icon={<AlertTriangle size={22} />}
                title="خطا در خواندن داده‌های ذخیره‌شده"
                actions={
                  <Button
                    variant="danger"
                    size="sm"
                    iconStart={<RotateCcw size={15} />}
                    onClick={handleResetCorruptedStorage}
                  >
                    بازگشت به داده‌های اولیه
                  </Button>
                }
              >
                اطلاعات ذخیره‌شده در مرورگر (localStorage) خراب یا غیرقابل‌خواندن
                است. برای ادامه کار می‌توانید داده‌ها را به مقادیر اولیه
                برگردانید.
              </Alert>
            </CardBody>
          </Card>
        ) : (
          <Routes>
            <Route
              path="/"
              element={
                <div
                  className={`grid grid-cols-1 items-start gap-5 ${
                    selectedTicket
                      ? 'lg:grid-cols-[minmax(0,1.38fr)_minmax(360px,440px)]'
                      : ''
                  }`}
                >
                  <div className="min-w-0">
                    <TicketFilters
                      filters={filters}
                      totalCount={paginated.totalCount}
                      searchInputRef={searchInputRef}
                      onSearchChange={handleSearchChange}
                      onStatusChange={handleStatusFilterChange}
                      onPriorityChange={handlePriorityFilterChange}
                      onSortChange={handleSortChange}
                      onClearFilters={handleClearFilters}
                    />

                    <BulkActionBar
                      selectedCount={selectedIds.size}
                      onRequestBulkStatusChange={(status) =>
                        setPendingBulkStatus(status)
                      }
                      onClearSelection={() => setSelectedIds(new Set())}
                    />

                    <TicketList
                      tickets={paginated.items}
                      selectedTicketId={selectedTicketId}
                      selectedIds={selectedIds}
                      hasActiveFilters={hasActiveFilters}
                      sort={filters.sort}
                      onSortChange={handleSortChange}
                      onOpenQuickPreview={handleSelectTicket}
                      onToggleSelectOne={handleToggleSelectOne}
                      onToggleSelectAllOnPage={handleToggleSelectAllOnPage}
                      onClearFilters={handleClearFilters}
                    />

                    <Pagination
                      currentPage={paginated.effectivePage}
                      totalPages={paginated.totalPages}
                      totalCount={paginated.totalCount}
                      pageSize={PAGE_SIZE}
                      onPageChange={handlePageChange}
                    />
                  </div>

                  {selectedTicket && (
                    <div
                      className="fixed inset-0 z-40 flex justify-end bg-slate-900/45 backdrop-blur-[1px] lg:static lg:z-auto lg:block lg:bg-transparent lg:backdrop-blur-none"
                      onClick={(e) => {
                        if (e.target === e.currentTarget) {
                          handleCloseDetails();
                        }
                      }}
                    >
                      <div className="h-full w-full max-w-[460px] lg:max-w-none">
                        <TicketDetailsPanel
                          ticket={selectedTicket}
                          onClose={handleCloseDetails}
                          onStatusChange={handleTicketStatusChange}
                          onPriorityChange={handleTicketPriorityChange}
                          onSaveEdit={handleSaveTicketEdit}
                          onAddNote={handleAddNote}
                          onEditDirtyChange={setHasUnsavedForm}
                        />
                      </div>
                    </div>
                  )}
                </div>
              }
            />

            <Route
              path="/submit"
              element={
                <SubmitTicketPage
                  onCreateTicket={handleCreateFromUserPage}
                  onNavigateBack={() => navigateWithGuard('/')}
                  onDirtyChange={setHasUnsavedForm}
                />
              }
            />

            <Route
              path="/tickets/:id"
              element={
                <TicketDetailsPage
                  tickets={tickets}
                  onNavigateBack={(to = '/') => navigateWithGuard(to)}
                  onStatusChange={handleTicketStatusChange}
                  onPriorityChange={handleTicketPriorityChange}
                  onSaveEdit={handleSaveTicketEdit}
                  onAddNote={handleAddNote}
                  onEditDirtyChange={setHasUnsavedForm}
                />
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        )}
      </main>

      {isCreateModalOpen && (
        <CreateTicketModal
          isOpen={isCreateModalOpen}
          onCreate={handleCreateFromModal}
          onClose={handleCloseCreateModal}
        />
      )}

      {pendingBulkStatus !== null && (
        <ConfirmDialog
          isOpen
          title="تأیید تغییر وضعیت گروهی"
          message={`آیا مطمئن هستید که می‌خواهید وضعیت ${selectedIds.size.toLocaleString(
            'fa-IR'
          )} تیکت انتخاب‌شده را به «${STATUS_LABELS[pendingBulkStatus]}» تغییر دهید؟`}
          confirmLabel="اعمال تغییر"
          cancelLabel="انصراف"
          onConfirm={handleConfirmBulkStatus}
          onCancel={() => setPendingBulkStatus(null)}
        />
      )}

      {pendingNavAction !== null && (
        <ConfirmDialog
          isOpen
          title="تغییرات ذخیره نشده"
          message="تغییراتی در فرم ایجاد کرده‌اید که هنوز ذخیره نشده‌اند. آیا مطمئن هستید که بدون ذخیره می‌خواهید خارج شوید؟"
          confirmLabel="خروج بدون ذخیره"
          cancelLabel="ادامه ویرایش"
          tone="danger"
          onConfirm={() => {
            const action = pendingNavAction;
            setPendingNavAction(null);
            setHasUnsavedForm(false);
            action?.();
          }}
          onCancel={() => setPendingNavAction(null)}
        />
      )}
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <TicketsAppShell />
    </BrowserRouter>
  );
}

export default App;
