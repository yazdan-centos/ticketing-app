import type { FilterOperator } from './types';

export interface DataTableLabels {
  tableLabel: string;
  emptyState: string;
  loading: string;
  /** Announced while the current rows stay on screen during a refetch. */
  refreshing: string;
  resultCount: (count: string) => string;
  selectAll: string;
  selectRow: string;
  selectedCount: (count: string) => string;
  sortBy: (title: string) => string;
  filterColumn: (title: string) => string;
  operator: string;
  value: string;
  min: string;
  max: string;
  date: string;
  dateFrom: string;
  dateTo: string;
  selectDate: string;
  apply: string;
  removeFilter: string;
  close: string;
  operators: Record<FilterOperator, string>;
  datePicker: string;
  today: string;
  clear: string;
  clearAllFilters: string;
  prevMonth: string;
  nextMonth: string;
  prevYear: string;
  nextYear: string;
  chooseMonth: string;
  paginationLabel: string;
  rowsPerPage: string;
  page: (current: string, count: string) => string;
  jumpToPage: string;
  go: string;
  firstPage: string;
  prevPage: string;
  nextPage: string;
  lastPage: string;
  showingRange: (from: string, to: string, total: string) => string;
  invalidPage: string;

  bulkActionsLabel: string;
  deleteSelected: string;
  exportSelected: string;
  exportFormatLabels: Record<'xlsx' | 'pdf' | 'csv' | 'json', string>;
  clearSelection: string;
  working: string;
  confirmDeleteTitle: string;
  confirmDeleteMessage: (count: string) => string;
  confirmDeleteHidden: (count: string) => string;
  confirmDelete: string;
  cancel: string;
  deleteSuccess: (count: string) => string;
  deletePartial: (done: string, failed: string) => string;
  deleteFailed: string;
  deleteEmpty: string;
  exportSuccess: (count: string, format: string) => string;
  exportPartial: (done: string, skipped: string, format: string) => string;
  exportEmpty: string;
  exportFailed: (format: string) => string;
}

export const faLabels: DataTableLabels = {
  tableLabel: 'جدول داده‌ها',
  emptyState: 'هیچ داده‌ای یافت نشد.',
  loading: 'در حال بارگذاری…',
  refreshing: 'در حال به‌روزرسانی…',
  resultCount: (count) => `${count} ردیف یافت شد.`,
  selectAll: 'انتخاب همه ردیف‌های این صفحه',
  selectRow: 'انتخاب ردیف',
  selectedCount: (count) => `${count} ردیف انتخاب شده`,
  sortBy: (title) => `مرتب‌سازی بر اساس ${title}`,
  filterColumn: (title) => `فیلتر ستون «${title}»`,
  operator: 'شرط',
  value: 'مقدار',
  min: 'حداقل',
  max: 'حداکثر',
  date: 'تاریخ',
  dateFrom: 'از تاریخ',
  dateTo: 'تا تاریخ',
  selectDate: 'انتخاب تاریخ',
  apply: 'اعمال فیلتر',
  removeFilter: 'حذف فیلتر',
  close: 'بستن',
  operators: {
    contains: 'شامل',
    doesNotContain: 'شامل نباشد',
    startsWith: 'شروع با',
    endsWith: 'پایان با',
    equals: 'برابر با',
    isEmpty: 'خالی است',
    isNotEmpty: 'خالی نیست',
    notEquals: 'نابرابر با',
    greaterThan: 'بزرگ‌تر از',
    greaterThanOrEqual: 'بزرگ‌تر یا مساوی',
    lessThan: 'کوچک‌تر از',
    lessThanOrEqual: 'کوچک‌تر یا مساوی',
    between: 'بین',
    notBetween: 'خارج از بازه',
    before: 'قبل از',
    after: 'بعد از',
  },
  datePicker: 'تقویم شمسی',
  today: 'امروز',
  clear: 'پاک کردن',
  clearAllFilters: 'حذف همه فیلترها',
  prevMonth: 'ماه قبل',
  nextMonth: 'ماه بعد',
  prevYear: 'سال قبل',
  nextYear: 'سال بعد',
  chooseMonth: 'انتخاب ماه',
  paginationLabel: 'صفحه‌بندی',
  rowsPerPage: 'تعداد در صفحه',
  page: (current, count) => `صفحه ${current} از ${count}`,
  jumpToPage: 'رفتن به صفحه',
  go: 'برو',
  firstPage: 'صفحه اول',
  prevPage: 'صفحه قبل',
  nextPage: 'صفحه بعد',
  lastPage: 'صفحه آخر',
  showingRange: (from, to, total) => `نمایش ${from} تا ${to} از ${total}`,
  invalidPage: 'شماره صفحه معتبر نیست',

  bulkActionsLabel: 'عملیات گروهی',
  deleteSelected: 'حذف انتخاب‌شده‌ها',
  exportSelected: 'خروجی انتخاب‌شده‌ها',
  exportFormatLabels: { xlsx: 'اکسل (XLSX)', pdf: 'PDF', csv: 'CSV', json: 'JSON' },
  clearSelection: 'لغو انتخاب',
  working: 'در حال انجام…',
  confirmDeleteTitle: 'تأیید حذف',
  confirmDeleteMessage: (count) => `${count} ردیف انتخاب‌شده حذف خواهد شد. این عمل قابل بازگشت نیست.`,
  confirmDeleteHidden: (count) => `${count} مورد از آن‌ها با فیلتر یا صفحه فعلی نمایش داده نمی‌شوند.`,
  confirmDelete: 'حذف',
  cancel: 'انصراف',
  deleteSuccess: (count) => `${count} ردیف حذف شد.`,
  deletePartial: (done, failed) => `${done} ردیف حذف شد، اما حذف ${failed} ردیف ناموفق بود. آن‌ها همچنان انتخاب شده‌اند.`,
  deleteEmpty: 'ردیف معتبری برای حذف انتخاب نشده است.',
  deleteFailed: 'حذف انجام نشد. ردیف‌ها همچنان انتخاب شده‌اند؛ دوباره تلاش کنید.',
  exportSuccess: (count, format) => `خروجی ${format} از ${count} ردیف ساخته شد.`,
  exportPartial: (done, skipped, format) =>
    `خروجی ${format} از ${done} ردیف ساخته شد؛ ${skipped} ردیف در فهرست وجود نداشت.`,
  exportEmpty: 'ردیف معتبری برای خروجی گرفتن انتخاب نشده است.',
  exportFailed: (format) => `ساخت فایل ${format} ناموفق بود. انتخاب شما حفظ شد؛ دوباره تلاش کنید.`,
};

export function resolveLabels(labels?: Partial<DataTableLabels>): DataTableLabels {
  return labels ? { ...faLabels, ...labels } : faLabels;
}
