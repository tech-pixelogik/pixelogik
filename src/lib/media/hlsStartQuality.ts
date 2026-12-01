/**
 * Picks the quality of the FIRST HLS chunk, before the player has measured the real bandwidth.
 * After that first chunk, hls.js adaptive bitrate (ABR) takes over and moves up or down on its own.
 *
 *   slow  (2g/3g, < 1.5 Mbps reported, or Data Saver on) → 240p, so playback starts right away
 *   fast  (4g and ≥ 5 Mbps reported)                       → 720p, sharp from the first frame
 *   other (average, or browser doesn't report: Safari/Firefox) → 480p (smallest level at or above: 540p, or 720p if no 540p)
 *
 * Shared by HlsVideoPlayer and VideoPreloader so the preloaded chunk is the same one the player requests.
 */

export const SLOW_START_HEIGHT = 240;
export const DEFAULT_START_HEIGHT = 480;
export const FAST_START_HEIGHT = 720;

interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
  downlink?: number;
}

function getConnection(): NetworkInformationLike | undefined {
  if (typeof navigator === "undefined" || !("connection" in navigator)) return undefined;
  return (navigator as Navigator & { connection?: NetworkInformationLike }).connection;
}

/** Target height (px) for the first chunk, based on what the browser reports about the connection */
export function getStartTargetHeight(): number {
  const conn = getConnection();
  if (!conn) return DEFAULT_START_HEIGHT;

  const { saveData, effectiveType, downlink } = conn;
  if (saveData || effectiveType === "slow-2g" || effectiveType === "2g" || effectiveType === "3g") {
    return SLOW_START_HEIGHT;
  }
  if (typeof downlink === "number" && downlink > 0 && downlink < 1.5) {
    return SLOW_START_HEIGHT;
  }
  if (effectiveType === "4g" && typeof downlink === "number" && downlink >= 5) {
    return FAST_START_HEIGHT;
  }
  return DEFAULT_START_HEIGHT;
}

/**
 * Tallest stream height worth starting with for this player's on-screen size, so small cards
 * don't start at 720p. The video is object-cover, so a 16:9 picture is as tall as the larger of
 * the box height and width × 9/16. Returns Infinity before layout (zero size) so it never caps blindly.
 * Uses layout size (clientWidth/Height), not getBoundingClientRect, so a GSAP/Flip scale mid-animation
 * doesn't make a full-screen video look small.
 */
export function getRenderedHeightCap(video: HTMLVideoElement): number {
  const width = video.clientWidth;
  const height = video.clientHeight;
  if (!width || !height) return Infinity;
  const dpr = window.devicePixelRatio || 1;
  return Math.max(SLOW_START_HEIGHT, Math.max(height, (width * 9) / 16) * dpr);
}

/** hls.js level index for the first chunk: connection tier, capped to the player's on-screen size; -1 if none */
export function pickStartLevel(levels: { height: number }[], video: HTMLVideoElement): number {
  const targetHeight = Math.min(getStartTargetHeight(), getRenderedHeightCap(video));
  return pickHeightAtOrAboveIndex(
    levels.map((lvl) => lvl.height),
    targetHeight
  );
}

/**
 * Index of the smallest level at or above the target height (first match wins on ties); if every level is
 * below the target, the tallest one. Rounds up rather than to the closest so a ladder without 540p
 * (240/360/720/1080) starts a 480p target at 720p, not 360p. -1 if no level has a height.
 */
export function pickHeightAtOrAboveIndex(heights: number[], targetHeight: number): number {
  let bestIndex = -1;
  let tallestIndex = -1;
  heights.forEach((height, index) => {
    if (!height) return;
    if (height >= targetHeight && (bestIndex === -1 || height < heights[bestIndex])) bestIndex = index;
    if (tallestIndex === -1 || height > heights[tallestIndex]) tallestIndex = index;
  });
  return bestIndex !== -1 ? bestIndex : tallestIndex;
}
