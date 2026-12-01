"use client";

import React, { useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { uploadFileToFirebase } from "@/lib/upload/lazyUpload";

type Props = {
  value: string;
  onChange: (url: string) => void;
  /** Shown in the preview when no custom favicon is set. */
  fallbackSrc: string;
};

export default function FaviconField({ value, onChange, fallbackSrc }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const result = await uploadFileToFirebase(file, {
        folder: "site/favicon",
        autoCompress: true,
        compressionOptions: { maxSizeMB: 0.2, maxWidthOrHeight: 512, fileType: "image/png", initialQuality: 0.95 },
      });
      if (result.url) onChange(result.url);
    } catch (err) {
      console.error("Favicon upload error:", err);
      alert("Error uploading favicon. Please try again.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="p-6 rounded-2xl bg-zinc-50 border border-zinc-200/80 space-y-4">
      <div>
        <h3 className="text-[15px] sm:text-sm font-semibold text-zinc-900">Site Favicon</h3>
        <p className="text-[13px] sm:text-xs text-zinc-500 mt-0.5">
          The small icon shown in browser tabs, bookmarks and home-screen shortcuts. Use a square image (PNG, WebP or SVG, at least 192×192).
        </p>
      </div>

      <div className="flex items-center gap-4">
        <div className="w-16 h-16 rounded-xl bg-white border border-zinc-200 flex items-center justify-center overflow-hidden shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value || fallbackSrc} alt="Favicon preview" className="w-10 h-10 object-contain" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleUpload} />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 h-9 px-4 bg-white border border-zinc-200 text-zinc-700 text-xs font-medium rounded-xl hover:bg-zinc-100 transition-all cursor-pointer disabled:opacity-60"
          >
            {uploading ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} />}
            {value ? "Replace favicon" : "Upload favicon"}
          </button>
          {value && (
            <button
              type="button"
              onClick={() => onChange("")}
              className="inline-flex items-center gap-2 h-9 px-3 text-xs font-medium text-red-600 rounded-xl hover:bg-red-50 transition-all cursor-pointer"
            >
              <Trash2 size={14} />
              Reset to default
            </button>
          )}
        </div>
      </div>
      <p className="text-[13px] sm:text-xs text-zinc-400">
        Browsers cache favicons heavily, so a change can take a while to appear in open tabs.
      </p>
    </div>
  );
}
