"use client";

import { DraftPublishButtons, DraftBadge } from "@/components/admin/DraftPublishButtons";
import { useUnsavedGuard } from "@/components/admin/UnsavedChangesGuard";
import React, { useState, useRef, useTransition, useEffect, useMemo } from "react";
import { 
  Bold, Italic, Underline, Strikethrough, 
  AlignLeft, AlignCenter, AlignRight, AlignJustify,
  List, ListOrdered, Link as LinkIcon, Unlink,
  Code, Quote, Pilcrow,
  Undo, Redo, Eraser, Palette, Highlighter, 
  ChevronDown, Save, Check, X,
  Plus, Pencil, Trash2, MapPin, Clock, Briefcase, FileText, Video,
  Upload, Loader2, Image as ImageIcon, CheckCircle2, ExternalLink,
  Indent,
  Outdent,
} from "lucide-react";
import Link from "next/link";
import { saveCareersContent } from "./actions";
import { CareerRoleItem, CareerStoryItem, DEFAULT_CAREERS_CONTENT } from "@/types/careers";
import { CustomFormSchema, resolveFormIdForRole } from "@/lib/forms/customFormSchemas";
import VideoUrlInput from "@/components/admin/VideoUrlInput";
import VideoPosterField from "@/components/admin/VideoPosterField";
import AltTextField from "@/components/admin/AltTextField";
import { uploadFileToFirebase } from "@/lib/upload/lazyUpload";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { handlePlainTextPaste } from "@/lib/text/plainPaste";
import SeoSection from "@/components/admin/SeoSection";
import { seoToFormValues } from "@/lib/seo/seo";

const PRESET_COLORS = [
  { label: "Dark", value: "#111111", class: "bg-[#111111]" },
  { label: "Brand Blue", value: "#267298", class: "bg-[#267298]" },
  { label: "Teal", value: "#1E5A78", class: "bg-[#1E5A78]" },
  { label: "Indigo", value: "#4F46E5", class: "bg-[#4F46E5]" },
  { label: "Rose", value: "#E11D48", class: "bg-[#E11D48]" },
  { label: "Emerald", value: "#059669", class: "bg-[#059669]" },
  { label: "Amber", value: "#D97706", class: "bg-[#D97706]" },
  { label: "Muted", value: "#6B7280", class: "bg-[#6B7280]" },
  { label: "White", value: "#FFFFFF", class: "bg-white border border-gray-300" }
];

const PRESET_HIGHLIGHTS = [
  { label: "None", value: "transparent", class: "bg-transparent border border-gray-200" },
  { label: "Yellow", value: "#FEF08A", class: "bg-[#FEF08A]" },
  { label: "Cyan", value: "#A5F3FC", class: "bg-[#A5F3FC]" },
  { label: "Green", value: "#BBF7D0", class: "bg-[#BBF7D0]" },
  { label: "Pink", value: "#FBCFE8", class: "bg-[#FBCFE8]" },
  { label: "Lavender", value: "#E0E7FF", class: "bg-[#E0E7FF]" }
];

const FIELD_META: Record<string, { section: string; label: string; isUrlOrSlug?: boolean }> = {
  heroTitlePrefix: { section: "Hero Section", label: "Title Prefix" },
  heroTitle: { section: "Hero Section", label: "Main Heading" },
  heroSubtitle: { section: "Hero Section", label: "Hero Subtitle" },
  heroVideoUrl: { section: "Hero Section", label: "Hero Video URL", isUrlOrSlug: true },
  heroImage: { section: "Hero Section", label: "Fallback Poster Image", isUrlOrSlug: true },
  heroBadgeTag: { section: "Hero Section", label: "Floating Badge Tag" },
  heroBadgeText: { section: "Hero Section", label: "Floating Badge Text" },

  rolesTitlePrefix: { section: "Open Roles", label: "Title Prefix" },
  rolesTitle: { section: "Open Roles", label: "Main Title" },

  specialtyTitle: { section: "Freelancer Community", label: "Headline Title" },
  specialtySubtitle: { section: "Freelancer Community", label: "Description Subtitle" },
  specialtyBtn: { section: "Freelancer Community", label: "Button Label / Text" },
  specialtyBtnLink: { section: "Freelancer Community", label: "Button Destination Link", isUrlOrSlug: true },
  specialtyFormId: { section: "Freelancer Community", label: "Application Form (Popup)", isUrlOrSlug: true },

  storiesTitle: { section: "Stories Section", label: "Headline Title" },
  storiesSubtitle: { section: "Stories Section", label: "Description Subtitle" },
  storiesBtnText: { section: "Stories Section", label: "CTA Button Label" },
  storiesBtnLink: { section: "Stories Section", label: "CTA Destination Link", isUrlOrSlug: true },

  talentTitlePrefix: { section: "Talent Pool", label: "Title Prefix" },
  talentTitle: { section: "Talent Pool", label: "Main Title" },
  talentSubtitle: { section: "Talent Pool", label: "Section Subtitle" },
  talentEmail: { section: "Talent Pool", label: "Talent Contact Email", isUrlOrSlug: true },

  metaTitle: { section: "SEO & Social Meta", label: "Meta Title", isUrlOrSlug: true },
  metaDescription: { section: "SEO & Social Meta", label: "Meta Description", isUrlOrSlug: true },
  keywords: { section: "SEO & Social Meta", label: "Search Keywords", isUrlOrSlug: true },
  canonicalUrl: { section: "SEO & Social Meta", label: "Canonical URL", isUrlOrSlug: true },
  ogImage: { section: "SEO & Social Meta", label: "OG Social Share Image", isUrlOrSlug: true },

  seoMetaTitle: { section: "SEO & Social Meta", label: "Meta Title", isUrlOrSlug: true },
  seoMetaDescription: { section: "SEO & Social Meta", label: "Meta Description", isUrlOrSlug: true },
  seoKeywords: { section: "SEO & Social Meta", label: "Search Keywords", isUrlOrSlug: true },
  seoCanonicalUrl: { section: "SEO & Social Meta", label: "Canonical URL", isUrlOrSlug: true },
  seoOgImage: { section: "SEO & Social Meta", label: "OG Social Share Image", isUrlOrSlug: true },
  seoRobots: { section: "SEO & Social Meta", label: "Robots Directive" },
  seoOgTitle: { section: "SEO & Social Meta", label: "OG Title" },
  seoOgDescription: { section: "SEO & Social Meta", label: "OG Description" },
  seoTwitterCard: { section: "SEO & Social Meta", label: "Twitter Card" },
};

/* ─────────────────────────────────────────────────────────────
    SHARED BUTTON CLASSES & TOOLBAR SUBCOMPONENTS
───────────────────────────────────────────────────────────── */
const BTN_PRIMARY = "inline-flex items-center gap-2 h-9 px-4 bg-[#267298] text-white text-sm font-medium rounded-xl hover:bg-[#1a4f6a] transition-all active:scale-95 shrink-0 shadow-sm cursor-pointer";
const BTN_PRIMARY_SUCCESS = "inline-flex items-center gap-2 h-9 px-4 bg-emerald-600 text-white text-sm font-medium rounded-xl hover:bg-emerald-700 transition-all active:scale-95 shrink-0 shadow-sm cursor-pointer";
const BTN_SECONDARY = "inline-flex items-center gap-2 h-9 px-4 text-sm font-medium text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all active:scale-95 shrink-0 cursor-pointer";
const BTN_GHOST_EDIT = "inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium text-[#267298] border border-[#267298]/20 rounded-lg hover:bg-[#267298]/5 transition-all active:scale-95 cursor-pointer";
const BTN_GHOST_DELETE = "inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium text-red-600 border border-red-100 rounded-lg hover:bg-red-50 transition-all active:scale-95 cursor-pointer";

function InstagramIcon({ className = "w-3 h-3 text-pink-600 fill-current" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
    </svg>
  );
}

function ToolbarGroup({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center bg-zinc-100 rounded-lg p-0.5 gap-px shrink-0">
      {children}
    </div>
  );
}

function ToolbarBtn({
  onMouseDown, title, children, className = "", isActive = false
}: {
  onMouseDown: (e: React.MouseEvent) => void;
  title: string;
  children: React.ReactNode;
  className?: string;
  isActive?: boolean;
}) {
  return (
    <button
      type="button"
      onMouseDown={onMouseDown}
      title={title}
      className={`h-7 px-1.5 rounded-md transition-all active:scale-95 flex items-center justify-center font-medium cursor-pointer ${
        isActive
          ? "bg-[#267298] text-white shadow-sm ring-1 ring-white font-semibold"
          : "text-zinc-600 hover:bg-white hover:text-zinc-900 hover:shadow-sm"
      } ${className}`}
    >
      {children}
    </button>
  );
}

function SectionHeader({
  eyebrow, title, description, action, border = true
}: {
  eyebrow: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  border?: boolean;
}) {
  return (
    <div className={`flex items-start justify-between gap-4 ${border ? 'pb-6 border-b border-zinc-100' : ''}`}>
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-widest text-zinc-400 mb-1">{eyebrow}</p>
        <h2 className="text-lg font-semibold text-zinc-900">{title}</h2>
        {description && <p className="text-sm text-zinc-500 mt-1 max-w-2xl">{description}</p>}
      </div>
      {action && <div className="shrink-0 mt-1">{action}</div>}
    </div>
  );
}

function FieldGrid({ children, cols = 2 }: { children: React.ReactNode; cols?: 1 | 2 | 3 | 4 }) {
  const colClass = { 1: "grid-cols-1", 2: "grid-cols-1 md:grid-cols-2", 3: "grid-cols-1 md:grid-cols-3", 4: "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4" }[cols];
  return <div className={`grid ${colClass} gap-5`}>{children}</div>;
}

function RichInputField({
  label,
  helperText,
  value,
  isActive = false,
  isUrlOrSlug = false,
  onChange,
  onFocus,
  rows = 1,
  placeholder = "",
}: {
  label: string;
  helperText?: string;
  value: string;
  isActive?: boolean;
  isUrlOrSlug?: boolean;
  onChange: (val: string) => void;
  onFocus?: () => void;
  rows?: number;
  placeholder?: string;
}) {
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isUrlOrSlug && contentRef.current) {
      if (document.activeElement !== contentRef.current && contentRef.current.innerHTML !== (value || "")) {
        contentRef.current.innerHTML = value || "";
      }
    }
  }, [value, isUrlOrSlug]);

  const handleInput = () => {
    if (contentRef.current) {
      onChange(contentRef.current.innerHTML);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    // 1. Tab Key ("adding a tab")
    if (e.key === "Tab") {
      e.preventDefault();
      if (e.shiftKey) {
        document.execCommand("outdent", false);
      } else {
        const selection = window.getSelection();
        const anchorNode = selection?.anchorNode;
        const isListItem =
          anchorNode &&
          (anchorNode.nodeType === Node.ELEMENT_NODE
            ? (anchorNode as Element).closest("li")
            : anchorNode.parentElement?.closest("li"));

        if (isListItem) {
          document.execCommand("indent", false);
        } else {
          document.execCommand("insertHTML", false, "&emsp;");
        }
      }
      handleInput();
      return;
    }

    // 2. Auto bullet pointer shortcut: typing "* " or "- " at line start
    if (e.key === " ") {
      const selection = window.getSelection();
      if (selection && selection.isCollapsed && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        const node = range.startContainer;
        if (node.nodeType === Node.TEXT_NODE && node.textContent) {
          const textBefore = node.textContent.slice(0, range.startOffset);
          if (textBefore === "*" || textBefore === "-" || textBefore === "•") {
            e.preventDefault();
            node.textContent = node.textContent.slice(range.startOffset);
            document.execCommand("insertUnorderedList", false);
            handleInput();
            return;
          }
        }
      }
    }

    // 3. Enter ("ender"): capture updated line break immediately
    if (e.key === "Enter") {
      setTimeout(handleInput, 10);
    }
  };

  const baseInput = `w-full bg-zinc-50 hover:bg-white focus:bg-white border rounded-xl px-3.5 text-sm text-zinc-900 leading-relaxed focus:outline-none transition-all ${
    isActive
      ? isUrlOrSlug
        ? "border-amber-400 ring-2 ring-amber-400/15 bg-white font-mono text-xs"
        : "border-[#267298] ring-2 ring-[#267298]/15 bg-white"
      : "border-zinc-200 hover:border-zinc-300"
  }`;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 min-h-[22px]">
        <label className={`block text-sm font-medium transition-colors ${isActive ? (isUrlOrSlug ? "text-amber-600" : "text-[#267298]") : "text-zinc-700"}`}>
          {label}
        </label>
        {isActive && isUrlOrSlug && (
          <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-semibold animate-in fade-in duration-150">
            URL / Slug
          </span>
        )}
      </div>
      {isUrlOrSlug ? (
        <input
          type="text"
          value={value || ""}
          onFocus={onFocus}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder || "Enter URL…"}
          className={`${baseInput} h-10 font-mono text-xs`}
        />
      ) : (
        <div
          ref={contentRef}
          contentEditable
          onPaste={handlePlainTextPaste}
          onKeyDown={handleKeyDown}
          onFocus={onFocus}
          onInput={handleInput}
          onBlur={handleInput}
          className={`${baseInput} py-2.5 prose prose-sm max-w-none empty:before:content-[attr(data-placeholder)] empty:before:text-zinc-400 ${rows > 1 ? "min-h-[88px]" : "min-h-[42px]"}`}
          data-placeholder={placeholder || `Enter ${label.toLowerCase()}…`}
        />
      )}
      {helperText && <p className="text-xs text-zinc-400 leading-normal">{helperText}</p>}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
    MODAL RICH INPUT FIELD — CARET-SAFE CONTROLLED CONTENTEDITABLE
