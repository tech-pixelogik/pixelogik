"use client";

import { useEffect } from "react";

const DEFAULT_VIEWPORT = "width=device-width, initial-scale=1, minimum-scale=1";

/**
 * iPadOS/iOS browsers can keep the previous (portrait) layout width after the device is
 * rotated, leaving an empty band on the right in landscape. After rotation we briefly set
 * the viewport to the new screen width in pixels, then restore the original tag. The value
 * has to differ from the original, otherwise the browser has nothing to recompute.
 */
export default function OrientationFix() {
  useEffect(() => {
    const ua = navigator.userAgent || "";
    const isIOS =
      /iPad|iPhone|iPod/.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (!isIOS) return;

    let startTimer: number | undefined;
    let restoreTimer: number | undefined;
    let retryTimer: number | undefined;
    // The tag we are temporarily overriding, so it can always be put back
    let override: { meta: HTMLMetaElement; original: string } | null = null;

    // iOS reports screen.width/height in portrait terms whatever the rotation, so pick the
    // side that matches the current orientation.
    const rotatedScreenWidth = () => {
      const angle = typeof window.orientation === "number" ? window.orientation : window.screen.orientation?.angle ?? 0;
      const { width, height } = window.screen;
      return Math.abs(angle) === 90 || angle === 270 ? Math.max(width, height) : Math.min(width, height);
    };

    const restore = () => {
      if (!override) return;
      override.meta.setAttribute("content", override.original);
      override = null;
      // Let scroll animations and sliders re-measure at the corrected width
      window.dispatchEvent(new Event("resize"));
    };

    const relayout = () => {
      const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
      if (!meta) return;
      window.clearTimeout(restoreTimer);
      restore();
      override = { meta, original: meta.getAttribute("content") || DEFAULT_VIEWPORT };
      meta.setAttribute("content", `width=${rotatedScreenWidth()}, initial-scale=1, minimum-scale=1`);
      // Keep it long enough for the browser to lay out with it (a single frame can be skipped)
      restoreTimer = window.setTimeout(restore, 300);
    };

    const onChange = () => {
      window.clearTimeout(startTimer);
      window.clearTimeout(retryTimer);
      // The new size is reported slightly after the event, so run twice.
      startTimer = window.setTimeout(relayout, 150);
      retryTimer = window.setTimeout(relayout, 700);
    };

    window.addEventListener("orientationchange", onChange);
    return () => {
      window.removeEventListener("orientationchange", onChange);
      window.clearTimeout(startTimer);
      window.clearTimeout(restoreTimer);
      window.clearTimeout(retryTimer);
      restore();
    };
  }, []);

  return null;
}
