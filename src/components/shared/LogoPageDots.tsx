"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { getVisibleDotIndices } from "@/lib/pagination";

// Pill / dot pagination (same style as the team section) for paged logo grids.
export default function LogoPageDots({
  count,
  active,
  onSelect,
  className = "",
}: {
  count: number;
  active: number;
  onSelect: (index: number) => void;
  className?: string;
}) {
  if (count < 2) return null;

  const arrowClass =
    "w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center shrink-0 text-[#1D5172] hover:text-[#0d3248] transition-all duration-200 cursor-pointer active:scale-90 disabled:opacity-30 disabled:cursor-not-allowed disabled:pointer-events-none";

  return (
    <div
      className={`flex items-center justify-center gap-3 sm:gap-4 ${className}`}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={() => onSelect(Math.max(0, active - 1))}
        disabled={active <= 0}
        aria-label="Previous logo page"
        className={arrowClass}
      >
        <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
      </button>

      <div className="flex items-center justify-center gap-2 sm:gap-2.5">
        {getVisibleDotIndices(count, active).map((idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => onSelect(idx)}
            className={`transition-all duration-300 rounded-full cursor-pointer ${
              active === idx
                ? "w-8 sm:w-10 h-2 sm:h-2.5 bg-[#1D5172]"
                : "w-2 sm:w-2.5 h-2 sm:h-2.5 bg-[#D1DFE7] hover:bg-[#8CAEBE]"
            }`}
            aria-label={`Go to logo page ${idx + 1}`}
            aria-current={active === idx}
          />
        ))}
      </div>

      <button
        type="button"
        onClick={() => onSelect(Math.min(count - 1, active + 1))}
        disabled={active >= count - 1}
        aria-label="Next logo page"
        className={arrowClass}
      >
        <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
      </button>
    </div>
  );
}
