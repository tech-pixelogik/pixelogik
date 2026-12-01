"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import type { DragEvent } from "react";

type ZoneProps = Record<string, unknown> & {
  onDragEnter: (e: DragEvent) => void;
  onDragOver: (e: DragEvent) => void;
  onDragLeave: (e: DragEvent) => void;
  onDrop: (e: DragEvent) => void;
};

/** Drop zones shown while dragging a row in a paginated list: hold over one to flip the page. */
export default function PageFlipZones({
  isDragging,
  flipHover,
  getFlipZoneProps,
  page,
  totalPages,
}: {
  isDragging: boolean;
  flipHover: "prev" | "next" | null;
  getFlipZoneProps: (dir: "prev" | "next") => ZoneProps;
  page: number;
  totalPages: number;
}) {
  if (!isDragging || totalPages <= 1) return null;
  return (
    <div className="grid grid-cols-2 gap-3">
      {(["prev", "next"] as const).map((dir) => {
        const disabled = dir === "prev" ? page <= 1 : page >= totalPages;
        return (
          <div
            key={dir}
            {...(disabled ? {} : getFlipZoneProps(dir))}
            className={`flex items-center justify-center gap-2 py-3 rounded-xl border-2 border-dashed text-[12px] font-semibold transition-colors ${
              disabled
                ? "border-zinc-100 text-zinc-300"
                : flipHover === dir
                  ? "border-[#267298] bg-[#267298]/10 text-[#267298]"
                  : "border-zinc-300 text-zinc-500"
            }`}
          >
            {dir === "prev" && <ChevronLeft size={14} />}
            {dir === "prev" ? "Hold here for previous page" : "Hold here for next page"}
            {dir === "next" && <ChevronRight size={14} />}
          </div>
        );
      })}
    </div>
  );
}
