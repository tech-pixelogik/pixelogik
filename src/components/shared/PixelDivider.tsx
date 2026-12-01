"use client";

import { useEffect, useRef, useState } from "react";

// Reference coordinates exclude the screenshot's grey left border.
const cutouts = [
  [65, 33], [131, 32], [260, 33], [358, 33], [424, 33],
  [557, 34], [624, 33], [692, 51], [776, 29], [837, 21],
];
const pixels = [
  [65, 88, 33, 32], [194, 88, 33, 33], [260, 88, 33, 32],
  [358, 88, 33, 33], [424, 88, 33, 33], [558, 88, 33, 32],
  [624, 88, 33, 33], [693, 88, 33, 32], [775, 88, 33, 33],
  [162, 121, 33, 33], [458, 121, 33, 32], [526, 121, 33, 32],
  [657, 121, 33, 32], [743, 121, 33, 32],
];

export interface PixelDividerProps {
  /** Background color of the upper section (default: "black") */
  bgColor?: string;
  /** Fill/background color of the lower section (default: "white") */
  fillColor?: string;
  /** Custom height CSS value (e.g. "clamp(120px, 18vw, 220px)") */
  height?: string;
  /** Additional CSS classes */
  className?: string;
  /** Invert transition direction (flip top/bottom colors) */
  invert?: boolean;
  /** Number of pixel rows in the grid (default: 6) */
  rows?: number;
  /** Reveal/dissolve direction during scroll (default: true) */
  reverseScroll?: boolean;
}

export default function PixelDivider({ 
  bgColor = "black", 
  fillColor = "white",
  height,
  className = "",
  invert = false,
  rows = 6,
  reverseScroll = true
}: PixelDividerProps = {}) {
  const divider = useRef<HTMLDivElement>(null);
  const [columns, setColumns] = useState(18);
  const [animated, setAnimated] = useState(false);

  useEffect(() => {
    const configure = () => {
      setColumns(Math.max(10, Math.round(window.innerWidth / 80)));
      // This requested reveal only changes cells at user-controlled scroll
      // positions; it has no spatial movement, easing, or automatic playback.
      setAnimated(true);
    };
    configure();
    window.addEventListener("resize", configure);
    return () => {
      window.removeEventListener("resize", configure);
    };
  }, []);

  useEffect(() => {
    const element = divider.current;
    if (!element || !animated) return;

    const cells = Array.from(element.querySelectorAll<HTMLElement>("[data-mosaic-cell]"));
    // Stable scatter avoids changing the pattern on remount or resize.
    const thresholds = cells.map((_, index) => {
      const row = Math.floor(index / columns);
      const noise = Math.sin((index + 1) * 127.1 + row * 311.7) * 43758.5453;
      const effectiveRow = invert ? row : (rows - 1 - row);
      return Math.min(.98, (effectiveRow / rows) * .68 + (noise - Math.floor(noise)) * .44);
    });
    let frame = 0;
    let previousProgress = -1;
    const paint = () => {
      const bounds = element.getBoundingClientRect();
      const viewport = window.innerHeight;
      // Starts as it enters the lower viewport and smoothly animates across a much longer scroll span
      const startY = viewport * 0.95;
      const endY = viewport * 0.15;
      const totalSpan = startY - endY + bounds.height;
      const rawProgress = Math.max(0, Math.min(1, (startY - bounds.top) / totalSpan));
      const progress = reverseScroll ? (1 - rawProgress) : rawProgress;
      if (Math.abs(progress - previousProgress) >= .008 || progress === 0 || progress === 1) {
        if (progress !== previousProgress) {
          cells.forEach((cell, index) => {
            const baseOpacity = progress > thresholds[index] ? "1" : "0";
            const opacity = invert ? (baseOpacity === "1" ? "0" : "1") : baseOpacity;
            if (cell.style.opacity !== opacity) cell.style.opacity = opacity;
          });
          previousProgress = progress;
        }
      }
      frame = window.requestAnimationFrame(paint);
    };
    paint();
    return () => window.cancelAnimationFrame(frame);
  }, [animated, columns, reverseScroll, invert, rows]);

  const bgGradient = invert
    ? `linear-gradient(to bottom, ${fillColor} 0%, ${fillColor} 50%, ${bgColor} 50%, ${bgColor} 100%)`
    : `linear-gradient(to bottom, ${bgColor} 0%, ${bgColor} 50%, ${fillColor} 50%, ${fillColor} 100%)`;

  const initialCellOpacity = reverseScroll 
    ? (invert ? 0 : 1) 
    : (invert ? 1 : 0);

  const topColor = invert ? fillColor : bgColor;
  const bottomColor = invert ? bgColor : fillColor;

  return (
    <div 
      ref={divider} 
      aria-hidden="true" 
      data-pixel-divider 
      className={`w-full relative overflow-hidden ${height ? "" : "h-[55px] md:h-[clamp(150px,26vh,280px)]"} ${className}`.trim()}
      style={{ 
        height: height || undefined, 
        background: bgGradient, 
        marginTop: "-1px",
        marginBottom: "-1px"
      }}
    >
      <div 
        style={{ 
          position: "absolute", 
          top: "-3px", 
          bottom: "-3px", 
          left: "-3px", 
          right: "-3px", 
          display: animated ? "grid" : "none", 
          gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, 
          gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`, 
          gap: 0 
        }}
      >
        {Array.from({ length: columns * rows }, (_, index) => (
          <span 
            key={index} 
            data-mosaic-cell 
            style={{ 
              background: fillColor, 
              outline: `1px solid ${fillColor}`,
              boxShadow: `0 0 0 1px ${fillColor}`,
              opacity: initialCellOpacity 
            }} 
          />
        ))}
      </div>
      <svg 
        viewBox="0 0 858 172" 
        preserveAspectRatio="none" 
        width="858" 
        height="172" 
        focusable="false" 
        style={{ 
          display: animated ? "none" : "block", 
          width: "100%", 
          height: "100%", 
          background: bottomColor,
          transform: invert ? "scaleY(-1)" : "none"
        }}
      >
        <rect width="858" height="88" fill={topColor} />
        {cutouts.map(([x, width]) => (
          <rect data-pixel key={`cut-${x}`} x={x} y="55" width={width} height="34" fill={bottomColor} />
        ))}
        {pixels.map(([x, y, width, height]) => (
          <rect data-pixel key={`pixel-${x}-${y}`} x={x} y={y} width={width} height={height} fill={topColor} />
        ))}
      </svg>
    </div>
  );
}
