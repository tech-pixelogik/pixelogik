"use client";

import React, { useEffect, useRef, useCallback } from "react";



interface LetterDefinition {
  name: string;
  cols: number;
  rows: number;
  pattern: string[];
}

// Letter pixel matrices (7 rows tall) matching exact square pixel font
const LETTERS_DEF: LetterDefinition[] = [
  {
    name: "P",
    cols: 5,
    rows: 7,
    pattern: [
      ".###.",
      "#...#",
      "#...#",
      "####.",
      "#....",
      "#....",
      "#...."
    ]
  },
  {
    name: "I",
    cols: 3,
    rows: 7,
    pattern: [
      "###",
      ".#.",
      ".#.",
      ".#.",
      ".#.",
      ".#.",
      "###"
    ]
  },
  {
    name: "X",
    cols: 5,
    rows: 7,
    pattern: [
      "#...#",
      "#...#",
      ".#.#.",
      "..#..",
      ".#.#.",
      "#...#",
      "#...#"
    ]
  },
  {
    name: "E",
    cols: 5,
    rows: 7,
    pattern: [
      ".###.",
      "#...#",
      "#....",
      "###..",
      "#....",
      "#...#",
      ".###."
    ]
  },
  {
    name: "L",
    cols: 5,
    rows: 7,
    pattern: [
      "#....",
      "#....",
      "#....",
      "#....",
      "#....",
      "#...#",
      ".###."
    ]
  },
  {
    name: "O",
    cols: 5,
    rows: 7,
    pattern: [
      ".###.",
      "#...#",
      "#...#",
      "#...#",
      "#...#",
      "#...#",
      ".###."
    ]
  },
  {
    name: "G",
    cols: 5,
    rows: 7,
    pattern: [
      ".###.",
      "#...#",
      "#...#",
      "#....",
      "#.#.#",
      "#...#",
      ".###."
    ]
  },
  {
    name: "I",
    cols: 3,
    rows: 7,
    pattern: [
      "###",
      ".#.",
      ".#.",
      ".#.",
      ".#.",
      ".#.",
      "###"
    ]
  },
  {
    name: "K",
    cols: 5,
    rows: 7,
    pattern: [
      "#...#",
      "#..#.",
      "#.#..",
      "##...",
      "#.#..",
      "#..#.",
      "#...#"
    ]
  }
];

const BLOCK_SIZE = 13.5;
const LETTER_HEIGHT = 7 * BLOCK_SIZE; // 94.5px
const X_STARTS_REF = [43, 158, 246, 357, 472, 587, 702, 817, 906];
const TOTAL_WORDMARK_WIDTH = 906 + 5 * BLOCK_SIZE - 43; // 930.5px
const X_OFFSET = -43; // Flush with left edge at x=0
const Y_OFFSET = 0; // Flush with top edge at y=0

interface LetterLayout {
  name: string;
  index: number;
  cols: number;
  width: number;
  height: number;
  x: number;
  y: number;
  pixels: { r: number; c: number; x: number; y: number }[];
}

// Pre-calculate positions and pixel coordinates for all letters
const LETTERS_LAYOUT: LetterLayout[] = LETTERS_DEF.map((def, i) => {
  const x = X_STARTS_REF[i] + X_OFFSET;
  const y = Y_OFFSET;
  const width = def.cols * BLOCK_SIZE;
  const height = LETTER_HEIGHT;
  const pixels: { r: number; c: number; x: number; y: number }[] = [];

  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < def.cols; c++) {
      if (def.pattern[r][c] === "#") {
        pixels.push({
          r,
          c,
          x: c * BLOCK_SIZE,
          y: r * BLOCK_SIZE
        });
      }
    }
  }

  return {
    name: def.name,
    index: i,
    cols: def.cols,
    width,
    height,
    x,
    y,
    pixels
  };
});

// Build once, then keep the finished wordmark visible until an interaction.
const BUILD_MS = 2000;
const INITIAL_REVEAL_SCALE = 1.2;
const SOLID = "#1E5A78";
const BLUE = "#267298";
const LIGHT_BLUE = "#B9DFF2";
const PIXELS = LETTERS_LAYOUT.flatMap((letter) =>
  letter.pixels.map((pixel) => {
    const seed = (letter.index * 17 + pixel.r * 7 + pixel.c * 13) % 11;
    return {
      letter: letter.index,
      x: letter.x + pixel.x,
      y: pixel.y,
      // Top-to-bottom within each letter; the next letter starts before it finishes.
      start: 35 + letter.index * 150 + pixel.r * 31 + seed * 4,
      colour: seed % 3 === 0 ? LIGHT_BLUE : BLUE,
    };
  })
);

