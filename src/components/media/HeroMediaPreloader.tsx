"use client";

import { useEffect } from "react";
import VideoPreloader from "@/components/media/VideoPreloader";

export interface HeroMediaPreloaderProps {
  /** Hero poster thumbnails of other pages (About, Services, Portfolio) to warm in the image cache */
  posters?: (string | undefined | null)[];
  /** Hero video sources of other pages to warm the first low-bitrate segment for */
  videoSources?: (string | undefined | null)[];
}

// Keep decoded images referenced for the lifetime of the tab so the browser keeps them hot
const warmedPosters = new Map<string, HTMLImageElement>();

/**
 * Warms the hero poster images (and first video chunk) of the main inner pages while the user is on the
 * homepage, so that navigating to About / Services / Portfolio paints the poster instantly instead of a
 * black frame. Runs after window load during idle time so it never competes with the homepage itself.
 */
export default function HeroMediaPreloader({ posters = [], videoSources = [] }: HeroMediaPreloaderProps) {
  const posterKey = posters.filter(Boolean).join("|");

  useEffect(() => {
    const urls = posterKey ? posterKey.split("|") : [];
    if (urls.length === 0) return;

    const warm = () => {
      urls.forEach((url) => {
        if (warmedPosters.has(url)) return;
        const img = new Image();
        img.decoding = "sync";
        img.src = url;
        img.decode?.().catch(() => {});
        warmedPosters.set(url, img);
      });
    };

    const schedule = () => {
      if ("requestIdleCallback" in window) {
        (window as any).requestIdleCallback(warm, { timeout: 400 });
      } else {
        setTimeout(warm, 150);
      }
    };

    if (document.readyState === "complete") {
      schedule();
    } else {
      window.addEventListener("load", schedule, { once: true });
      return () => window.removeEventListener("load", schedule);
    }
  }, [posterKey]);

  return <VideoPreloader videoSources={videoSources} />;
}
