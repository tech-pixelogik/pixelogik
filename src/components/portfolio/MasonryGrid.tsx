"use client";

import { useLayoutEffect, useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";

// useLayoutEffect warns during SSR; fall back to useEffect on the server
const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

// A card is never more than MAX_ASPECT times taller than it is wide, or wider than it is tall:
// height <= width x 1.7 and width <= height x 1.7. Every random size is picked inside that range.
const MAX_ASPECT = 1.7;
// Rows with fewer stacks than columns stretch over the full width too (no empty space at the end of a
// row), so their cards may be wider relative to their height: width <= height x this value
const SHORT_ROW_ASPECT = 2.6;
const SINGLE_CARD_ASPECT = 3.2;
const MIN_CARD_HEIGHT = 200;
const MIN_CARD_WIDTH = 200;
const CARD_GAP = 20;

// Single-column (mobile) cards: height = width x ratio, from width / 1.7 up to a square
const MIN_RATIO = 1 / MAX_ASPECT;
const MAX_RATIO = 1.0;

// Multi-column layout is built from full-width rows ("bands"). Each band holds one stack per
// column with 1-2 cards. Stack widths are picked first (random, never below MIN_CARD_WIDTH),
// then the band height and each card's height are picked randomly within the range those
// widths allow, so every card respects MAX_ASPECT in both directions.
// Widest stack can be up to this many times the narrowest one in the same band
const WIDTH_SPREAD = 3.5;

// Maximum card size, relative to the normal column width (grid width ÷ columns), so the
// limits scale with screen size and zoom: width ≤ 1.5 columns, height ≤ 1.4 columns
const MAX_WIDTH_PER_COLUMN = 1.5;
const MAX_HEIGHT_PER_COLUMN = 1.4;
// Rows two or more stacks short of the column count (only lists shorter than one row) don't
// stretch to the full width; each stack gets a random width around one column width instead
const SHORT_ROW_WIDTH_RANGE = [0.75, 1.25];

// Desktop shows 3 columns at 100% browser zoom on any screen (laptop, monitor, TV).
// Each zoom-out step adds a column: 90% → 4, 80% → 5, 70%/67% → 6, 50% → 7, 33% → 8.
// Values are the minimum zoom-out factor (1 / zoom level) needed for 4, 5, 6, 7, 8 columns.
const ZOOM_OUT_STEPS = [1.05, 1.2, 1.38, 1.8, 2.5];

// Deterministic pseudo-random value in [0, 1) from a seed (FNV-1a + xorshift mix),
// so heights look random but match between server and client renders
const seededRandom = (seed: string) => {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
};

export const getMasonryRatio = (seed: string) => MIN_RATIO + seededRandom(seed) * (MAX_RATIO - MIN_RATIO);

export const getMasonryCardStyle = (ratio: number): CSSProperties => ({
  aspectRatio: `1 / ${ratio}`,
  minHeight: MIN_CARD_HEIGHT,
});

// How far the page is zoomed out (1 = 100%, 1.25 = 80%). Browser zoom changes the viewport's
// CSS width but not the window's outer width or the screen width, so their ratio reveals it.
const getZoomOutFactor = () => {
  const { innerWidth, outerWidth, screen } = window;
  // Browsers can't zoom out past 25%, so a larger ratio means a bogus outer width (some embedded
  // webviews report one, even 0) and is ignored
  const byWindow = outerWidth > 0 && innerWidth / outerWidth <= 5 ? innerWidth / outerWidth : 1;
  const byScreen = screen.availWidth > 0 ? innerWidth / screen.availWidth : 1;
  return Math.max(byWindow, byScreen);
};

// Every masonry grid on the site renders the 90% look at 100% (80% look at 90%, and so on)
const DEFAULT_ZOOM_SHIFT = 1 / 0.9;

// zoomShift > 1 makes the grid behave as if the page were zoomed out by that factor
// (1 / 0.9 renders the 90% look at 100%, the 80% look at 90%, and so on)
const getColumnCount = (zoomShift: number) => {
  const viewportWidth = window.innerWidth;
  if (viewportWidth < 640) return 1;
  if (viewportWidth < 1024) return 2;
  const zoomOut = getZoomOutFactor() * zoomShift;
  return 3 + ZOOM_OUT_STEPS.filter((step) => zoomOut >= step).length;
};

function useMasonryLayout(zoomShift: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<{ columns: number; width: number } | null>(null);

  useIsomorphicLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Browser zoom fires a window resize, so this covers both resizing and zooming
    const update = () => setLayout({ columns: getColumnCount(zoomShift), width: el.clientWidth });
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [zoomShift]);

  return { ref, layout };
}

