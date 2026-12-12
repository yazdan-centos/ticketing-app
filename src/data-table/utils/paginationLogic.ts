export function getPageCount(totalCount: number, pageSize: number): number {
  return Math.max(1, Math.ceil(Math.max(0, totalCount) / Math.max(1, pageSize)));
}

/** Clamps a zero-based page index into `[0, pageCount - 1]`. */
export function clampPage(page: number, pageCount: number): number {
  const safe = Number.isFinite(page) ? Math.trunc(page) : 0;
  return Math.min(Math.max(0, safe), Math.max(0, pageCount - 1));
}

export function paginateRows<T>(rows: ReadonlyArray<T>, page: number, pageSize: number): T[] {
  const start = Math.max(0, page) * Math.max(1, pageSize);
  return rows.slice(start, start + Math.max(1, pageSize));
}
