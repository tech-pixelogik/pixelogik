import { resolveVideoSource } from "./video";

export interface ExtractedThumbnail {
  dataUrl: string;
  timestamp: number; // in seconds
  duration: number;
  /** Pixel size of the captured frame (set for real video-frame captures) */
  width?: number;
  height?: number;
}

export interface VimeoMp4Rendition {
  rendition?: string;
  link: string;
  width?: number;
  height?: number;
}

const renditionHeight = (r: VimeoMp4Rendition) => {
  if (r.height) return r.height;
  const match = r.rendition?.match(/(\d+)p/);
  if (match) return parseInt(match[1], 10);
  if (r.rendition === "4k") return 2160;
  if (r.rendition === "2k") return 1440;
  return 0;
};

/**
 * Picks the highest-resolution progressive MP4 available so captured frames are
 * as sharp as the source allows (never a low 360p/540p rendition when better exists).
 */
export function pickHighestQualityMp4(list: VimeoMp4Rendition[], fallbackUrl?: string): string | undefined {
  const sorted = list.filter((r) => r?.link).sort((a, b) => renditionHeight(b) - renditionHeight(a));
  return sorted[0]?.link || fallbackUrl;
}

/**
 * Encodes a captured frame losslessly (PNG). The upload pipeline converts it to
 * WebP once, so the frame is only lossy-compressed a single time.
 */
export function frameCanvasToDataUrl(canvas: HTMLCanvasElement): string {
  return canvas.toDataURL("image/png");
}

/** Frames are kept at the video's native resolution up to 4K (UHD). */
export const MAX_FRAME_WIDTH = 3840;

/**
 * Draws the current video frame onto a canvas at its native resolution
 * (downscaled only above 4K) with black borders trimmed.
 */
export function drawVideoFrame(video: HTMLVideoElement): HTMLCanvasElement {
  const originalWidth = video.videoWidth || 1920;
  const originalHeight = video.videoHeight || 1080;
  const maxWidth = MAX_FRAME_WIDTH;
  const scale = Math.min(1, maxWidth / originalWidth);
  const targetWidth = Math.round(originalWidth * scale);
  const targetHeight = Math.round(originalHeight * scale);

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to create canvas context");

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(video, 0, 0, targetWidth, targetHeight);
  return cropBlackBorders(canvas);
}

/** Resolves the natural width of an image URL (0 if it fails to load). */
function probeImageWidth(url: string, timeoutMs = 4000): Promise<number> {
  return new Promise((resolve) => {
    const img = new Image();
    const timer = setTimeout(() => resolve(0), timeoutMs);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img.naturalWidth || 0);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(0);
    };
    img.src = url;
  });
}

/**
 * Detects letterbox/pillarbox black borders and trims them from a canvas.
 * Handles compression artifacts, gradients, and near-black pixels at edges.
 */
