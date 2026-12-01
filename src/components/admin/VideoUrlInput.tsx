"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import { resolveVideoSource } from "@/lib/media/video";
import { Video, Eye, EyeOff, FolderGit2, Globe, Camera, Loader2, Check, AlertCircle } from "lucide-react";
import {
  extractVideoThumbnail,
  drawVideoFrame,
  frameCanvasToDataUrl,
  captureVimeoTopQualityFrame,
} from "@/lib/media/videoThumbnail";
import { uploadExtractedFrameToFirebase } from "@/lib/upload/lazyUpload";

// Player (and hls.js) is only fetched once the preview is opened
const UniversalVideoPlayer = dynamic(() => import("@/components/media/UniversalVideoPlayer"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center gap-1.5 text-white/50 text-xs">
      <Loader2 size={13} className="animate-spin" />
      <span>Loading player...</span>
    </div>
  ),
});

export interface VideoUrlInputProps {
  label?: string;
  helperText?: string;
  value: string;
  onChange: (val: string) => void;
  onFocus?: () => void;
  placeholder?: string;
  className?: string;
  isActive?: boolean;
  required?: boolean;
  error?: string;
  uploadFolder?: string;
  onCaptureFrame?: (dataUrl: string, timestamp: number) => void;
}

export default function VideoUrlInput({
  label = "Video URL / Path",
  helperText,
  value,
  onChange,
  onFocus,
  placeholder = "Paste Vimeo ID (e.g. 1192975907), Vimeo link, YouTube, or file path",
  className = "",
  isActive = false,
  required = false,
  error,
  uploadFolder = "posters",
  onCaptureFrame,
}: VideoUrlInputProps) {
  const [showPreview, setShowPreview] = useState(false);
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const [playerTime, setPlayerTime] = useState(0);
  const [isCapturing, setIsCapturing] = useState(false);
  const [justCaptured, setJustCaptured] = useState(false);
  const [captureError, setCaptureError] = useState<string | null>(null);

  const videoInfo = resolveVideoSource(value);
  const hasValue = Boolean(value && value.trim());

  const formatTime = (sec: number) => {
    if (isNaN(sec) || sec < 0) sec = 0;
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  const handleCaptureCurrentFrame = async () => {
    if (!onCaptureFrame) return;
    setIsCapturing(true);
    setJustCaptured(false);
    setCaptureError(null);

    try {
      let frame: string | null = null;
      let t = 0;

      const vid = videoRef.current;
      const hasLiveFrame = Boolean(vid && vid.videoWidth > 0);
      const currentSec = hasLiveFrame && vid ? vid.currentTime : playerTime;

      // Vimeo: the preview plays a small adaptive stream, so never copy pixels from it.
      // Re-read the exact moment from the best source (top MP4 / top HLS level) instead.
      if (videoInfo.type === "vimeo" && videoInfo.videoId) {
        try {
          const hq = await captureVimeoTopQualityFrame(videoInfo.videoId, currentSec <= 0.1 ? "first" : currentSec);
          frame = hq.dataUrl;
          t = hq.timestamp;
        } catch (hqErr) {
          console.warn("Top-quality Vimeo capture failed, using the preview frame:", hqErr);
        }
      }

      if (!frame && vid && hasLiveFrame) {
        // Direct video files (and last-resort fallback): native resolution of the playing video
        frame = frameCanvasToDataUrl(drawVideoFrame(vid));
        t = vid.currentTime <= 0.1 ? 0 : Math.round(vid.currentTime * 10) / 10;
      }

      // Fallback
      if (!frame) {
        const res = await extractVideoThumbnail(value, playerTime || "first");
        if (!res?.dataUrl) throw new Error("Could not capture a frame from this video.");
        frame = res.dataUrl;
        t = res.timestamp;
      }

      // Compress to WebP and upload to Firebase. If this fails, report it rather
      // than handing back the raw base64 frame (which would end up in Supabase).
      const firebaseUrl = await uploadExtractedFrameToFirebase(frame, {
        folder: uploadFolder,
        filename: `frame-${Date.now()}.jpg`,
      });

      setJustCaptured(true);
      onCaptureFrame(firebaseUrl, t);
      setTimeout(() => setJustCaptured(false), 2000);
    } catch (err: any) {
      console.warn("Capture from player failed:", err);
      setCaptureError(err?.message || "Failed to capture and upload the frame. Please try again.");
    } finally {
      setIsCapturing(false);
    }
  };

  const getSourceIcon = () => {
    switch (videoInfo.type) {
      case "youtube":
        return (
          <svg className="w-3 h-3 text-red-600 fill-current" viewBox="0 0 24 24">
            <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
          </svg>
        );
      case "vimeo":
        return <Video size={12} className="text-sky-600" />;
      case "project":
        return <FolderGit2 size={12} className="text-emerald-600" />;
      default:
        return <Globe size={12} className="text-indigo-600" />;
    }
  };

  return (
    <div className={`space-y-1.5 ${className}`}>
      {/* Header with Label and Dynamic Type Badge */}
      <div className="flex items-center justify-between gap-2 min-h-[22px]">
        <label
          className={`block text-xs font-semibold whitespace-nowrap transition-colors ${
            error ? "text-red-600" : isActive ? "text-[#267298]" : "text-zinc-700"
          }`}
        >
          {label}
          {required && <span className="text-red-500 font-bold ml-1" title="Required">*</span>}
        </label>

        {hasValue && (
          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold whitespace-nowrap animate-in fade-in zoom-in-95 duration-150 ${videoInfo.badge.bg} ${videoInfo.badge.text} ${videoInfo.badge.border}`}
            >
              {getSourceIcon()}
              <span>
                {videoInfo.type === "vimeo"
                  ? `Vimeo${videoInfo.videoId ? ` (ID: ${videoInfo.videoId})` : ""}`
                  : videoInfo.label}
              </span>
            </span>

            <button
              type="button"
              onClick={() => setShowPreview(!showPreview)}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-100 hover:bg-zinc-200 text-zinc-600 text-[11px] font-medium whitespace-nowrap transition-all active:scale-95 cursor-pointer shrink-0"
              title="Toggle live video preview"
            >
              {showPreview ? <EyeOff size={11} /> : <Eye size={11} />}
              <span>{showPreview ? "Hide Preview" : "Preview"}</span>
            </button>
          </div>
        )}
      </div>

      {/* Input box */}
      <div className="relative">
        <input
          type="text"
          value={value || ""}
          onFocus={onFocus}
          onChange={(e) => onChange(e.target.value.trim())}
          placeholder={placeholder}
          className={`w-full bg-zinc-50 hover:bg-white focus:bg-white border rounded-xl px-3.5 h-10 font-mono text-xs text-zinc-900 leading-relaxed focus:outline-none transition-all ${
            error
              ? "border-red-400 ring-2 ring-red-400/15 bg-white"
              : isActive
              ? "border-[#267298] ring-2 ring-[#267298]/15 bg-white"
              : "border-zinc-200 hover:border-zinc-300"
          }`}
        />
      </div>

      {/* Error or Helper text */}
      {error ? (
        <p className="text-[12px] sm:text-xs text-red-500 font-medium leading-normal flex items-center gap-1">
          <AlertCircle size={12} className="shrink-0 text-red-500" />
          <span>{error}</span>
        </p>
      ) : helperText ? (
        <p className="text-[13px] sm:text-xs text-zinc-400 leading-normal">
          {helperText}
        </p>
      ) : null}

      {/* Live Preview Container */}
      {showPreview && hasValue && (
        <div className="mt-2.5 p-3 rounded-xl border border-zinc-200 bg-zinc-900 shadow-inner animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-zinc-800 text-[13px] sm:text-xs text-zinc-400">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-semibold text-white">Live Video Test</span>
              <span className="text-[11px] sm:text-[10px] text-zinc-400">({videoInfo.label})</span>
            </div>

            {onCaptureFrame && (
              <button
                type="button"
                onClick={handleCaptureCurrentFrame}
                disabled={isCapturing}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[12px] sm:text-[11px] font-semibold transition-all active:scale-95 shadow-xs cursor-pointer ${
                  justCaptured
                    ? "bg-emerald-600 text-white"
                    : "bg-[#267298] hover:bg-[#1a4f6a] text-white"
                }`}
                title="Capture currently playing frame as thumbnail"
              >
                {isCapturing ? (
                  <>
                    <Loader2 size={11} className="animate-spin" />
                    <span>Capturing...</span>
                  </>
                ) : justCaptured ? (
                  <>
                    <Check size={11} />
                    <span>Captured!</span>
                  </>
                ) : (
                  <>
                    <Camera size={11} />
                    <span>Capture Frame ({formatTime(playerTime)})</span>
                  </>
                )}
              </button>
            )}
          </div>

          {captureError && (
            <p className="mb-2 text-[12px] sm:text-xs text-red-400 font-medium leading-normal flex items-center gap-1">
              <AlertCircle size={12} className="shrink-0" />
              <span>{captureError}</span>
            </p>
          )}

          <div className="relative aspect-video w-full rounded-lg overflow-hidden bg-black flex items-center justify-center">
            <UniversalVideoPlayer
              src={value}
              variant="lightbox"
              controls={true}
              autoPlay={false}
              muted={true}
              videoRef={videoRef}
              maxQuality
              onTimeUpdate={(e) => setPlayerTime(e.currentTarget.currentTime)}
              className="w-full h-full"
            />
          </div>
        </div>
      )}
    </div>
  );
}
