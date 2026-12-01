"use client";

import React, { useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";

/** How long the first frame may take before the viewer is offered a retry */
const SLOW_AFTER_MS = 15000;
/** Mid-playback stalls shorter than this don't flash the loader */
const STALL_DELAY_MS = 350;

/**
 * Wraps a pop-up video player and shows a branded loading animation until a frame is on screen,
 * and again if playback stalls to buffer. It reads the state of the <video> / <iframe> inside it,
 * so it works the same for HLS, MP4, Vimeo, YouTube and Instagram.
 */
export default function VideoLoadingShell({
  poster,
  children,
}: {
  poster?: string;
  children: (attempt: number) => React.ReactNode;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasStarted, setHasStarted] = useState(false);
  const [isSlow, setIsSlow] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let iframeLoaded = false;
    let stalledSince = 0;
    let started = false;

    // iframe "load" does not bubble, so listen during the capture phase
    const handleLoad = (e: Event) => {
      if ((e.target as HTMLElement)?.tagName === "IFRAME") iframeLoaded = true;
    };
    container.addEventListener("load", handleLoad, true);

    const check = () => {
      const video = container.querySelector("video");
      let ready: boolean;
      if (video) {
        // HAVE_FUTURE_DATA: there is a picture and playback can move forward (or the video has ended)
        ready = (video.readyState >= 3 && !video.seeking) || video.ended;
      } else if (container.querySelector("iframe")) {
        ready = iframeLoaded;
      } else {
        // The player swapped to its own error box: get out of its way
        ready = Boolean(container.querySelector("[data-video-error]"));
      }

      if (ready) {
        stalledSince = 0;
        started = true;
        setHasStarted(true);
        setIsLoading(false);
        setIsSlow(false);
        return;
      }
      if (!started) return;
      if (!stalledSince) stalledSince = Date.now();
      if (Date.now() - stalledSince >= STALL_DELAY_MS) setIsLoading(true);
    };

    const interval = window.setInterval(check, 100);
    const slowTimer = window.setTimeout(() => {
      if (!started) setIsSlow(true);
    }, SLOW_AFTER_MS);

    return () => {
      window.clearInterval(interval);
      window.clearTimeout(slowTimer);
      container.removeEventListener("load", handleLoad, true);
    };
  }, [attempt]);

  const retry = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsSlow(false);
    setHasStarted(false);
    setIsLoading(true);
    setAttempt((value) => value + 1);
  };

  return (
    <div ref={containerRef} className="relative w-full h-full flex items-center justify-center">
      <React.Fragment key={attempt}>{children(attempt)}</React.Fragment>

      <div
        aria-hidden={!isLoading}
        className={`absolute inset-0 z-20 flex items-center justify-center pointer-events-none transition-opacity duration-300 ${
          isLoading ? "opacity-100" : "opacity-0 invisible"
        }`}
      >
        {/* Before the first frame: the thumbnail instead of a black box */}
        {!hasStarted && poster && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={poster} alt="" className="absolute inset-0 w-full h-full object-contain" />
        )}
        {!hasStarted && <div className="absolute inset-0 bg-black/50" />}

        <div role="status" className="relative flex flex-col items-center gap-4">
          <div
            className="w-14 h-14 sm:w-16 sm:h-16 rounded-full animate-spin motion-reduce:[animation-duration:2.5s]"
            style={{
              background: "conic-gradient(from 0deg, rgba(255,255,255,0.18) 0deg, #267298 120deg, #4DB2E0 250deg, #ffffff 320deg, rgba(255,255,255,0.18) 321deg)",
              WebkitMask: "radial-gradient(farthest-side, transparent calc(100% - 4px), #000 calc(100% - 3px))",
              mask: "radial-gradient(farthest-side, transparent calc(100% - 4px), #000 calc(100% - 3px))",
            }}
          />

          {/* The spinner stands alone on screen; the wording is only for screen readers until loading is slow */}
          <span
            className={
              isSlow
                ? "font-manrope text-[11px] sm:text-xs font-semibold uppercase tracking-[0.2em] text-white/90 text-center px-4 drop-shadow-md"
                : "sr-only"
            }
          >
            {isSlow ? "Taking longer than usual" : "Loading video"}
          </span>

          {isSlow && (
            <button
              type="button"
              onClick={retry}
              className="pointer-events-auto inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-[#267298] border border-white/25 text-white font-manrope text-xs font-semibold backdrop-blur-md transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Try again
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