export function cropBlackBorders(canvas: HTMLCanvasElement): HTMLCanvasElement {
  try {
    const width = canvas.width;
    const height = canvas.height;
    if (width < 32 || height < 32) return canvas;

    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return canvas;

    const imgData = ctx.getImageData(0, 0, width, height);
    const data = imgData.data;

    // Threshold for dark pixel (accounts for video compression noise/ringing)
    const isDarkPixel = (r: number, g: number, b: number) => {
      // Perceived luminance: 0.299*R + 0.587*G + 0.114*B
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      return lum < 26 && r < 34 && g < 34 && b < 34;
    };

    const isRowDark = (y: number) => {
      let darkCount = 0;
      const sampleStep = Math.max(1, Math.floor(width / 100)); // Sample ~100 points per row
      let totalSamples = 0;
      const rowOffset = y * width * 4;

      for (let x = 0; x < width; x += sampleStep) {
        const idx = rowOffset + x * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const a = data[idx + 3];
        if (a < 50 || isDarkPixel(r, g, b)) {
          darkCount++;
        }
        totalSamples++;
      }
      return totalSamples > 0 && darkCount / totalSamples >= 0.92;
    };

    const isColDark = (x: number) => {
      let darkCount = 0;
      const sampleStep = Math.max(1, Math.floor(height / 100)); // Sample ~100 points per col
      let totalSamples = 0;

      for (let y = 0; y < height; y += sampleStep) {
        const idx = (y * width + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const a = data[idx + 3];
        if (a < 50 || isDarkPixel(r, g, b)) {
          darkCount++;
        }
        totalSamples++;
      }
      return totalSamples > 0 && darkCount / totalSamples >= 0.92;
    };

    // Scan top down (up to 44% of height)
    let top = 0;
    const maxTop = Math.floor(height * 0.44);
    while (top < maxTop && isRowDark(top)) {
      top++;
    }

    // Scan bottom up (down to 56% of height)
    let bottom = height - 1;
    const minBottom = Math.floor(height * 0.56);
    while (bottom > minBottom && isRowDark(bottom)) {
      bottom--;
    }

    // Scan left right (up to 44% of width)
    let left = 0;
    const maxLeft = Math.floor(width * 0.44);
    while (left < maxLeft && isColDark(left)) {
      left++;
    }

    // Scan right left (down to 56% of width)
    let right = width - 1;
    const minRight = Math.floor(width * 0.56);
    while (right > minRight && isColDark(right)) {
      right--;
    }

    const cropX = left;
    const cropY = top;
    const cropW = right - left + 1;
    const cropH = bottom - top + 1;

    // Only crop if meaningful black bars were detected (at least 2px trimmed on any side)
    const hasTrimming = top > 2 || bottom < height - 3 || left > 2 || right < width - 3;

    if (hasTrimming && cropW >= 80 && cropH >= 60) {
      const outCanvas = document.createElement("canvas");
      outCanvas.width = cropW;
      outCanvas.height = cropH;
      const outCtx = outCanvas.getContext("2d");
      if (outCtx) {
        outCtx.drawImage(canvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
        return outCanvas;
      }
    }

    return canvas;
  } catch {
    return canvas;
  }
}

/**
 * Trims black letterbox/pillarbox borders from an existing image (URL or dataUrl).
 * Returns a clean dataUrl without black bars, or original URL if no black borders or if cross-origin blocked.
 */
export async function trimImageBlackBorders(imageSrc: string): Promise<string> {
  if (typeof window === "undefined" || !imageSrc || !imageSrc.trim()) {
    return imageSrc;
  }

  return new Promise<string>((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";

    const timeout = setTimeout(() => {
      resolve(imageSrc);
    }, 4000);

    img.onload = () => {
      clearTimeout(timeout);
      try {
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) {
          resolve(imageSrc);
          return;
        }

        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const trimmed = cropBlackBorders(canvas);
        if (trimmed !== canvas) {
          resolve(trimmed.toDataURL("image/jpeg", 0.9));
        } else {
          resolve(imageSrc);
        }
      } catch {
        resolve(imageSrc);
      }
    };

    img.onerror = () => {
      clearTimeout(timeout);
      resolve(imageSrc);
    };

    img.src = imageSrc;
  });
}

/**
 * Attempts to capture a video frame at targetTime from a given video source URL
 * using an offscreen HTML5 <video> element and <canvas>.
 */
export function attemptCapture(
  sourceSrc: string,
  useCrossOrigin: boolean,
  targetTime: number | "random" | "first" = "first"
): Promise<ExtractedThumbnail> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Client-side canvas capture requires browser environment"));
  }

  return new Promise<ExtractedThumbnail>((resolve, reject) => {
    const video = document.createElement("video");
    if (useCrossOrigin) {
      video.crossOrigin = "anonymous";
    }
    video.src = sourceSrc;
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";

    let hasHandledSeek = false;
    let actualSeekTime = 0;
    let safetyInterval: number | null = null;

    const timeoutId = window.setTimeout(() => {
      cleanup();
      reject(new Error("Video thumbnail capture timed out"));
    }, 12000);

    const cleanup = () => {
      window.clearTimeout(timeoutId);
      if (safetyInterval) window.clearInterval(safetyInterval);
      video.onloadedmetadata = null;
      video.onseeked = null;
      video.onerror = null;
      video.pause();
      video.removeAttribute("src");
      video.load();
      video.remove();
    };

    video.onerror = () => {
      cleanup();
      reject(new Error("Failed to load video file for thumbnail capture"));
    };

    const captureFrame = () => {
      if (hasHandledSeek) return;
      hasHandledSeek = true;

      try {
        const dataUrl = frameCanvasToDataUrl(drawVideoFrame(video));
        cleanup();
        resolve({
          dataUrl,
          timestamp: targetTime === "first" || actualSeekTime <= 0.1 ? 0 : Math.round(actualSeekTime * 10) / 10,
          duration: Math.round((video.duration || 0) * 10) / 10,
        });
      } catch (err) {
        cleanup();
        reject(err instanceof Error ? err : new Error("Canvas security error"));
      }
    };

    video.onloadedmetadata = () => {
      const duration = video.duration || 0;

      if (targetTime === "random") {
        if (duration > 2) {
          // Pick a random frame between 5% and 90% of duration to avoid dark intro/outro
          const minTime = Math.max(1, duration * 0.05);
          const maxTime = Math.max(minTime + 1, duration * 0.9);
          actualSeekTime = minTime + Math.random() * (maxTime - minTime);
        } else {
          actualSeekTime = duration > 0 ? duration / 2 : 0.05;
        }
      } else if (targetTime === "first" || targetTime === 0) {
        // Seek to 0.05s to ensure frame decoder is ready and avoid empty canvas
        actualSeekTime = 0.05;
      } else {
        actualSeekTime = targetTime;
        if (duration > 0 && duration < targetTime) {
          actualSeekTime = Math.max(0.05, duration / 2);
        }
      }

      try {
        video.currentTime = actualSeekTime;
        if (video.readyState >= 2 && Math.abs(video.currentTime - actualSeekTime) < 0.05) {
          window.requestAnimationFrame(() => captureFrame());
        }
      } catch {
        // If seeking throws, attempt capture immediately if data is present
        if (video.readyState >= 2) captureFrame();
      }

      // Safety interval in case onseeked is delayed
      safetyInterval = window.setInterval(() => {
        if (!hasHandledSeek && video.readyState >= 2) {
          if (safetyInterval) window.clearInterval(safetyInterval);
          captureFrame();
        }
      }, 600);
    };

    video.onseeked = () => {
      captureFrame();
    };
  });
}

