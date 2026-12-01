"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  X,
  Camera,
  Play,
  Pause,
  RotateCcw,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  AlertCircle,
  Sparkles,
  Check,
} from "lucide-react";
import { resolveVideoSource } from "@/lib/media/video";
import {
  extractVideoThumbnail,
  drawVideoFrame,
  frameCanvasToDataUrl,
  pickHighestQualityMp4,
  captureVimeoTopQualityFrame,
  getTopQualitySources,
  attachHlsAtTopLevel,
} from "@/lib/media/videoThumbnail";

export interface VideoFrameSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  videoUrl: string;
  currentThumbnail?: string;
  onSelectFrame: (dataUrl: string, timestamp: number) => void;
}

export default function VideoFrameSelectorModal({
  isOpen,
  onClose,
  videoUrl,
  currentThumbnail,
  onSelectFrame,
}: VideoFrameSelectorModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [streamUrl, setStreamUrl] = useState<string>("");
  const [isLoadingStream, setIsLoadingStream] = useState<boolean>(true);
  const [streamError, setStreamError] = useState<string | null>(null);
  // HLS master playlist to play through hls.js (only when a Vimeo video has no progressive MP4)
  const [hlsMasterUrl, setHlsMasterUrl] = useState<string>("");
  // Best picture height Vimeo offers for this video (0 = unknown)
  const topHeightRef = useRef<number>(0);
  // HLS only: true once a top-quality fragment is buffered (the picture stays hidden until then)
  const [topReady, setTopReady] = useState<boolean>(true);

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [isCapturing, setIsCapturing] = useState<boolean>(false);
  const [capturedSuccess, setCapturedSuccess] = useState<boolean>(false);

  const [manualInput, setManualInput] = useState<string>("");

  const sourceInfo = resolveVideoSource(videoUrl);

  // Format seconds to MM:SS.s
  const formatTime = (sec: number, showTenths = true) => {
    if (isNaN(sec) || sec < 0) sec = 0;
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    const tenths = Math.floor((sec % 1) * 10);
    const base = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    return showTenths ? `${base}.${tenths}` : base;
  };

  // Parse MM:SS or seconds to number
  const parseTimeToSeconds = (input: string): number | null => {
    const clean = input.trim();
    if (!clean) return null;
    if (clean.includes(":")) {
      const parts = clean.split(":");
      if (parts.length === 2) {
        const mins = parseFloat(parts[0]);
        const secs = parseFloat(parts[1]);
        if (!isNaN(mins) && !isNaN(secs)) {
          return mins * 60 + secs;
        }
      }
    } else {
      const num = parseFloat(clean);
      if (!isNaN(num)) return num;
    }
    return null;
  };

  // Fetch direct playback stream for Vimeo or direct videos
  useEffect(() => {
    if (!isOpen || !videoUrl) return;

    let isMounted = true;
    setIsLoadingStream(true);
    setStreamError(null);
    setCurrentTime(0);
    setIsPlaying(false);
    setHlsMasterUrl("");
    topHeightRef.current = 0;

    async function loadStream() {
      try {
        if (sourceInfo.type === "vimeo" && sourceInfo.videoId) {
          const res = await fetch(`/api/vimeo/playback?videoId=${encodeURIComponent(sourceInfo.videoId)}`);
          if (res.ok) {
            const data = await res.json();
            topHeightRef.current = getTopQualitySources(data)[0]?.height || 0;
            const progressiveList = Array.isArray(data.allMp4s) ? data.allMp4s : [];
            // Highest-resolution progressive MP4 for the sharpest frame capture
            const mp4Link = pickHighestQualityMp4(progressiveList, data.mp4Url);
            if (mp4Link && isMounted) {
              setStreamUrl(mp4Link);
              if (data.duration) setDuration(data.duration);
              setIsLoadingStream(false);
              return;
            }

            // No progressive MP4: scrub the HLS stream locked to its top quality level
            if (data.hlsUrl && isMounted) {
              const probe = document.createElement("video");
              const nativeHls = Boolean(probe.canPlayType("application/vnd.apple.mpegurl"));
              if (nativeHls && data.hlsTopVariantUrl) {
                // Safari / iOS: a single-variant playlist can only play the top quality
                setStreamUrl(data.hlsTopVariantUrl);
              } else {
                setHlsMasterUrl(data.hlsUrl);
                setStreamUrl(data.hlsUrl);
              }
              if (data.duration) setDuration(data.duration);
              setIsLoadingStream(false);
              return;
            }
          }
        }

        // Direct video files or project videos
        if (sourceInfo.normalizedUrl) {
          // Direct HLS playlist (.m3u8, e.g. player.vimeo.com/external/…): never hand it to the browser's
          // own HLS player (Chrome now has one, and it starts at a low quality). Play it through hls.js
          // locked to the top level instead; only browsers without hls.js support fall back to native.
          if (/\.m3u8(\?|$)/i.test(sourceInfo.normalizedUrl)) {
            const { default: HlsLib } = await import("hls.js");
            if (HlsLib.isSupported() && isMounted) {
              setHlsMasterUrl(sourceInfo.normalizedUrl);
              setStreamUrl(sourceInfo.normalizedUrl);
              setIsLoadingStream(false);
              return;
            }
          }
          setStreamUrl(sourceInfo.normalizedUrl);
          setIsLoadingStream(false);
          return;
        }

        // Fallback
        setStreamUrl(videoUrl);
        setIsLoadingStream(false);
      } catch (err: any) {
        if (isMounted) {
          console.warn("Failed to load stream in modal:", err);
          setStreamError("Could not load direct video stream for frame scrubbing.");
          setIsLoadingStream(false);
        }
      }
    }

    loadStream();

    return () => {
      isMounted = false;
    };
  }, [isOpen, videoUrl, sourceInfo.type, sourceInfo.videoId, sourceInfo.normalizedUrl]);

  // Attach hls.js (locked to the top level) when the stream is an HLS master playlist
  useEffect(() => {
    if (!hlsMasterUrl || isLoadingStream) return;
    const vid = videoRef.current;
    if (!vid) return;

    let cancelled = false;
    let destroy: (() => void) | null = null;
    setTopReady(false);
    // Reveal the picture only once top-quality data is buffered (fallback: reveal after 10s)
    const revealTimer = window.setTimeout(() => setTopReady(true), 10000);
    attachHlsAtTopLevel(vid, hlsMasterUrl, -1, () => {
      window.clearTimeout(revealTimer);
      if (!cancelled) setTopReady(true);
    })
      .then((attached) => {
        if (cancelled) {
          attached.destroy();
          return;
        }
        destroy = attached.destroy;
        if (attached.topHeight) topHeightRef.current = attached.topHeight;
      })
      .catch((err) => {
        if (!cancelled) {
          console.warn("HLS scrubbing failed:", err);
          setStreamError("Could not load the video stream for frame scrubbing.");
        }
      });

    return () => {
      cancelled = true;
      window.clearTimeout(revealTimer);
      destroy?.();
    };
  }, [hlsMasterUrl, isLoadingStream]);

  // Handle Play / Pause toggle
  const togglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      vid.pause();
      setIsPlaying(false);
    }
  };

  // Seek video to exact time
  const seekTo = useCallback(
    (target: number) => {
      const vid = videoRef.current;
      if (!vid) return;
      const safeTime = Math.max(0, Math.min(target, duration || 9999));
      vid.currentTime = safeTime;
      setCurrentTime(safeTime);
      setManualInput(formatTime(safeTime));
    },
    [duration]
  );

  // Step backward / forward
  const stepTime = (delta: number) => {
    const vid = videoRef.current;
    if (!vid) return;
    if (!vid.paused) {
      vid.pause();
      setIsPlaying(false);
    }
    seekTo(vid.currentTime + delta);
  };

  // Jump to start (first frame)
  const jumpToStart = () => {
    const vid = videoRef.current;
    if (vid && !vid.paused) {
      vid.pause();
      setIsPlaying(false);
    }
    seekTo(0.05); // 0.05s ensures decoder renders first visible frame
  };

  // Jump to percentage
  const jumpToPercent = (pct: number) => {
    if (duration > 0) {
      seekTo(duration * pct);
    }
  };

  // Apply manual input
  const applyManualInput = () => {
    const parsed = parseTimeToSeconds(manualInput);
    if (parsed !== null) {
      seekTo(parsed);
    }
  };

  // Capture current video frame onto canvas
  const handleCaptureFrame = async () => {
    const vid = videoRef.current;
    if (!vid) return;

    setIsCapturing(true);
    setCapturedSuccess(false);

    try {
      // Ensure video is paused during capture
      if (!vid.paused) {
        vid.pause();
        setIsPlaying(false);
      }

      const capturedSec = vid.currentTime <= 0.1 ? 0 : Math.round(vid.currentTime * 10) / 10;

      // 1. If the scrub player is showing a lower picture than Vimeo offers, re-read this exact
      //    moment from the best source (top MP4 / top HLS level) so the frame is full quality.
      let dataUrl: string | null = null;
      if (
        sourceInfo.type === "vimeo" &&
        sourceInfo.videoId &&
        topHeightRef.current > 0 &&
        (vid.videoHeight || 0) < topHeightRef.current - 2
      ) {
        try {
          const hq = await captureVimeoTopQualityFrame(sourceInfo.videoId, capturedSec <= 0.1 ? "first" : vid.currentTime);
          dataUrl = hq.dataUrl;
        } catch (hqErr) {
          console.warn("Top-quality re-capture failed, using the scrub player frame:", hqErr);
        }
      }

      // 2. Otherwise draw straight from the video element (native resolution, up to 4K)
      if (!dataUrl) dataUrl = frameCanvasToDataUrl(drawVideoFrame(vid));

      setCapturedSuccess(true);
      setTimeout(() => {
        onSelectFrame(dataUrl, capturedSec);
        onClose();
      }, 300);
    } catch (canvasErr) {
      console.warn("Direct canvas draw failed, attempting fallback extractor:", canvasErr);
      try {
        const fallback = await extractVideoThumbnail(videoUrl, vid.currentTime);
        if (fallback?.dataUrl) {
          setCapturedSuccess(true);
          setTimeout(() => {
            onSelectFrame(fallback.dataUrl, fallback.timestamp);
            onClose();
          }, 300);
          return;
        }
      } catch (err: any) {
        setStreamError(err?.message || "Failed to capture frame from video.");
      }
    } finally {
      setIsCapturing(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[999999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-zinc-200 max-w-3xl w-full overflow-hidden flex flex-col max-h-[95vh] animate-in zoom-in-95 duration-200">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100 bg-zinc-50/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#267298]/10 text-[#267298] flex items-center justify-center shrink-0">
              <SlidersHorizontal size={16} />
            </div>
            <div>
              <h3 className="text-[15px] sm:text-base font-bold text-zinc-900 leading-tight">
                Select Exact Video Frame
              </h3>
              <p className="text-[12px] sm:text-[11px] text-zinc-500">
                Scrub the video timeline, step frame-by-frame, and capture the exact shot for your cover thumbnail.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-zinc-200/70 text-zinc-500 hover:text-zinc-800 flex items-center justify-center transition-all cursor-pointer"
            title="Close Frame Picker"
          >
            <X size={18} />
          </button>
        </div>

        {/* Video Player Display */}
        <div className="relative aspect-video w-full bg-black flex items-center justify-center overflow-hidden group select-none">
          {isLoadingStream ? (
            <div className="flex flex-col items-center gap-2 text-zinc-400">
              <Loader2 size={28} className="animate-spin text-[#267298]" />
              <span className="text-xs">Connecting video stream...</span>
            </div>
          ) : streamError ? (
            <div className="flex flex-col items-center gap-2 text-zinc-300 max-w-md text-center p-4">
              <AlertCircle size={28} className="text-amber-400" />
              <p className="text-xs">{streamError}</p>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                src={hlsMasterUrl ? undefined : streamUrl}
                crossOrigin="anonymous"
                playsInline
                preload="auto"
                onLoadedMetadata={(e) => {
                  const d = e.currentTarget.duration || 0;
                  setDuration(d);
                  // Seek to initial frame
                  e.currentTarget.currentTime = 0.05;
                }}
                onTimeUpdate={(e) => {
                  setCurrentTime(e.currentTarget.currentTime);
                  setManualInput(formatTime(e.currentTarget.currentTime));
                }}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onClick={togglePlay}
                className={`w-full h-full object-contain cursor-pointer transition-opacity duration-200 ${
                  hlsMasterUrl && !topReady ? "opacity-0" : "opacity-100"
                }`}
              />
              {hlsMasterUrl && !topReady && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-zinc-400 pointer-events-none">
                  <Loader2 size={28} className="animate-spin text-[#267298]" />
                  <span className="text-xs">Loading full-quality video...</span>
                </div>
              )}

              {/* Timestamp Badge Overlay */}
              <div className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-black/80 backdrop-blur-md text-white text-xs font-mono font-semibold tracking-wider border border-white/10 flex items-center gap-2 pointer-events-none">
                <span className={`w-2 h-2 rounded-full ${currentTime <= 0.1 ? "bg-amber-400" : "bg-emerald-400"} animate-pulse`} />
                <span>
                  {currentTime <= 0.1 ? "FIRST FRAME (00:00)" : `FRAME: ${formatTime(currentTime)}`}
                </span>
                <span className="opacity-50">/ {formatTime(duration, false)}</span>
              </div>

              {/* Click to Play / Pause Central Indicator */}
              <button
                type="button"
                onClick={togglePlay}
                className="absolute inset-0 flex items-center justify-center bg-transparent group-hover:bg-black/10 transition-colors cursor-pointer"
              >
                <div className="w-12 h-12 rounded-full bg-black/60 backdrop-blur-sm text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity transform group-hover:scale-105">
                  {isPlaying ? <Pause size={20} /> : <Play size={20} className="translate-x-0.5" />}
                </div>
              </button>
            </>
          )}
        </div>

        {/* Timeline Scrubber & Frame Stepper Controls */}
        <div className="p-4 sm:p-5 space-y-4 bg-white border-t border-zinc-100 overflow-y-auto">
          
          {/* Timeline Slider with Live Progress */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-600">
              <span className="font-mono text-zinc-900 font-bold">{formatTime(currentTime)}</span>
              <span className="text-[11px] text-zinc-400">Total: {formatTime(duration, false)}</span>
            </div>

            <div className="relative flex items-center">
              <input
                type="range"
                min={0}
                max={duration > 0 ? duration : 100}
                step={0.1}
                value={currentTime}
                disabled={duration <= 0 || isLoadingStream}
                onChange={(e) => seekTo(parseFloat(e.target.value))}
                className="w-full h-2.5 bg-zinc-200 rounded-lg appearance-none cursor-pointer accent-[#267298] focus:outline-none"
              />
            </div>
          </div>

          {/* Stepping Toolbar & Frame Jumps */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            
            {/* Fine Frame Stepping Buttons */}
            <div className="flex items-center bg-zinc-100 rounded-xl p-1 gap-1">
              {/* Start (First Frame) */}
              <button
                type="button"
                onClick={jumpToStart}
                disabled={isLoadingStream}
                className="h-8 px-2.5 rounded-lg bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-semibold shadow-2xs transition-all active:scale-95 flex items-center gap-1 cursor-pointer"
                title="Jump to very first frame (00:00)"
              >
                <RotateCcw size={12} className="text-[#267298]" />
                <span>00:00</span>
              </button>

              {/* -1.0s */}
              <button
                type="button"
                onClick={() => stepTime(-1.0)}
                disabled={isLoadingStream}
                className="h-8 px-2 rounded-lg hover:bg-white text-zinc-700 text-xs font-medium transition-all active:scale-95 cursor-pointer"
                title="Step backward 1 second"
              >
                -1s
              </button>

              {/* -0.1s (Single Frame Back) */}
              <button
                type="button"
                onClick={() => stepTime(-0.1)}
                disabled={isLoadingStream}
                className="h-8 px-2 rounded-lg hover:bg-white text-zinc-700 text-xs font-medium transition-all active:scale-95 flex items-center gap-0.5 cursor-pointer"
                title="Single frame backward (-0.1s)"
              >
                <ChevronLeft size={13} />
                <span>0.1s</span>
              </button>

              {/* Play / Pause */}
              <button
                type="button"
                onClick={togglePlay}
                disabled={isLoadingStream}
                className="h-8 w-8 rounded-lg bg-[#267298] hover:bg-[#1a4f6a] text-white flex items-center justify-center transition-all active:scale-95 shadow-xs cursor-pointer"
                title={isPlaying ? "Pause video" : "Play video"}
              >
                {isPlaying ? <Pause size={14} /> : <Play size={14} className="translate-x-0.2" />}
              </button>

              {/* +0.1s (Single Frame Forward) */}
              <button
                type="button"
                onClick={() => stepTime(0.1)}
                disabled={isLoadingStream}
                className="h-8 px-2 rounded-lg hover:bg-white text-zinc-700 text-xs font-medium transition-all active:scale-95 flex items-center gap-0.5 cursor-pointer"
                title="Single frame forward (+0.1s)"
              >
                <span>0.1s</span>
                <ChevronRight size={13} />
              </button>

              {/* +1.0s */}
              <button
                type="button"
                onClick={() => stepTime(1.0)}
                disabled={isLoadingStream}
                className="h-8 px-2 rounded-lg hover:bg-white text-zinc-700 text-xs font-medium transition-all active:scale-95 cursor-pointer"
                title="Step forward 1 second"
              >
                +1s
              </button>
            </div>

            {/* Manual Timestamp Input */}
            <div className="flex items-center gap-1.5 bg-zinc-100 rounded-xl p-1">
              <Clock size={13} className="text-zinc-400 ml-1.5" />
              <input
                type="text"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    applyManualInput();
                  }
                }}
                placeholder="MM:SS.s"
                className="w-20 h-7 bg-white border border-zinc-200 rounded-lg px-2 text-xs font-mono text-zinc-800 focus:outline-none focus:border-[#267298]"
              />
              <button
                type="button"
                onClick={applyManualInput}
                className="h-7 px-2.5 rounded-lg bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-medium border border-zinc-200 shadow-2xs transition-all active:scale-95 cursor-pointer"
              >
                Go
              </button>
            </div>

            {/* Quick Percentage Presets */}
            <div className="flex items-center gap-1">
              {[
                { label: "10%", val: 0.1 },
                { label: "25%", val: 0.25 },
                { label: "50%", val: 0.5 },
                { label: "75%", val: 0.75 },
                { label: "90%", val: 0.9 },
              ].map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => jumpToPercent(p.val)}
                  disabled={duration <= 0}
                  className="h-7 px-2 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-600 text-[11px] font-medium transition-all active:scale-95 disabled:opacity-40 cursor-pointer"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="flex items-center justify-between px-5 py-3.5 border-t border-zinc-100 bg-zinc-50">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-xl border border-zinc-200 hover:bg-zinc-100 text-zinc-700 text-xs sm:text-sm font-medium transition-all active:scale-95 cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleCaptureFrame}
            disabled={isCapturing || isLoadingStream}
            className={`inline-flex items-center gap-2 h-9 px-5 text-xs sm:text-sm font-semibold rounded-xl transition-all active:scale-95 shadow-sm cursor-pointer ${
              capturedSuccess
                ? "bg-emerald-600 text-white"
                : "bg-[#267298] hover:bg-[#1a4f6a] text-white disabled:opacity-50"
            }`}
          >
            {isCapturing ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>Capturing Frame...</span>
              </>
            ) : capturedSuccess ? (
              <>
                <Check size={14} />
                <span>Frame Captured!</span>
              </>
            ) : (
              <>
                <Camera size={14} />
                <span>
                  Capture Frame ({currentTime <= 0.1 ? "00:00" : formatTime(currentTime)})
                </span>
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
}