const randomIn = (seed: string, [min, max]: number[]) => min + seededRandom(seed) * (max - min);

type Stack = { idxs: number[]; width: number; heights: number[] };
type Band = { stacks: Stack[]; height: number; full: boolean };
// Size limits for one grid width and column count
type Limits = { maxWidth: number; maxHeight: number; columnWidth: number };

const getLimits = (rowWidth: number, columns: number): Limits => {
  const columnWidth = (rowWidth - (columns - 1) * CARD_GAP) / columns;
  return {
    columnWidth,
    maxWidth: Math.max(MIN_CARD_WIDTH, columnWidth * MAX_WIDTH_PER_COLUMN),
    // Never below two minimum-height cards plus a gap, so a single card can sit beside a pair
    maxHeight: Math.max(2 * MIN_CARD_HEIGHT + CARD_GAP, columnWidth * MAX_HEIGHT_PER_COLUMN),
  };
};

// Random stack index in [0, count) for a seed
const pick = (seed: string, count: number) => Math.floor(seededRandom(seed) * count);

// Splits items (in order) into rows of stack card counts (1–2 each). Rows mix stack sizes where
// possible, and every row except a short final list fills all columns, so rows never end with holes.
const splitIntoRows = (seeds: string[], columns: number): number[][] => {
  const rows: number[][] = [];
  let next = 0;
  while (next < seeds.length) {
    const remaining = seeds.length - next;
    const seed = seeds[next];
    let stackCount = Math.min(columns, remaining);
    let counts: number[];
    if (remaining <= columns * 2) {
      // A final row of single cards would all be the same height, so double up one stack
      if (remaining === stackCount && remaining >= 3) stackCount--;
      // Final row: spread every remaining card over random stacks
      counts = new Array(stackCount).fill(1);
      for (let extra = 0; extra < remaining - stackCount; extra++) {
        const open = counts.map((_, i) => i).filter((i) => counts[i] < 2);
        counts[open[pick(`${seed}:e${extra}`, open.length)]]++;
      }
    } else {
      counts = Array.from({ length: stackCount }, (_, i) => (seededRandom(`${seeds[next + i]}:n`) < 0.5 ? 1 : 2));
      // Leave more than one full row of cards for the following row, so the final row can fill
      // every column and still double up a stack (all counts 1 always leaves enough)
      const leavesFullRow = () => remaining - counts.reduce((sum, c) => sum + c, 0) > columns;
      for (let i = 0; !leavesFullRow() && i < counts.length; i++) {
        counts[i] = 1;
      }
      if (counts.every((c) => c === counts[0])) {
        counts[pick(`${seed}:m`, stackCount)] = counts[0] === 2 ? 1 : 2;
        if (!leavesFullRow()) counts.fill(1);
      }
    }
    rows.push(counts);
    next += counts.reduce((sum, c) => sum + c, 0);
  }
  return rows;
};

