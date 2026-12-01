import { useEffect, useState } from "react";

export const CLIENT_TYPES = [
  "Govt & Public",
  "Corporates & Brands",
  "Agency Partnerships",
  "Events & Exhibitions"
] as const;

export type ClientType = typeof CLIENT_TYPES[number];

export interface ClientLogoItem {
  id?: string;
  src: string;
  name: string;
  description: string;
  type?: string;
  /** Alt text for the logo image (falls back to the client name) */
  alt?: string;
}

export const LOGO_GRID_COLS = 6;
export const LOGO_GRID_ROWS = 3;
export const LOGO_GRID_SLOTS = LOGO_GRID_COLS * LOGO_GRID_ROWS;

/**
 * Unique logos (by image) in upload order: the first uploaded logo comes first.
 * The admin stores newest-first (new logos are added to the front), so the list is reversed here.
 */
export const uniqueLogos = <T extends { src: string }>(logos: T[]): T[] =>
  Array.from(
    new Map(
      logos
        .filter(logo => logo?.src)
        .reverse()
        .map(logo => [logo.src, logo] as const),
    ).values(),
  );

/**
 * How many distinct grids the rotation cycles through.
 * More logos than slots → one page per 18 logos, so every logo gets shown.
 * Fewer → shift by one logo per wave so the grid keeps animating.
 */
export const getLogoPageCount = (logoCount: number) => {
  if (logoCount < 2) return 1;
  return logoCount > LOGO_GRID_SLOTS ? Math.ceil(logoCount / LOGO_GRID_SLOTS) : logoCount;
};

/** Fills the 3×6 grid for a given page, wrapping to the start when the last page is short. */
export const buildLogoPage = <T,>(pool: T[], page: number): T[][] => {
  const count = pool.length;
  if (count === 0) return [];
  const start = count > LOGO_GRID_SLOTS ? page * LOGO_GRID_SLOTS : page;
  const rowShift = count <= LOGO_GRID_COLS ? 1 : 0;
  return Array.from({ length: LOGO_GRID_ROWS }, (_, row) =>
    Array.from({ length: LOGO_GRID_COLS }, (_, col) =>
      pool[(start + row * LOGO_GRID_COLS + col + row * rowShift) % count],
    ),
  );
};

/** Visible grid columns: 3 below the `md` breakpoint (768px), otherwise 6. Mirrors `grid-cols-3 md:grid-cols-6`. */
export const useVisibleLogoCols = () => {
  const [cols, setCols] = useState(LOGO_GRID_COLS);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => setCols(mq.matches ? LOGO_GRID_COLS : 3);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return cols;
};

// Kept at module level so decoded images are not garbage-collected between waves or tab switches.
const logoImageCache = new Map<string, Promise<boolean>>();

// Holding the Image objects keeps the browser from discarding their decoded bitmaps.
const retainedImages = new Map<string, HTMLImageElement>();

const MAX_LOAD_ATTEMPTS = 3;
const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

/** Loads and decodes one logo, retrying a failed load a few times. Resolves true once it is ready to paint. */
const loadWithRetry = async (src: string): Promise<boolean> => {
  for (let attempt = 1; attempt <= MAX_LOAD_ATTEMPTS; attempt++) {
    const img = new Image();
    img.decoding = "async";
    img.src = src;
    retainedImages.set(src, img);
    try {
      if (img.decode) await img.decode();
      else await new Promise<void>((resolve, reject) => { img.onload = () => resolve(); img.onerror = () => reject(new Error("load")); });
      return true;
    } catch {
      // Some SVGs reject decode() but still render fine, so trust a fully loaded image.
      if (img.complete && img.naturalWidth > 0) return true;
      retainedImages.delete(src);
      if (attempt < MAX_LOAD_ATTEMPTS) await wait(1000 * attempt);
    }
  }
  return false;
};

const loadLogo = (src: string): Promise<boolean> => {
  let pending = logoImageCache.get(src);
  if (!pending) {
    pending = loadWithRetry(src);
    logoImageCache.set(src, pending);
  }
  return pending;
};

/**
 * Resolves only once every logo is loaded and decoded, so a wave never reveals blanks.
 * A logo that still fails after several retries (e.g. a broken URL) is skipped so it cannot freeze the loop.
 */
export const whenLogosReady = (logos: { src: string }[]): Promise<void> =>
  Promise.all(logos.map(({ src }) => (src ? loadLogo(src) : Promise.resolve(true)))).then(() => undefined);

/**
 * Loads and decodes every logo, then resolves with only the ones that are truly ready to paint.
 * Logos that fail (after retries) or take longer than `timeoutMs` are left out, so the caller never renders a blank.
 */
export const loadReadyLogos = async <T extends { src: string }>(logos: T[], timeoutMs = 8000): Promise<T[]> => {
  const ready = new Set<string>();
  const loads = logos.map(async ({ src }) => {
    if (src && (await loadLogo(src))) ready.add(src);
  });
  await Promise.race([Promise.all(loads), wait(timeoutMs)]);
  return logos.filter(({ src }) => ready.has(src));
};

/** Preloads and decodes every logo up front so a wave never animates in half-loaded images. */
export const usePreloadLogos = (logos: { src: string }[]) => {
  useEffect(() => {
    logos.forEach(({ src }) => {
      if (src) loadLogo(src);
    });
  }, [logos]);
};
