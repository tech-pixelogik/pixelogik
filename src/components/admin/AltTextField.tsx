"use client";

import React from "react";
import { Accessibility } from "lucide-react";

export interface AltTextFieldProps {
  label?: string;
  helperText?: string;
  /** Current alternative text */
  value: string;
  onChange: (val: string) => void;
  /** Controls wording only: images get "Alt Text", videos get "Video Description" */
  mediaType?: "image" | "video";
  placeholder?: string;
  className?: string;
}

const RECOMMENDED_MAX = 125;

/**
 * Standard admin "Alternative Text" input for images and videos (SEO + accessibility).
 * Plain text only; saved as `alt` next to the media URL.
 */
export default function AltTextField({
  label,
  helperText,
  value,
  onChange,
  mediaType = "image",
  placeholder,
  className = "",
}: AltTextFieldProps) {
  const isVideo = mediaType === "video";
  const text = value || "";
  const overLimit = text.length > RECOMMENDED_MAX;

  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <label className="flex items-center gap-1.5 text-[13px] sm:text-xs font-semibold text-zinc-700">
          <Accessibility size={13} className="text-[#267298]" />
          {label || (isVideo ? "Video Alt Text (Description)" : "Image Alt Text")}
        </label>
        <span className={`text-[11px] sm:text-[10px] font-medium ${overLimit ? "text-amber-600" : "text-zinc-400"}`}>
          {text.length}/{RECOMMENDED_MAX}
        </span>
      </div>
      <input
        type="text"
        value={text}
        onChange={(e) => onChange(e.target.value)}
        placeholder={
          placeholder ||
          (isVideo
            ? "e.g. Aerial footage of a film crew shooting on a desert set"
            : "e.g. Product photographer adjusting studio lights for a watch shoot")
        }
        className="w-full px-3 py-2 bg-white border border-zinc-200 hover:border-zinc-300 focus:border-[#267298] focus:ring-2 focus:ring-[#267298]/15 rounded-lg text-[14px] sm:text-sm text-zinc-900 placeholder:text-zinc-400 outline-none transition-all"
      />
      <p className="text-[13px] sm:text-xs text-zinc-400 leading-normal">
        {helperText ||
          (isVideo
            ? "Briefly describe the video for search engines and screen readers."
            : "Describe what is in the image for search engines and screen readers. Leave blank for decorative images.")}
      </p>
    </div>
  );
}
