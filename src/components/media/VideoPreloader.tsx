"use client";

import { useEffect, useRef } from "react";
import { extractVimeoId } from "@/lib/media/vimeo";
import { getStartTargetHeight, pickHeightAtOrAboveIndex } from "@/lib/media/hlsStartQuality";

export interface VideoPreloaderProps {
  /**
   * List of Vimeo URLs, numeric IDs, or direct video sources to preload
   * lightweight initial segments for during idle time.
   */
  videoSources?: (string | undefined | null)[];
}

// Global in-memory set to prevent duplicate preloads across page navigations
const preloadedUrls = new Set<string>();

/**
 * Parses an HLS Master M3U8 string to extract the sub-playlist URL at or above the target height,
 * the same level HlsVideoPlayer will pick for its first chunk.
 */
function findStartStreamUrl(masterM3u8: string, baseUrl: string, targetHeight: number): string | null {
  const lines = masterM3u8.split("\n");
  const streamUris: string[] = [];
  const streamHeights: number[] = [];
  let pendingHeight: number | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    if (line.startsWith("#EXT-X-STREAM-INF:")) {
      const resMatch = line.match(/RESOLUTION=(\d+)x(\d+)/i);
      pendingHeight = resMatch ? parseInt(resMatch[2], 10) : 0;
    } else if (pendingHeight !== null && line && !line.startsWith("#")) {
      streamUris.push(line);
      streamHeights.push(pendingHeight);
      pendingHeight = null;
    }
  }

  const targetIndex = pickHeightAtOrAboveIndex(streamHeights, targetHeight);
  if (targetIndex === -1) return null;

  try {
    return new URL(streamUris[targetIndex], baseUrl).href;
  } catch {
    return null;
  }
}

/**
 * Parses an HLS sub-playlist M3U8 string to extract the initialization segment
 * (if fMP4) and the first 3-second video media segment.
 */
function extractInitialSegmentUrls(subM3u8: string, baseUrl: string, maxSegments = 1): string[] {
  const segmentUrls: string[] = [];
  const lines = subM3u8.split("\n");
  let mediaSegmentCount = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    // Check for fMP4 init map (#EXT-X-MAP:URI="...")
    if (line.startsWith("#EXT-X-MAP:")) {
      const uriMatch = line.match(/URI=["']?([^"']+)["']?/i);
      if (uriMatch && uriMatch[1]) {
        try {
          segmentUrls.push(new URL(uriMatch[1], baseUrl).href);
        } catch {}
      }
    }

    // Media segment lines (not comments and not empty)
    if (line && !line.startsWith("#")) {
      try {
        segmentUrls.push(new URL(line, baseUrl).href);
        mediaSegmentCount++;
        if (mediaSegmentCount >= maxSegments) {
          break;
        }
      } catch {}
    }
  }

  return segmentUrls;
}

/**
 * Preloads the first chunk (same start quality as HlsVideoPlayer: 240p / 480p / 720p by connection) for given video sources
 * in the background during idle time without blocking the main thread or consuming heavy bandwidth.
 */
export default function VideoPreloader({ videoSources = [] }: VideoPreloaderProps) {
  const hasExecutedRef = useRef(false);

  useEffect(() => {
    if (hasExecutedRef.current || !videoSources || videoSources.length === 0) return;
    hasExecutedRef.current = true;

    // 1. Check if user enabled Data Saver mode on their device / network
    if (typeof navigator !== "undefined" && "connection" in navigator) {
      const conn = (navigator as any).connection;
      if (conn?.saveData) {
        return; // Respect user's data-saving preferences
      }
    }

    // 2. Schedule background preloading during idle time
    const executePreload = async () => {
      for (const rawSource of videoSources) {
        if (!rawSource) continue;
        const videoId = extractVimeoId(rawSource) || rawSource;

        if (preloadedUrls.has(videoId)) continue;
        preloadedUrls.add(videoId);

        try {
          // A. Fetch stream metadata from playback API route
          const playbackRes = await fetch(`/api/vimeo/playback?videoId=${encodeURIComponent(videoId)}`, {
            cache: "force-cache",
          });
          if (!playbackRes.ok) continue;

          const playback = await playbackRes.json();
          if (!playback?.hlsUrl) continue;

          // B. Pre-warm poster thumbnail in browser image cache
          if (playback.posterUrl) {
            const img = new Image();
            img.src = playback.posterUrl;
          }

          // C. Fetch Master M3U8 Playlist
          const masterRes = await fetch(playback.hlsUrl, { cache: "force-cache" });
          if (!masterRes.ok) continue;
          const masterText = await masterRes.text();

          // D. Locate the sub-stream HlsVideoPlayer will start on
          const subStreamUrl = findStartStreamUrl(masterText, playback.hlsUrl, getStartTargetHeight());
          if (!subStreamUrl) continue;

          // E. Fetch that Media Sub-playlist
          const subRes = await fetch(subStreamUrl, { cache: "force-cache" });
          if (!subRes.ok) continue;
          const subText = await subRes.text();

          // F. Extract and prefetch the Init Segment + 1st Video Chunk (first ~3 seconds, ~600KB-900KB)
          const chunkUrls = extractInitialSegmentUrls(subText, subStreamUrl, 1);
          for (const chunkUrl of chunkUrls) {
            fetch(chunkUrl, { mode: "cors", cache: "force-cache" }).catch(() => {});
          }
        } catch {
          // Graceful silent fail on background preload
        }
      }
    };

    // 2. Schedule background preloading strictly after window load and during idle time
    const schedulePreload = () => {
      if (typeof window !== "undefined" && "requestIdleCallback" in window) {
        (window as any).requestIdleCallback(executePreload, { timeout: 4000 });
      } else {
        setTimeout(executePreload, 2500);
      }
    };

    if (typeof document !== "undefined") {
      if (document.readyState === "complete") {
        schedulePreload();
      } else {
        window.addEventListener("load", schedulePreload, { once: true });
        return () => window.removeEventListener("load", schedulePreload);
      }
    }
  }, [videoSources]);

  return null;
}