export default function AnimatedFooterLogo() {
  const containerRef = useRef<HTMLButtonElement>(null);
  const pixelRefs = useRef<(SVGRectElement | null)[]>([]);
  const restartRef = useRef<(() => void) | null>(null);
  const hoverRef = useRef<((letter: number) => void) | null>(null);
  const lastHoveredRef = useRef(-1);

  const replay = useCallback(() => restartRef.current?.(), []);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const phases = PIXELS.map(() => -1);
    let frame = 0;
    let started = 0;
    let visible = false;
    let hasStarted = false;
    let revealScale = INITIAL_REVEAL_SCALE;
    let complete = false;
    const hoveredAt = new Map<number, number>();

    const paint = (time: number, still = false) => {
      PIXELS.forEach((pixel, index) => {
        const rect = pixelRefs.current[index];
        if (!rect) return;
        const hoverStart = hoveredAt.get(pixel.letter);
        const age = complete
          ? hoverStart === undefined ? Infinity : time - hoverStart - (pixel.start - 35 - pixel.letter * 150)
          : (time - started) / revealScale - pixel.start;
        const phase = still ? 3 : age < 0 ? 0 : age < 115 ? 1 : age < 270 ? 2 : 3;
        if (phases[index] === phase) return;
        phases[index] = phase;
        rect.setAttribute("opacity", phase === 0 ? "0" : "1");
        rect.setAttribute("fill", phase === 1 ? "none" : phase === 2 ? pixel.colour : SOLID);
        rect.setAttribute("stroke", phase === 1 ? "#9DA3A5" : "none");
        // Keep outlines inside their grid cells, then join solid tiles without seams.
        rect.setAttribute("x", String(pixel.x + (phase === 1 ? 0.8 : 0)));
        rect.setAttribute("y", String(pixel.y + (phase === 1 ? 0.8 : 0)));
        rect.setAttribute("width", String(BLOCK_SIZE - (phase === 1 ? 1.6 : 0)));
        rect.setAttribute("height", String(BLOCK_SIZE - (phase === 1 ? 1.6 : 0)));
      });
    };

    const tick = (now: number) => {
      frame = 0;
      if (!complete && now - started >= BUILD_MS * revealScale) complete = true;
      hoveredAt.forEach((time, letter) => {
        if (now - time >= 550) hoveredAt.delete(letter);
      });
      paint(now);
      if (!complete || hoveredAt.size > 0) frame = requestAnimationFrame(tick);
    };

    const finish = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      complete = true;
      hoveredAt.clear();
      paint(0, true);
    };

    const replayOnce = () => {
      if (motion.matches) { finish(); return; }
      if (!visible || document.hidden) return;
      cancelAnimationFrame(frame);
      hoveredAt.clear();
      lastHoveredRef.current = -1;
      revealScale = hasStarted ? 1 : INITIAL_REVEAL_SCALE;
      hasStarted = true;
      complete = false;
      started = performance.now();
      paint(started);
      frame = requestAnimationFrame(tick);
    };

    const sync = () => {
      if (motion.matches || !visible || document.hidden) {
        if (hasStarted || motion.matches) finish();
      } else if (!hasStarted) replayOnce();
    };

    restartRef.current = replayOnce;
    hoverRef.current = (letter) => {
      if (!complete || motion.matches || !visible || document.hidden) return;
      hoveredAt.set(letter, performance.now());
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }, { threshold: 0.05 });
    observer.observe(element);
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      restartRef.current = null;
      hoverRef.current = null;
    };
  }, []);

  return (
    <button
      ref={containerRef}
      type="button"
      aria-label="Replay the Pixelogik wordmark animation"
      className="block w-full border-0 p-0 mt-6 sm:mt-8 md:mt-12 select-none bg-transparent cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#267298]"
      onClick={replay}
      onPointerMove={(event) => {
        if (event.pointerType === "touch") return;
        const bounds = event.currentTarget.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width * TOTAL_WORDMARK_WIDTH;
        const letter = LETTERS_LAYOUT.findIndex((item) => x >= item.x && x <= item.x + item.width);
        if (letter !== lastHoveredRef.current) {
          lastHoveredRef.current = letter;
          if (letter >= 0) hoverRef.current?.(letter);
        }
      }}
      onPointerLeave={() => { lastHoveredRef.current = -1; }}
    >
      <svg
        viewBox={`0 0 ${TOTAL_WORDMARK_WIDTH} ${LETTER_HEIGHT}`}
        className="w-full h-auto block"
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
      >
        {PIXELS.map((pixel, index) => (
          <rect
            key={index}
            ref={(node) => { pixelRefs.current[index] = node; }}
            x={pixel.x}
            y={pixel.y}
            width={BLOCK_SIZE}
            height={BLOCK_SIZE}
            fill={SOLID}
            strokeWidth="1.2"
            shapeRendering="crispEdges"
            opacity="0"
          />
        ))}
      </svg>
    </button>
  );
}
