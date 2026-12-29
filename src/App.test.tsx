import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import App from './App';
import { STORAGE_KEY } from './utils/storage';

function resetBrowserState(url = '/') {
  window.localStorage.clear();
  window.history.replaceState(null, '', url);
}

describe('Support Tickets Panel', () => {
  beforeEach(() => {
    resetBrowserState('/');
  });

  it('1. applies title search, status filter, and priority filter simultaneously', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Initially shows first 10 of 24 tickets
    expect(screen.getByText(/تعداد کل نتایج:/)).toHaveTextContent('۲۴');

    // Search for "ورود" (matches tickets 1, 2, 3)
    await user.type(screen.getByLabelText('جست‌وجو بر اساس عنوان'), 'ورود');
    expect(screen.getByText(/تعداد کل نتایج:/)).toHaveTextContent('۳');

    // Filter by status "open" (matches ticket 1)
    await user.selectOptions(screen.getByLabelText('وضعیت'), 'open');
    expect(screen.getByText(/تعداد کل نتایج:/)).toHaveTextContent('۱');
    expect(
      screen.getByRole('link', { name: /خطا در ورود به حساب/ })
    ).toBeInTheDocument();

    // Filter by priority "low" (ticket 1 is high -> 0 results)
    await user.selectOptions(screen.getByLabelText('اولویت'), 'low');
    expect(screen.getByText(/تعداد کل نتایج:/)).toHaveTextContent('۰');
    expect(screen.getByText('هیچ تیکتی پیدا نشد')).toBeInTheDocument();

    // Filter by priority "high" -> ticket 1 returns
    await user.selectOptions(screen.getByLabelText('اولویت'), 'high');
    expect(screen.getByText(/تعداد کل نتایج:/)).toHaveTextContent('۱');
    expect(
      screen.getByRole('link', { name: /خطا در ورود به حساب/ })
    ).toBeInTheDocument();
  });

  it('2. closing an open ticket removes it from the open-filtered list while keeping details open and recording history', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Filter by status "باز" (8 open tickets initially)
    await user.selectOptions(screen.getByLabelText('وضعیت'), 'open');
    expect(screen.getByText(/تعداد کل نتایج:/)).toHaveTextContent('۸');

    // Open quick side details for "خطا در ورود به حساب" (status: open)
    await user.click(
      screen.getByRole('button', { name: /نمای سریع تیکت خطا در ورود به حساب/ })
    );
    const detailsPanel = screen.getByRole('complementary', {
      name: /جزئیات تیکت خطا در ورود به حساب/,
    });
    expect(detailsPanel).toBeInTheDocument();

    // Change status to "بسته" (closed)
    await user.selectOptions(
      within(detailsPanel).getByLabelText('تغییر وضعیت'),
      'closed'
    );

    // Ticket immediately leaves the filtered list (now 7 open tickets)
    expect(screen.getByText(/تعداد کل نتایج:/)).toHaveTextContent('۷');
    expect(
      screen.queryByRole('link', { name: /خطا در ورود به حساب/ })
    ).not.toBeInTheDocument();

    // Details & history remain visible for the closed ticket
    expect(
      screen.getByRole('complementary', {
        name: /جزئیات تیکت خطا در ورود به حساب/,
      })
    ).toBeInTheDocument();
    expect(
      within(detailsPanel).getByText('تغییر وضعیت از «باز» به «بسته»')
    ).toBeInTheDocument();
  });

  it('3. bulk status change only affects selected tickets and skips adding history when status is already target', async () => {
    const user = userEvent.setup();
    render(<App />);

    // On default newest-first page 1, top tickets include:
    // #9 "تغییر نشانی ارسال" (closed)
    // #8 "فعال نشدن اعلان‌ها" (in_progress)
    // #7 "نمایش سفارش تکراری" (open)
    await user.click(
      screen.getByRole('checkbox', { name: 'انتخاب تیکت تغییر نشانی ارسال' })
    );
    await user.click(
      screen.getByRole('checkbox', { name: 'انتخاب تیکت نمایش سفارش تکراری' })
    );

    expect(screen.getByText(/۲ تیکت انتخاب شده/)).toBeInTheDocument();

    // Target status is "closed" (بسته) by default; click bulk apply
    await user.selectOptions(
      screen.getByLabelText('تغییر وضعیت به:'),
      'closed'
    );
    await user.click(screen.getByRole('button', { name: 'اعمال تغییر گروهی' }));

    // Confirmation shows selected count and target status
    const confirmDialog = screen.getByRole('alertdialog');
    expect(confirmDialog).toHaveTextContent('۲');
    expect(confirmDialog).toHaveTextContent('بسته');

    await user.click(within(confirmDialog).getByRole('button', { name: 'اعمال تغییر' }));

    // Selections cleared and feedback reports 1 actually changed
    expect(screen.queryByText(/تیکت انتخاب شده/)).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('۱ تیکت');

    // Verify ticket #7 got a history event, ticket #9 (already closed) did not, and #8 (unselected) remained in_progress
    await user.click(
      screen.getByRole('button', { name: /نمای سریع تیکت نمایش سفارش تکراری/ })
    );
    const detail7 = screen.getByRole('complementary');
    expect(
      within(detail7).getByText('تغییر وضعیت از «باز» به «بسته»')
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /نمای سریع تیکت تغییر نشانی ارسال/ })
    );
    const detail9 = screen.getByRole('complementary');
    // Ticket #9 originally had 2 history items; no new "بسته به بسته" event added
    expect(within(detail9).getAllByRole('listitem')).toHaveLength(2);

    // Ticket #8 (unselected) is still in_progress
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '[]');
    const ticket8 = stored.find((t: { id: number }) => t.id === 8);
    expect(ticket8.status).toBe('in_progress');
  });

  it('4. restores ticket changes from localStorage and list settings from URL after reload', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    // Apply URL-synced search and status filter
    await user.type(screen.getByLabelText('جست‌وجو بر اساس عنوان'), 'سفارش');
    await user.selectOptions(screen.getByLabelText('وضعیت'), 'open');
    await user.selectOptions(screen.getByLabelText('مرتب‌سازی'), 'oldest');

    expect(window.location.search).toContain('status=open');
    expect(window.location.search).toContain('sort=oldest');

    // Add a note to "نمایش سفارش تکراری"
    await user.click(
      screen.getByRole('button', { name: /نمای سریع تیکت نمایش سفارش تکراری/ })
    );
    const noteInput = screen.getByLabelText('متن یادداشت داخلی');
    await user.type(noteInput, 'یادداشت آزمایشی برای بازیابی');
    await user.click(screen.getByRole('button', { name: 'ثبت یادداشت' }));

    expect(
      screen.getByText('یادداشت داخلی: یادداشت آزمایشی برای بازیابی')
    ).toBeInTheDocument();

    // Simulate page reload by unmounting and remounting with same localStorage + URL
    const savedSearch = window.location.search;
    unmount();
    window.history.replaceState(null, '', `/${savedSearch}`);
    render(<App />);

    // List settings restored from URL
    expect(screen.getByLabelText('جست‌وجو بر اساس عنوان')).toHaveValue('سفارش');
    expect(screen.getByLabelText('وضعیت')).toHaveValue('open');
    expect(screen.getByLabelText('مرتب‌سازی')).toHaveValue('oldest');

    // Ticket note change restored from localStorage
    await user.click(
      screen.getByRole('button', { name: /نمای سریع تیکت نمایش سفارش تکراری/ })
    );
    expect(
      screen.getByText('یادداشت داخلی: یادداشت آزمایشی برای بازیابی')
    ).toBeInTheDocument();
  });

  it('validates create ticket form, preserves active filters with notice, and checks dirty close confirmation', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Set active filter to "closed"
    await user.selectOptions(screen.getByLabelText('وضعیت'), 'closed');

    await user.click(screen.getByRole('button', { name: 'ثبت تیکت جدید' }));
    const dialog = screen.getByRole('dialog');

    // Clean close without changes shows no warning
    await user.click(within(dialog).getByRole('button', { name: 'انصراف' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Reopen and enter whitespace-only values -> field errors shown
    await user.click(screen.getByRole('button', { name: 'ثبت تیکت جدید' }));
    const reopenedDialog = screen.getByRole('dialog');
    await user.type(within(reopenedDialog).getByLabelText(/عنوان تیکت/), '   ');
    await user.type(
      within(reopenedDialog).getByLabelText(/نام درخواست‌دهنده/),
      '   '
    );
    await user.type(within(reopenedDialog).getByLabelText(/توضیحات/), '   ');
    await user.click(within(reopenedDialog).getByRole('button', { name: 'ثبت تیکت' }));

    expect(within(reopenedDialog).getAllByRole('alert')).toHaveLength(3);

    // Trying to close while dirty prompts confirmation
    await user.click(within(reopenedDialog).getByRole('button', { name: 'انصراف' }));
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', {
        name: 'ادامه ثبت',
      })
    );

    // Fill valid values and submit
    const titleInput = within(reopenedDialog).getByLabelText(/عنوان تیکت/);
    const reqInput = within(reopenedDialog).getByLabelText(/نام درخواست‌دهنده/);
    const descInput = within(reopenedDialog).getByLabelText(/توضیحات/);
    await user.clear(titleInput);
    await user.type(titleInput, 'مشکل درگاه جدید');
    await user.clear(reqInput);
    await user.type(reqInput, 'پریسا اکبری');
    await user.clear(descInput);
    await user.type(descInput, 'صفحه پرداخت باز نمی‌شود.');
    await user.click(within(reopenedDialog).getByRole('button', { name: 'ثبت تیکت' }));

    // Active filter stays "closed", and user is informed that the new open ticket doesn't match
    expect(screen.getByLabelText('وضعیت')).toHaveValue('closed');
    expect(screen.getByRole('status')).toHaveTextContent(
      'با فیلترهای فعال همخوانی ندارد'
    );
  });

  it('recovers gracefully when localStorage data is corrupted', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(STORAGE_KEY, '{corrupted_json');

    render(<App />);

    expect(screen.getByRole('alert')).toHaveTextContent(
      'خراب یا غیرقابل‌خواندن'
    );

    await user.click(
      screen.getByRole('button', { name: 'بازگشت به داده‌های اولیه' })
    );

    expect(screen.getByText(/تعداد کل نتایج:/)).toHaveTextContent('۲۴');
  });

  it('handles pagination clamping when the last item on a page is filtered out and clears selection on page change', async () => {
    const user = userEvent.setup();
    render(<App />);

    // 24 tickets -> 3 pages (page 3 has 4 tickets)
    await user.click(screen.getByRole('button', { name: /۳/ }));
    expect(window.location.search).toContain('page=3');

    // Select all on page 3 (4 tickets)
    await user.click(screen.getByLabelText('انتخاب همه در این صفحه'));
    expect(screen.getByText(/۴ تیکت انتخاب شده/)).toBeInTheDocument();

    // Changing page clears selections
    await user.click(screen.getByRole('button', { name: /۲/ }));
    expect(screen.queryByText(/تیکت انتخاب شده/)).not.toBeInTheDocument();

    // Navigate back to page 3, select all 4 tickets, and change status to something?
    // Or filter status=open (8 tickets -> 1 page) after being on page 2 -> resets to page 1
    await user.selectOptions(screen.getByLabelText('وضعیت'), 'open');
    await waitFor(() => {
      expect(window.location.search).not.toContain('page=');
    });
  });

  it('prevents saving whitespace-only notes and keeps edit changes isolated until Save', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      screen.getByRole('button', { name: /نمای سریع تیکت تغییر نشانی ارسال/ })
    );
    const details = screen.getByRole('complementary');

    // Whitespace-only note is rejected
    await user.type(within(details).getByLabelText('متن یادداشت داخلی'), '   ');
    await user.click(within(details).getByRole('button', { name: 'ثبت یادداشت' }));
    expect(within(details).getByRole('alert')).toHaveTextContent(
      'قابل ثبت نیست'
    );

    // Edit title without saving yet -> list still shows original title
    await user.click(within(details).getByRole('button', { name: 'ویرایش تیکت' }));
    const editTitle = within(details).getByLabelText(/عنوان تیکت/);
    await user.clear(editTitle);
    await user.type(editTitle, 'عنوان موقت ویرایش‌شده');

    expect(
      screen.getByRole('link', { name: /تغییر نشانی ارسال/ })
    ).toBeInTheDocument();

    // Save applies the change
    await user.click(within(details).getByRole('button', { name: 'ذخیره' }));
    expect(
      screen.getByRole('link', { name: /عنوان موقت ویرایش‌شده/ })
    ).toBeInTheDocument();
  });

  it('clamps to the last valid page when closing the only ticket on the last page', async () => {
    const user = userEvent.setup();
    // Add 3 extra open tickets so there are 11 open tickets (2 pages: 10 + 1)
    render(<App />);
    for (let i = 1; i <= 3; i += 1) {
      await user.click(screen.getByRole('button', { name: 'ثبت تیکت جدید' }));
      const dlg = screen.getByRole('dialog');
      await user.type(within(dlg).getByLabelText(/عنوان تیکت/), `تیکت باز ${i}`);
      await user.type(within(dlg).getByLabelText(/نام درخواست‌دهنده/), 'کاربر تست');
      await user.type(within(dlg).getByLabelText(/توضیحات/), 'توضیح آزمایشی');
      await user.click(within(dlg).getByRole('button', { name: 'ثبت تیکت' }));
    }

    await user.selectOptions(screen.getByLabelText('وضعیت'), 'open');
    expect(screen.getByText(/تعداد کل نتایج:/)).toHaveTextContent('۱۱');

    // Go to page 2 (which has 1 ticket)
    await user.click(screen.getByRole('button', { name: /۲/ }));
    expect(window.location.search).toContain('page=2');

    // Open that single ticket on page 2 and close it
    const rowPreviewButtons = screen.getAllByRole('button', {
      name: /نمای سریع تیکت/,
    });
    expect(rowPreviewButtons).toHaveLength(1);
    await user.click(rowPreviewButtons[0]);

    const details = screen.getByRole('complementary');
    await user.selectOptions(within(details).getByLabelText('تغییر وضعیت'), 'closed');

    // Now 10 open tickets -> page 2 is empty -> clamped to page 1
    await waitFor(() => {
      expect(window.location.search).not.toContain('page=2');
    });
    expect(screen.getByText(/تعداد کل نتایج:/)).toHaveTextContent('۱۰');
    expect(
      screen.getAllByRole('button', { name: /نمای سریع تیکت/ })
    ).toHaveLength(10);
  });

  it('prompts for confirmation when navigating away from a dirty edit form, and restores focus on modal close', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Open and cleanly close Create modal -> focus returns to trigger button
    const createBtn = screen.getByRole('button', { name: 'ثبت تیکت جدید' });
    await user.click(createBtn);
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'انصراف' }));
    expect(createBtn).toHaveFocus();

    // Open ticket details, enter edit mode, modify title without saving
    await user.click(
      screen.getByRole('button', { name: /نمای سریع تیکت تغییر نشانی ارسال/ })
    );
    const details = screen.getByRole('complementary');
    await user.click(within(details).getByRole('button', { name: 'ویرایش تیکت' }));
    await user.type(within(details).getByLabelText(/عنوان تیکت/), ' تغییر');

    // Attempting to close details triggers unsaved-changes confirmation
    await user.click(within(details).getByRole('button', { name: 'بستن جزئیات تیکت' }));
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', {
        name: 'خروج بدون ذخیره',
      })
    );
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
  });

  it('restores previous list settings on browser popstate (Back/Forward)', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(screen.getByLabelText('وضعیت'), 'open');
    expect(window.location.search).toBe('?status=open');

    // Simulate browser Back to "/"
    act(() => {
      window.history.replaceState(null, '', '/');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    await waitFor(() => {
      expect(screen.getByLabelText('وضعیت')).toHaveValue('all');
    });
  });

  it('supports sorting from table header and prevents duplicate history event on same value', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Sort by date ascending via table column button
    await user.click(
      screen.getByRole('button', { name: 'مرتب‌سازی بر اساس تاریخ ثبت' })
    );
    expect(window.location.search).toContain('sort=oldest');
    expect(screen.getByLabelText('مرتب‌سازی')).toHaveValue('oldest');

    // Open ticket #10 (oldest, createdAt 2026-12-02, status open, 2 history items)
    await user.click(
      screen.getByRole('button', { name: /نمای سریع تیکت پرداخت ناموفق سفارش/ })
    );
    const details = screen.getByRole('complementary');
    expect(within(details).getAllByRole('listitem')).toHaveLength(2);

    // Selecting the exact same status/priority does not create a duplicate history event
    fireEvent.change(within(details).getByLabelText('تغییر وضعیت'), {
      target: { value: 'open' },
    });
    fireEvent.change(within(details).getByLabelText('تغییر اولویت'), {
      target: { value: 'high' },
    });
    expect(within(details).getAllByRole('listitem')).toHaveLength(2);

    // Changing to a new status shows previous and new values clearly
    await user.selectOptions(
      within(details).getByLabelText('تغییر وضعیت'),
      'closed'
    );
    expect(within(details).getAllByRole('listitem')).toHaveLength(3);
    expect(
      within(details).getByText('تغییر وضعیت از «باز» به «بسته»')
    ).toBeInTheDocument();
    expect(within(details).getAllByText('مقدار قبلی:').length).toBeGreaterThan(0);
    expect(within(details).getAllByText('مقدار جدید:').length).toBeGreaterThan(0);
  });

  it('lets a user submit a ticket on /submit and navigate into the management panel, and view dynamic /tickets/:id page', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Navigate to user submission page (/submit)
    await user.click(screen.getByRole('button', { name: 'ثبت تیکت کاربر' }));
    expect(window.location.pathname).toBe('/submit');

    await user.type(
      screen.getByLabelText(/عنوان تیکت/),
      'درخواست از صفحه کاربر'
    );
    await user.type(screen.getByLabelText(/نام درخواست‌دهنده/), 'حسین کاظمی');
    await user.type(
      screen.getByLabelText(/توضیحات/),
      'تیکت ثبت‌شده از صفحه اختصاصی کاربر'
    );
    await user.click(
      screen.getByRole('button', { name: 'ثبت تیکت و ورود به پنل' })
    );

    // Redirected into management panel (/) with the new ticket visible
    await waitFor(() => {
      expect(window.location.pathname).toBe('/');
    });
    const createdTicketLink = screen.getByRole('link', {
      name: /درخواست از صفحه کاربر/,
    });
    expect(createdTicketLink).toBeInTheDocument();

    // Clicking the ticket record navigates straight to dynamic route /tickets/25
    await user.click(createdTicketLink);
    expect(window.location.pathname).toBe('/tickets/25');
    expect(
      screen.getByRole('heading', { name: 'درخواست از صفحه کاربر' })
    ).toBeInTheDocument();
  });

  it('clicking anywhere on a ticket row navigates to /tickets/:id and returning preserves active filters', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(screen.getByLabelText('وضعیت'), 'open');
    expect(window.location.search).toBe('?status=open');

    // Click on requester cell of ticket #7 ("نرگس موسوی")
    await user.click(screen.getByText('نرگس موسوی'));
    expect(window.location.pathname).toBe('/tickets/7');
    expect(
      screen.getByRole('heading', { name: 'نمایش سفارش تکراری' })
    ).toBeInTheDocument();

    // Returning back to list restores previous ?status=open filter
    await user.click(
      screen.getByRole('button', { name: 'بازگشت به لیست تیکت‌ها' })
    );
    expect(window.location.pathname).toBe('/');
    expect(window.location.search).toBe('?status=open');
    expect(screen.getByLabelText('وضعیت')).toHaveValue('open');
  });

  it('renders a clear not-found state on invalid dynamic ticket id /tickets/9999', () => {
    resetBrowserState('/tickets/9999');
    render(<App />);

    expect(screen.getByText('تیکت مورد نظر پیدا نشد')).toBeInTheDocument();
  });

  it('scenario: select-all only selects current page (10 items) and clears on filter or sort change', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Page 1 has 10 tickets out of 24
    await user.click(screen.getByLabelText('انتخاب همه در این صفحه'));
    expect(screen.getByText(/۱۰ تیکت انتخاب شده/)).toBeInTheDocument();

    // Changing sort clears selection
    await user.selectOptions(screen.getByLabelText('مرتب‌سازی'), 'oldest');
    expect(screen.queryByText(/تیکت انتخاب شده/)).not.toBeInTheDocument();

    // Select all again, then change priority filter -> selection clears
    await user.click(screen.getByLabelText('انتخاب همه در این صفحه'));
    expect(screen.getByText(/۱۰ تیکت انتخاب شده/)).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('اولویت'), 'high');
    expect(screen.queryByText(/تیکت انتخاب شده/)).not.toBeInTheDocument();
  });

  it('scenario: editing a ticket title so it no longer matches active search keeps search active and informs user', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByLabelText('جست‌وجو بر اساس عنوان'), 'نشانی ارسال');
    expect(screen.getByText(/تعداد کل نتایج:/)).toHaveTextContent('۱');

    // Open side panel and edit title to no longer match "نشانی ارسال"
    await user.click(
      screen.getByRole('button', { name: /نمای سریع تیکت تغییر نشانی ارسال/ })
    );
    const details = screen.getByRole('complementary');
    await user.click(within(details).getByRole('button', { name: 'ویرایش تیکت' }));
    const titleInput = within(details).getByLabelText(/عنوان تیکت/);
    await user.clear(titleInput);
    await user.type(titleInput, 'عنوان کاملاً متفاوت');
    await user.click(within(details).getByRole('button', { name: 'ذخیره' }));

    // Search query was NOT cleared automatically, list shows 0 results, and notice warns user
    expect(screen.getByLabelText('جست‌وجو بر اساس عنوان')).toHaveValue('نشانی ارسال');
    expect(screen.getByRole('status')).toHaveTextContent(
      'با فیلترهای فعال همخوانی ندارد'
    );
    expect(screen.getByText('هیچ تیکتی پیدا نشد')).toBeInTheDocument();

    // Clear filters button restores all 24 tickets
    await user.click(
      within(screen.getByText('هیچ تیکتی پیدا نشد').closest('div')!).getByRole(
        'button',
        { name: 'پاک کردن جست‌وجو و فیلترها' }
      )
    );
    expect(screen.getByText(/تعداد کل نتایج:/)).toHaveTextContent('۲۴');
  });

  it('scenario: changing priority on dynamic /tickets/:id page records newest-first history and persists', async () => {
    const user = userEvent.setup();
    resetBrowserState('/tickets/7');
    render(<App />);

    // Ticket #7 starts with empty history and priority "low"
    expect(
      screen.getByText('هنوز رویدادی برای این تیکت ثبت نشده است.')
    ).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('تغییر اولویت'), 'high');
    expect(
      screen.getByText('تغییر اولویت از «کم» به «زیاد»')
    ).toBeInTheDocument();

    // Add a note afterwards -> note appears BEFORE the priority change (newest first)
    await user.type(
      screen.getByLabelText('متن یادداشت داخلی'),
      'اولویت به زیاد تغییر یافت'
    );
    await user.click(screen.getByRole('button', { name: 'ثبت یادداشت' }));

    const historyRegion = screen.getByRole('region', { name: 'تاریخچه تیکت' });
    const historyItems = within(historyRegion).getAllByRole('listitem');
    expect(historyItems[0]).toHaveTextContent(
      'یادداشت داخلی: اولویت به زیاد تغییر یافت'
    );
    expect(historyItems[1]).toHaveTextContent('تغییر اولویت از «کم» به «زیاد»');
  });

  it('scenario: /submit page leaves cleanly when untouched and prompts when dirty', async () => {
    const user = userEvent.setup();
    resetBrowserState('/submit');
    render(<App />);

    // Untouched form navigates back immediately without confirmation dialog
    await user.click(
      screen.getByRole('button', { name: 'انصراف و ورود به پنل' })
    );
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(window.location.pathname).toBe('/');

    // Go back to /submit, type in title, then try navigating away -> confirmation shown
    await user.click(screen.getByRole('button', { name: 'ثبت تیکت کاربر' }));
    await user.type(screen.getByLabelText(/عنوان تیکت/), 'تغییر ذخیره‌نشده');
    await user.click(
      screen.getByRole('button', { name: 'پنل مدیریت تیکت‌ها' })
    );

    const confirm = screen.getByRole('alertdialog');
    expect(confirm).toBeInTheDocument();
    await user.click(
      within(confirm).getByRole('button', { name: 'خروج بدون ذخیره' })
    );
    expect(window.location.pathname).toBe('/');
  });
});
