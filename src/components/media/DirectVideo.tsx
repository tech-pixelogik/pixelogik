"use client";

import React, { useEffect, useRef } from "react";
import type Hls from "hls.js";
import { pickStartLevel } from "@/lib/media/hlsStartQuality";

export interface DirectVideoProps {
  /** Direct video file link (e.g. a Vimeo direct MP4 link) or an HLS .m3u8 stream */
  src: string;
  poster?: string;
  autoPlay?: boolean;
  loop?: boolean;
  preload?: "auto" | "metadata" | "none";
  className?: string;
  videoRef?: React.RefObject<HTMLVideoElement>;
  onPlaying?: () => void;
}

const isHlsSource = (url: string) => /\.m3u8(\?|#|$)/i.test(url);

/**
 * Plays a direct video link in a plain muted, inline <video>.
 * MP4 files are loaded by the browser itself. .m3u8 streams go through hls.js (loaded on demand) so the
 * first chunk follows the shared 240p / 480p / 720p start rule instead of the browser's native HLS,
 * which starts on its lowest variant; browsers without MSE (older iOS) still use native HLS.
 */
export default function DirectVideo({
  src,
  poster,
  autoPlay = true,
  loop = true,
  preload = "auto",
  className = "",
  videoRef,
  onPlaying,
}: DirectVideoProps) {
  const localRef = useRef<HTMLVideoElement>(null);
  const ref = videoRef || localRef;
  const isHls = isHlsSource(src);

  // Latest autoPlay for the async HLS setup, without re-creating the stream when it toggles
  const autoPlayRef = useRef(autoPlay);
  useEffect(() => {
    autoPlayRef.current = autoPlay;
  }, [autoPlay]);

  // React does not reliably set `muted` as an attribute, which browsers require for autoplay
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    video.muted = true;
    video.defaultMuted = true;
    if (autoPlay) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [src, autoPlay, ref]);

  // HLS streams: attach hls.js and choose the first chunk's quality before anything downloads
  useEffect(() => {
    const video = ref.current;
    if (!video || !src || !isHlsSource(src)) return;

    let hls: Hls | null = null;
    let cancelled = false;

    const playWithNativeHls = () => {
      video.src = src;
      if (autoPlayRef.current) video.play().catch(() => {});
    };

    import("hls.js").then(({ default: HlsJs }) => {
      if (cancelled) return;
      if (!HlsJs.isSupported()) {
        playWithNativeHls();
        return;
      }

      const instance = new HlsJs({
        capLevelToPlayerSize: true,
        // Wait for MANIFEST_PARSED to pick the start level, and skip the lowest-quality bandwidth test
        autoStartLoad: false,
        testBandwidth: false,
      });
      hls = instance;

      instance.on(HlsJs.Events.MANIFEST_PARSED, (_event, data) => {
        const startIndex = pickStartLevel(data.levels, video);
        if (startIndex !== -1) instance.startLevel = startIndex;
        instance.startLoad();
        if (autoPlayRef.current) video.play().catch(() => {});
      });

      instance.on(HlsJs.Events.ERROR, (_event, data) => {
        if (!data.fatal) return;
        if (data.type === HlsJs.ErrorTypes.NETWORK_ERROR) {
          instance.startLoad();
        } else if (data.type === HlsJs.ErrorTypes.MEDIA_ERROR) {
          instance.recoverMediaError();
        } else {
          // Unrecoverable in hls.js: hand the stream to the browser's own HLS support
          instance.destroy();
          hls = null;
          playWithNativeHls();
        }
      });

      instance.loadSource(src);
      instance.attachMedia(video);
    });

    return () => {
      cancelled = true;
      hls?.destroy();
    };
  }, [src, ref]);

  if (!src) return null;

  return (
    <video
      ref={ref}
      // HLS sources are attached in the effect above; setting src here would start native HLS at its lowest variant
      src={isHls ? undefined : src}
      poster={poster || undefined}
      autoPlay={autoPlay}
      loop={loop}
      muted
      playsInline
      preload={preload}
      onPlaying={onPlaying}
      className={`w-full h-full object-cover ${className}`}
      style={{ objectFit: "cover", objectPosition: "center" }}
    />
  );
}
