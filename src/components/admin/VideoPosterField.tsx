"use client";

import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Camera, SlidersHorizontal, Trash2, Upload, Loader2, Sparkles, AlertCircle } from "lucide-react";
import { extractVideoThumbnail } from "@/lib/media/videoThumbnail";
import { uploadFileToFirebase, uploadExtractedFrameToFirebase } from "@/lib/upload/lazyUpload";

// Scrubber modal is only fetched when "Scrub" is clicked
const VideoFrameSelectorModal = dynamic(() => import("@/components/admin/VideoFrameSelectorModal"), {
  ssr: false,
});

export interface VideoPosterFieldProps {
  label?: string;
  helperText?: string;
  /** Current poster / first-frame image (URL or data URL) */
  value: string;
  /** Called with the new poster and the captured timestamp (null for uploads / clears) */
  onChange: (val: string, timestamp: number | null) => void;
  /** Video source used for extraction and scrubbing */
  videoUrl: string;
  /** Firebase Storage folder for custom uploads */
  uploadFolder: string;
  /** Timestamp of the current frame, if the parent tracks it (e.g. captured via VideoUrlInput preview) */
  capturedTimestamp?: number | null;
  /** Automatically extract the first frame whenever the video URL changes */
  autoExtract?: boolean;
  className?: string;
}

/**
 * Standard admin "Video First Frame / Poster" card:
 * thumbnail + status on the left, Extract / Scrub / Upload / Remove actions on the right.
 */