// Splits `total` px across stacks by weight, keeping every stack within [min, max]
const distributeWidths = (weights: number[], total: number, min: number, max: number) => {
  if (weights.length * min >= total) return weights.map(() => total / weights.length);
  const widths = new Array<number>(weights.length).fill(0);
  const pinned = new Map<number, number>();
  for (let pass = 0; pass <= weights.length; pass++) {
    const free = total - Array.from(pinned.values()).reduce((sum, w) => sum + w, 0);
    const freeWeight = weights.reduce((sum, w, i) => (pinned.has(i) ? sum : sum + w), 0);
    let changed = false;
    weights.forEach((w, i) => {
      if (pinned.has(i)) {
        widths[i] = pinned.get(i)!;
        return;
      }
      widths[i] = (free * w) / freeWeight;
      if (widths[i] < min || widths[i] > max) {
        pinned.set(i, widths[i] < min ? min : max);
        changed = true;
      }
    });
    if (!changed) break;
  }
  return widths;
};

// Allowed height of one card for a given width (minimum, maximum and both MAX_ASPECT directions)
const cardHeightRange = (width: number, maxHeight: number, maxAspect: number = MAX_ASPECT) => {
  const min = Math.max(MIN_CARD_HEIGHT, width / maxAspect);
  return [min, Math.max(min, Math.min(maxHeight, width * MAX_ASPECT))];
};

// Allowed band height for stacks of the given widths and card counts
const bandHeightRange = (widths: number[], counts: number[], maxHeight: number, maxAspect: number = MAX_ASPECT) => {
  let lo = 0;
  let hi = Infinity;
  widths.forEach((w, i) => {
    const [cardMin, cardMax] = cardHeightRange(w, maxHeight, maxAspect);
    const gaps = (counts[i] - 1) * CARD_GAP;
    lo = Math.max(lo, counts[i] * cardMin + gaps);
    hi = Math.min(hi, counts[i] * cardMax + gaps);
  });
  return [lo, hi];
};

// Sizes one row: random widths first, then a random band height and card heights that the
// widths allow. Widths ease toward the fallback if the random ones leave no valid height.
const sizeBand = (counts: number[], seeds: string[], first: number, rowWidth: number, columns: number): Band => {
  const seed = seeds[first];
  const limits = getLimits(rowWidth, columns);
  const { maxHeight, columnWidth } = limits;
  // Rows one stack short of the column count (e.g. 3 cards in 3 columns become 1 + 2) also stretch
  // to the full width instead of leaving an empty column; their stacks may exceed the usual max width
  // Every row stretches over the full width, so a short last row never leaves an empty gap beside it
  const full = true;
  const maxAspect = counts.length === columns || counts.length === columns - 1
    ? MAX_ASPECT
    : counts.length === 1 ? SINGLE_CARD_ASPECT : SHORT_ROW_ASPECT;
  const total = rowWidth - (counts.length - 1) * CARD_GAP;
  const maxWidth = full ? Math.max(limits.maxWidth, total / counts.length) : limits.maxWidth;
  const starts = counts.map((_, i) => first + counts.slice(0, i).reduce((sum, c) => sum + c, 0));
  // Two-card stacks lean narrower: each of their cards must be ≥ width / 1.7 tall, so a wide
  // two-card stack would force a very tall row
  const narrow = (i: number) => (counts[i] === 2 ? 0.6 : 1);

  let random: number[];
  // Fallback widths if the random ones leave no valid height: no randomness, but two-card
  // stacks still narrower (equal widths would force every card to the same size)
  let fallback: number[];
  if (full) {
    const weights = starts.map((start, i) => randomIn(`${seeds[start]}:w`, [1, WIDTH_SPREAD]) * narrow(i));
    random = distributeWidths(weights, total, MIN_CARD_WIDTH, maxWidth);
    fallback = distributeWidths(counts.map((_, i) => narrow(i)), total, MIN_CARD_WIDTH, maxWidth);
  } else {
    // Short row: random widths around one column width, left-aligned instead of stretched
    random = starts.map((start, i) => {
      const w = columnWidth * randomIn(`${seeds[start]}:w`, SHORT_ROW_WIDTH_RANGE) * (counts[i] === 2 ? 0.85 : 1);
      return Math.min(maxWidth, Math.max(MIN_CARD_WIDTH, w));
    });
    fallback = counts.map((_, i) => Math.max(MIN_CARD_WIDTH, columnWidth * (counts[i] === 2 ? 0.85 : 1)));
  }

  let widths = random;
  let [lo, hi] = bandHeightRange(widths, counts, maxHeight, maxAspect);
  for (const t of [0.25, 0.5, 0.75, 1]) {
    if (lo <= hi) break;
    widths = random.map((w, i) => w + (fallback[i] - w) * t);
    [lo, hi] = bandHeightRange(widths, counts, maxHeight, maxAspect);
  }
  // Random height in the allowed range, capped at 45% above its low end so rows stay compact
  const top = Math.min(hi, lo * 1.45);
  const height = lo <= hi ? randomIn(`${seed}:b`, [lo, top]) : lo;

  const stacks = counts.map((count, i) => {
    const idxs = Array.from({ length: count }, (_, k) => starts[i] + k);
    if (count === 1) return { idxs, width: widths[i], heights: [height] };
    // Two cards: pick the first height randomly so that both stay in their allowed range
    const [cardMin, cardMax] = cardHeightRange(widths[i], maxHeight, maxAspect);
    const space = height - CARD_GAP;
    const min = Math.max(cardMin, space - cardMax);
    const max = Math.min(cardMax, space - cardMin);
    const top = min <= max ? randomIn(`${seeds[idxs[0]]}:h`, [min, max]) : space / 2;
    return { idxs, width: widths[i], heights: [top, space - top] };
  });
  return { stacks, height, full };
};

