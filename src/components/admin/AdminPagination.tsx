"use client";

import type { HTMLAttributes } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface AdminPaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  /** Extra props for the Previous button (e.g. drag-reorder flip zones). */
  prevProps?: HTMLAttributes<HTMLButtonElement>;
  /** Extra props for the Next button (e.g. drag-reorder flip zones). */
  nextProps?: HTMLAttributes<HTMLButtonElement>;
  prevClassName?: string;
  nextClassName?: string;
  /** Wrapper classes. Defaults to a footer bar suited to table cards. */
  className?: string;
  /** Hide the "Page X of Y" label. */
  hideLabel?: boolean;
}

const BTN =
  "inline-flex items-center gap-1.5 h-10 px-4 rounded-lg border border-zinc-300 bg-white text-[14px] sm:text-[13px] font-medium text-zinc-900 hover:bg-zinc-50 transition-all cursor-pointer select-none disabled:border-zinc-200 disabled:text-zinc-300 disabled:bg-white disabled:hover:bg-white disabled:cursor-not-allowed";

/**
 * Shared Previous / Next pagination used across every admin page.
 * Renders nothing when there is only one page.
 */
export default function AdminPagination({
  currentPage,
  totalPages,
  onPageChange,
  prevProps,
  nextProps,
  prevClassName = "",
  nextClassName = "",
  className = "flex items-center justify-between gap-3 px-4 py-3 bg-zinc-50/50 border-t border-zinc-100",
  hideLabel = false,
}: AdminPaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="Pagination" className={className}>
      {hideLabel ? (
        <span />
      ) : (
        <span className="text-[12px] sm:text-[11px] text-zinc-600">
          Page <span className="font-semibold text-zinc-900">{currentPage}</span> of{" "}
          <span className="font-semibold text-zinc-900">{totalPages}</span>
        </span>
      )}
      <div className="flex items-center gap-3">
        <button
          type="button"
          {...prevProps}
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage <= 1}
          aria-label="Previous page"
          className={`${BTN} ${prevClassName}`}
        >
          <ChevronLeft size={16} />
          <span>Previous</span>
        </button>
        <button
          type="button"
          {...nextProps}
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage >= totalPages}
          aria-label="Next page"
          className={`${BTN} ${nextClassName}`}
        >
          <span>Next</span>
          <ChevronRight size={16} />
        </button>
      </div>
    </nav>
  );
}
