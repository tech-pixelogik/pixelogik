"use client";

import { useEffect, useState } from "react";

/**
 * Home page video loading order, as a chain of stages:
 *   "hero"     — hero video has its first seconds buffered → services video 1 may load
 *   "services" — services video 1 has its first seconds buffered → CTA video may prefetch its start
 * Each stage releases anyway after a safety timeout so a slow or missing video never blocks the rest.
 */
export type VideoStage = "hero" | "services";

/** Seconds of video that must be buffered before the next stage may load */
export const VIDEO_BUFFER_SECONDS = 3;

/** Safety net: release a stage anyway if its video is slow or missing */
const STAGE_TIMEOUT_MS = 5000;

const readyStages = new Set<VideoStage>();
const listeners = new Map<VideoStage, Set<() => void>>();

export function markStageReady(stage: VideoStage) {
  if (readyStages.has(stage)) return;
  readyStages.add(stage);
  listeners.get(stage)?.forEach((fn) => fn());
  listeners.delete(stage);
}

/** True once the given stage has buffered enough for the next videos to start loading */
export function useStageReady(stage: VideoStage): boolean {
  const [ready, setReady] = useState(readyStages.has(stage));

  useEffect(() => {
    if (readyStages.has(stage)) {
      setReady(true);
      return;
    }
    const onReady = () => setReady(true);
    if (!listeners.has(stage)) listeners.set(stage, new Set());
    listeners.get(stage)!.add(onReady);
    const timer = setTimeout(() => markStageReady(stage), STAGE_TIMEOUT_MS);
    return () => {
      listeners.get(stage)?.delete(onReady);
      clearTimeout(timer);
    };
  }, [stage]);

  return ready;
}

/** Seconds buffered ahead of the current playback position */
export function bufferedAhead(video: HTMLVideoElement): number {
  const t = video.currentTime;
  for (let i = 0; i < video.buffered.length; i++) {
    if (video.buffered.start(i) <= t + 0.25 && video.buffered.end(i) >= t) {
      return video.buffered.end(i) - t;
    }
  }
  return 0;
}

/** Calls onReady once the video has its first seconds buffered; returns a cleanup function */
export function watchInitialBuffer(video: HTMLVideoElement, onReady: () => void): () => void {
  const events = ["progress", "canplaythrough", "playing", "timeupdate", "loadeddata"] as const;
  const check = () => {
    const remaining = video.duration > 0 ? video.duration - video.currentTime : VIDEO_BUFFER_SECONDS;
    // A paused preload may stop short of the target, so for paused videos "can play through" also counts
    const pausedAndEnough = video.paused && video.readyState >= 4;
    if (bufferedAhead(video) >= Math.min(VIDEO_BUFFER_SECONDS, remaining - 0.1) || pausedAndEnough) {
      cleanup();
      onReady();
    }
  };
  const cleanup = () => events.forEach((evt) => video.removeEventListener(evt, check));
  events.forEach((evt) => video.addEventListener(evt, check));
  check();
  return cleanup;
}