const buildBands = (seeds: string[], columns: number, rowWidth: number): Band[] => {
  let first = 0;
  return splitIntoRows(seeds, columns).map((counts) => {
    const band = sizeBand(counts, seeds, first, rowWidth, columns);
    first += counts.reduce((sum, c) => sum + c, 0);
    return band;
  });
};

// Card fills the slot its band/stack gives it
const FILL_STYLE: CSSProperties = { flex: "1 1 0%", minHeight: 0 };

export default function MasonryGrid<T>({
  items,
  getSeed,
  renderItem,
  zoomShift = DEFAULT_ZOOM_SHIFT,
}: {
  items: T[];
  zoomShift?: number;
  // Stable per-item string used to pick that card's random size
  getSeed: (item: T, idx: number) => string;
  renderItem: (item: T, idx: number, cardStyle: CSSProperties) => ReactNode;
}) {
  const { ref, layout } = useMasonryLayout(zoomShift);
  const seeds = items.map((item, idx) => getSeed(item, idx));
  const showBands = layout && layout.columns > 1 && layout.width > 0;

  // The measured wrapper stays mounted across both layouts so resize tracking keeps working
  return (
    <div ref={ref} className="w-full">
      {showBands ? (
        <div className="flex flex-col w-full" style={{ gap: CARD_GAP }}>
          {buildBands(seeds, layout.columns, layout.width).map((band) => (
            <div key={band.stacks[0].idxs[0]} className="flex w-full" style={{ height: band.height, gap: CARD_GAP }}>
              {band.stacks.map((stack) => (
                <div
                  key={stack.idxs[0]}
                  className="flex flex-col min-w-0"
                  // Full rows: grow weights equal the computed px widths, so the row splits exactly
                  // as planned. Short rows: fixed px widths, left-aligned.
                  style={{ flex: band.full ? `${stack.width} 1 0%` : `0 0 ${stack.width}px`, gap: CARD_GAP }}
                >
                  {stack.idxs.map((idx, k) => (
                    <div
                      key={idx}
                      className="grid min-w-0"
                      style={{ flex: `${stack.heights[k]} 1 0%`, minHeight: 0, gridTemplateRows: "minmax(0, 1fr)" }}
                    >
                      {renderItem(items[idx], idx, FILL_STYLE)}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ))}
        </div>
      ) : (
        // Before mount (zoom level and width unknown) a plain grid; phones stack single cards
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5 items-start w-full">
          {items.map((item, idx) => renderItem(item, idx, getMasonryCardStyle(getMasonryRatio(seeds[idx]))))}
        </div>
      )}
    </div>
  );
}