export default function VideoPosterField({
  label = "Video First Frame / Poster",
  helperText = "Captured frame is shown while video starts to prevent black screen or video cover flash.",
  value,
  onChange,
  videoUrl,
  uploadFolder,
  capturedTimestamp,
  autoExtract = false,
  className = "",
}: VideoPosterFieldProps) {
  const [isExtracting, setIsExtracting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isFrameSelectorOpen, setIsFrameSelectorOpen] = useState(false);
  const [localTimestamp, setLocalTimestamp] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const timestamp = capturedTimestamp !== undefined ? capturedTimestamp : localTimestamp;
  const hasVideo = Boolean(videoUrl && videoUrl.trim());
  const hasPoster = Boolean(value && value.trim());

  // Keep latest value/onChange for the auto-extract effect without re-triggering it
  const latestRef = useRef({ value, onChange });
  latestRef.current = { value, onChange };

  const emit = (val: string, ts: number | null) => {
    setLocalTimestamp(ts);
    onChange(val, ts);
  };

  const handleExtractFirstFrame = async (url = videoUrl) => {
    if (!url || !url.trim()) {
      setError("Please provide a video URL or Vimeo ID first.");
      return;
    }
    setIsExtracting(true);
    setError(null);
    try {
      const res = await extractVideoThumbnail(url.trim(), "first", latestRef.current.value || undefined);
      if (res?.dataUrl) {
        setIsUploading(true);
        // Automatically compress and upload high-quality frame to Firebase Storage
        const firebaseUrl = await uploadExtractedFrameToFirebase(res.dataUrl, {
          folder: uploadFolder || "posters",
          filename: `poster-${Date.now()}.jpg`,
        });
        setLocalTimestamp(0);
        latestRef.current.onChange(firebaseUrl, 0);
      } else {
        setError("Could not extract first frame from this video source.");
      }
    } catch (err: any) {
      console.error("Error extracting first frame:", err);
      setError(err?.message || "Failed to extract and upload first frame.");
    } finally {
      setIsExtracting(false);
      setIsUploading(false);
    }
  };

  // Auto-extract when the video URL changes (and on mount when no poster exists yet)
  const prevVideoUrlRef = useRef<string | null>(null);
  useEffect(() => {
    if (!autoExtract) return;
    const url = (videoUrl || "").trim();
    const prev = prevVideoUrlRef.current;
    prevVideoUrlRef.current = url;
    const isInitial = prev === null;
    if (!url || url.length <= 3) return;
    if (isInitial && latestRef.current.value) return;
    if (!isInitial && url === prev) return;
    const t = setTimeout(() => handleExtractFirstFrame(url), 600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoUrl, autoExtract]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file (JPG, PNG, WEBP).");
      return;
    }
    setIsUploading(true);
    setUploadProgress(null);
    setError(null);
    try {
      const result = await uploadFileToFirebase(file, {
        folder: uploadFolder,
        autoCompress: true,
        compressionOptions: {
          maxSizeMB: 1.5,
          maxWidthOrHeight: 1920,
          fileType: "image/webp",
          initialQuality: 0.9,
        },
        onProgress: (p) => setUploadProgress(p),
      });
      if (result.url) emit(result.url, null);
    } catch (err: any) {
      console.error("Firebase upload error:", err);
      setError(err?.message || "Error uploading image. Please try again.");
    } finally {
      setIsUploading(false);
      setUploadProgress(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="flex items-center justify-between gap-2 min-h-[22px]">
        <label className="block text-[13px] sm:text-xs font-semibold text-zinc-700">{label}</label>
        {hasPoster && (
          <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] sm:text-[10px] font-semibold">
            {timestamp !== null
              ? `Frame at ${timestamp === 0 ? "0:00.0 (First Frame)" : `${timestamp}s`}`
              : "Frame Ready"}
          </span>
        )}
      </div>

      {/* Hidden file input for custom image upload */}
      <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept="image/*" className="hidden" />

      <div className="p-3 sm:p-3.5 bg-zinc-50 hover:bg-white border border-zinc-200 hover:border-zinc-300 rounded-xl transition-all flex flex-col gap-3">
        {/* Top: Thumbnail Preview & Status */}
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="relative w-28 sm:w-32 aspect-video rounded-lg overflow-hidden bg-zinc-200 border border-zinc-300/80 shrink-0 flex items-center justify-center shadow-2xs">
            {hasPoster ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={value} alt="Video First Frame" className="w-full h-full object-cover" />
            ) : isExtracting ? (
              <Loader2 size={18} className="animate-spin text-[#267298]" />
            ) : (
              <div className="flex flex-col items-center justify-center text-zinc-400 gap-1">
                <Camera size={18} />
                <span className="text-[10px] font-medium">No frame</span>
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-[13px] sm:text-xs font-semibold text-zinc-800">
              {hasPoster ? "First Frame Active" : "No Frame Selected"}
            </p>
            <p className="text-[12px] sm:text-[11px] text-zinc-500 mt-0.5 leading-normal">
              {hasPoster
                ? "Renders at 0ms before video plays."
                : "Extract first frame from video or scrub timeline."}
            </p>
          </div>
        </div>

        {/* Bottom: Actions Toolbar */}
        <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-zinc-200/70">
          <button
            type="button"
            onClick={() => handleExtractFirstFrame()}
            disabled={isExtracting || isUploading || !hasVideo}
            className="inline-flex items-center gap-1.5 h-8 px-3 bg-[#267298] hover:bg-[#1a4f6a] text-white text-[13px] sm:text-xs font-semibold rounded-lg shadow-xs transition-all active:scale-95 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
            title="Automatically extract and set first frame"
          >
            {isExtracting || isUploading ? (
              <>
                <Loader2 size={13} className="animate-spin" />
                <span>{isExtracting ? "Extracting…" : "Compressing & Uploading…"}</span>
              </>
            ) : (
              <>
                <Sparkles size={13} />
                <span>{hasPoster ? "Re-Extract 0.0s" : "Select First Frame (0.0s)"}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsFrameSelectorOpen(true)}
            disabled={isExtracting || !hasVideo}
            className="inline-flex items-center gap-1.5 h-8 px-2.5 bg-white hover:bg-zinc-100 text-zinc-700 text-[13px] sm:text-xs font-medium rounded-lg border border-zinc-200 transition-all active:scale-95 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
            title="Scrub video timeline"
          >
            <SlidersHorizontal size={12} className="text-[#267298]" />
            <span>Scrub</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="inline-flex items-center gap-1.5 h-8 px-2.5 bg-white hover:bg-zinc-100 text-zinc-700 text-[13px] sm:text-xs font-medium rounded-lg border border-zinc-200 transition-all active:scale-95 cursor-pointer"
            title="Upload image file"
          >
            {isUploading ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
            <span>{isUploading && uploadProgress !== null ? `${uploadProgress}%` : "Upload"}</span>
          </button>

          {hasPoster && (
            <button
              type="button"
              onClick={() => emit("", null)}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer sm:ml-auto"
              title="Remove frame"
            >
              <Trash2 size={13} />
              <span className="text-xs font-medium">Remove</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[12px] sm:text-[11px] mt-1">
          <AlertCircle size={13} className="shrink-0 text-amber-600" />
          <span>{error}</span>
        </div>
      )}

      {helperText && <p className="text-[13px] sm:text-xs text-zinc-400 leading-normal">{helperText}</p>}

      {isFrameSelectorOpen && (
        <VideoFrameSelectorModal
          isOpen={isFrameSelectorOpen}
          onClose={() => setIsFrameSelectorOpen(false)}
          videoUrl={videoUrl || ""}
          currentThumbnail={value}
          onSelectFrame={async (dataUrl, ts) => {
            setIsUploading(true);
            setError(null);
            try {
              const firebaseUrl = await uploadExtractedFrameToFirebase(dataUrl, {
                folder: uploadFolder || "posters",
                filename: `frame-${Date.now()}.jpg`,
              });
              emit(firebaseUrl, ts);
            } catch (uploadErr: any) {
              console.error("Error uploading scrubbed frame:", uploadErr);
              setError(uploadErr?.message || "Failed to compress and upload selected frame to Firebase.");
            } finally {
              setIsUploading(false);
            }
          }}
        />
      )}
    </div>
  );
}
