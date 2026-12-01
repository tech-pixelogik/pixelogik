"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { motion, useInView, PanInfo } from "framer-motion";
import { stripHtmlAndEntities } from "@/lib/text/richText";

interface ProjectClientLogosProps {
  items: { logo: string; name?: string }[];
}

interface SlotStyle {
  x: number;
  scale: number;
  opacity: number;
  zIndex: number;
  dim: number;
}

// 3-card horizontal stack layout (left to right animation):
// - Slot 0: Center active card (full scale 1.0, highest z-index 30, fully visible).
// - Slot -1: Exactly 1 card's part showing on the left side (scale 0.88, z-index 20).
// - Slot +1: Exactly 1 card's part showing on the right side (scale 0.88, z-index 20).
// - Slots ±2: Hidden off-screen transition targets (opacity 0) for smooth horizontal enter/exit.
const SLOTS: Record<number, SlotStyle> = {
  [-2]: { x: -125, scale: 0.72, opacity: 0,    zIndex: 10, dim: 0.20 },
  [-1]: { x:  -52, scale: 0.88, opacity: 1.00, zIndex: 20, dim: 0.06 },
  [0]:  { x:    0, scale: 1.00, opacity: 1.00, zIndex: 30, dim: 0.00 },
  [1]:  { x:   52, scale: 0.88, opacity: 1.00, zIndex: 20, dim: 0.06 },
  [2]:  { x:  125, scale: 0.72, opacity: 0,    zIndex: 10, dim: 0.20 },
};

function getSlot(offset: number): SlotStyle {
  if (offset in SLOTS) return SLOTS[offset];
  if (offset < -2) {
    return { x: -160, scale: 0.60, opacity: 0, zIndex: 10, dim: 0.25 };
  }
  return { x: 160, scale: 0.60, opacity: 0, zIndex: 10, dim: 0.25 };
}

const SPRING_TRANSITION = {
  type: "spring" as const,
  stiffness: 280,
  damping: 28,
  mass: 0.85,
};

export default function ProjectClientLogos({ items }: ProjectClientLogosProps) {
  const [virtualIndex, setVirtualIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { amount: 0.35 });

  // Keep valid logos, dropping duplicates (first occurrence wins)
  const validItems = useMemo(() => {
    return (items || []).filter(
      (it, i, arr) =>
        typeof it.logo === "string" &&
        it.logo.trim().length > 0 &&
        arr.findIndex((o) => o.logo === it.logo) === i
    );
  }, [items]);

  const n = validItems.length;

  // Reset to 0 when logo items change
  useEffect(() => {
    setVirtualIndex(0);
  }, [n]);

  const handleNext = useCallback(() => {
    setVirtualIndex((prev) => prev + 1);
  }, []);

  const handlePrev = useCallback(() => {
    setVirtualIndex((prev) => prev - 1);
  }, []);

  // Auto-advance loop when more than 1 item exists and section is in view
  useEffect(() => {
    if (n <= 1 || isPaused || !isInView) return;

    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      handleNext();
    }, 3400);

    return () => clearInterval(interval);
  }, [n, isPaused, isInView, handleNext]);

  // Drag handler: horizontal swipe (left-to-right swipe advances)
  const handleDragEnd = (_: unknown, info: PanInfo) => {
    if (n <= 1) return;
    if (info.offset.x > 35 || info.velocity.x > 320) {
      handleNext();
    } else if (info.offset.x < -35 || info.velocity.x < -320) {
      handlePrev();
    }
  };

  // Keyboard navigation for accessibility (Left/Right arrows)
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (n <= 1) return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      handlePrev();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      handleNext();
    }
  };

  if (n === 0) return null;

  // Active item index for pagination display
  const activeIndex = ((virtualIndex % n) + n) % n;

  // Render slots -2 to +2 (where ±2 are off-screen fade targets)
  // Visible result: 1 left card part, 1 center card proper, 1 right card part
  const visibleIndices: number[] = [];
  for (let offset = -2; offset <= 2; offset++) {
    visibleIndices.push(virtualIndex + offset);
  }

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className="relative self-start w-full max-w-[360px] sm:max-w-[390px] mx-auto select-none focus:outline-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      aria-label="Client projects horizontal card stack"
      style={{ perspective: 1200 }}
    >
      {/* 3-Card Horizontal Stack Container: shows 1 left peek, 1 center card, 1 right peek */}
      <div className="relative flex flex-col items-center justify-center pt-2 pb-1 overflow-visible">
        {/* Anchor Box */}
        <div className="relative w-[220px] xs:w-[235px] sm:w-[250px] h-[220px] xs:h-[235px] sm:h-[250px]">
          {visibleIndices.map((k) => {
            // Offset calculated so advancing moves cards left-to-right (increasing x)
            const offset = virtualIndex - k;
            const slot = getSlot(offset);
            const isCenter = offset === 0;

            // When there is only 1 item, outer slots display stylized ghost cards
            const isGhost = n === 1 && !isCenter;
            const item = isGhost
              ? null
              : validItems[((k % n) + n) % n];

            return (
              <motion.figure
                key={`h-card-${k}`}
                initial={false}
                animate={{
                  x: slot.x,
                  scale: slot.scale,
                  opacity: slot.opacity,
                }}
                transition={SPRING_TRANSITION}
                style={{
                  zIndex: slot.zIndex,
                  transformOrigin: "50% 50%",
                }}
                onClick={() => {
                  if (offset !== 0 && n > 1) {
                    setVirtualIndex(k);
                  }
                }}
                drag={isCenter && n > 1 ? "x" : false}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.2}
                onDragEnd={handleDragEnd}
                className={`absolute inset-0 flex flex-col rounded-2xl border border-[#dbe6ec] bg-white overflow-hidden transition-shadow duration-300 ${
                  isCenter
                    ? "cursor-grab active:cursor-grabbing shadow-[0_20px_45px_-12px_rgba(13,39,53,0.26),0_0_0_1px_rgba(13,39,53,0.06)]"
                    : "cursor-pointer hover:border-[#1E5A78]/30 shadow-[0_10px_25px_-10px_rgba(13,39,53,0.16)]"
                }`}
              >
                {/* Card Logo / Artwork Body */}
                <div className="flex flex-1 min-h-0 items-center justify-center pt-2 px-1 sm:px-3 pb-1">
                  {item ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={item.logo}
                      alt={item.name ? `${item.name} logo` : "Client Logo"}
                      className="max-w-full max-h-full w-auto h-auto object-contain object-center drop-shadow-sm select-none pointer-events-none"
                      loading="eager"
                      draggable={false}
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-xl border border-dashed border-[#ccd9e2] bg-[#f4f7f9] flex items-center justify-center">
                      <span className="text-[11px] font-semibold text-zinc-400">Pixelogik</span>
                    </div>
                  )}
                </div>

                {/* Bottom Client Name */}
                <div className="w-full px-4 pb-2.5 pt-1 flex items-center justify-center text-center z-10">
                  <span className="text-[11px] sm:text-[12px] font-medium leading-snug text-[#0d2735] line-clamp-2 px-1">
                    {stripHtmlAndEntities(item?.name) || (isGhost ? "Pixelogik" : "")}
                  </span>
                </div>

                {/* Depth Dimmer Overlay: subtle depth shading on outer cards */}
                <motion.div
                  aria-hidden="true"
                  initial={false}
                  animate={{ opacity: slot.dim }}
                  transition={{ duration: 0.3 }}
                  className="absolute inset-0 bg-[#0d2735] pointer-events-none rounded-2xl"
                />
              </motion.figure>
            );
          })}
        </div>
      </div>
    </div>
  );
}
