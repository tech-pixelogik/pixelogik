"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

interface ScrollHintListProps {
  children: ReactNode;
  isDark?: boolean;
  /** Classes for the outer positioned box (position, background, border, radius, shadow). */
  className?: string;
}

// Dropdown list that makes overflow obvious: a visible thin scrollbar, plus a bottom
// fade with a bouncing arrow that disappears once the user reaches the end.
export default function ScrollHintList({ children, isDark = true, className = "" }: ScrollHintListProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollDown, setCanScrollDown] = useState(false);

  const update = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollDown(el.scrollHeight - el.scrollTop - el.clientHeight > 4);
  }, []);

  useEffect(() => {
    update();
    const el = scrollRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [update, children]);

  const scrollbarClass = isDark
    ? "[scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.35)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-white/35 [&::-webkit-scrollbar-track]:bg-transparent"
    : "[scrollbar-width:thin] [scrollbar-color:rgba(30,90,120,0.55)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#1E5A78]/55 [&::-webkit-scrollbar-track]:bg-transparent";

  return (
    <div className={`overflow-hidden ${className}`}>
      <div
        ref={scrollRef}
        onScroll={update}
        className={`py-2 max-h-60 overflow-y-auto overscroll-contain ${scrollbarClass}`}
      >
        {children}
      </div>

      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 bottom-0 h-12 flex items-end justify-center pb-1 transition-opacity duration-200 ${
          canScrollDown ? "opacity-100" : "opacity-0"
        } ${
          isDark
            ? "bg-gradient-to-t from-[#252525] via-[#252525]/85 to-transparent text-white/80"
            : "bg-gradient-to-t from-white via-white/85 to-transparent text-[#1E5A78]"
        }`}
      >
        <ChevronDown className="w-4 h-4 animate-bounce" strokeWidth={2.5} />
      </div>
    </div>
  );
}