───────────────────────────────────────────────────────────── */
function ModalRichInputField({
  label,
  helperText,
  value,
  isActive = false,
  required = false,
  error,
  onChange,
  onFocus,
  rows = 1,
  placeholder = "",
  className = "",
}: {
  label: string;
  helperText?: string;
  value: string;
  isActive?: boolean;
  required?: boolean;
  error?: string;
  onChange: (val: string) => void;
  onFocus?: () => void;
  rows?: number;
  placeholder?: string;
  className?: string;
}) {
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (contentRef.current) {
      if (document.activeElement !== contentRef.current && contentRef.current.innerHTML !== (value || "")) {
        contentRef.current.innerHTML = value || "";
      }
    }
  }, [value]);

  const handleInput = () => {
    if (contentRef.current) {
      onChange(contentRef.current.innerHTML);
    }
  };

  return (
    <div className="space-y-1.5">
      <label className={`block text-xs font-semibold uppercase tracking-wider transition-colors ${isActive ? "text-[#267298]" : "text-zinc-500"}`}>
        {label} {required && <span className="text-red-500 font-bold">*</span>}
      </label>
      <div
        ref={contentRef}
        contentEditable
        onPaste={handlePlainTextPaste}
        suppressContentEditableWarning
        onFocus={onFocus}
        onInput={handleInput}
        onBlur={handleInput}
        onKeyUp={() => { if (onFocus) onFocus(); }}
        onMouseUp={() => { if (onFocus) onFocus(); }}
        data-placeholder={placeholder || `Enter ${label.toLowerCase()}…`}
        className={`w-full bg-zinc-50 hover:bg-white focus:bg-white border rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 leading-relaxed focus:outline-none transition-all prose prose-sm max-w-none empty:before:content-[attr(data-placeholder)] empty:before:text-zinc-400 ${
          error
            ? "border-red-400 ring-2 ring-red-400/20 bg-white"
            : isActive
            ? "border-[#267298] ring-2 ring-[#267298]/15 bg-white"
            : "border-zinc-200 focus:border-[#267298] focus:ring-2 focus:ring-[#267298]/15"
        } ${rows > 1 ? "min-h-[88px]" : "min-h-[42px]"} ${className}`}
      />
      {error && <p className="text-xs text-red-500 font-medium">{error}</p>}
      {helperText && <p className="text-xs text-zinc-400 leading-normal">{helperText}</p>}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
    IMAGE UPLOAD FIELD — WITH FIREBASE COMPRESSION & PREVIEW
───────────────────────────────────────────────────────────── */
function ImageUploadField({
  label,
  value,
  onChange,
  onFocus,
  helperText,
  folder = "careers",
  placeholder = "Upload an image…",
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  onFocus?: () => void;
  helperText?: string;
  folder?: string;
  placeholder?: string;
}) {
  const [status, setStatus] = useState<"idle" | "compressing" | "uploading" | "completed">("idle");
  const [progress, setProgress] = useState<number>(0);
  const [hasImgError, setHasImgError] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setHasImgError(false);
  }, [value]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      if (onFocus) onFocus();
      const result = await uploadFileToFirebase(file, {
        folder,
        autoCompress: true,
        compressionOptions: {
          maxSizeMB: 2,
          maxWidthOrHeight: 2560,
          fileType: "image/webp",
          initialQuality: 0.9,
        },
        onStatusChange: (s) => setStatus(s === "error" ? "idle" : s),
        onProgress: (p) => setProgress(p),
      });

      if (result.url) {
        onChange(result.url);
        setStatus("completed");
        setTimeout(() => setStatus("idle"), 2500);
      }
    } catch (err) {
      console.error("Firebase upload error:", err);
      alert("Error uploading image to Firebase Storage. Please try again.");
      setStatus("idle");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const isBusy = status === "compressing" || status === "uploading";
  const hasImage = Boolean(value && value.trim());

  // Helper to extract a readable filename from URL or path
  const getFriendlyFileName = (url: string) => {
    try {
      if (!url) return "";
      const pathPart = url.split("?")[0];
      const segments = pathPart.split("/");
      const last = segments[segments.length - 1];
      const decoded = decodeURIComponent(last);
      const clean = decoded.replace(/^\d+[-_]/, "");
      return clean.length > 32 ? `${clean.substring(0, 29)}…` : clean;
    } catch {
      return "Uploaded Image";
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 min-h-[22px]">
        <label className="block text-sm font-medium text-zinc-700">
          {label}
        </label>
        <div className="flex items-center gap-2">
          {hasImage && !hasImgError && (
            <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold animate-in fade-in duration-150">
              Image Ready
            </span>
          )}
          {status === "completed" && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 animate-in fade-in duration-150">
              <CheckCircle2 size={12} />
              <span>Uploaded!</span>
            </span>
          )}
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Main Image Container — No raw URL text input shown */}
      {hasImage ? (
        <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-3 flex items-center justify-between gap-3 shadow-2xs hover:border-zinc-300 transition-all">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-14 h-12 rounded-lg overflow-hidden bg-zinc-900 border border-zinc-200 shrink-0 shadow-xs relative">
              {!hasImgError ? (
                <img
                  src={value}
                  alt={label}
                  className="w-full h-full object-cover"
                  onError={() => setHasImgError(true)}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-zinc-100 text-zinc-400">
                  <ImageIcon size={18} />
                </div>
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-zinc-900 truncate">
                {getFriendlyFileName(value) || "Uploaded Image"}
              </p>
              <p className="text-[11px] text-zinc-400 truncate mt-0.5 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block shrink-0" />
                <span>Ready • Firebase Storage</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isBusy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-zinc-100 text-zinc-700 border border-zinc-200 text-xs font-medium transition-all active:scale-95 cursor-pointer disabled:opacity-50 shadow-2xs"
            >
              {isBusy ? (
                <>
                  <Loader2 size={12} className="animate-spin text-[#267298]" />
                  <span>{status === "compressing" ? "Optimizing..." : `${progress}%`}</span>
                </>
              ) : (
                <>
                  <Upload size={12} className="text-[#267298]" />
                  <span>Replace</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => onChange("")}
              disabled={isBusy}
              title="Remove image"
              className="inline-flex items-center justify-center p-1.5 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-100 transition-all active:scale-95 cursor-pointer"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      ) : (
        <div
          onClick={() => !isBusy && fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-4 flex items-center justify-between gap-3 transition-all cursor-pointer group ${
            isBusy 
              ? "border-[#267298] bg-[#267298]/5" 
              : "border-zinc-200 hover:border-[#267298] bg-zinc-50/60 hover:bg-[#267298]/5"
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#267298]/10 group-hover:bg-[#267298]/20 flex items-center justify-center text-[#267298] transition-colors shrink-0">
              {isBusy ? (
                <Loader2 size={16} className="animate-spin text-[#267298]" />
              ) : (
                <Upload size={16} />
              )}
            </div>
            <div>
              <p className="text-xs font-semibold text-zinc-800 group-hover:text-[#267298] transition-colors">
                {isBusy
                  ? status === "compressing"
                    ? "Compressing & Optimizing Image…"
                    : `Uploading to Firebase (${progress}%)…`
                  : "Click to upload image"}
              </p>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                PNG, JPG, WebP auto-compressed & saved to Firebase Storage
              </p>
            </div>
          </div>

          <div className="shrink-0">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#267298] text-white text-xs font-semibold group-hover:bg-[#1a4f6a] transition-all shadow-xs">
              <Upload size={12} />
              <span>Choose Image</span>
            </span>
          </div>
        </div>
      )}

      {/* Helper text & subtle fallback direct URL editor */}
      <div className="flex items-center justify-between text-[11px] text-zinc-400 pt-0.5">
        {helperText && <span>{helperText}</span>}
        <button
          type="button"
          onClick={() => setShowUrlInput((prev) => !prev)}
          className="text-zinc-400 hover:text-zinc-600 underline cursor-pointer ml-auto"
        >
          {showUrlInput ? "Hide raw URL" : "Paste direct URL"}
        </button>
      </div>

      {showUrlInput && (
        <div className="pt-1 animate-in fade-in slide-in-from-top-1 duration-150">
          <input
            type="text"
            value={value || ""}
            onFocus={onFocus}
            onChange={(e) => onChange(e.target.value)}
            placeholder="https://..."
            className="w-full bg-zinc-50 hover:bg-white focus:bg-white border border-zinc-200 focus:border-[#267298] focus:ring-2 focus:ring-[#267298]/15 rounded-lg px-3 h-8 font-mono text-[11px] text-zinc-900 focus:outline-none transition-all"
          />
        </div>
      )}
    </div>
  );
}

export default function CareersRichEditor({ 
  initialContent,
  availableForms = [],
}: { 
  initialContent: any;
  availableForms?: CustomFormSchema[];
}) {
  const hero = initialContent?.hero || {};
  const rolesSection = initialContent?.rolesSection || {};
  const specialty = initialContent?.specialty || initialContent?.freelancerSection || {};
  const storiesSection = initialContent?.storiesSection || {};
  const talent = initialContent?.talentPoolSection || {};
  const seo = initialContent?.seo || {};

  const [formValues, setFormValues] = useState<Record<string, string>>({
    heroTitlePrefix: hero.titlePrefix || "Build",
    heroTitle: hero.title || "Your Career with Pixelogik",
    heroSubtitle: hero.subtitle || "We're looking for <strong>talented and creative people</strong> to bring fresh ideas to visual storytelling and media production while working on projects across the UAE and beyond.",
    heroVideoUrl: hero.videoUrl || hero.heroVideoUrl || "https://vimeo.com/1192975907",
    heroImage: hero.heroImage || "/images/careers/hero-crew.jpg",
    heroImageAlt: hero.heroImageAlt || "",
    heroBadgeTag: hero.badgeTag || "Join Our Team",
    heroBadgeText: hero.badgeText || "Think you’re a great fit for Pixelogik? Explore current opportunities that match your skills and experience. If there’s no suitable opening, share your details with us for future opportunities.",

    rolesTitlePrefix: rolesSection.titlePrefix || "Open",
    rolesTitle: rolesSection.title || "Roles",

    specialtyTitle: specialty.title || "Join our Creative Freelancer Community",
    specialtySubtitle: specialty.subtitle || "Are you a freelancer? Share your details with us and explore opportunities to collaborate on exciting projects.",
    specialtyBtn: specialty.btn || specialty.btnText || "Join Crew",
    specialtyBtnLink: specialty.btn_link || specialty.btnLink || "#freelancer",
    specialtyFormId: specialty.formId || specialty.form_id || "freelancers-circle",

    storiesTitle: storiesSection.title || "Stories From Pixelogik",
    storiesSubtitle: storiesSection.subtitle || "A glimpse into the people, projects, and moments behind Pixelogik.<br />See what’s happening beyond the final frame.",
    storiesBtnText: storiesSection.btnText || "Inside Pixelogik",
    storiesBtnLink: storiesSection.btnLink || "/projects",

    talentTitlePrefix: talent.titlePrefix || "Don't See",
    talentTitle: talent.title || "the Right Role?",
    talentSubtitle: talent.subtitle || "We're always interested in meeting talented people who can contribute to our team.",
    talentEmail: talent.email || "careers@pixelogik.ae",

    // SEO & Social
    ...seoToFormValues(initialContent?.seo),
  });

  const [roles, setRoles] = useState<CareerRoleItem[]>(rolesSection.roles || DEFAULT_CAREERS_CONTENT.rolesSection.roles);
  const [stories, setStories] = useState<CareerStoryItem[]>(storiesSection.stories || DEFAULT_CAREERS_CONTENT.storiesSection?.stories || []);

  const freelancerFormOptions = useMemo(() => {
    const list = (availableForms || []).map((f) => ({
      label: `${f.formTitle} (Sheet: ${f.sheetName})`,
      value: f.id,
    }));
    if (!list.some((o) => o.value === "freelancers-circle")) {
      list.unshift({
        label: "Creative Freelancers Circle (Default)",
        value: "freelancers-circle",
      });
    }
    return list;
  }, [availableForms]);
  const [activeFieldKey, setActiveFieldKey] = useState<string>("heroTitlePrefix");
  const [showColorPicker, setShowColorPicker] = useState<boolean>(false);
  const [showHighlightPicker, setShowHighlightPicker] = useState<boolean>(false);
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);
  const [savedMode, setSavedMode] = useState<"draft" | "publish">("publish");
  const [pendingMode, setPendingMode] = useState<"draft" | "publish">("publish");
  const [hasDraft, setHasDraft] = useState<boolean>(!!(initialContent as any)?.hasDraft);
  const [draftSavedAt, setDraftSavedAt] = useState<string | undefined>((initialContent as any)?.draftSavedAt);
  const markSaved = (mode: "draft" | "publish", res: any) => {
    setSavedMode(mode);
    setHasDraft(mode === "draft");
    setDraftSavedAt(mode === "draft" ? res?.draftSavedAt : undefined);
  };
  const [isPending, startTransition] = useTransition();
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);
  const [heroCapturedTimestamp, setHeroCapturedTimestamp] = useState<number | null>(null);

  // Story Edit Modal State
  const [isStoryModalOpen, setIsStoryModalOpen] = useState(false);
  const [editingStoryIndex, setEditingStoryIndex] = useState<number | null>(null);
  const [storyTitleError, setStoryTitleError] = useState<string>("");
  const [storyForm, setStoryForm] = useState<CareerStoryItem>({
    id: "",
    title: "",
    date: "",
    image: "",
    videoUrl: "",
    category: "",
    link: ""
  });

  // Role Edit Modal State
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [editingRoleIndex, setEditingRoleIndex] = useState<number | null>(null);
  const [roleTitleError, setRoleTitleError] = useState<string>("");
  const [roleTypeError, setRoleTypeError] = useState<string>("");
  const [roleForm, setRoleForm] = useState<CareerRoleItem>({
    id: "",
    title: "",
    location: "",
    type: "",
    description: "",
    image: "",
    isActive: true
  });

  const savedSelectionRef = useRef<Range | null>(null);
  const activeEditableRef = useRef<HTMLElement | null>(null);

  const [mainShowLinkDialog, setMainShowLinkDialog] = useState<boolean>(false);
  const [mainLinkInputUrl, setMainLinkInputUrl] = useState<string>("https://");

  const formRef = useRef<HTMLFormElement>(null);
  const [activeFormats, setActiveFormats] = useState({
    bold: false,
    italic: false,
    underline: false,
    strikeThrough: false,
    code: false,
    quote: false,
    h1: false,
    h2: false,
    h3: false,
    h4: false,
    h5: false,
    h6: false,
    p: false,
    alignLeft: false,
    alignCenter: false,
    alignRight: false,
    alignJustify: false,
    unorderedList: false,
    orderedList: false,
    link: false,
  });

  const updateActiveFormats = () => {
    if (typeof window === "undefined" || typeof document === "undefined") return;
    try {
      const formatBlock = (document.queryCommandValue("formatBlock") || "").toLowerCase().replace(/<|>/g, '');
      const sel = window.getSelection();
      let isCode = false;
      let isLink = false;
      let isQuote = formatBlock === 'blockquote';

      if (sel && sel.anchorNode) {
        const el = sel.anchorNode.nodeType === 1 ? (sel.anchorNode as Element) : sel.anchorNode.parentElement;
        if (el) {
          if (el.closest("code")) isCode = true;
          if (el.closest("a")) isLink = true;
          if (el.closest("blockquote")) isQuote = true;
        }
      }

      setActiveFormats({
        bold: document.queryCommandState("bold"),
        italic: document.queryCommandState("italic"),
        underline: document.queryCommandState("underline"),
        strikeThrough: document.queryCommandState("strikeThrough"),
        code: isCode,
        quote: isQuote,
        h1: formatBlock === 'h1',
        h2: formatBlock === 'h2',
        h3: formatBlock === 'h3',
        h4: formatBlock === 'h4',
        h5: formatBlock === 'h5',
        h6: formatBlock === 'h6',
        p: formatBlock === 'p' || (!formatBlock.startsWith('h') && !isQuote && !isCode),
        alignLeft: document.queryCommandState("justifyLeft"),
        alignCenter: document.queryCommandState("justifyCenter"),
        alignRight: document.queryCommandState("justifyRight"),
        alignJustify: document.queryCommandState("justifyFull"),
        unorderedList: document.queryCommandState("insertUnorderedList"),
        orderedList: document.queryCommandState("insertOrderedList"),
        link: isLink,
      });
    } catch (e) {
      // ignore
    }
  };

  useEffect(() => {
    const handleSelectionChange = () => {
      updateActiveFormats();
    };
    document.addEventListener("selectionchange", handleSelectionChange);
    return () => {
      document.removeEventListener("selectionchange", handleSelectionChange);
    };
  }, []);

  useEffect(() => {
    if (!showColorPicker && !showHighlightPicker) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest?.(".color-picker-dropdown") && !target.closest?.(".highlight-picker-dropdown") && !target.closest?.(".toolbar-color-btn") && !target.closest?.(".toolbar-highlight-btn")) {
        setShowColorPicker(false);
        setShowHighlightPicker(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showColorPicker, showHighlightPicker]);

  const saveCurrentSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      savedSelectionRef.current = sel.getRangeAt(0).cloneRange();
      let node: Node | null = sel.anchorNode;
      while (node && node !== document.body) {
        if (node instanceof HTMLElement && node.getAttribute("contenteditable") === "true") {
          activeEditableRef.current = node;
          break;
        }
        node = node.parentNode;
      }
    }
    updateActiveFormats();
  };

  const restoreSelection = () => {
    if (activeEditableRef.current) {
      activeEditableRef.current.focus();
    }
    const sel = window.getSelection();
    if (sel && savedSelectionRef.current) {
      sel.removeAllRanges();
      sel.addRange(savedSelectionRef.current);
    }
  };

  const executeCommand = (command: string, value: string | undefined = undefined) => {
    restoreSelection();
    try {
      document.execCommand("styleWithCSS", false, "true");
    } catch (e) {}

    if (command === "hiliteColor") {
      const ok = document.execCommand("hiliteColor", false, value);
      if (!ok) {
        document.execCommand("backColor", false, value);
      }
    } else {
      document.execCommand(command, false, value);
    }

    const activeEl = activeEditableRef.current || (document.activeElement as HTMLElement);
    if (activeEl && (activeEl.getAttribute("contenteditable") === "true" || activeEl.closest?.('[contenteditable="true"]'))) {
      const target = activeEl.getAttribute("contenteditable") === "true" ? activeEl : activeEl.closest('[contenteditable="true"]')!;
      target.dispatchEvent(new Event("input", { bubbles: true }));
    }
    setTimeout(updateActiveFormats, 10);
  };

  const executeIndent = () => {
    restoreSelection();
    const sel = window.getSelection();
    const anchorNode = sel?.anchorNode;
    const isListItem =
      anchorNode &&
      (anchorNode.nodeType === Node.ELEMENT_NODE
        ? (anchorNode as Element).closest("li")
        : anchorNode.parentElement?.closest("li"));

    if (isListItem) {
      executeCommand("indent");
    } else {
      executeCommand("insertHTML", "&emsp;");
    }
  };

  const applyHeading = (tag: string) => { executeCommand("formatBlock", tag); };
  const applyParagraph = () => { executeCommand("formatBlock", "<p>"); };

  const applyCode = () => {
    restoreSelection();
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
      const range = sel.getRangeAt(0);
      const selectedText = range.toString();
      const codeEl = document.createElement("code");
      codeEl.className = "bg-zinc-100 text-pink-600 px-1.5 py-0.5 rounded font-mono text-xs border border-zinc-200";
      codeEl.textContent = selectedText;
      range.deleteContents();
      range.insertNode(codeEl);
      const activeEl = activeEditableRef.current || (document.activeElement as HTMLElement);
      if (activeEl && (activeEl.getAttribute("contenteditable") === "true" || activeEl.closest?.('[contenteditable="true"]'))) {
        const target = activeEl.getAttribute("contenteditable") === "true" ? activeEl : activeEl.closest('[contenteditable="true"]')!;
        target.dispatchEvent(new Event("input", { bubbles: true }));
      }
    } else {
      executeCommand("insertHTML", `<code class="bg-zinc-100 text-pink-600 px-1.5 py-0.5 rounded font-mono text-xs border border-zinc-200">code</code>`);
    }
  };

  const applyQuote = () => { executeCommand("formatBlock", "<blockquote>"); };
  const applyColor = (color: string) => { executeCommand("foreColor", color); setShowColorPicker(false); };
  const applyHighlight = (color: string) => { executeCommand("hiliteColor", color); setShowHighlightPicker(false); };

  const openMainLinkDialog = () => {
    saveCurrentSelection();
    setMainShowLinkDialog(true);
    setShowColorPicker(false);
    setShowHighlightPicker(false);
  };

  const applyMainCustomLink = (url: string) => {
    restoreSelection();
    if (url && url.trim()) { executeCommand("createLink", url.trim()); }
    setMainShowLinkDialog(false);
  };

  // Modal Rich Text Editor state
  const [modalActiveField, setModalActiveField] = useState<string>("title");
  const [modalShowColorPicker, setModalShowColorPicker] = useState<boolean>(false);
  const [modalShowHighlightPicker, setModalShowHighlightPicker] = useState<boolean>(false);
  const [modalShowLinkDialog, setModalShowLinkDialog] = useState<boolean>(false);
  const [modalLinkInputUrl, setModalLinkInputUrl] = useState<string>("https://");
  const modalSavedSelectionRef = useRef<Range | null>(null);
  const modalActiveEditableRef = useRef<HTMLElement | null>(null);

  const saveModalSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      modalSavedSelectionRef.current = sel.getRangeAt(0).cloneRange();
      let node: Node | null = sel.anchorNode;
      while (node && node !== document.body) {
        if (node instanceof HTMLElement && node.getAttribute("contenteditable") === "true") {
          modalActiveEditableRef.current = node;
          break;
        }
        node = node.parentNode;
      }
    }
    updateActiveFormats();
  };

  const restoreModalSelection = () => {
    if (modalActiveEditableRef.current) {
      modalActiveEditableRef.current.focus();
    }
    const sel = window.getSelection();
    if (sel && modalSavedSelectionRef.current) {
      sel.removeAllRanges();
      sel.addRange(modalSavedSelectionRef.current);
    }
  };

  const executeModalCommand = (command: string, value: string | undefined = undefined) => {
    restoreModalSelection();
    try {
      document.execCommand("styleWithCSS", false, "true");
    } catch (e) {}

    if (command === "hiliteColor") {
      const ok = document.execCommand("hiliteColor", false, value);
      if (!ok) {
        document.execCommand("backColor", false, value);
      }
    } else {
      document.execCommand(command, false, value);
    }

    const activeEl = modalActiveEditableRef.current || (document.activeElement as HTMLElement);
    if (activeEl && (activeEl.getAttribute("contenteditable") === "true" || activeEl.closest?.('[contenteditable="true"]'))) {
      const target = activeEl.getAttribute("contenteditable") === "true" ? activeEl : activeEl.closest('[contenteditable="true"]')!;
      target.dispatchEvent(new Event("input", { bubbles: true }));
    }
    setTimeout(updateActiveFormats, 10);
  };

  const applyModalHeading = (tag: string) => { executeModalCommand("formatBlock", tag); };
  const applyModalParagraph = () => { executeModalCommand("formatBlock", "<p>"); };
  const applyModalColor = (color: string) => { executeModalCommand("foreColor", color); setModalShowColorPicker(false); };
  const applyModalHighlight = (color: string) => { executeModalCommand("hiliteColor", color); setModalShowHighlightPicker(false); };

  const applyModalCode = () => {
    restoreModalSelection();
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
      const range = sel.getRangeAt(0);
      const selectedText = range.toString();
      const codeEl = document.createElement("code");
      codeEl.className = "bg-zinc-100 text-pink-600 px-1.5 py-0.5 rounded font-mono text-xs border border-zinc-200";
      codeEl.textContent = selectedText;
      range.deleteContents();
      range.insertNode(codeEl);
      const activeEl = modalActiveEditableRef.current || (document.activeElement as HTMLElement);
      if (activeEl && (activeEl.getAttribute("contenteditable") === "true" || activeEl.closest?.('[contenteditable="true"]'))) {
        const target = activeEl.getAttribute("contenteditable") === "true" ? activeEl : activeEl.closest('[contenteditable="true"]')!;
        target.dispatchEvent(new Event("input", { bubbles: true }));
      }
    } else {
      executeModalCommand("insertHTML", `<code class="bg-zinc-100 text-pink-600 px-1.5 py-0.5 rounded font-mono text-xs border border-zinc-200">code</code>`);
    }
  };

  const applyModalQuote = () => { executeModalCommand("formatBlock", "<blockquote>"); };

  const openModalLinkDialog = () => {
    saveModalSelection();
    setModalShowLinkDialog(true);
    setModalShowColorPicker(false);
    setModalShowHighlightPicker(false);
  };

  const applyModalCustomLink = (url: string) => {
    restoreModalSelection();
    if (url && url.trim()) {
      document.execCommand("createLink", false, url.trim());
      const activeEl = document.activeElement;
      if (activeEl && activeEl.getAttribute("contenteditable") === "true") {
        activeEl.dispatchEvent(new Event("input", { bubbles: true }));
      }
    }
    setModalShowLinkDialog(false);
  };

  const ModalToolbar = ({ currentLabel }: { currentLabel: string }) => {
    return (
      <div className="px-5 py-2.5 bg-zinc-50 border-b border-zinc-100 shrink-0">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#267298] animate-pulse" />
            <span className="text-xs text-zinc-400">
              Active field: <span className="font-semibold text-zinc-700 capitalize">{currentLabel}</span>
            </span>
          </div>
          <span className="text-xs text-zinc-400 hidden sm:block">Select text in title or description to format</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <ToolbarGroup>
            <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); executeModalCommand("undo"); }} title="Undo"><Undo size={13} /></ToolbarBtn>
            <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); executeModalCommand("redo"); }} title="Redo"><Redo size={13} /></ToolbarBtn>
          </ToolbarGroup>
          <ToolbarGroup>
            {(["h1", "h2", "h3", "h4", "h5", "h6"] as const).map((tag) => (
              <ToolbarBtn
                key={tag}
                isActive={activeFormats[tag]}
                onMouseDown={(e) => { e.preventDefault(); applyModalHeading(`<${tag}>`); }}
                title={`Heading ${tag.toUpperCase()}`}
                className="font-bold text-[10px] w-6"
              >
                {tag.toUpperCase()}
              </ToolbarBtn>
            ))}
          </ToolbarGroup>
          <ToolbarGroup>
            <ToolbarBtn
              isActive={activeFormats.p}
              onMouseDown={(e) => { e.preventDefault(); applyModalParagraph(); }}
              title="Paragraph"
              className="gap-0.5 font-semibold text-[10px]"
            >
              <Pilcrow size={11} className={activeFormats.p ? "text-white" : "text-[#267298]"} />p
            </ToolbarBtn>
            <div className="w-px h-4 bg-zinc-200 mx-0.5" />
            <ToolbarBtn isActive={activeFormats.bold} onMouseDown={(e) => { e.preventDefault(); executeModalCommand("bold"); }} title="Bold"><Bold size={13} /></ToolbarBtn>
            <ToolbarBtn isActive={activeFormats.italic} onMouseDown={(e) => { e.preventDefault(); executeModalCommand("italic"); }} title="Italic"><Italic size={13} /></ToolbarBtn>
            <ToolbarBtn isActive={activeFormats.underline} onMouseDown={(e) => { e.preventDefault(); executeModalCommand("underline"); }} title="Underline"><Underline size={13} /></ToolbarBtn>
            <ToolbarBtn isActive={activeFormats.strikeThrough} onMouseDown={(e) => { e.preventDefault(); executeModalCommand("strikeThrough"); }} title="Strikethrough"><Strikethrough size={13} /></ToolbarBtn>
            <ToolbarBtn isActive={activeFormats.code} onMouseDown={(e) => { e.preventDefault(); applyModalCode(); }} title="Code"><Code size={12} /></ToolbarBtn>
            <ToolbarBtn isActive={activeFormats.quote} onMouseDown={(e) => { e.preventDefault(); applyModalQuote(); }} title="Blockquote"><Quote size={13} /></ToolbarBtn>
          </ToolbarGroup>
          <ToolbarGroup>
            <div className="relative">
              <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); saveModalSelection(); setModalShowColorPicker(!modalShowColorPicker); setModalShowHighlightPicker(false); }} title="Text Color" className="gap-1 text-xs font-medium px-2 toolbar-color-btn">
                <Palette size={12} className="text-[#267298]" /><span>Color</span><ChevronDown size={9} />
              </ToolbarBtn>
              {modalShowColorPicker && (
                <div className="absolute left-0 top-full mt-1.5 p-3 bg-white rounded-xl shadow-xl border border-zinc-100 z-50 w-52 animate-in fade-in zoom-in-95 color-picker-dropdown">
                  <p className="text-[10px] font-semibold text-zinc-400 uppercase tracking-widest mb-2">Colors</p>
                  <div className="grid grid-cols-3 gap-1.5 mb-3">
                    {PRESET_COLORS.map((c) => (
                      <button key={c.value} type="button" onMouseDown={(e) => { e.preventDefault(); applyModalColor(c.value); }} className="flex items-center gap-1.5 p-1 rounded-lg hover:bg-zinc-50 text-xs cursor-pointer">
                        <span className={`w-3 h-3 rounded-full ${c.class} shrink-0`} /><span className="truncate text-zinc-600">{c.label}</span>
                      </button>
                    ))}
                  </div>
                  <div className="pt-2 border-t border-zinc-100 flex items-center justify-between">
                    <label className="text-xs text-zinc-500 font-medium">Custom</label>
                    <input type="color" onChange={(e) => applyModalColor(e.target.value)} className="w-6 h-6 rounded cursor-pointer border-0 p-0" />
                  </div>
                </div>
              )}
            </div>
            <div className="relative">
              <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); saveModalSelection(); setModalShowHighlightPicker(!modalShowHighlightPicker); setModalShowColorPicker(false); }} title="Highlight" className="gap-1 text-xs font-medium px-2 toolbar-highlight-btn">
                <Highlighter size={12} className="text-amber-500" /><span>Highlight</span><ChevronDown size={9} />
              </ToolbarBtn>
              {modalShowHighlightPicker && (
                <div className="absolute left-0 top-full mt-1.5 p-2.5 bg-white rounded-xl shadow-xl border border-zinc-100 z-50 w-44 animate-in fade-in zoom-in-95 highlight-picker-dropdown">
                  <p className="text-[10px] font-semibold text-zinc-400 uppercase tracking-widest mb-2">Highlight</p>
                  <div className="grid grid-cols-2 gap-1">
                    {PRESET_HIGHLIGHTS.map((h) => (
                      <button key={h.value} type="button" onMouseDown={(e) => { e.preventDefault(); applyModalHighlight(h.value); }} className="flex items-center gap-1.5 p-1 rounded-lg hover:bg-zinc-50 text-xs cursor-pointer">
                        <span className={`w-3 h-3 rounded-full ${h.class} shrink-0`} /><span className="truncate text-zinc-600">{h.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </ToolbarGroup>
          <ToolbarGroup>
            <ToolbarBtn isActive={activeFormats.alignLeft} onMouseDown={(e) => { e.preventDefault(); executeModalCommand("justifyLeft"); }} title="Left"><AlignLeft size={13} /></ToolbarBtn>
            <ToolbarBtn isActive={activeFormats.alignCenter} onMouseDown={(e) => { e.preventDefault(); executeModalCommand("justifyCenter"); }} title="Center"><AlignCenter size={13} /></ToolbarBtn>
            <ToolbarBtn isActive={activeFormats.alignRight} onMouseDown={(e) => { e.preventDefault(); executeModalCommand("justifyRight"); }} title="Right"><AlignRight size={13} /></ToolbarBtn>
            <ToolbarBtn isActive={activeFormats.alignJustify} onMouseDown={(e) => { e.preventDefault(); executeModalCommand("justifyFull"); }} title="Justify"><AlignJustify size={13} /></ToolbarBtn>
          </ToolbarGroup>
          <ToolbarGroup>
            <ToolbarBtn isActive={activeFormats.unorderedList} onMouseDown={(e) => { e.preventDefault(); executeModalCommand("insertUnorderedList"); }} title="Bullet List / Pointer (•)"><List size={13} /></ToolbarBtn>
            <ToolbarBtn isActive={activeFormats.orderedList} onMouseDown={(e) => { e.preventDefault(); executeModalCommand("insertOrderedList"); }} title="Numbered List"><ListOrdered size={13} /></ToolbarBtn>
              <ToolbarBtn
                onMouseDown={(e) => {
                  e.preventDefault();
                  executeIndent();
                }}
                title="Tab / Indent (Tab)"
              >
                <Indent size={14} />
              </ToolbarBtn>
              <ToolbarBtn
                onMouseDown={(e) => {
                  e.preventDefault();
                  executeCommand("outdent");
                }}
                title="Outdent (Shift+Tab)"
              >
                <Outdent size={14} />
              </ToolbarBtn>
          </ToolbarGroup>
          <ToolbarGroup>
            <div className="relative">
              <ToolbarBtn isActive={activeFormats.link} onMouseDown={(e) => { e.preventDefault(); openModalLinkDialog(); }} title="Insert Link"><LinkIcon size={13} /></ToolbarBtn>
              {modalShowLinkDialog && (
                <div className="absolute right-0 top-full mt-1.5 p-3 bg-white rounded-xl shadow-xl border border-zinc-100 z-50 w-72 animate-in fade-in zoom-in-95">
                  <p className="text-xs font-semibold text-zinc-800 mb-2">Insert Link</p>
                  <input
                    type="text"
                    value={modalLinkInputUrl}
                    onChange={(e) => setModalLinkInputUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#267298]/20 focus:border-[#267298] font-mono text-zinc-800 mb-2.5"
                    autoFocus
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button type="button" onClick={() => setModalShowLinkDialog(false)} className="h-7 px-2.5 text-xs font-medium text-zinc-600 hover:bg-zinc-100 rounded-lg cursor-pointer">Cancel</button>
                    <button type="button" onClick={() => applyModalCustomLink(modalLinkInputUrl)} className="h-7 px-2.5 text-xs font-semibold bg-[#267298] text-white hover:bg-[#1a4f6a] rounded-lg cursor-pointer">Apply</button>
                  </div>
                </div>
              )}
            </div>
            <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); executeModalCommand("unlink"); }} title="Remove Link"><Unlink size={13} /></ToolbarBtn>
            <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); executeModalCommand("removeFormat"); }} title="Clear Formatting" className="text-red-500 hover:text-red-700 hover:bg-red-50"><Eraser size={13} /></ToolbarBtn>
          </ToolbarGroup>
        </div>
      </div>
    );
  };

  const updateField = (key: string, val: string) => {
    setFormValues(prev => ({ ...prev, [key]: val }));
    setHasUnsavedChanges(true);
  };

  const cleanRichHtml = (str: string) => {
    if (!str || typeof str !== "string") return str;
    return str
      .replace(/\s+data-pm-slice=(?:"[^"]*"|'[^']*')/gi, "")
      .replace(/<a\b[^>]*>\s*<\/a>/gi, " ")
      .replace(/<a(\s+[^>]*)>([\s\S]*?)(\s+)<\/a>/gi, "<a$1>$2</a>$3")
      .replace(/<a(\s+[^>]*)>(\s+)([\s\S]*?)<\/a>/gi, "$2<a$1>$3</a>");
  };

  useUnsavedGuard({ dirty: hasUnsavedChanges, isPending, onDraft: () => handleFormSubmit("draft"), onPublish: () => handleFormSubmit("publish") });

  const handleFormSubmit = async (e?: React.FormEvent<HTMLFormElement> | "draft" | "publish") => {
    const mode: "draft" | "publish" = e === "draft" ? "draft" : "publish";
    if (e && typeof e !== "string") e.preventDefault();
    setPendingMode(mode);
    startTransition(async () => {
      const formData = new FormData();
      Object.entries(formValues).forEach(([k, v]) => { 
        formData.set(k, cleanRichHtml(v || "")); 
      });
      formData.set("rolesJson", JSON.stringify(roles));
      formData.set("storiesJson", JSON.stringify(stories));

      const result = await saveCareersContent(formData, mode);
      if (result && !result.success) {
        alert("Failed to save changes: " + (result.error || "Unknown error"));
        return;
      }
      setHasUnsavedChanges(false);
      setSavedSuccess(true);
      markSaved(mode, result);
      setTimeout(() => setSavedSuccess(false), 3500);
    });
  };

  // Story modal handlers
  const openNewStoryModal = () => {
    setEditingStoryIndex(null);
    setStoryTitleError("");
    setStoryForm({
      id: `story-${Date.now()}`,
      title: "",
      date: "",
      image: "",
      videoUrl: "",
      category: "",
      link: ""
    });
    setIsStoryModalOpen(true);
  };

  const openEditStoryModal = (index: number) => {
    setEditingStoryIndex(index);
    setStoryTitleError("");
    setStoryForm({
      ...stories[index],
      videoUrl: stories[index].videoUrl || "",
    });
    setIsStoryModalOpen(true);
  };

  const handleSaveStory = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanStoryTitle = (storyForm.title || "").replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();
    if (!cleanStoryTitle) {
      setStoryTitleError("Story title is required.");
      return;
    }
    setStoryTitleError("");
    setHasUnsavedChanges(true);
    const sanitizedStory = {
      ...storyForm,
      title: cleanStoryTitle,
    };
    if (editingStoryIndex !== null) {
      const updated = [...stories];
      updated[editingStoryIndex] = sanitizedStory;
      setStories(updated);
    } else {
      setStories([sanitizedStory, ...stories]);
    }
    setIsStoryModalOpen(false);
  };

  const handleDeleteStory = (index: number) => {
    if (confirm("Are you sure you want to delete this story card?")) {
      setHasUnsavedChanges(true);
      setStories(stories.filter((_, i) => i !== index));
    }
  };

  // Role modal handlers
  const openNewRoleModal = () => {
    setEditingRoleIndex(null);
    setRoleTitleError("");
    setRoleTypeError("");
    setRoleForm({
      id: `role-${Date.now()}`,
      title: "",
      location: "",
      type: "",
      description: "",
      image: "",
      formId: "",
      isActive: true
    });
    setIsRoleModalOpen(true);
  };

  const openEditRoleModal = (index: number) => {
    setEditingRoleIndex(index);
    setRoleTitleError("");
    const targetRole = roles[index];
    setRoleForm({
      ...targetRole,
      formId: targetRole?.formId || resolveFormIdForRole(targetRole?.title || targetRole?.id),
    });
    setIsRoleModalOpen(true);
  };

  const handleSaveRole = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanRoleTitle = (roleForm.title || "").replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();
    if (!cleanRoleTitle) {
      setRoleTitleError("Role title is required.");
      setModalActiveField("title");
      return;
    }
    if (!roleForm.type) {
      setRoleTypeError("Select a job type.");
      return;
    }
    setRoleTitleError("");
    setRoleTypeError("");
    setHasUnsavedChanges(true);
    const sanitizedRole = {
      ...roleForm,
      title: roleForm.title.trim(),
    };
    if (editingRoleIndex !== null) {
      const updated = [...roles];
      updated[editingRoleIndex] = sanitizedRole;
      setRoles(updated);
    } else {
      setRoles([sanitizedRole, ...roles]);
    }
    setIsRoleModalOpen(false);
  };

  const handleDeleteRole = (index: number) => {
    if (confirm("Are you sure you want to delete this role?")) {
      setHasUnsavedChanges(true);
      setRoles(roles.filter((_, i) => i !== index));
    }
  };

  const toggleRoleStatus = (index: number) => {
    setHasUnsavedChanges(true);
    const updated = [...roles];
    updated[index].isActive = updated[index].isActive === false ? true : false;
    setRoles(updated);
  };

  const currentFieldInfo = FIELD_META[activeFieldKey] || { section: "Careers", label: "Content Field" };
  const isUrlOrSlug = currentFieldInfo?.isUrlOrSlug === true;

  return (
    <div className="space-y-8 pb-16 animate-in fade-in duration-300 font-dm-sans">

      {/* ── 1. PAGE HEADER ──────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link href="/admin/pages" className="inline-flex items-center gap-1.5 text-[15px] sm:text-sm text-zinc-400 hover:text-zinc-700 mb-3 transition-colors">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
            Back to Pages
          </Link>
          <h1 className="text-[20px] sm:text-2xl font-semibold text-zinc-900 tracking-tight">Careers Page Editor</h1>
          <p className="text-[15px] sm:text-sm text-zinc-500 mt-1">Edit all text, links and media across the Careers page. Select text in any field to format it with the editor toolbar.</p>
        </div>
      </div>

      {/* ── STICKY FLOATING TOOLBAR ─────────────────────────── */}
      <div className="sticky top-3 z-40 bg-white border border-zinc-200 shadow-sm rounded-2xl">

        {/* Row 1: Active Field Context & Unsaved Changes Badge */}
        <div className="flex items-center justify-between gap-4 px-4 py-2.5 border-b border-zinc-100 bg-white rounded-t-2xl">
          <div className="flex items-center gap-2 text-xs min-w-0">
            <span className={`w-2 h-2 rounded-full shrink-0 ${isUrlOrSlug ? "bg-amber-400" : "bg-[#267298] animate-pulse"}`} />
            <span className="text-zinc-400 shrink-0">Active Field:</span>
            <span className="font-semibold text-zinc-700 shrink-0">{currentFieldInfo.section}</span>
            <span className="text-zinc-300">›</span>
            <span className="font-semibold text-[#267298] truncate">{currentFieldInfo.label}</span>
            {isUrlOrSlug && (
              <span className="ml-1.5 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-semibold shrink-0">URL / Slug</span>
            )}
          </div>
          <DraftBadge show={hasDraft && !hasUnsavedChanges} savedAt={draftSavedAt} />
          {hasUnsavedChanges && (
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-amber-600 bg-amber-50 px-2.5 py-0.5 rounded-md border border-amber-200 shrink-0 animate-in fade-in zoom-in-95 duration-200">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
              Unsaved Changes
            </div>
          )}
        </div>

        {/* Row 2: Formatting Tools & Save Trigger */}
        <div className="flex items-center justify-between gap-3 px-4 py-2 bg-white rounded-b-2xl">
          <div className={`flex flex-wrap items-center gap-1.5 transition-all duration-200 ${isUrlOrSlug ? "opacity-30 pointer-events-none select-none" : ""}`}>

            <ToolbarGroup>
              <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); executeCommand("undo"); }} title="Undo (Ctrl+Z)"><Undo size={14} /></ToolbarBtn>
              <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); executeCommand("redo"); }} title="Redo (Ctrl+Y)"><Redo size={14} /></ToolbarBtn>
            </ToolbarGroup>

            <ToolbarGroup>
              {(['h1','h2','h3','h4','h5','h6'] as const).map(tag => (
                <ToolbarBtn 
                  key={tag} 
                  isActive={activeFormats[tag]}
                  onMouseDown={(e) => { e.preventDefault(); applyHeading(`<${tag}>`); }} 
                  title={`Heading ${tag.toUpperCase()}`} 
                  className="font-bold text-[10px] w-7"
                >
                  {tag.toUpperCase()}
                </ToolbarBtn>
              ))}
            </ToolbarGroup>

            <ToolbarGroup>
              <ToolbarBtn 
                isActive={activeFormats.p}
                onMouseDown={(e) => { e.preventDefault(); applyParagraph(); }} 
                title="Paragraph" 
                className="gap-0.5 font-semibold text-xs px-2"
              >
                <Pilcrow size={13} className={activeFormats.p ? "text-white" : "text-[#267298]"} /><span>p</span>
              </ToolbarBtn>
              <div className="w-px h-4 bg-zinc-200 mx-0.5" />
              <ToolbarBtn 
                isActive={activeFormats.bold}
                onMouseDown={(e) => { e.preventDefault(); executeCommand("bold"); }} 
                title="Bold (Ctrl+B)"
              >
                <Bold size={14} />
              </ToolbarBtn>
              <ToolbarBtn 
                isActive={activeFormats.italic}
                onMouseDown={(e) => { e.preventDefault(); executeCommand("italic"); }} 
                title="Italic (Ctrl+I)"
              >
                <Italic size={14} />
              </ToolbarBtn>
              <ToolbarBtn 
                isActive={activeFormats.underline}
                onMouseDown={(e) => { e.preventDefault(); executeCommand("underline"); }} 
                title="Underline (Ctrl+U)"
              >
                <Underline size={14} />
              </ToolbarBtn>
              <ToolbarBtn 
                isActive={activeFormats.strikeThrough}
                onMouseDown={(e) => { e.preventDefault(); executeCommand("strikeThrough"); }} 
                title="Strikethrough"
              >
                <Strikethrough size={14} />
              </ToolbarBtn>
              <ToolbarBtn 
                isActive={activeFormats.code}
                onMouseDown={(e) => { e.preventDefault(); applyCode(); }} 
                title="Inline Code (`)" 
                className="font-mono text-xs px-2"
              >
                <Code size={13} className={activeFormats.code ? "text-white" : "text-[#267298]"} /><span className="ml-0.5">`</span>
              </ToolbarBtn>
              <ToolbarBtn 
                isActive={activeFormats.quote}
                onMouseDown={(e) => { e.preventDefault(); applyQuote(); }} 
                title="Blockquote"
              >
                <Quote size={14} />
              </ToolbarBtn>
            </ToolbarGroup>

            <ToolbarGroup>
              <div className="relative">
                <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); saveCurrentSelection(); setShowColorPicker(!showColorPicker); setShowHighlightPicker(false); }} title="Text Color" className="gap-1 text-xs font-medium px-2 toolbar-color-btn">
                  <Palette size={13} className="text-[#267298]" /><span>Color</span><ChevronDown size={10} />
                </ToolbarBtn>
                {showColorPicker && (
                  <div className="color-picker-dropdown absolute left-0 top-full mt-2 p-3 bg-white rounded-xl shadow-xl border border-zinc-100 z-50 w-52 animate-in fade-in zoom-in-95">
                    <p className="text-[10px] font-semibold text-zinc-400 uppercase tracking-widest mb-2">Colors</p>
                    <div className="grid grid-cols-3 gap-1.5 mb-3">
                      {PRESET_COLORS.map(c => (
                        <button key={c.value} type="button" onMouseDown={(e) => { e.preventDefault(); applyColor(c.value); }} className="flex items-center gap-1.5 p-1 rounded-lg hover:bg-zinc-50 text-xs cursor-pointer">
                          <span className={`w-3 h-3 rounded-full ${c.class} shrink-0`} /><span className="truncate text-zinc-600">{c.label}</span>
                        </button>
                      ))}
                    </div>
                    <div className="pt-2 border-t border-zinc-100 flex items-center justify-between">
                      <label className="text-xs text-zinc-500 font-medium">Custom</label>
                      <input type="color" onChange={(e) => applyColor(e.target.value)} className="w-6 h-6 rounded cursor-pointer border-0 p-0" />
                    </div>
                  </div>
                )}
              </div>
              <div className="relative">
                <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); saveCurrentSelection(); setShowHighlightPicker(!showHighlightPicker); setShowColorPicker(false); }} title="Highlight" className="gap-1 text-xs font-medium px-2 toolbar-highlight-btn">
                  <Highlighter size={13} className="text-amber-500" /><span>Highlight</span><ChevronDown size={10} />
                </ToolbarBtn>
                {showHighlightPicker && (
                  <div className="highlight-picker-dropdown absolute left-0 top-full mt-2 p-2.5 bg-white rounded-xl shadow-xl border border-zinc-100 z-50 w-44 animate-in fade-in zoom-in-95">
                    <p className="text-[10px] font-semibold text-zinc-400 uppercase tracking-widest mb-2">Highlight</p>
                    <div className="grid grid-cols-2 gap-1">
                      {PRESET_HIGHLIGHTS.map(h => (
                        <button key={h.value} type="button" onMouseDown={(e) => { e.preventDefault(); applyHighlight(h.value); }} className="flex items-center gap-1.5 p-1 rounded-lg hover:bg-zinc-50 text-xs cursor-pointer">
                          <span className={`w-3 h-3 rounded-full ${h.class} shrink-0`} /><span className="truncate text-zinc-600">{h.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </ToolbarGroup>

            <ToolbarGroup>
              <ToolbarBtn 
                isActive={activeFormats.alignLeft}
                onMouseDown={(e) => { e.preventDefault(); executeCommand("justifyLeft"); }} 
                title="Align Left"
              >
                <AlignLeft size={14} />
              </ToolbarBtn>
              <ToolbarBtn 
                isActive={activeFormats.alignCenter}
                onMouseDown={(e) => { e.preventDefault(); executeCommand("justifyCenter"); }} 
                title="Align Center"
              >
                <AlignCenter size={14} />
              </ToolbarBtn>
              <ToolbarBtn 
                isActive={activeFormats.alignRight}
                onMouseDown={(e) => { e.preventDefault(); executeCommand("justifyRight"); }} 
                title="Align Right"
              >
                <AlignRight size={14} />
              </ToolbarBtn>
              <ToolbarBtn 
                isActive={activeFormats.alignJustify}
                onMouseDown={(e) => { e.preventDefault(); executeCommand("justifyFull"); }} 
                title="Justify"
              >
                <AlignJustify size={14} />
              </ToolbarBtn>
            </ToolbarGroup>

            <ToolbarGroup>
              <ToolbarBtn 
                isActive={activeFormats.unorderedList}
                onMouseDown={(e) => { e.preventDefault(); executeCommand("insertUnorderedList"); }} 
                title="Bullet List / Pointer (•)"
              >
                <List size={14} />
              </ToolbarBtn>
              <ToolbarBtn 
                isActive={activeFormats.orderedList}
                onMouseDown={(e) => { e.preventDefault(); executeCommand("insertOrderedList"); }} 
                title="Numbered List"
              >
                <ListOrdered size={14} />
              </ToolbarBtn>
              <div className="relative">
                <ToolbarBtn 
                  isActive={activeFormats.link}
                  onMouseDown={(e) => { e.preventDefault(); openMainLinkDialog(); }} 
                  title="Insert Link"
                >
                  <LinkIcon size={14} />
                </ToolbarBtn>
                {mainShowLinkDialog && (
                  <div className="absolute right-0 top-full mt-2 p-3 bg-white rounded-xl shadow-xl border border-zinc-100 z-50 w-72 animate-in fade-in zoom-in-95">
                    <p className="text-xs font-semibold text-zinc-800 mb-2">Insert Link</p>
                    <input
                      type="text"
                      value={mainLinkInputUrl}
                      onChange={(e) => setMainLinkInputUrl(e.target.value)}
                      placeholder="https://... or /careers"
                      className="w-full px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#267298]/20 focus:border-[#267298] font-mono text-zinc-800 mb-2.5"
                      autoFocus
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button type="button" onClick={() => setMainShowLinkDialog(false)} className="h-8 px-3 text-xs font-medium text-zinc-600 hover:bg-zinc-100 rounded-lg cursor-pointer">Cancel</button>
                      <button type="button" onClick={() => applyMainCustomLink(mainLinkInputUrl)} className="h-8 px-3 text-xs font-semibold bg-[#267298] text-white hover:bg-[#1a4f6a] rounded-lg cursor-pointer">Apply</button>
                    </div>
                  </div>
                )}
              </div>
              <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); executeCommand("unlink"); }} title="Remove Link"><Unlink size={14} /></ToolbarBtn>
              <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); executeCommand("removeFormat"); }} title="Clear Formatting" className="text-red-500 hover:text-red-700 hover:bg-red-50"><Eraser size={14} /></ToolbarBtn>
            </ToolbarGroup>

          </div>

          {/* Primary Save Button */}
          <div className="shrink-0 pl-2">
            <DraftPublishButtons isPending={isPending} pendingMode={pendingMode} savedSuccess={savedSuccess} savedMode={savedMode} onDraft={() => handleFormSubmit("draft")} onPublish={() => handleFormSubmit("publish")} />
          </div>
        </div>
      </div>

      {/* ── MAIN CONTENT FORM ───────────────────────────────── */}
      <form ref={formRef} onSubmit={handleFormSubmit} className="space-y-8">

        {Object.entries(formValues).map(([k, v]) => (
          <input key={k} type="hidden" name={k} value={v || ""} />
        ))}

        {/* ── 1. HERO SECTION ─────────────────────────────── */}
        <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-8">
          <SectionHeader
            eyebrow="Section 01"
            title="Hero Header & Cinematic Showcase"
            description="Configure the primary headline typography, narrative subtitle, background video player, poster fallback, and floating recruitment badge."
          />

          {/* 1.1 Headline & Main Copy */}
          <div className="space-y-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Headline & Introduction</p>
              <p className="text-xs text-zinc-500 mt-0.5">Top-level typography that introduces prospective creative talent to Pixelogik.</p>
            </div>

            <FieldGrid cols={2}>
              <RichInputField
                label="Title Highlight Prefix"
                value={formValues.heroTitlePrefix}
                isActive={activeFieldKey === "heroTitlePrefix"}
                onChange={(val) => updateField("heroTitlePrefix", val)}
                onFocus={() => setActiveFieldKey("heroTitlePrefix")}
                helperText="Highlighted text in Brand Teal/Blue (e.g. 'Build')"
                placeholder="Build"
              />
              <RichInputField
                label="Main Heading Title"
                value={formValues.heroTitle}
                isActive={activeFieldKey === "heroTitle"}
                onChange={(val) => updateField("heroTitle", val)}
                onFocus={() => setActiveFieldKey("heroTitle")}
                helperText="Main heading title following the prefix (e.g. 'Your Career with Pixelogik')"
                placeholder="Your Career with Pixelogik"
              />
            </FieldGrid>

            <FieldGrid cols={1}>
              <RichInputField
                label="Hero Subtitle Description"
                value={formValues.heroSubtitle}
                isActive={activeFieldKey === "heroSubtitle"}
                onChange={(val) => updateField("heroSubtitle", val)}
                rows={2}
                onFocus={() => setActiveFieldKey("heroSubtitle")}
                helperText="Introductory paragraph displayed beneath the main heading. Supports rich text highlighting."
                placeholder="We're looking for talented and creative people to bring fresh ideas..."
              />
            </FieldGrid>
          </div>

          {/* 1.2 Cinematic Media & Video Player */}
          <div className="pt-6 border-t border-zinc-100 space-y-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Cinematic Media & Video Stream</p>
              <p className="text-xs text-zinc-500 mt-0.5">High-definition background video player with responsive viewfinder overlays and fallback poster image.</p>
            </div>

            <FieldGrid cols={1}>
              <VideoUrlInput
                label="Hero Background Video URL"
                helperText="Direct Vimeo link (e.g. https://vimeo.com/1192975907), progressive stream, YouTube, or direct MP4 URL"
                value={formValues.heroVideoUrl}
                isActive={activeFieldKey === "heroVideoUrl"}
                onFocus={() => setActiveFieldKey("heroVideoUrl")}
                onChange={(val) => updateField("heroVideoUrl", val)}
                placeholder="https://vimeo.com/1192975907 or direct MP4 URL"
                onCaptureFrame={(dataUrl, timestamp) => {
                  updateField("heroImage", dataUrl);
                  setHeroCapturedTimestamp(timestamp);
                }}
              />
            </FieldGrid>

            <VideoPosterField
              value={formValues.heroImage}
              videoUrl={formValues.heroVideoUrl}
              uploadFolder="careers/hero"
              capturedTimestamp={heroCapturedTimestamp}
              onChange={(val, timestamp) => {
                updateField("heroImage", val);
                setHeroCapturedTimestamp(timestamp);
              }}
            />

            <AltTextField
              label="Hero Image Alt Text"
              mediaType="video"
              value={formValues.heroImageAlt || ""}
              onChange={(val) => updateField("heroImageAlt", val)}
            />
          </div>

          {/* 1.3 Floating Glassmorphism Badge */}
          <div className="pt-6 border-t border-zinc-100 space-y-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Floating Invitation Badge (Cinematic Overlay)</p>
              <p className="text-xs text-zinc-500 mt-0.5">Controls the glassmorphism pill badge card rendered on the bottom-left of the hero video viewport.</p>
            </div>

            <FieldGrid cols={1}>
              <RichInputField
                label="Floating Badge Tag (Pill Label)"
                value={formValues.heroBadgeTag}
                isActive={activeFieldKey === "heroBadgeTag"}
                onChange={(val) => updateField("heroBadgeTag", val)}
                onFocus={() => setActiveFieldKey("heroBadgeTag")}
                helperText="Small pill label inside the floating card outline (e.g. 'Join Our Team')"
                placeholder="Join Our Team"
              />
            </FieldGrid>

            <FieldGrid cols={1}>
              <RichInputField
                label="Floating Badge Body Text"
                value={formValues.heroBadgeText}
                isActive={activeFieldKey === "heroBadgeText"}
                onChange={(val) => updateField("heroBadgeText", val)}
                rows={2}
                onFocus={() => setActiveFieldKey("heroBadgeText")}
                helperText="Invitation message displayed inside the bottom-left floating showcase card"
                placeholder="Think you’re a great fit for Pixelogik? Explore current opportunities..."
              />
            </FieldGrid>
          </div>
        </div>

        {/* ── 2. OPEN ROLES SECTION ───────────────────────── */}
        <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-8">
          <SectionHeader
            eyebrow="Section 02"
            title="Open Roles & Opportunities"
            description="Manage all job listings displayed on the public careers grid, including custom thumbnails, location badges, employment types, and application workflows."
            action={
              <button
                type="button"
                onClick={openNewRoleModal}
                className={BTN_PRIMARY}
              >
                <Plus size={14} />
                <span>Add New Role</span>
              </button>
            }
          />

          {/* 2.1 Section Heading */}
          <div className="space-y-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Section Header Typography</p>
              <p className="text-xs text-zinc-500 mt-0.5">Title displayed right above the open job cards grid.</p>
            </div>

            <FieldGrid cols={2}>
              <RichInputField
                label="Roles Section Prefix"
                value={formValues.rolesTitlePrefix}
                isActive={activeFieldKey === "rolesTitlePrefix"}
                onChange={(val) => updateField("rolesTitlePrefix", val)}
                onFocus={() => setActiveFieldKey("rolesTitlePrefix")}
                helperText="Normal weight prefix (e.g. 'Open')"
                placeholder="Open"
              />
              <RichInputField
                label="Roles Section Main Title"
                value={formValues.rolesTitle}
                isActive={activeFieldKey === "rolesTitle"}
                onChange={(val) => updateField("rolesTitle", val)}
                onFocus={() => setActiveFieldKey("rolesTitle")}
                helperText="Bold title rendered in dark blue (e.g. 'Roles')"
                placeholder="Roles"
              />
            </FieldGrid>
          </div>

          {/* 2.2 Roles Table */}
          <div className="pt-6 border-t border-zinc-100 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Current Job Positions ({roles.length})</p>
                <p className="text-xs text-zinc-500 mt-0.5">Active roles appear immediately in the 2-column grid on the careers page.</p>
              </div>
            </div>

            <div className="border border-zinc-100 rounded-xl overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-zinc-50/50 border-b border-zinc-100 text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
                    <th className="py-3 px-4 w-12">#</th>
                    <th className="py-3 px-4">Role Title & Description</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {roles.map((role, idx) => (
                    <tr key={role.id || idx} className="hover:bg-zinc-50/60 transition-colors">
                      <td className="py-3 px-4 font-mono text-zinc-400 text-xs">
                        {String(idx + 1).padStart(2, "0")}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg overflow-hidden bg-zinc-100 border border-zinc-200 relative shrink-0">
                            {role.image ? (
                              <img src={role.image} alt={role.title} className="w-full h-full object-cover" />
                            ) : (
                              <Briefcase size={16} className="m-auto text-zinc-400" />
                            )}
                          </div>
                          <div className="min-w-0 max-w-sm">
                            <p className="font-semibold text-zinc-900 text-sm truncate" dangerouslySetInnerHTML={{ __html: role.title }} />
                            <p className="text-xs text-zinc-400 truncate mt-0.5" dangerouslySetInnerHTML={{ __html: role.description || "No description provided" }} />
                            <div className="flex items-center gap-1.5 mt-1">
                              <span className="text-[10px] uppercase font-semibold text-zinc-400">Form:</span>
                              {(() => {
                                const assignedId = role.formId || resolveFormIdForRole(role.title || role.id);
                                const matchedForm = availableForms.find((f) => f.id === assignedId);
                                return (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#267298] bg-[#267298]/8 px-1.5 py-0.5 rounded">
                                    {matchedForm?.formTitle || role.formId || "Assigned"}
                                  </span>
                                );
                              })()}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 text-xs text-zinc-600 bg-zinc-100 px-2 py-0.5 rounded-md font-medium">
                          <Clock size={11} className="text-zinc-400" />
                          {role.type}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => toggleRoleStatus(idx)}
                          className={`text-xs font-semibold px-2 py-0.5 rounded-md border transition-colors cursor-pointer ${
                            role.isActive !== false
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                              : "bg-zinc-100 text-zinc-400 border-zinc-200 hover:bg-zinc-200"
                          }`}
                        >
                          {role.isActive !== false ? "Active" : "Hidden"}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEditRoleModal(idx)}
                            className={BTN_GHOST_EDIT}
                          >
                            <Pencil size={12} />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRole(idx)}
                            className={BTN_GHOST_DELETE}
                          >
                            <Trash2 size={12} />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {roles.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-zinc-400 text-sm">
                        No roles added yet. Click &quot;Add New Role&quot; above to create one.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* ── 3. CREATIVE FREELANCER COMMUNITY (PARALLAX SPECIALTY SECTION) ───────────── */}
        <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-8">
          <SectionHeader
            eyebrow="Section 03"
            title="Creative Freelancer Community (Parallax Showcase)"
            description="The parallax floating showcase section that invites freelance creatives to submit their portfolios and join the crew."
          />

          {/* 3.1 Headline & Introduction */}
          <div className="space-y-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Headline & Introduction</p>
              <p className="text-xs text-zinc-500 mt-0.5">Primary callout title and narrative description centered on the parallax section.</p>
            </div>

            <FieldGrid cols={1}>
              <RichInputField
                label="Headline Title"
                value={formValues.specialtyTitle}
                isActive={activeFieldKey === "specialtyTitle"}
                onChange={(val) => updateField("specialtyTitle", val)}
                onFocus={() => setActiveFieldKey("specialtyTitle")}
                helperText="e.g. 'Join our Creative Freelancer Community' or 'Looking for something specific?'"
                placeholder="Join our Creative Freelancer Community"
              />
            </FieldGrid>

            <FieldGrid cols={1}>
              <RichInputField
                label="Description Subtitle Narrative"
                value={formValues.specialtySubtitle}
                isActive={activeFieldKey === "specialtySubtitle"}
                onChange={(val) => updateField("specialtySubtitle", val)}
                onFocus={() => setActiveFieldKey("specialtySubtitle")}
                rows={2}
                helperText="Introductory narrative describing opportunities to collaborate on productions"
                placeholder="Are you a freelancer? Share your details with us and explore opportunities..."
              />
            </FieldGrid>
          </div>

          {/* 3.2 Action Button & CTA Destination */}
          <div className="pt-6 border-t border-zinc-100 space-y-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Call to Action & Destination</p>
              <p className="text-xs text-zinc-500 mt-0.5">Controls the interactive CTA button that opens the candidate application modal for freelancer submissions.</p>
            </div>

            <FieldGrid cols={2}>
              <RichInputField
                label="Button Action Label"
                value={formValues.specialtyBtn}
                isActive={activeFieldKey === "specialtyBtn"}
                onChange={(val) => updateField("specialtyBtn", val)}
                onFocus={() => setActiveFieldKey("specialtyBtn")}
                helperText="e.g. 'Join Crew' or 'Discuss Your Project'"
                placeholder="Join Crew"
              />
              <RichInputField
                label="Button Target Link / Fallback"
                value={formValues.specialtyBtnLink}
                isUrlOrSlug={true}
                isActive={activeFieldKey === "specialtyBtnLink"}
                onChange={(val) => updateField("specialtyBtnLink", val)}
                onFocus={() => setActiveFieldKey("specialtyBtnLink")}
                helperText="Fallback link if modal is not triggered (e.g. '#freelancer' or '#contact')"
                placeholder="#freelancer"
              />
            </FieldGrid>

            {/* 3.3 Application Form Selection */}
            <div className="pt-5 border-t border-zinc-100/80 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600">
                    Application Form (Popup Modal)
                  </label>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Select which form opens when candidates click the &ldquo;{formValues.specialtyBtn || "Join Crew"}&rdquo; button on the website.
                  </p>
                </div>
                <Link
                  href="/admin/forms"
                  target="_blank"
                  className="text-xs font-medium text-[#267298] hover:underline inline-flex items-center gap-1.5 shrink-0"
                >
                  <span>Manage Forms</span>
                  <ExternalLink size={12} />
                </Link>
              </div>

              <CustomSelect
                label=""
                value={formValues.specialtyFormId || ""}
                onChange={(val) => {
                  updateField("specialtyFormId", val);
                  setActiveFieldKey("specialtyFormId");
                }}
                onFocus={() => setActiveFieldKey("specialtyFormId")}
                options={freelancerFormOptions}
                variant="admin"
                size="md"
                placeholder="Select application form..."
              />

              {/* Selected Form Preview Details */}
              {(() => {
                const assignedFormId = formValues.specialtyFormId || "freelancers-circle";
                const matchedForm = availableForms.find((f) => f.id === assignedFormId);
                if (!matchedForm) return null;
                const totalFields = (matchedForm.sections || []).reduce(
                  (acc, sec) => acc + (sec.fields?.length || 0),
                  0
                );
                return (
                  <div className="p-3.5 rounded-xl bg-zinc-50/90 border border-zinc-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-zinc-900">{matchedForm.formTitle}</span>
                        {matchedForm.badge && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#267298]/10 text-[#267298]">
                            {matchedForm.badge}
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Connected to Modal
                        </span>
                      </div>
                      <p className="text-zinc-500">
                        Submissions route to Google Sheet: <strong className="text-zinc-700 font-medium">&ldquo;{matchedForm.sheetName}&rdquo;</strong> &bull; {matchedForm.sections?.length || 0} {matchedForm.sections?.length === 1 ? "Section" : "Sections"} &bull; {totalFields} Fields
                      </p>
                    </div>
                    <Link
                      href="/admin/forms"
                      target="_blank"
                      className="text-xs text-[#267298] hover:text-[#1a4f6a] font-medium inline-flex items-center gap-1 shrink-0 hover:underline"
                    >
                      <span>Edit Schema in Builder</span>
                      <ExternalLink size={12} />
                    </Link>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>

        {/* ── 4. STORIES FROM PIXELOGIK SECTION ─────────────────── */}
        <div id="stories" className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-8 scroll-mt-24">
          <SectionHeader
            eyebrow="Section 04"
            title="Stories From Pixelogik (Behind the Scenes Carousel)"
            description="Manage the interactive 3D coverflow carousel cards showcasing studio culture, productions, and Instagram reels."
            action={
              <button
                type="button"
                onClick={openNewStoryModal}
                className={BTN_PRIMARY}
              >
                <Plus size={14} />
                <span>Add Story Card</span>
              </button>
            }
          />

          {/* 4.1 Section Headline & Subtitle */}
          <div className="space-y-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Section Header & CTA</p>
              <p className="text-xs text-zinc-500 mt-0.5">Top-level narrative and explore button for the 3D behind-the-scenes showcase.</p>
            </div>

            <FieldGrid cols={1}>
              <RichInputField
                label="Headline Title"
                value={formValues.storiesTitle}
                isActive={activeFieldKey === "storiesTitle"}
                onChange={(val) => updateField("storiesTitle", val)}
                onFocus={() => setActiveFieldKey("storiesTitle")}
                helperText="e.g. 'Stories From Pixelogik'"
                placeholder="Stories From Pixelogik"
              />
            </FieldGrid>

            <FieldGrid cols={1}>
              <RichInputField
                label="Description Subtitle Narrative"
                value={formValues.storiesSubtitle}
                isActive={activeFieldKey === "storiesSubtitle"}
                onChange={(val) => updateField("storiesSubtitle", val)}
                onFocus={() => setActiveFieldKey("storiesSubtitle")}
                rows={2}
                helperText="Subtitle describing behind-the-scenes culture and team moments. Supports <br /> line breaks."
                placeholder="A glimpse into the people, projects, and moments behind Pixelogik..."
              />
            </FieldGrid>

            <FieldGrid cols={2}>
              <RichInputField
                label="CTA Button Label"
                value={formValues.storiesBtnText}
                isActive={activeFieldKey === "storiesBtnText"}
                onChange={(val) => updateField("storiesBtnText", val)}
                onFocus={() => setActiveFieldKey("storiesBtnText")}
                helperText="Button label beneath the 3D carousel (e.g. 'Inside Pixelogik')"
                placeholder="Inside Pixelogik"
              />
              <RichInputField
                label="CTA Button Destination Link"
                value={formValues.storiesBtnLink}
                isUrlOrSlug={true}
                isActive={activeFieldKey === "storiesBtnLink"}
                onChange={(val) => updateField("storiesBtnLink", val)}
                onFocus={() => setActiveFieldKey("storiesBtnLink")}
                helperText="Destination link for the explore button (e.g. '/projects' or '/blog')"
                placeholder="/projects"
              />
            </FieldGrid>
          </div>

          {/* 4.2 Stories Carousel Cards Table */}
          <div className="pt-6 border-t border-zinc-100 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Story Carousel Cards ({stories.length})</p>
                <p className="text-xs text-zinc-500 mt-0.5">Cards rotate dynamically in the 3D coverflow carousel on the public page.</p>
              </div>
            </div>

            <div className="border border-zinc-100 rounded-xl overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-zinc-50/50 border-b border-zinc-100 text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
                    <th className="py-3 px-4 w-12">#</th>
                    <th className="py-3 px-4">Story Card & Target</th>
                    <th className="py-3 px-4">Date / Tag</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {stories.map((story, idx) => {
                    return (
                      <tr key={story.id || idx} className="hover:bg-zinc-50/60 transition-colors">
                        <td className="py-3 px-4 font-mono text-zinc-400 text-xs">
                          {String(idx + 1).padStart(2, "0")}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg overflow-hidden bg-zinc-100 border border-zinc-200 relative shrink-0">
                              {story.image ? (
                                <img src={story.image} alt={story.title} className="w-full h-full object-cover" />
                              ) : (
                                <FileText size={16} className="m-auto text-zinc-400" />
                              )}
                            </div>
                            <div className="min-w-0 max-w-xs">
                              <p className="font-semibold text-zinc-900 text-sm truncate">{story.title || "Untitled Story"}</p>
                              <p className="text-xs text-zinc-400 truncate mt-0.5">{story.link || "/projects"}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className="inline-flex items-center gap-1 text-xs text-zinc-600 bg-zinc-100 px-2 py-0.5 rounded-md font-medium">
                            {story.date}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className="inline-flex items-center gap-1 text-xs text-[#267298] bg-[#267298]/10 px-2 py-0.5 rounded-md font-medium">
                            {story.category || "Culture"}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openEditStoryModal(idx)}
                              className={BTN_GHOST_EDIT}
                            >
                              <Pencil size={12} />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteStory(idx)}
                              className={BTN_GHOST_DELETE}
                            >
                              <Trash2 size={12} />
                              <span>Delete</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {stories.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-zinc-400 text-sm">
                        No story cards added yet. Click &quot;Add Story Card&quot; above to create one.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* ── 5. TALENT POOL SECTION ──────────────────────── */}
        <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-8">
          <SectionHeader
            eyebrow="Section 05"
            title="General Application & Talent Pool"
            description="Controls the 'Don't See the Right Role?' bottom callout, invitation copy, and candidate submission email address."
          />

          {/* 5.1 Headline & Copy */}
          <div className="space-y-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Headline & Description</p>
              <p className="text-xs text-zinc-500 mt-0.5">Encourages proactive applications when no direct job matches are currently listed.</p>
            </div>

            <FieldGrid cols={2}>
              <RichInputField
                label="Title Highlight Prefix"
                value={formValues.talentTitlePrefix}
                isActive={activeFieldKey === "talentTitlePrefix"}
                onChange={(val) => updateField("talentTitlePrefix", val)}
                onFocus={() => setActiveFieldKey("talentTitlePrefix")}
                helperText="Highlighted prefix with blue shimmer (e.g. 'Don\'t See')"
                placeholder="Don't See"
              />
              <RichInputField
                label="Title Main Text"
                value={formValues.talentTitle}
                isActive={activeFieldKey === "talentTitle"}
                onChange={(val) => updateField("talentTitle", val)}
                onFocus={() => setActiveFieldKey("talentTitle")}
                helperText="Remaining title (e.g. 'the Right Role?')"
                placeholder="the Right Role?"
              />
            </FieldGrid>

            <FieldGrid cols={1}>
              <RichInputField
                label="Section Subtitle Narrative"
                value={formValues.talentSubtitle}
                isActive={activeFieldKey === "talentSubtitle"}
                onChange={(val) => updateField("talentSubtitle", val)}
                rows={2}
                onFocus={() => setActiveFieldKey("talentSubtitle")}
                helperText="Description inviting prospective candidates to submit their CV and portfolios"
                placeholder="We're always interested in meeting talented people who can contribute to our team."
              />
            </FieldGrid>
          </div>

          {/* 5.2 Contact Email */}
          <div className="pt-6 border-t border-zinc-100 space-y-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Direct Contact Channel</p>
              <p className="text-xs text-zinc-500 mt-0.5">Email address linked in the talent submission pill bar.</p>
            </div>

            <FieldGrid cols={1}>
              <RichInputField
                label="Contact / Talent Email Address"
                value={formValues.talentEmail}
                isUrlOrSlug={true}
                isActive={activeFieldKey === "talentEmail"}
                onChange={(val) => updateField("talentEmail", val)}
                onFocus={() => setActiveFieldKey("talentEmail")}
                helperText="Direct email address displayed on the mail capsule button (e.g. 'careers@pixelogik.ae')"
                placeholder="careers@pixelogik.ae"
              />
            </FieldGrid>
          </div>
        </div>

        {/* ── 6. SEO & SOCIAL SHARING ─────────── */}
        <SeoSection
          eyebrow="Section 6"
          values={formValues}
          onChange={updateField}
          pagePath="/careers"
          defaultTitle="Careers & Creative Opportunities | Pixelogik Studio"
          defaultDescription="Explore career and freelance opportunities at Pixelogik. Join our creative media and production crew working on top tier visual storytelling across the UAE."
          uploadFolder="careers/seo"
        />

      </form>

      {/* ── ROLE MODAL ─────────────────────────────────────── */}
      {isRoleModalOpen && (
        <div className="fixed inset-0 z-[999999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-zinc-100 max-w-xl w-full overflow-hidden max-h-[90vh] flex flex-col animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/50">
              <h3 className="font-semibold text-zinc-900 text-base">
                {editingRoleIndex !== null ? "Edit Open Role" : "Add New Open Role"}
              </h3>
              <button
                type="button"
                onClick={() => setIsRoleModalOpen(false)}
                className="w-8 h-8 rounded-lg hover:bg-zinc-100 flex items-center justify-center text-zinc-400 hover:text-zinc-700 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <ModalToolbar currentLabel={modalActiveField} />

            <form onSubmit={handleSaveRole} className="p-6 space-y-4 overflow-y-auto">
              <ModalRichInputField
                label="Role Title"
                required
                value={roleForm.title}
                isActive={modalActiveField === "title"}
                error={roleTitleError}
                placeholder="e.g. Senior Videographer"
                className="font-semibold"
                onFocus={() => {
                  setModalActiveField("title");
                  saveModalSelection();
                }}
                onChange={(html) => {
                  saveModalSelection();
                  if (roleTitleError) setRoleTitleError("");
                  setRoleForm((prev) => ({ ...prev, title: html }));
                }}
              />

              <div className="grid grid-cols-2 gap-4">
                <ModalRichInputField
                  label="Location"
                  value={roleForm.location}
                  isActive={modalActiveField === "location"}
                  placeholder="e.g. Abu Dhabi / Dubai"
                  onFocus={() => {
                    setModalActiveField("location");
                    saveModalSelection();
                  }}
                  onChange={(html) => {
                    saveModalSelection();
                    setRoleForm((prev) => ({ ...prev, location: html }));
                  }}
                />
                <div>
                  <CustomSelect
                    label="Job Type"
                    value={roleForm.type || ""}
                    placeholder="Select job type"
                    error={roleTypeError}
                    onChange={(val) => {
                      setRoleTypeError("");
                      setRoleForm({ ...roleForm, type: val });
                    }}
                    options={["Full Time", "Part Time", "Contract", "Freelance"]}
                    variant="admin"
                    size="md"
                  />
                </div>
              </div>

              {/* Role Background Image with ImageUploadField */}
              <ImageUploadField
                label="Card Background Image"
                value={roleForm.image}
                folder="careers/roles"
                onChange={(url) => setRoleForm((prev) => ({ ...prev, image: url }))}
                helperText="Upload or enter an image URL displayed as the grayscale role card cover"
                placeholder="/images/careers/role-videographer.png or upload image..."
              />
              <AltTextField
                label="Card Image Alt Text"
                value={roleForm.imageAlt || ""}
                onChange={(val) => setRoleForm((prev) => ({ ...prev, imageAlt: val }))}
              />

              {/* Application Form Dropdown from Forms Module */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Application Form
                  </label>
                  <Link
                    href="/admin/forms"
                    target="_blank"
                    className="text-[11px] font-medium text-[#267298] hover:underline inline-flex items-center gap-1"
                  >
                    <span>Manage Forms</span>
                    <ExternalLink size={11} />
                  </Link>
                </div>
                <CustomSelect
                  label=""
                  value={roleForm.formId || ""}
                  onChange={(val) => setRoleForm({ ...roleForm, formId: val })}
                  options={[
                    { label: "Default Form (Auto-matched by Role Title)", value: "" },
                    ...availableForms.map((f) => ({
                      label: `${f.formTitle} (Sheet: ${f.sheetName})`,
                      value: f.id,
                    })),
                  ]}
                  variant="admin"
                  size="md"
                  placeholder="Select application form..."
                />
                <p className="text-xs text-zinc-400 mt-1">
                  Choose which application form candidates will fill out for this role. You can create or edit forms on the{" "}
                  <Link href="/admin/forms" target="_blank" className="text-[#267298] underline">
                    Forms admin page
                  </Link>.
                </p>
              </div>

              <ModalRichInputField
                label="Role Description"
                value={roleForm.description}
                isActive={modalActiveField === "description"}
                rows={3}
                placeholder="Provide a comprehensive description of role responsibilities and qualifications"
                onFocus={() => {
                  setModalActiveField("description");
                  saveModalSelection();
                }}
                onChange={(html) => {
                  saveModalSelection();
                  setRoleForm((prev) => ({ ...prev, description: html }));
                }}
              />

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="roleActive"
                  checked={roleForm.isActive !== false}
                  onChange={(e) => setRoleForm({ ...roleForm, isActive: e.target.checked })}
                  className="w-4 h-4 text-[#267298] rounded focus:ring-[#267298] cursor-pointer"
                />
                <label htmlFor="roleActive" className="text-sm font-medium text-zinc-700 cursor-pointer">
                  Visible on public careers page
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={() => setIsRoleModalOpen(false)}
                  className={BTN_SECONDARY}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={BTN_PRIMARY}
                >
                  Save Role
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── STORY MODAL ────────────────────────────────────── */}
      {isStoryModalOpen && (
        <div className="fixed inset-0 z-[999999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-zinc-100 max-w-lg w-full overflow-hidden max-h-[90vh] flex flex-col animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/50">
              <h3 className="font-semibold text-zinc-900 text-base">
                {editingStoryIndex !== null ? "Edit Story Card" : "Add New Story Card"}
              </h3>
              <button
                type="button"
                onClick={() => setIsStoryModalOpen(false)}
                className="w-8 h-8 rounded-lg hover:bg-zinc-100 flex items-center justify-center text-zinc-400 hover:text-zinc-700 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveStory} className="p-6 space-y-4 overflow-y-auto">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Story Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={storyForm.title}
                  onChange={(e) => {
                    if (storyTitleError) setStoryTitleError("");
                    setStoryForm({ ...storyForm, title: e.target.value });
                  }}
                  placeholder="e.g. Studio Workshops & Innovation"
                  className={`w-full px-3.5 py-2.5 bg-zinc-50 border rounded-xl text-sm font-medium focus:bg-white focus:outline-none transition-colors ${
                    storyTitleError
                      ? "border-red-400 ring-2 ring-red-400/20"
                      : "border-zinc-200 focus:border-[#267298] focus:ring-2 focus:ring-[#267298]/15"
                  }`}
                />
                {storyTitleError && (
                  <p className="text-xs text-red-500 font-medium">{storyTitleError}</p>
                )}
              </div>

              {/* Instagram Reel / Video URL */}
              <VideoUrlInput
                label="Instagram Video / Reel URL"
                helperText="Paste Instagram Reel or Post URL (e.g. https://www.instagram.com/reel/C-...), Vimeo link, YouTube, or direct MP4 URL"
                value={storyForm.videoUrl || ""}
                onChange={(val) => {
                  setStoryForm((prev) => {
                    const next = { ...prev, videoUrl: val };
                    if (!next.link || next.link === "/projects") {
                      next.link = val || "/projects";
                    }
                    return next;
                  });
                }}
                placeholder="https://www.instagram.com/reel/... or https://instagram.com/p/..."
                onCaptureFrame={(dataUrl) => {
                  setStoryForm((prev) => ({ ...prev, image: dataUrl }));
                }}
              />

              {/* Story / Reel Cover Image */}
              <VideoPosterField
                label="Story / Reel Cover Image"
                helperText="Cover frame displayed in the 3D stories carousel. Instagram links can't be extracted — upload a cover instead."
                value={storyForm.image}
                videoUrl={storyForm.videoUrl || ""}
                uploadFolder="careers/stories"
                onChange={(val) => setStoryForm((prev) => ({ ...prev, image: val }))}
              />
              <AltTextField
                mediaType={storyForm.videoUrl ? "video" : "image"}
                value={storyForm.imageAlt || ""}
                onChange={(val) => setStoryForm((prev) => ({ ...prev, imageAlt: val }))}
              />

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Date / Subtext
                  </label>
                  <input
                    type="text"
                    value={storyForm.date}
                    onChange={(e) => setStoryForm({ ...storyForm, date: e.target.value })}
                    placeholder="e.g. 08 Aug 2026"
                    className="w-full px-3.5 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:border-[#267298] transition-colors"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Category Tag
                  </label>
                  <input
                    type="text"
                    value={storyForm.category || ""}
                    onChange={(e) => setStoryForm({ ...storyForm, category: e.target.value })}
                    placeholder="e.g. Studio Life"
                    className="w-full px-3.5 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:border-[#267298] transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Target Link (Optional)
                </label>
                <input
                  type="text"
                  value={storyForm.link || ""}
                  onChange={(e) => setStoryForm({ ...storyForm, link: e.target.value })}
                  placeholder="e.g. https://www.instagram.com/reel/... or /projects"
                  className="w-full px-3.5 py-2 bg-zinc-50 border border-zinc-200 rounded-xl font-mono text-xs focus:bg-white focus:outline-none focus:border-[#267298] transition-colors"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={() => setIsStoryModalOpen(false)}
                  className={BTN_SECONDARY}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={BTN_PRIMARY}
                >
                  Save Story
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
