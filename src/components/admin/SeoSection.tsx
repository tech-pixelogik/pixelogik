"use client";

import React, { useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { uploadFileToFirebase } from "@/lib/upload/lazyUpload";
import { ROBOTS_OPTIONS, SEO_FORM_KEYS, TWITTER_CARD_OPTIONS } from "@/lib/seo/seo";

const INPUT =
  "w-full px-3.5 py-2.5 text-[15px] sm:text-sm bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:bg-white focus:border-[#267298] focus:ring-2 focus:ring-[#267298]/15 transition-all";
const LABEL = "block text-[13px] sm:text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1";
const HINT = "text-[13px] sm:text-xs text-zinc-400 mt-1";

type Props = {
  /** Editor form state; SEO values live under the shared `seo*` keys. */
  values: Record<string, string>;
  onChange: (key: string, value: string) => void;
  /** Section number shown in the eyebrow, e.g. "Section 6". */
  eyebrow: string;
  /** Public path of the page, e.g. "/about" — used for the search preview and canonical placeholder. */
  pagePath: string;
  /** What the page uses when a field is left blank. */
  defaultTitle: string;
  defaultDescription: string;
  uploadFolder?: string;
};

function Counter({ length, max }: { length: number; max: number }) {
  const over = length > max;
  return (
    <span className={`text-[12px] sm:text-[11px] font-medium tabular-nums ${over ? "text-amber-600" : "text-zinc-400"}`}>
      {length}/{max}
    </span>
  );
}

export default function SeoSection({
  values,
  onChange,
  eyebrow,
  pagePath,
  defaultTitle,
  defaultDescription,
  uploadFolder = "seo",
}: Props) {
  const k = SEO_FORM_KEYS;
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const title = values[k.metaTitle] || defaultTitle;
  const description = values[k.metaDescription] || defaultDescription;
  const canonical = values[k.canonicalUrl] || pagePath;
  const ogImage = values[k.ogImage];
  const host = (process.env.NEXT_PUBLIC_SITE_URL || "https://pixelogik.ae").replace(/^https?:\/\//, "");

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const result = await uploadFileToFirebase(file, {
        folder: uploadFolder,
        autoCompress: true,
        compressionOptions: { maxSizeMB: 1, maxWidthOrHeight: 1600, fileType: "image/webp", initialQuality: 0.9 },
      });
      if (result.url) onChange(k.ogImage, result.url);
    } catch (err) {
      console.error("SEO image upload error:", err);
      alert("Error uploading image. Please try again.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-6">
      <div className="pb-6 border-b border-zinc-100">
        <p className="text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 mb-1">{eyebrow}</p>
        <h2 className="text-[15px] sm:text-lg font-semibold text-zinc-900">SEO &amp; Social Sharing</h2>
        <p className="text-[15px] sm:text-sm text-zinc-500 mt-1 max-w-2xl">
          Controls how this page appears in Google results and when the link is shared. Blank fields fall back to the
          page defaults shown as placeholders.
        </p>
      </div>

      {/* Search result preview */}
      <div className="rounded-xl border border-zinc-100 bg-zinc-50/60 p-4">
        <p className="text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 mb-2">
          Search preview
        </p>
        <p className="text-[13px] text-zinc-500 truncate">
          {host}
          {canonical.startsWith("http") ? "" : canonical}
        </p>
        <p className="text-[18px] leading-snug text-[#1a0dab] truncate">{title}</p>
        <p className="text-[13px] text-zinc-600 line-clamp-2">{description}</p>
      </div>

      <div className="grid grid-cols-1 gap-5">
        <div>
          <div className="flex items-center justify-between">
            <label className={LABEL}>Meta Title</label>
            <Counter length={(values[k.metaTitle] || "").length} max={60} />
          </div>
          <input
            type="text"
            value={values[k.metaTitle] || ""}
            onChange={(e) => onChange(k.metaTitle, e.target.value)}
            placeholder={defaultTitle}
            className={INPUT}
          />
          <p className={HINT}>Shown as the clickable headline in search results. Aim for 50–60 characters.</p>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label className={LABEL}>Meta Description</label>
            <Counter length={(values[k.metaDescription] || "").length} max={160} />
          </div>
          <textarea
            rows={3}
            value={values[k.metaDescription] || ""}
            onChange={(e) => onChange(k.metaDescription, e.target.value)}
            placeholder={defaultDescription}
            className={`${INPUT} resize-y`}
          />
          <p className={HINT}>The summary under the headline in search results. Aim for 120–160 characters.</p>
        </div>

        <div>
          <label className={LABEL}>Keywords</label>
          <input
            type="text"
            value={values[k.keywords] || ""}
            onChange={(e) => onChange(k.keywords, e.target.value)}
            placeholder="video production abu dhabi, photography uae, ..."
            className={INPUT}
          />
          <p className={HINT}>Comma-separated. Minor ranking value today, but still used by some search engines.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className={LABEL}>Canonical URL</label>
            <input
              type="text"
              value={values[k.canonicalUrl] || ""}
              onChange={(e) => onChange(k.canonicalUrl, e.target.value)}
              placeholder={pagePath}
              className={INPUT}
            />
            <p className={HINT}>Leave blank to use this page&rsquo;s own address. Only change it for duplicate content.</p>
          </div>
          <div>
            <label className={LABEL}>Search Engine Visibility</label>
            <select
              value={values[k.robots] || "index, follow"}
              onChange={(e) => onChange(k.robots, e.target.value)}
              className={INPUT}
            >
              {ROBOTS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            <p className={HINT}>&ldquo;noindex&rdquo; hides the page from search results.</p>
          </div>
        </div>
      </div>

      {/* Social sharing */}
      <div className="pt-2 space-y-5">
        <p className="text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
          Social sharing (Facebook, LinkedIn, WhatsApp, X)
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className={LABEL}>Social Title</label>
            <input
              type="text"
              value={values[k.ogTitle] || ""}
              onChange={(e) => onChange(k.ogTitle, e.target.value)}
              placeholder={values[k.metaTitle] || defaultTitle}
              className={INPUT}
            />
          </div>
          <div>
            <label className={LABEL}>Twitter / X Card</label>
            <select
              value={values[k.twitterCard] || "summary_large_image"}
              onChange={(e) => onChange(k.twitterCard, e.target.value)}
              className={INPUT}
            >
              {TWITTER_CARD_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt === "summary_large_image" ? "Large image" : "Small summary"}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className={LABEL}>Social Description</label>
          <textarea
            rows={2}
            value={values[k.ogDescription] || ""}
            onChange={(e) => onChange(k.ogDescription, e.target.value)}
            placeholder={values[k.metaDescription] || defaultDescription}
            className={`${INPUT} resize-y`}
          />
        </div>

        <div>
          <label className={LABEL}>Social Share Image</label>
          <div className="flex flex-col sm:flex-row gap-4 items-start">
            <div className="w-full sm:w-52 aspect-[1.91/1] shrink-0 rounded-xl border border-zinc-200 bg-zinc-50 overflow-hidden flex items-center justify-center">
              {ogImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={ogImage} alt="Social share preview" className="w-full h-full object-cover" />
              ) : (
                <span className="text-[12px] text-zinc-400">No image</span>
              )}
            </div>
            <div className="flex-1 w-full space-y-2">
              <input
                type="text"
                value={ogImage || ""}
                onChange={(e) => onChange(k.ogImage, e.target.value)}
                placeholder="https://… or /images/…"
                className={INPUT}
              />
              <div className="flex items-center gap-2">
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleUpload} />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  className="inline-flex items-center gap-2 h-9 px-4 text-[15px] sm:text-sm font-medium text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                >
                  {uploading ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} />}
                  <span>{uploading ? "Uploading…" : "Upload image"}</span>
                </button>
                {ogImage && (
                  <button
                    type="button"
                    onClick={() => onChange(k.ogImage, "")}
                    className="inline-flex items-center gap-1.5 h-9 px-3 text-[13px] sm:text-xs font-medium text-red-600 border border-red-100 rounded-xl hover:bg-red-50 transition-all active:scale-95 cursor-pointer"
                  >
                    <Trash2 size={13} />
                    Remove
                  </button>
                )}
              </div>
              <p className={HINT}>Recommended 1200×630 px. Used when the page link is shared.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
