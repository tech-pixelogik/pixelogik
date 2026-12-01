"use client";

import React, { useEffect, useRef } from "react";

// Build items for aperture f-stops with intermediate tick lines
interface DialItem {
  type: "number" | "tick";
  value?: string;
  index: number;
}

const TICKS_BETWEEN = 3;
const STEP_WIDTH = 36; // px per item (number or tick line)

const F_STOPS = ["1.4", "2.0", "2.8", "4.0", "5.6", "8.0", "11", "16", "22", "32"];

const createDialItems = () => {
  const items: { type: "number" | "tick"; value?: string }[] = [];
  for (const stop of F_STOPS) {
    items.push({ type: "number", value: `f/${stop}` });
    for (let t = 1; t <= TICKS_BETWEEN; t++) {
      // Alternate heights: short, long, short — like a camera ruler
      items.push({ type: "tick", value: t === 2 ? "long" : "short" });
    }
  }
  return items;
};

const BASE_ITEMS = createDialItems();
const PATTERN_LENGTH = BASE_ITEMS.length; // 10 stops * 4 = 40 items
const PATTERN_WIDTH = PATTERN_LENGTH * STEP_WIDTH; // 40 * 28 = 1120px
const VISIBLE_RADIUS = 120; // radius of influence for optical zoom effect
const TOTAL_REPEATS = 5;

// Generate repeated items array for seamless looping
const allItems: DialItem[] = [];
for (let r = 0; r < TOTAL_REPEATS; r++) {
  BASE_ITEMS.forEach((item, idx) => {
    allItems.push({ ...item, index: r * PATTERN_LENGTH + idx });
  });
}

const containerWidth = 260;
const centerX = containerWidth / 2;
const totalTrackWidth = TOTAL_REPEATS * PATTERN_WIDTH;

export default function IPhoneZoomDial({
  className = "",
  speed = 0.4,
  parallaxFactor = 0.35,
}: {
  className?: string;
  speed?: number;
  parallaxFactor?: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const itemsTrackRef = useRef<HTMLDivElement>(null);

  const scrollOffsetRef = useRef(0);
  const targetScrollOffsetRef = useRef(0);
  const autoOffsetRef = useRef(0);
  
  const isDraggingRef = useRef(false);
  const isVisibleRef = useRef(true);
  const startXRef = useRef(0);
  const startDragOffsetRef = useRef(0);
  const animFrameRef = useRef<number | null>(null);

  // Parallax Scroll Listener (passive)
  useEffect(() => {
    const handleScroll = () => {
      targetScrollOffsetRef.current = window.scrollY * parallaxFactor;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();

    return () => window.removeEventListener("scroll", handleScroll);
  }, [parallaxFactor]);

  // Pause when offscreen using IntersectionObserver
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(([entry]) => {
      isVisibleRef.current = entry.isIntersecting;
    });

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Animation Loop with direct DOM updates (Zero React re-renders, 60fps GPU accelerated)
  useEffect(() => {
    let lastTime = performance.now();

    const loop = (time: number) => {
      animFrameRef.current = requestAnimationFrame(loop);

      if (!isVisibleRef.current) return;

      const dt = Math.min((time - lastTime) / 1000, 0.1);
      lastTime = time;

      // Smooth lerp for scroll parallax
      scrollOffsetRef.current += (targetScrollOffsetRef.current - scrollOffsetRef.current) * 0.12;

      // Auto glide increment
      if (!isDraggingRef.current) {
        autoOffsetRef.current += speed * dt * 60;
      }

      // Total combined offset with seamless loop
      let combined = (autoOffsetRef.current + scrollOffsetRef.current) % PATTERN_WIDTH;
      if (combined < 0) combined += PATTERN_WIDTH;

      const track = itemsTrackRef.current;
      if (!track) return;
      const children = track.children;

      for (let i = 0; i < allItems.length; i++) {
        const itemEl = children[i] as HTMLElement;
        if (!itemEl) continue;

        const rawX = allItems[i].index * STEP_WIDTH - combined;
        const x = ((rawX % totalTrackWidth) + totalTrackWidth) % totalTrackWidth;

        const dist = Math.abs(x - centerX);
        const inRange = dist < VISIBLE_RADIUS;
        const factor = inRange
          ? Math.cos((dist / VISIBLE_RADIUS) * (Math.PI / 2))
          : 0;

        const isNumber = allItems[i].type === "number";
        const scale = isNumber
          ? 0.75 + 0.5 * factor
          : 0.7 + 0.45 * factor;
        const opacity = isNumber
          ? 0.25 + 0.75 * factor
          : 0.2 + 0.7 * factor;

        itemEl.style.transform = `translate3d(${x - centerX}px, 0, 0) translate(-50%, -50%) scale(${scale})`;
        itemEl.style.opacity = `${opacity}`;
      }
    };

    animFrameRef.current = requestAnimationFrame(loop);

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [speed]);

  // Touch & Pointer Drag support
  const handlePointerDown = (e: React.PointerEvent) => {
    isDraggingRef.current = true;
    startXRef.current = e.clientX;
    startDragOffsetRef.current = autoOffsetRef.current;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - startXRef.current;
    autoOffsetRef.current = startDragOffsetRef.current - dx;
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    isDraggingRef.current = false;
    (e.target as HTMLElement).releasePointerCapture?.(e.pointerId);
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`flex flex-col items-center select-none cursor-grab active:cursor-grabbing ${className}`}
      style={{ width: `${containerWidth}px` }}
    >
      {/* Dial Track */}
      <div
        className="relative w-full h-[46px] overflow-hidden flex items-center"
        style={{
          maskImage:
            "linear-gradient(to right, transparent 0%, black 20%, black 80%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to right, transparent 0%, black 20%, black 80%, transparent 100%)",
        }}
      >
        <div ref={itemsTrackRef} className="absolute inset-0 flex items-center left-1/2">
          {allItems.map((item) => {
            const isNumber = item.type === "number";

            return (
              <div
                key={item.index}
                className="absolute top-1/2 flex items-center justify-center will-change-transform pointer-events-none"
                style={{
                  transform: "translate3d(0, 0, 0) translate(-50%, -50%) scale(0.75)",
                  opacity: 0.25,
                }}
              >
                {isNumber ? (
                  <span className="font-dm-sans tracking-tight text-[13px] sm:text-[14px] leading-none font-normal whitespace-nowrap text-[#111111]">
                    {item.value}
                  </span>
                ) : (
                  <div
                    className="w-px bg-[#111111] rounded-full will-change-transform"
                    style={{
                      height: item.value === "long" ? "14px" : "7px",
                      opacity: 0.7,
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Center Indicator Needle */}
      <div className="flex justify-center mt-0.5 pointer-events-none">
        <svg
          width="3"
          height="14"
          viewBox="0 0 3 14"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M1.33398 0V13.3332"
            stroke="#111111"
            strokeOpacity="0.85"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  );
}
