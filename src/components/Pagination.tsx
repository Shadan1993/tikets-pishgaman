import { Pagination as KashiPagination } from '@kashi-ui/react';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalCount: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}

export function Pagination({
  currentPage,
  totalPages,
  totalCount,
  pageSize,
  onPageChange,
}: PaginationProps) {
  if (totalCount === 0) return null;

  const start = (currentPage - 1) * pageSize + 1;
  const end = Math.min(currentPage * pageSize, totalCount);

  return (
    <div className="mt-4">
      <KashiPagination
        page={currentPage}
        total={totalPages}
        onChange={onPageChange}
        digits="fa"
        summary={`نمایش ${start.toLocaleString('fa-IR')} تا ${end.toLocaleString(
          'fa-IR'
        )} از ${totalCount.toLocaleString('fa-IR')} تیکت`}
        labels={{
          nav: 'صفحه‌بندی تیکت‌ها',
          prev: 'قبلی',
          next: 'بعدی',
          page: (n) => `صفحه ${n}`,
        }}
      />
    </div>
  );
}