/* ------------------------------------------------------------------ *
 * Top-quality Vimeo frame capture (Windows / macOS / Android / iOS)
 * ------------------------------------------------------------------ */

export interface VimeoPlaybackInfo {
  hlsUrl?: string | null;
  /** Media playlist of the highest HLS variant (resolved server-side) */
  hlsTopVariantUrl?: string | null;
  hlsTopHeight?: number;
  mp4Url?: string | null;
  allMp4s?: VimeoMp4Rendition[];
}

export interface TopQualitySource {
  kind: "mp4" | "hls";
  /** MP4 file URL, or the HLS master playlist URL */
  url: string;
  /** HLS only: media playlist of the top variant (native Safari/iOS can lock to it) */
  variantUrl?: string;
  /** Pixel height of the best picture this source can deliver (0 = unknown) */
  height: number;
}

/**
 * Lists every way to read this Vimeo video, best picture first. A progressive MP4
 * wins ties because it seeks exactly and plays natively in every browser.
 */
export function getTopQualitySources(playback: VimeoPlaybackInfo): TopQualitySource[] {
  const sources: TopQualitySource[] = [];

  const mp4s = (Array.isArray(playback.allMp4s) ? playback.allMp4s : [])
    .filter((r) => r?.link)
    .sort((a, b) => renditionHeight(b) - renditionHeight(a));
  const topMp4 = mp4s[0];
  const mp4Link = topMp4?.link || playback.mp4Url || undefined;
  if (mp4Link) {
    sources.push({ kind: "mp4", url: mp4Link, height: topMp4 ? renditionHeight(topMp4) : 0 });
  }

  if (playback.hlsUrl) {
    sources.push({
      kind: "hls",
      url: playback.hlsUrl,
      variantUrl: playback.hlsTopVariantUrl || undefined,
      height: playback.hlsTopHeight || 0,
    });
  }

  return sources.sort((a, b) => b.height - a.height || (a.kind === "mp4" ? -1 : 1));
}

