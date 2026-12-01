export type PaginationItem = number | "...";

/**
 * Sliding-window page list: always shows the previous, current and next page,
 * plus the last page (or the first page when you are at the end), with at most
 * ONE "..." so the control stays compact and never jumps in width.
 *
 *   4 pages, on 2   -> 1, 2, 3, ..., 4
 *   10 pages, on 1  -> 1, 2, 3, ..., 10
 *   10 pages, on 5  -> 4, 5, 6, ..., 10
 *   10 pages, on 8  -> 7, 8, 9, 10
 *   10 pages, on 10 -> 1, ..., 8, 9, 10
 */
export function getPaginationRange(currentPage: number, totalPages: number): PaginationItem[] {
  if (totalPages <= 4) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const start = Math.max(1, Math.min(currentPage - 1, totalPages - 2));
  const end = start + 2;
  const items: PaginationItem[] = [];

  if (end === totalPages && start > 1) {
    items.push(1, "...");
  }

  for (let p = start; p <= end; p++) items.push(p);

  if (end < totalPages) {
    if (totalPages - end > 1) items.push("...");
    items.push(totalPages);
  }

  return items;
}

export const MAX_PAGINATION_DOTS = 9;

/**
 * Sliding window of 0-based indices for dot pagination, showing at most
 * `maxDots` (default 9) dots centered around `activeIndex`.
 */
export function getVisibleDotIndices(
  total: number,
  activeIndex: number,
  maxDots: number = MAX_PAGINATION_DOTS
): number[] {
  if (total <= 0) return [];
  if (total <= maxDots) {
    return Array.from({ length: total }, (_, i) => i);
  }
  const clampedActive = Math.max(0, Math.min(total - 1, activeIndex));
  const half = Math.floor(maxDots / 2);
  const start = Math.max(0, Math.min(clampedActive - half, total - maxDots));
  return Array.from({ length: maxDots }, (_, i) => start + i);
}
