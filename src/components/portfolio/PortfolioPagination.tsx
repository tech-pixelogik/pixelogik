"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { getVisibleDotIndices } from "@/lib/pagination";

interface PortfolioPaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  isDark?: boolean;
  className?: string;
}


export default function PortfolioPagination({
  currentPage,
  totalPages,
  onPageChange,
  isDark = true,
  className = "",
}: PortfolioPaginationProps) {
  if (totalPages <= 1) return null;

  const arrowClass = `w-10 h-10 sm:w-11 sm:h-11 rounded-md flex items-center justify-center shrink-0 transition-all duration-200 cursor-pointer active:scale-90 disabled:opacity-30 disabled:cursor-not-allowed disabled:pointer-events-none ${
    isDark
      ? "text-white/80 hover:text-white"
      : "text-[#1D5172] hover:text-[#0d3248]"
  }`;

  return (
    <nav
      aria-label="Pagination"
      className={`flex items-center justify-center gap-3 sm:gap-4 pt-10 sm:pt-12 pb-2 select-none ${className}`}
    >
      <button
        type="button"
        onClick={() => onPageChange(Math.max(1, currentPage - 1))}
        disabled={currentPage <= 1}
        aria-label="Previous page"
        className={arrowClass}
      >
        <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
      </button>

      {/* Page dots (active page is a longer pill, max 9 visible) */}
      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 max-w-[60vw]">
        {getVisibleDotIndices(totalPages, currentPage - 1).map((idx) => {
          const pageNum = idx + 1;
          const isActive = pageNum === currentPage;
          return (
            <button
              key={`page-${pageNum}`}
              type="button"
              onClick={() => onPageChange(pageNum)}
              aria-current={isActive ? "page" : undefined}
              aria-label={`Page ${pageNum}`}
              className={`rounded-full h-2 sm:h-2.5 transition-all duration-300 cursor-pointer ${
                isActive
                  ? `w-8 sm:w-10 ${isDark ? "bg-white" : "bg-[#1D5172]"}`
                  : `w-2 sm:w-2.5 ${
                      isDark
                        ? "bg-white/35 hover:bg-white/60"
                        : "bg-[#D1DFE7] hover:bg-[#8CAEBE]"
                    }`
              }`}
            />
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
        disabled={currentPage >= totalPages}
        aria-label="Next page"
        className={arrowClass}
      >
        <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
      </button>
    </nav>
  );
}