/** Safari on macOS and every browser on iPhone/iPad (all WebKit). */
function isAppleWebKit(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  const iOS = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const desktopSafari = /Safari/.test(ua) && !/Chrome|Chromium|CriOS|FxiOS|Edg|Android/.test(ua);
  return iOS || desktopSafari;
}

function waitForEvent(el: HTMLMediaElement, event: string, timeoutMs: number): Promise<boolean> {
  return new Promise((resolve) => {
    const onEvent = () => {
      window.clearTimeout(timer);
      resolve(true);
    };
    const timer = window.setTimeout(() => {
      el.removeEventListener(event, onEvent);
      resolve(false);
    }, timeoutMs);
    el.addEventListener(event, onEvent, { once: true });
  });
}

const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

/** Waits until the browser has presented a freshly decoded frame (or a short timeout). */
function waitForPresentedFrame(video: HTMLVideoElement): Promise<void> {
  return new Promise((resolve) => {
    const done = () => resolve();
    const timer = window.setTimeout(done, 500);
    if ("requestVideoFrameCallback" in video) {
      (video as HTMLVideoElement & { requestVideoFrameCallback: (cb: () => void) => number }).requestVideoFrameCallback(() => {
        window.clearTimeout(timer);
        done();
      });
    } else {
      window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
        window.clearTimeout(timer);
        done();
      }));
    }
  });
}

/** True when a canvas is fully black/transparent (e.g. a protected or undecoded video frame). */
function isCanvasBlank(canvas: HTMLCanvasElement): boolean {
  try {
    const probe = document.createElement("canvas");
    probe.width = 32;
    probe.height = 32;
    const ctx = probe.getContext("2d", { willReadFrequently: true });
    if (!ctx) return false;
    ctx.drawImage(canvas, 0, 0, 32, 32);
    const px = ctx.getImageData(0, 0, 32, 32).data;
    for (let i = 0; i < px.length; i += 4) {
      if (px[i] + px[i + 1] + px[i + 2] > 12 && px[i + 3] > 0) return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Plays an HLS master playlist through hls.js locked to its HIGHEST quality level
 * (no adaptive switching, no player-size cap). Used on browsers without native HLS.
 */
export async function attachHlsAtTopLevel(
  video: HTMLVideoElement,
  masterUrl: string,
  startPosition = -1,
  onTopReady?: () => void
): Promise<{ destroy: () => void; topHeight: number }> {
  const { default: Hls } = await import("hls.js");
  if (!Hls.isSupported()) throw new Error("This browser cannot play HLS video.");

  const hls = new Hls({
    autoStartLoad: false,
    capLevelToPlayerSize: false,
    testBandwidth: false,
    enableWorker: true,
    maxBufferLength: 12,
    maxMaxBufferLength: 24,
  });

  const topHeight = await new Promise<number>((resolve, reject) => {
    hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
      const levels = data.levels || [];
      if (!levels.length) {
        reject(new Error("HLS stream has no quality levels."));
        return;
      }
      let top = 0;
      levels.forEach((level, i) => {
        const best = levels[top];
        if (
          (level.height || 0) > (best.height || 0) ||
          ((level.height || 0) === (best.height || 0) && (level.bitrate || 0) > (best.bitrate || 0))
        ) {
          top = i;
        }
      });
      // Lock to the top level: no ABR, nothing below it is ever downloaded
      hls.startLevel = top;
      hls.currentLevel = top;
      hls.startLoad(startPosition);

      // Safety net: if any fragment is requested below the top level, force the top level and flush
      // what was buffered at the lower quality, so a low-quality picture never plays.
      let corrections = 0;
      hls.on(Hls.Events.FRAG_LOADING, (_e, d) => {
        if (d.frag.type === "main" && d.frag.level !== top && corrections < 10) {
          corrections += 1;
          hls.currentLevel = top;
        }
      });
      // Tell the caller when the first top-level fragment is buffered (safe to reveal the picture)
      let notified = false;
      hls.on(Hls.Events.FRAG_BUFFERED, (_e, d) => {
        if (!notified && d.frag.type === "main" && d.frag.level === top) {
          notified = true;
          onTopReady?.();
        }
      });
      resolve(levels[top].height || 0);
    });
    hls.on(Hls.Events.ERROR, (_event, data) => {
      if (data.fatal) reject(new Error(`HLS playback error: ${data.details}`));
    });
    hls.loadSource(masterUrl);
    hls.attachMedia(video);
  });

  return { destroy: () => hls.destroy(), topHeight };
}

interface CaptureAttemptResult {
  thumbnail: ExtractedThumbnail;
  blank: boolean;
}

/**
 * Captures one frame from a hidden <video> that is locked to the best quality
 * the given source offers. Works in Chrome/Edge/Firefox/Android (MP4 or hls.js top
 * level) and in Safari/iOS (MP4, or native HLS pointed at the top variant playlist).
 */
async function captureFrameFromSource(
  source: TopQualitySource,
  targetTime: number | "random" | "first"
): Promise<CaptureAttemptResult> {
  if (typeof document === "undefined") {
    throw new Error("Client-side canvas capture requires browser environment");
  }

  const video = document.createElement("video");
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.setAttribute("playsinline", "");
  video.setAttribute("webkit-playsinline", "");
  video.preload = "auto";
  video.crossOrigin = "anonymous";
  // Detached <video> elements are not reliably decoded on iOS Safari: keep it in the DOM, invisible.
  Object.assign(video.style, {
    position: "fixed",
    left: "-9999px",
    top: "0",
    width: "2px",
    height: "2px",
    opacity: "0",
    pointerEvents: "none",
  });
  document.body.appendChild(video);

  let destroyHls: (() => void) | null = null;

  try {
    if (source.kind === "mp4") {
      video.src = source.url;
    } else {
      const { default: Hls } = await import("hls.js");
      const nativeHls = Boolean(video.canPlayType("application/vnd.apple.mpegurl"));
      if (nativeHls && (isAppleWebKit() || !Hls.isSupported())) {
        // Native HLS can't pick a level, but a single-variant media playlist can only play that variant
        video.src = source.variantUrl || source.url;
      } else {
        const start = typeof targetTime === "number" ? Math.max(0, targetTime) : -1;
        const attached = await attachHlsAtTopLevel(video, source.url, start);
        destroyHls = attached.destroy;
      }
    }

    if (video.readyState < 1) {
      const loaded = await waitForEvent(video, "loadedmetadata", 20000);
      if (!loaded && video.readyState < 1) throw new Error("Video metadata did not load in time.");
    }

    const duration = video.duration || 0;
    let seekTime: number;
    if (targetTime === "random") {
      if (duration > 2) {
        const minTime = Math.max(1, duration * 0.05);
        const maxTime = Math.max(minTime + 1, duration * 0.9);
        seekTime = minTime + Math.random() * (maxTime - minTime);
      } else {
        seekTime = duration > 0 ? duration / 2 : 0.05;
      }
    } else if (targetTime === "first" || targetTime === 0) {
      seekTime = 0.05;
    } else {
      seekTime = duration > 0 && duration < targetTime ? Math.max(0.05, duration / 2) : targetTime;
    }

    // iOS only starts decoding after play(); a muted inline play/pause primes the decoder
    try {
      await Promise.race([video.play(), sleep(2500)]);
      video.pause();
    } catch {
      /* autoplay refused: seeking below still works on most browsers */
    }

    if (Math.abs(video.currentTime - seekTime) > 0.01) {
      video.currentTime = seekTime;
      await waitForEvent(video, "seeked", 10000);
    }

    // Wait for a decoded frame, and for the top-quality picture to actually be on screen
    const expectedHeight = source.height;
    const deadline = Date.now() + 10000;
    while (Date.now() < deadline) {
      const sharpEnough = !expectedHeight || video.videoHeight >= expectedHeight - 2;
      if (video.readyState >= 2 && video.videoHeight > 0 && sharpEnough) break;
      await sleep(120);
    }
    await waitForPresentedFrame(video);

    const canvas = drawVideoFrame(video);
    return {
      blank: isCanvasBlank(canvas),
      thumbnail: {
        dataUrl: frameCanvasToDataUrl(canvas),
        timestamp: targetTime === "first" || seekTime <= 0.1 ? 0 : Math.round(seekTime * 10) / 10,
        duration: Math.round(duration * 10) / 10,
        width: canvas.width,
        height: canvas.height,
      },
    };
  } finally {
    destroyHls?.();
    video.pause();
    video.removeAttribute("src");
    video.load();
    video.remove();
  }
}

/**
 * Captures a Vimeo frame at the best quality available on ANY device: it compares
 * the top progressive MP4 against the top HLS variant, uses the sharper one, and
 * falls back through the remaining sources if one fails or decodes to a blank frame.
 */
export async function captureVimeoTopQualityFrame(
  videoId: string,
  targetTime: number | "random" | "first" = "first"
): Promise<ExtractedThumbnail> {
  const res = await fetch(`/api/vimeo/playback?videoId=${encodeURIComponent(videoId)}`);
  if (!res.ok) throw new Error("Could not load Vimeo playback files.");
  const playback: VimeoPlaybackInfo = await res.json();

  const attempts: TopQualitySource[] = [];
  for (const source of getTopQualitySources(playback)) {
    attempts.push(source);
    if (source.kind === "mp4") {
      // Same file through our CORS proxy, in case the CDN blocks canvas reads
      attempts.push({ ...source, url: `/api/video-proxy?url=${encodeURIComponent(source.url)}` });
    }
  }
  if (!attempts.length) throw new Error("Vimeo returned no playable video files.");

  let blankFallback: ExtractedThumbnail | null = null;
  let lastError: unknown = null;
  for (const source of attempts) {
    try {
      const { thumbnail, blank } = await captureFrameFromSource(source, targetTime);
      if (!blank) return thumbnail;
      blankFallback = blankFallback || thumbnail;
    } catch (err) {
      lastError = err;
      console.warn(`Vimeo ${source.kind} frame capture failed, trying next source:`, err);
    }
  }

  if (blankFallback) return blankFallback;
  throw lastError instanceof Error ? lastError : new Error("Could not capture a frame from this Vimeo video.");
}

/**
 * Extracts a thumbnail image from a video URL.
 * - For Vimeo:
 *   Retrieves playback stream (MP4) to capture the REAL video frame at targetTime.
 *   Falls back to oEmbed poster only if direct video streams are inaccessible.
 * - For direct/project video files (.mp4, .webm, /videos/...):
 *   Extracts the frame at `targetTime` (seconds number, or "random", or "first") using HTML5 video and canvas.
 * - For YouTube:
 *   Returns high-resolution YouTube poster URLs (maxresdefault / hqdefault / hq1-3).
 */
export async function extractVideoThumbnail(
  videoUrl: string,
  targetTime: number | "random" | "first" = "first",
  currentThumbnailUrl?: string
): Promise<ExtractedThumbnail> {
  if (!videoUrl || !videoUrl.trim()) {
    throw new Error("No video URL provided");
  }

  const cleanUrl = videoUrl.trim();
  const sourceInfo = resolveVideoSource(cleanUrl);

  // 1. YouTube - Use high-resolution posters (maxresdefault 1080p, sddefault, hqdefault)
  if (sourceInfo.type === "youtube" && sourceInfo.videoId) {
    const vid = sourceInfo.videoId;
    const candidates = [
      `https://img.youtube.com/vi/${vid}/maxresdefault.jpg`,
      `https://img.youtube.com/vi/${vid}/sddefault.jpg`,
      `https://img.youtube.com/vi/${vid}/hqdefault.jpg`,
      `https://img.youtube.com/vi/${vid}/hq1.jpg`,
      `https://img.youtube.com/vi/${vid}/hq2.jpg`,
      `https://img.youtube.com/vi/${vid}/hq3.jpg`,
    ];

    let selectedUrl = candidates[0];
    let timestamp = 0;

    if (targetTime === "random") {
      const pool = candidates.filter((c) => c !== currentThumbnailUrl);
      const activePool = pool.length > 0 ? pool : candidates;
      const randIdx = Math.floor(Math.random() * activePool.length);
      selectedUrl = activePool[randIdx];

      const origIdx = candidates.indexOf(selectedUrl);
      timestamp = origIdx === 3 ? 25 : origIdx === 4 ? 50 : origIdx === 5 ? 75 : 0;
    } else if (targetTime === "first") {
      selectedUrl = candidates[0];
      timestamp = 0;
    } else if (typeof targetTime === "number") {
      selectedUrl = candidates[0];
      timestamp = targetTime;
    }

    // YouTube serves a 120x90 grey placeholder when a resolution doesn't exist
    // (common for maxresdefault). Never hand that back - step down to the
    // sharpest poster that actually exists.
    if (typeof window !== "undefined" && (await probeImageWidth(selectedUrl)) <= 120) {
      for (const candidate of candidates.slice(0, 3)) {
        if (candidate === selectedUrl) continue;
        if ((await probeImageWidth(candidate)) > 120) {
          selectedUrl = candidate;
          break;
        }
      }
    }

    return {
      dataUrl: selectedUrl,
      timestamp,
      duration: 100,
    };
  }

  // 2. Vimeo: Retrieve playback stream (MP4) to capture the REAL video frame at targetTime
  if (sourceInfo.type === "vimeo" && sourceInfo.videoId) {
    try {
      // Best of progressive MP4 / top HLS variant, on any browser (incl. Safari + iOS)
      return await captureVimeoTopQualityFrame(sourceInfo.videoId, targetTime);
    } catch (vimeoCaptureErr) {
      console.warn("Vimeo top-quality capture failed, attempting poster fallback:", vimeoCaptureErr);
    }

    // Fallback: If no direct video file stream is accessible, fallback to oEmbed thumbnail poster
    try {
      const response = await fetch(
        `https://vimeo.com/api/oembed.json?url=https://vimeo.com/${sourceInfo.videoId}`
      );
      if (response.ok) {
        const data = await response.json();
        if (data.thumbnail_url) {
          // Upgrade Vimeo thumbnail to 1920px Full HD
          const hdPoster = data.thumbnail_url
            .replace(/_\d+x\d+/, "_1920x1080")
            .replace(/_\d+(\.jpg|\.webp)/, "_1920$1");
          return {
            dataUrl: hdPoster,
            timestamp: 0,
            duration: 0,
          };
        }
      }
    } catch {
      // If oEmbed fails due to network or CORS, fallback to direct capture below
    }
  }

  // 3. Direct or Project Video File (Local or Remote MP4 / WebM)
  if (typeof window === "undefined") {
    throw new Error("Client-side canvas capture requires browser environment");
  }

  const isRemoteHttp = cleanUrl.startsWith("http://") || cleanUrl.startsWith("https://");

  if (isRemoteHttp) {
    let isSameOrigin = false;
    try {
      const urlObj = new URL(cleanUrl);
      isSameOrigin = urlObj.origin === window.location.origin;
    } catch {
      // ignore
    }

    if (!isSameOrigin) {
      // Use our backend proxy route to eliminate CORS restrictions
      const proxyUrl = `/api/video-proxy?url=${encodeURIComponent(cleanUrl)}`;
      try {
        return await attemptCapture(proxyUrl, true, targetTime);
      } catch (proxyErr) {
        console.warn("Proxy capture failed, attempting direct capture fallback:", proxyErr);
      }
    }
  }

  // Direct capture attempt for local files or same-origin URLs
  const resolvedUrl = sourceInfo.normalizedUrl || cleanUrl;
  return attemptCapture(resolvedUrl, true, targetTime);
}
