"use client";

import { DraftPublishButtons, DraftBadge } from "@/components/admin/DraftPublishButtons";
import { useUnsavedGuard } from "@/components/admin/UnsavedChangesGuard";
import { useRouter } from "next/navigation";
import React, { useState, useRef, useTransition, useEffect, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  Save,
  Check,
  Loader2,
  Undo,
  Redo,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Code,
  Quote,
  Palette,
  Highlighter,
  Pilcrow,
  ChevronDown,
  Plus,
  Pencil,
  Trash2,
  X,
  List,
  ListOrdered,
  Indent, Outdent,
  Image as ImageIcon,
  Link as LinkIcon,
  Unlink,
  Eraser,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  ExternalLink,
  GripVertical,
  Sparkles,
  HelpCircle,
  Film,
  Layers,
  Calendar,
  Search,
  Video,
  UploadCloud,
  Upload,
  CheckCircle2,
  AlertCircle,
  Megaphone,
  Play,
  Building2,
  RefreshCw,
} from "lucide-react";
import dynamic from "next/dynamic";
import { ProjectDetailPageContent, ProjectQuestionItem, ProjectPhotoItem } from "@/data/project-detail-defaults";
import { PortfolioShowcaseItem, DEFAULT_SHOWCASE_ITEMS } from "@/data/portfolio-defaults";
import { ServiceOfferingItem, DEFAULT_SERVICES } from "@/data/services-catalog";
import { saveProjectDetailContent, getAdminClients } from "./actions";
import { type ClientLogoItem } from "@/components/home/TrustedClients";
import { isVideoSource, isImageSource, resolveVideoSource } from "@/lib/media/video";
import { stripHtmlAndEntities } from "@/lib/text/richText";
import { resolveAllProjectLogos, resolveClientForLogo } from "@/lib/cms/clientResolver";
import VideoUrlInput from "@/components/admin/VideoUrlInput";
import VideoPosterField from "@/components/admin/VideoPosterField";
import AltTextField from "@/components/admin/AltTextField";
import SeoSection from "@/components/admin/SeoSection";
import { seoToFormValues, SEO_FORM_KEYS } from "@/lib/seo/seo";
import { uploadFileToFirebase, uploadExtractedFrameToFirebase } from "@/lib/upload/lazyUpload";
import { extractVideoThumbnail } from "@/lib/media/videoThumbnail";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { DEFAULT_CATEGORY_OPTIONS, DEFAULT_PROJECT_SERVICE_OPTIONS } from "../projectOptions";
import { handlePlainTextPaste } from "@/lib/text/plainPaste";
import { useDragReorder, arrayMove } from "@/hooks/useDragReorder";

// Video player loaded dynamically on demand
const UniversalVideoPlayer = dynamic(() => import("@/components/media/UniversalVideoPlayer"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center gap-1.5 text-white/50 text-xs">
      <Loader2 size={13} className="animate-spin" />
      <span>Loading player...</span>
    </div>
  ),
});

interface ShowcaseItemThumbnailProps {
  item: {
    id?: number | string;
    title?: string;
    image?: string;
    videoUrl?: string;
    category?: string;
    subcategory?: string;
    alt?: string;
    client?: string;
  };
  className?: string;
  showBadge?: boolean;
}

function ShowcaseItemThumbnail({ item, className = "", showBadge = true }: ShowcaseItemThumbnailProps) {
  const [imgFailed, setImgFailed] = useState(false);

  let rawImg = (item.image || "").trim();
  let rawVid = (item.videoUrl || "").trim();

  if (rawImg && isVideoSource(rawImg) && !rawVid) {
    rawVid = rawImg;
    rawImg = "";
  }

  if (rawVid && isImageSource(rawVid) && !rawImg) {
    rawImg = rawVid;
    rawVid = "";
  }

  if (!rawImg && !rawVid) {
    const defaultItem = DEFAULT_SHOWCASE_ITEMS.find(
      (d) => String(d.id) === String(item.id) || d.title === (item.title || item.alt)
    );
    if (defaultItem) {
      if (defaultItem.image) rawImg = defaultItem.image.trim();
      if (defaultItem.videoUrl) rawVid = defaultItem.videoUrl.trim();
    }
  }

  let resolvedImgUrl = rawImg;
  if (resolvedImgUrl) {
    if (resolvedImgUrl.toLowerCase().startsWith("public/")) {
      resolvedImgUrl = "/" + resolvedImgUrl.slice(7);
    } else if (
      !resolvedImgUrl.startsWith("/") &&
      !resolvedImgUrl.startsWith("http://") &&
      !resolvedImgUrl.startsWith("https://") &&
      !resolvedImgUrl.startsWith("data:")
    ) {
      resolvedImgUrl = "/" + resolvedImgUrl;
    }
  }

  const vInfo = rawVid ? resolveVideoSource(rawVid) : null;

  if (resolvedImgUrl && !imgFailed) {
    return (
      <div className={`relative w-full h-full bg-zinc-900 overflow-hidden flex items-center justify-center ${className}`}>
        <img
          src={resolvedImgUrl}
          alt={item.title || item.alt || "Thumbnail"}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          onError={() => setImgFailed(true)}
        />
        {showBadge && rawVid && (
          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/75 backdrop-blur-xs text-white text-[11px] sm:text-[10px] font-medium z-10 pointer-events-none">
            <Video size={10} /> Video
          </span>
        )}
      </div>
    );
  }

  if (vInfo) {
    if (vInfo.thumbnailUrl) {
      return (
        <div className={`relative w-full h-full bg-zinc-900 overflow-hidden flex items-center justify-center ${className}`}>
          <img
            src={vInfo.thumbnailUrl}
            alt="Video Poster"
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
          {showBadge && (
            <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/75 backdrop-blur-xs text-white text-[11px] sm:text-[10px] font-medium z-10 pointer-events-none">
              <Film size={10} /> Video
            </span>
          )}
        </div>
      );
    }

    const videoSrc = vInfo.normalizedUrl.startsWith("http://") || vInfo.normalizedUrl.startsWith("https://")
      ? `/api/video-proxy?url=${encodeURIComponent(vInfo.normalizedUrl)}#t=0.5`
      : `${vInfo.normalizedUrl}#t=0.5`;

    return (
      <div className={`relative w-full h-full bg-zinc-900 overflow-hidden flex items-center justify-center ${className}`}>
        <video
          src={videoSrc}
          className="w-full h-full object-cover"
          muted
          playsInline
          preload="metadata"
        />
        {showBadge && (
          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/75 backdrop-blur-xs text-white text-[11px] sm:text-[10px] font-medium z-10 pointer-events-none">
            <Video size={10} /> Video
          </span>
        )}
      </div>
    );
  }

  return (
    <div className={`w-full h-full flex items-center justify-center bg-zinc-100 text-zinc-400 text-[11px] sm:text-[10px] ${className}`}>
      <ImageIcon size={14} className="text-zinc-300" />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
    DESIGN TOKENS & PRESETS (MATCHING PIXELOGIK ADMIN BLUEPRINT)
───────────────────────────────────────────────────────────── */
export const BTN_PRIMARY =
  "inline-flex items-center gap-2 h-9 px-4 bg-[#267298] text-white text-[15px] sm:text-sm font-medium rounded-xl hover:bg-[#1a4f6a] transition-all active:scale-95 shrink-0 shadow-sm disabled:opacity-50 cursor-pointer";
export const BTN_PRIMARY_SUCCESS =
  "inline-flex items-center gap-2 h-9 px-4 bg-emerald-600 text-white text-[15px] sm:text-sm font-medium rounded-xl hover:bg-emerald-700 transition-all active:scale-95 shrink-0 shadow-sm cursor-pointer";
export const BTN_SECONDARY =
  "inline-flex items-center gap-2 h-9 px-4 text-[15px] sm:text-sm font-medium text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all active:scale-95 shrink-0 cursor-pointer";
export const BTN_GHOST_EDIT =
  "inline-flex items-center gap-1.5 h-8 px-3 text-[13px] sm:text-xs font-medium text-[#267298] border border-[#267298]/20 rounded-lg hover:bg-[#267298]/5 transition-all active:scale-95 cursor-pointer";
export const BTN_GHOST_DELETE =
  "inline-flex items-center gap-1.5 h-8 px-3 text-[13px] sm:text-xs font-medium text-red-600 border border-red-100 rounded-lg hover:bg-red-50 transition-all active:scale-95 cursor-pointer";

export const PRESET_COLORS = [
  { label: "Dark", value: "#111111", class: "bg-[#111111]" },
  { label: "Brand Blue", value: "#267298", class: "bg-[#267298]" },
  { label: "Teal", value: "#1E5A78", class: "bg-[#1E5A78]" },
  { label: "Indigo", value: "#4F46E5", class: "bg-[#4F46E5]" },
  { label: "Rose", value: "#E11D48", class: "bg-[#E11D48]" },
  { label: "Emerald", value: "#059669", class: "bg-[#059669]" },
  { label: "Amber", value: "#D97706", class: "bg-[#D97706]" },
  { label: "Muted", value: "#6B7280", class: "bg-[#6B7280]" },
  { label: "White", value: "#FFFFFF", class: "bg-white border border-gray-300" },
];

export const PRESET_HIGHLIGHTS = [
  { label: "None", value: "transparent", class: "bg-transparent border border-gray-200" },
  { label: "Yellow", value: "#FEF08A", class: "bg-[#FEF08A]" },
  { label: "Cyan", value: "#A5F3FC", class: "bg-[#A5F3FC]" },
  { label: "Green", value: "#BBF7D0", class: "bg-[#BBF7D0]" },
  { label: "Pink", value: "#FBCFE8", class: "bg-[#FBCFE8]" },
  { label: "Lavender", value: "#E0E7FF", class: "bg-[#E0E7FF]" },
];

export const PRESET_TAG_SUGGESTIONS = [
  "CREATIVE DIRECTION",
  "PRODUCTION PLANNING",
  "LOCATION PLANNING",
  "LIGHTING",
  "CREW COORDINATION",
  "CAMERA SETUP",
  "PHOTOGRAPHY",
  "INTERVIEWS",
  "CONTENT PLANNING",
  "POST-PRODUCTION",
  "COLOR GRADING",
  "SOUND DESIGN",
  "MOTION GRAPHICS",
];

export function SectionHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-zinc-100">
      <div>
        <p className="text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 mb-1">{eyebrow}</p>
        <h2 className="text-[15px] sm:text-lg font-semibold text-zinc-900">{title}</h2>
        {description && <p className="text-[15px] sm:text-sm text-zinc-500 mt-1 max-w-xl">{description}</p>}
      </div>
      {action && <div className="shrink-0 mt-1">{action}</div>}
    </div>
  );
}

export function FieldGrid({
  children,
  cols = 2,
}: {
  children: React.ReactNode;
  cols?: 1 | 2 | 3 | 4;
}) {
  const colClass =
    {
      1: "grid-cols-1",
      2: "grid-cols-1 md:grid-cols-2",
      3: "grid-cols-1 md:grid-cols-3",
      4: "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4",
    }[cols] || "grid-cols-1 md:grid-cols-2";
  return <div className={`grid ${colClass} gap-5`}>{children}</div>;
}

export function ImageUploadButton({
  onUpload,
  className = "px-3 h-10",
  children,
  title = "Upload Image",
}: {
  onUpload: (url: string) => void;
  className?: string;
  children?: React.ReactNode;
  title?: string;
}) {
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const result = await uploadFileToFirebase(file, {
        folder: "projects/galleries",
        autoCompress: true,
        compressionOptions: {
          maxSizeMB: 1.5,
          maxWidthOrHeight: 2560,
          fileType: "image/webp",
          initialQuality: 0.85,
        },
      });
      if (result.url) {
        onUpload(result.url);
      }
    } catch (err: any) {
      console.error("Firebase upload error:", err);
      alert("Error uploading image: " + (err?.message || "Unknown error"));
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <>
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="image/jpeg,image/png,image/webp,image/jpg"
        className="hidden"
      />
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        disabled={isUploading}
        className={`shrink-0 inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50 ${className}`}
        title={title}
      >
        {isUploading ? (
          <Loader2 size={14} className="animate-spin text-current" />
        ) : children ? (
          children
        ) : (
          <ImageIcon size={14} />
        )}
      </button>
    </>
  );
}

export function RichInputField({
  label,
  helperText,
  value,
  isActive = false,
  isUrlOrSlug = false,
  hideUpload = false,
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
  hideUpload?: boolean;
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
    if (contentRef.current) onChange(contentRef.current.innerHTML);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    let text = e.clipboardData.getData("text/plain") || "";
    if (rows === 1) {
      text = text.replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();
    }
    document.execCommand("insertText", false, text);
    handleInput();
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
      if (rows === 1) {
        e.preventDefault();
        return;
      }
      setTimeout(handleInput, 10);
    }
  };

  const baseInput = `w-full bg-zinc-50 hover:bg-white focus:bg-white border rounded-xl px-3.5 text-[15px] sm:text-sm text-zinc-900 leading-relaxed focus:outline-none transition-all ${
    isActive
      ? isUrlOrSlug
        ? "border-amber-400 ring-2 ring-amber-400/15 bg-white font-mono text-[13px] sm:text-xs"
        : "border-[#267298] ring-2 ring-[#267298]/15 bg-white"
      : "border-zinc-200 hover:border-zinc-300"
  }`;

  return (
    <div className="space-y-1.5 w-full">
      <div className="flex items-center justify-between gap-2 min-h-[22px]">
        <label
          className={`block text-[15px] sm:text-sm font-medium transition-colors ${
            isActive ? (isUrlOrSlug ? "text-amber-600 font-semibold" : "text-[#267298] font-semibold") : "text-zinc-700"
          }`}
        >
          {label}
        </label>
        {isActive && isUrlOrSlug && (
          <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 text-[11px] sm:text-[10px] font-semibold animate-in fade-in duration-150">
            URL / Link
          </span>
        )}
      </div>
      {isUrlOrSlug ? (
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={value || ""}
            onFocus={onFocus}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className={`${baseInput} h-10 font-mono text-[13px] sm:text-xs flex-1`}
          />
          {!hideUpload && <ImageUploadButton onUpload={onChange} />}
        </div>
      ) : (
        <div
          ref={contentRef}
          contentEditable
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          onFocus={onFocus}
          onInput={handleInput}
          onBlur={handleInput}
          onKeyUp={() => { if (onFocus) onFocus(); }}
          onMouseUp={() => { if (onFocus) onFocus(); }}
          className={`${baseInput} py-2.5 prose prose-sm max-w-none empty:before:content-[attr(data-placeholder)] empty:before:text-zinc-400 ${
            rows > 1 ? "min-h-[88px]" : "min-h-[42px]"
          }`}
          data-placeholder={placeholder || `Enter ${label.toLowerCase()}…`}
        />
      )}
      {helperText && <p className="text-[13px] sm:text-xs text-zinc-400 leading-normal">{helperText}</p>}
    </div>
  );
}

function parseToIsoDate(dateStr: string): string {
  if (!dateStr) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const parsed = Date.parse(dateStr);
  if (isNaN(parsed)) return "";
  const d = new Date(parsed);
  return d.toISOString().split("T")[0];
}

function formatIsoToReadable(isoDate: string): string {
  if (!isoDate) return "";
  const [year, month, day] = isoDate.split("-").map(Number);
  if (!year || !month || !day) return isoDate;
  const d = new Date(year, month - 1, day);
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function DatePickerField({
  label,
  value,
  onChange,
  onFocus,
  isActive = false,
  helperText,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  onFocus?: () => void;
  isActive?: boolean;
  helperText?: string;
}) {
  const isoDate = parseToIsoDate(value);
  const hiddenDateInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="space-y-1.5 w-full">
      <div className="flex items-center justify-between gap-2 min-h-[22px]">
        <label
          className={`block text-[15px] sm:text-sm font-medium transition-colors ${
            isActive ? "text-[#267298] font-semibold" : "text-zinc-700"
          }`}
        >
          {label}
        </label>
      </div>

      <div className="relative flex items-center">
        <input
          type="text"
          value={value || ""}
          onFocus={onFocus}
          onChange={(e) => onChange(e.target.value)}
          placeholder="e.g. 17 June 2026"
          className={`w-full bg-zinc-50 hover:bg-white focus:bg-white border rounded-xl pl-3.5 pr-10 h-10 text-[15px] sm:text-sm text-zinc-900 leading-relaxed focus:outline-none transition-all ${
            isActive
              ? "border-[#267298] ring-2 ring-[#267298]/15 bg-white"
              : "border-zinc-200 hover:border-zinc-300"
          }`}
        />
        <button
          type="button"
          onClick={() => {
            if (hiddenDateInputRef.current) {
              hiddenDateInputRef.current.showPicker?.();
              hiddenDateInputRef.current.focus();
            }
          }}
          className="absolute right-2.5 p-1.5 text-zinc-400 hover:text-[#267298] hover:bg-zinc-100 rounded-lg transition-colors cursor-pointer"
          title="Open Calendar Picker"
        >
          <Calendar size={15} />
        </button>

        <input
          ref={hiddenDateInputRef}
          type="date"
          value={isoDate}
          onChange={(e) => {
            if (e.target.value) {
              const formatted = formatIsoToReadable(e.target.value);
              onChange(formatted);
            }
          }}
          className="sr-only absolute opacity-0 pointer-events-none"
          tabIndex={-1}
        />
      </div>
      {helperText && <p className="text-[13px] sm:text-xs text-zinc-400 leading-normal">{helperText}</p>}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
    TABLE RICH CELL — CARET-SAFE CONTROLLED CONTENTEDITABLE CELL
───────────────────────────────────────────────────────────── */
function TableRichCell({
  value,
  onChange,
  onFocus,
  placeholder = "",
  className = "",
}: {
  value: string;
  onChange: (val: string) => void;
  onFocus?: () => void;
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
      data-placeholder={placeholder}
      className={className}
    />
  );
}

export const SERVICE_OPTIONS = DEFAULT_SERVICES.map((s) =>
  s.titlePrimary.replace(/<[^>]*>?/gm, "").trim()
);

export const CATEGORY_OPTIONS = DEFAULT_CATEGORY_OPTIONS;


function DropdownSelectField({
  label,
  value,
  onChange,
  onFocus,
  isActive = false,
  options,
  helperText,
  placeholder = "Select an option...",
  multiple = false,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  onFocus?: () => void;
  isActive?: boolean;
  options: string[];
  helperText?: string;
  placeholder?: string;
  /** Pick several options. The value is stored as one comma-separated string ("A, B"). */
  multiple?: boolean;
}) {
  const cleanValue = (value || "").replace(/<[^>]*>/g, "").trim();

  if (multiple) {
    // Titles in `options` may themselves contain commas, so match known options first,
    // then split whatever is left (e.g. an old value that is no longer in the list).
    let rest = cleanValue;
    const selected: string[] = [];
    [...options]
      .sort((a, b) => b.length - a.length)
      .forEach((opt) => {
        if (opt && rest.includes(opt)) {
          selected.push(opt);
          rest = rest.replace(opt, "|");
        }
      });
    rest
      .split("|")
      .flatMap((part) => part.split(","))
      .map((part) => part.trim())
      .filter(Boolean)
      .forEach((part) => selected.push(part));
    // Keep the order the options are listed in, with old/unknown values last
    const ordered = [
      ...options.filter((opt) => selected.includes(opt)),
      ...selected.filter((s) => !options.includes(s)),
    ];
    const stale = ordered.filter((s) => !options.includes(s));

    return (
      <div className="space-y-1.5 w-full">
        <div className="flex items-center justify-between gap-2 min-h-[22px]">
          <label
            className={`block text-[15px] sm:text-sm font-medium transition-colors ${
              isActive ? "text-[#267298] font-semibold" : "text-zinc-700"
            }`}
          >
            {label}
          </label>
        </div>

        <CustomSelect
          value=""
          onChange={() => {}}
          multiple
          values={ordered}
          onChangeMultiple={(next) => onChange(next.join(", "))}
          onFocus={onFocus}
          options={[...stale, ...options]}
          placeholder={placeholder}
          allowCustom={false}
          variant="admin"
          size="md"
          helperText={helperText ?? "You can select more than one."}
        />
      </div>
    );
  }

  return (
    <div className="space-y-1.5 w-full">
      <div className="flex items-center justify-between gap-2 min-h-[22px]">
        <label
          className={`block text-[15px] sm:text-sm font-medium transition-colors ${
            isActive ? "text-[#267298] font-semibold" : "text-zinc-700"
          }`}
        >
          {label}
        </label>
      </div>

      <CustomSelect
        value={cleanValue}
        onChange={onChange}
        onFocus={onFocus}
        options={cleanValue && !options.includes(cleanValue) ? [cleanValue, ...options] : options}
        placeholder={placeholder}
        allowCustom={false}
        variant="admin"
        size="md"
        helperText={helperText}
      />
    </div>
  );
}

function GalleryTable({
  photos,
  setPhotos,
  onFocusField,
  activeFieldKey,
  sectionName,
  addLabel,
  defaultImage,
  defaultTitle,
  onOpenPortfolioPicker,
  portfolioOnly,
  onPlayVideo,
  onEditMedia,
}: {
  photos: ProjectPhotoItem[];
  setPhotos: React.Dispatch<React.SetStateAction<ProjectPhotoItem[]>>;
  onFocusField: (field: string, label: string) => void;
  activeFieldKey?: string;
  sectionName: string;
  addLabel: string;
  defaultImage: string;
  defaultTitle: string;
  onOpenPortfolioPicker?: (replaceIndex?: number) => void;
  portfolioOnly?: boolean;
  onPlayVideo?: (videoUrl: string, title: string) => void;
  onEditMedia?: (index: number) => void;
}) {
  const { getRowProps, getHandleProps } = useDragReorder((from, to) => {
    if (from !== to) setPhotos(arrayMove(photos, from, to));
  });

  const deleteItem = (idx: number) => {
    setPhotos(photos.filter((_, i) => i !== idx));
  };

  return (
    <div className="border border-zinc-100 rounded-xl overflow-hidden shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-zinc-50/80 border-b border-zinc-100">
              <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 w-14 text-center">#</th>
              <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 w-28">Preview</th>
              <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400">Photo / Media</th>
              <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 w-64">Title / Caption</th>
              <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 text-right w-28">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 text-[15px] sm:text-sm bg-white">
            {photos.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-zinc-400 text-[13px] sm:text-xs bg-zinc-50/50">
                  No photos in this gallery. Click &quot;{addLabel}&quot; above to add images.
                </td>
              </tr>
            ) : (
              photos.map((photo, i) => (
                <tr
                  key={photo.id || i}
                  {...getRowProps(i, { handleOnly: true })}
                  className={`hover:bg-zinc-50/40 transition-colors group align-middle ${getRowProps(i, { handleOnly: true }).className}`}
                >
                  <td className="py-3.5 px-4 text-center">
                    <div className="inline-flex items-center gap-1">
                      <GripVertical {...getHandleProps(i)} size={14} className="text-zinc-300 hover:text-zinc-600 shrink-0 cursor-grab active:cursor-grabbing" aria-label="Drag to reorder" />
                      <span className="inline-flex items-center justify-center font-mono text-[13px] sm:text-xs font-semibold text-[#267298] bg-[#267298]/10 px-2 py-0.5 rounded">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    {(() => {
                      const rawVid = (photo.videoUrl || "").trim();
                      const vInfo = rawVid ? resolveVideoSource(rawVid) : null;
                      const displayImg = photo.image || photo.thumbnail || vInfo?.thumbnailUrl || "";
                      const hasVideo = Boolean(rawVid);

                      return (
                        <div className="relative w-20 h-12 rounded-lg overflow-hidden bg-neutral-900 border border-zinc-200 shrink-0 shadow-xs group/thumb">
                          {displayImg ? (
                            <Image
                              src={displayImg}
                              alt={photo.title ? photo.title.replace(/<[^>]*>/g, "") : "Gallery"}
                              fill
                              className="object-cover group-hover/thumb:scale-105 transition-transform duration-200"
                              unoptimized
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[11px] sm:text-[10px] text-zinc-400 font-medium">
                              {hasVideo ? <Video size={14} className="text-zinc-400" /> : "No image"}
                            </div>
                          )}

                          {/* Video Overlay + Play Button */}
                          {hasVideo && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onPlayVideo?.(rawVid, photo.title ? photo.title.replace(/<[^>]*>/g, "") : (sectionName === "project" ? "Gallery Video" : "Behind the Scenes Video"));
                              }}
                              className="absolute inset-0 flex items-center justify-center bg-black/40 hover:bg-black/60 transition-colors cursor-pointer group/btn"
                              title="Play Video in Pop-up"
                            >
                              <div className="w-6 h-6 rounded-full bg-white/95 text-[#267298] shadow-md flex items-center justify-center group-hover/btn:scale-110 group-hover/btn:bg-white transition-all">
                                <Play size={11} className="ml-0.5 fill-[#267298]" />
                              </div>
                              <span className="absolute bottom-1 left-1 px-1 py-0.2 rounded bg-black/75 text-[9px] font-semibold text-white pointer-events-none">
                                {vInfo?.type === "vimeo" ? "VIMEO" : "VIDEO"}
                              </span>
                            </button>
                          )}
                        </div>
                      );
                    })()}
                  </td>
                  <td className="py-3.5 px-4">
                    {(() => {
                      const rawVid = (photo.videoUrl || "").trim();
                      const vInfo = rawVid ? resolveVideoSource(rawVid) : null;
                      const hasVideo = Boolean(rawVid);
                      const hasImage = Boolean(photo.image || photo.thumbnail);

                      return (
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => {
                              if (onEditMedia) {
                                onEditMedia(i);
                              } else if (onOpenPortfolioPicker) {
                                onOpenPortfolioPicker(i);
                              }
                            }}
                            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-xl bg-white hover:bg-[#267298]/10 text-[#267298] hover:text-[#1a4f6a] border border-zinc-200 hover:border-[#267298]/40 text-xs font-semibold shadow-2xs transition-all active:scale-95 cursor-pointer shrink-0"
                            title="Edit Media (Portfolio, Upload, or Vimeo link)"
                          >
                            <Pencil size={12} className="text-[#267298]" />
                            <span>Edit</span>
                          </button>

                          {/* Media Details Pill / Summary */}
                          <div className="flex items-center gap-2 min-w-0">
                            {hasVideo ? (
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border shrink-0 ${vInfo?.badge.bg} ${vInfo?.badge.text} ${vInfo?.badge.border}`}>
                                  <Video size={10} />
                                  <span>{vInfo?.type === "vimeo" ? "Vimeo" : "Video"}</span>
                                </span>
                                <span className="font-mono text-[11px] text-zinc-600 truncate max-w-[200px]" title={rawVid}>
                                  {rawVid}
                                </span>
                                {onPlayVideo && (
                                  <button
                                    type="button"
                                    onClick={() => onPlayVideo(rawVid, photo.title ? photo.title.replace(/<[^>]*>/g, "") : (sectionName === "project" ? "Gallery Video" : "Behind the Scenes Video"))}
                                    className="inline-flex items-center gap-1 px-2 h-6 rounded-md bg-[#267298]/10 hover:bg-[#267298] text-[#267298] hover:text-white text-[11px] font-semibold transition-colors cursor-pointer shrink-0"
                                    title="Play Video in Pop-up"
                                  >
                                    <Play size={9} className="fill-current" />
                                    <span>Play</span>
                                  </button>
                                )}
                              </div>
                            ) : hasImage ? (
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border bg-emerald-50 text-emerald-700 border-emerald-200 shrink-0">
                                  <CheckCircle2 size={10} />
                                  <span>Ready</span>
                                </span>
                                <span className="font-mono text-[11px] text-zinc-500 truncate max-w-[200px]" title={photo.image || photo.thumbnail}>
                                  {(photo.image || photo.thumbnail || "").split("/").pop()}
                                </span>
                              </div>
                            ) : (
                              <span className="text-xs text-zinc-400 italic">No media set</span>
                            )}
                          </div>
                        </div>
                      );
                    })()}
                  </td>
                  <td className="py-3.5 px-4">
                    <TableRichCell
                      value={photo.title}
                      placeholder="Photo Title / Caption"
                      onFocus={() => onFocusField(`title_${sectionName}_${i}`, `${sectionName} Photo ${i + 1} Title`)}
                      onChange={(html) => {
                        const n = [...photos];
                        n[i].title = html;
                        setPhotos(n);
                      }}
                      className={`w-full min-h-[40px] bg-zinc-50 hover:bg-white focus:bg-white border rounded-xl px-3.5 py-2 text-[13px] sm:text-xs text-zinc-900 leading-relaxed focus:outline-none transition-all prose prose-xs max-w-none empty:before:content-[attr(data-placeholder)] empty:before:text-zinc-400 ${
                        activeFieldKey === `title_${sectionName}_${i}`
                          ? "border-[#267298] ring-2 ring-[#267298]/15 bg-white"
                          : "border-zinc-200 hover:border-zinc-300"
                      }`}
                    />
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => deleteItem(i)}
                        className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                        title="Delete Photo"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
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
  onMouseDown,
  title,
  children,
  className = "",
  isActive = false,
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
      className={`h-7 px-1.5 rounded-md transition-all active:scale-95 flex items-center justify-center font-medium ${
        isActive
          ? "bg-[#267298] text-white shadow-sm ring-1 ring-white font-semibold"
          : "text-zinc-600 hover:bg-white hover:text-zinc-900 hover:shadow-sm"
      } ${className}`}
    >
      {children}
    </button>
  );
}

function FinalWorkTableThumbnail({ item, onPlay }: { item: any; onPlay?: () => void }) {
  const [imgFailed, setImgFailed] = useState(false);
  const rawThumb = (item.thumbnail || item.image || "").trim();
  const rawVid = (item.videoUrl || item.vimeoEmbedUrl || "").trim();
  const vInfo = rawVid ? resolveVideoSource(rawVid) : null;
  const displayThumb = !imgFailed && rawThumb ? rawThumb : vInfo?.thumbnailUrl || "";

  return (
    <div className="relative w-16 h-10 rounded-lg overflow-hidden bg-zinc-900 border border-zinc-200 shrink-0 shadow-2xs group/fthumb">
      {displayThumb ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={displayThumb}
          alt={item.title ? item.title.replace(/<[^>]*>/g, "") : "Thumbnail"}
          className="w-full h-full object-cover"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-zinc-400">
          <Video size={16} />
        </div>
      )}
      {rawVid && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onPlay?.();
          }}
          className="absolute inset-0 flex items-center justify-center bg-black/40 hover:bg-black/60 transition-colors cursor-pointer group/btn"
          title="Play Video in Pop-up"
        >
          <div className="w-5 h-5 rounded-full bg-white/95 text-[#267298] shadow-md flex items-center justify-center group-hover/btn:scale-110 transition-all">
            <Play size={9} className="ml-0.5 fill-[#267298]" />
          </div>
        </button>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
    MAIN STORY DETAIL RICH EDITOR COMPONENT
───────────────────────────────────────────────────────────── */
export default function ProjectDetailRichEditor({
  initialContent,
  portfolioItems = DEFAULT_SHOWCASE_ITEMS,
  servicesList = DEFAULT_SERVICES,
  savedCategoryOptions,
  savedServiceOptions,
  availableClients = [],
}: {
  initialContent: ProjectDetailPageContent;
  portfolioItems?: PortfolioShowcaseItem[];
  servicesList?: ServiceOfferingItem[];
  savedCategoryOptions?: string[];
  savedServiceOptions?: string[];
  availableClients?: ClientLogoItem[];
}) {
  const [content, setContent] = useState<ProjectDetailPageContent>(initialContent);
  const [activeField, setActiveField] = useState<{ section: string; field: string; label: string; isUrlOrSlug?: boolean } | null>(null);
  const [isPending, startTransition] = useTransition();
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [savedMode, setSavedMode] = useState<"draft" | "publish">("publish");
  const [pendingMode, setPendingMode] = useState<"draft" | "publish">("publish");
  const [hasDraft, setHasDraft] = useState<boolean>(!!(initialContent as any)?.hasDraft);
  const [draftSavedAt, setDraftSavedAt] = useState<string | undefined>((initialContent as any)?.draftSavedAt);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const adminRouter = useRouter();
  const [slugInput, setSlugInput] = useState<string>(
    ((initialContent as any)?.pendingSlug as string) || initialContent.slug || ""
  );

  // Dropdown choices managed from the Projects list page; until saved there, fall back to
  // the built-in categories and the names derived from the Services page.
  // The Services dropdown uses the list managed on the Projects page (standalone, not linked to the Services page).
  const serviceOptions =
    savedServiceOptions && savedServiceOptions.length > 0
      ? savedServiceOptions
      : DEFAULT_PROJECT_SERVICE_OPTIONS;
  const categoryOptions =
    savedCategoryOptions && savedCategoryOptions.length > 0 ? savedCategoryOptions : DEFAULT_CATEGORY_OPTIONS;

  const activeEditableRef = useRef<HTMLElement | null>(null);
  const savedSelectionRef = useRef<Range | null>(null);

  // Repeatable array states
  const [projectLogos, setProjectLogos] = useState<string[]>(() => {
    const raw =
      Array.isArray(content.project.logos) && content.project.logos.length > 0
        ? content.project.logos
        : content.project.logoUrl
        ? [content.project.logoUrl]
        : [];
    const resolved = resolveAllProjectLogos(raw, content.project.logoNames || [], availableClients || []);
    return resolved.logos;
  });
  // Client name for each logo (same order as projectLogos)
  const [projectLogoNames, setProjectLogoNames] = useState<string[]>(() => {
    const raw =
      Array.isArray(content.project.logos) && content.project.logos.length > 0
        ? content.project.logos
        : content.project.logoUrl
        ? [content.project.logoUrl]
        : [];
    const resolved = resolveAllProjectLogos(raw, content.project.logoNames || [], availableClients || []);
    return resolved.logoNames;
  });
  const [questions, setQuestions] = useState<ProjectQuestionItem[]>(content.project.questions || []);
  const [behindScenes, setBehindScenes] = useState<ProjectPhotoItem[]>(content.galleries.behindScenes || []);
  const [finalWork, setFinalWork] = useState<ProjectPhotoItem[]>(content.galleries.finalWork || []);
  const [projectGallery, setProjectGallery] = useState<ProjectPhotoItem[]>(content.galleries.projectGallery || []);

  // Final Work Video Modal State
  const [isFinalWorkModalOpen, setIsFinalWorkModalOpen] = useState(false);
  const [finalWorkModalMode, setFinalWorkModalMode] = useState<"add" | "edit">("add");
  const [editingFinalWorkItem, setEditingFinalWorkItem] = useState<any>(null);
  const [finalWorkModalErrors, setFinalWorkModalErrors] = useState<{ title?: string; videoUrl?: string }>({});
  const [capturedTimestamp, setCapturedTimestamp] = useState<number | null>(null);

  // Portfolio Picker Modal State
  const [isPortfolioPickerOpen, setIsPortfolioPickerOpen] = useState(false);
  const [portfolioPickerTarget, setPortfolioPickerTarget] = useState<"bts" | "final" | "project">("project");
  const [portfolioPickerReplaceIdx, setPortfolioPickerReplaceIdx] = useState<number | null>(null);
  const [selectedPortfolioIds, setSelectedPortfolioIds] = useState<Set<string>>(new Set());
  const [portfolioSearchQuery, setPortfolioSearchQuery] = useState("");
  const [portfolioCategoryFilter, setPortfolioCategoryFilter] = useState("All");

  // Behind The Scenes / Gallery "Add / Edit" Modal State
  const [isAddBtsModalOpen, setIsAddBtsModalOpen] = useState(false);
  const [btsModalMode, setBtsModalMode] = useState<"add" | "edit">("add");
  const [btsEditingIndex, setBtsEditingIndex] = useState<number | null>(null);
  const [btsModalTarget, setBtsModalTarget] = useState<"bts" | "project">("bts");
  const [btsModalTab, setBtsModalTab] = useState<"portfolio" | "upload" | "vimeo">("portfolio");
  const [btsTitle, setBtsTitle] = useState("");
  const [btsAlt, setBtsAlt] = useState("");
  const [btsUploadUrl, setBtsUploadUrl] = useState("");
  const [btsUploadType, setBtsUploadType] = useState<"image" | "video">("image");
  const [isBtsUploading, setIsBtsUploading] = useState(false);
  const [btsVimeoUrl, setBtsVimeoUrl] = useState("");
  const [btsVimeoPoster, setBtsVimeoPoster] = useState("");
  const [btsCapturedTimestamp, setBtsCapturedTimestamp] = useState<number | null>(null);
  const [btsModalErrors, setBtsModalErrors] = useState<{ title?: string; vimeoUrl?: string; upload?: string }>({});
  const [btsSelectedPortfolioIds, setBtsSelectedPortfolioIds] = useState<Set<string>>(new Set());
  const [btsPortfolioSearch, setBtsPortfolioSearch] = useState("");
  const [btsPortfolioCategory, setBtsPortfolioCategory] = useState("All");
  const btsFileInputRef = useRef<HTMLInputElement>(null);

  // Global Video Preview Modal State (for playing BTS / Final Work / Project videos in a pop-up)
  const [previewVideoModal, setPreviewVideoModal] = useState<{ url: string; title: string } | null>(null);

  // Client Logo Picker Modal State
  const [isClientPickerOpen, setIsClientPickerOpen] = useState(false);
  const [clientPickerTargetIndex, setClientPickerTargetIndex] = useState<number | null>(null);
  const [clientPickerSelectedId, setClientPickerSelectedId] = useState<string | null>(null);
  const [clientPickerSearch, setClientPickerSearch] = useState("");
  const [clientPickerTypeFilter, setClientPickerTypeFilter] = useState("All");
  const [clientsList, setClientsList] = useState<ClientLogoItem[]>(availableClients || []);
  const [isLoadingClients, setIsLoadingClients] = useState(false);

  useEffect(() => {
    if (availableClients && availableClients.length > 0) {
      setClientsList(availableClients);
    }
  }, [availableClients]);

  // Auto-sync client names and upgrade library logos whenever clientsList or projectLogos load/change
  useEffect(() => {
    if (!projectLogos || projectLogos.length === 0) return;
    const resolved = resolveAllProjectLogos(projectLogos, projectLogoNames, clientsList);

    const namesNeedUpdate = resolved.logoNames.some(
      (name, i) => (!projectLogoNames[i] || projectLogoNames[i] !== name) && Boolean(name)
    );
    const logosNeedUpdate = resolved.logos.some((url, i) => projectLogos[i] !== url);

    if (namesNeedUpdate) {
      setProjectLogoNames(resolved.logoNames);
    }
    if (logosNeedUpdate) {
      setProjectLogos(resolved.logos);
    }
    if ((!content.project.clientName || !content.project.clientName.trim()) && resolved.defaultClientName) {
      updateField("project", "clientName", resolved.defaultClientName);
    }
  }, [clientsList, projectLogos.length]);

  const refreshClientsList = async () => {
    setIsLoadingClients(true);
    try {
      const items = await getAdminClients();
      if (items && items.length > 0) {
        setClientsList(items);
      }
    } catch (e) {
      console.error("Failed to refresh clients:", e);
    } finally {
      setIsLoadingClients(false);
    }
  };

  const handleOpenClientPickerForSlot = (index: number) => {
    setClientPickerTargetIndex(index);
    setClientPickerSearch("");
    setClientPickerTypeFilter("All");
    const currentUrl = projectLogos[index];
    const currentName = (projectLogoNames[index] || "").trim().toLowerCase();
    const resolved = resolveClientForLogo(currentUrl, clientsList);
    const effectiveName = (currentName || resolved.name || "").toLowerCase();
    const match = clientsList.find(
      (c) =>
        (c.src && currentUrl && c.src === currentUrl) ||
        (c.src && resolved.libraryUrl && c.src === resolved.libraryUrl) ||
        (effectiveName && stripHtmlAndEntities(c.name).toLowerCase() === effectiveName)
    );
    setClientPickerSelectedId(match?.id || match?.src || null);
    setIsClientPickerOpen(true);
  };

  const handleOpenClientPickerForAdd = () => {
    setClientPickerTargetIndex(null);
    setClientPickerSelectedId(null);
    setClientPickerSearch("");
    setClientPickerTypeFilter("All");
    setIsClientPickerOpen(true);
  };

  const handleApplyClientSelection = (clientToApply?: ClientLogoItem) => {
    const client =
      clientToApply ||
      clientsList.find(
        (c) =>
          (c.id && c.id === clientPickerSelectedId) ||
          c.src === clientPickerSelectedId
      );
    if (!client) return;

    const cleanName = stripHtmlAndEntities(client.name);
    const logoUrl = client.src;

    if (
      clientPickerTargetIndex !== null &&
      clientPickerTargetIndex >= 0 &&
      clientPickerTargetIndex < projectLogos.length
    ) {
      // Replace existing slot
      setProjectLogos((prev) => {
        const next = [...prev];
        next[clientPickerTargetIndex] = logoUrl;
        return next;
      });
      setProjectLogoNames((prev) => {
        const next = [...prev];
        next[clientPickerTargetIndex] = cleanName;
        return next;
      });
    } else {
      // Add as new logo
      setProjectLogos((prev) => [...prev, logoUrl]);
      setProjectLogoNames((prev) => {
        const next = [...prev];
        next[projectLogos.length] = cleanName;
        return next;
      });
    }

    // Auto-populate default client name if empty
    if (!content.project.clientName || !content.project.clientName.trim()) {
      updateField("project", "clientName", cleanName);
    }

    setIsClientPickerOpen(false);
    setClientPickerSelectedId(null);
    setClientPickerTargetIndex(null);
  };

  // Close client picker on Escape
  useEffect(() => {
    if (!isClientPickerOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsClientPickerOpen(false);
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [isClientPickerOpen]);

  // Filter clients for modal
  const filteredAdminClients = useMemo(() => {
    const q = clientPickerSearch.trim().toLowerCase();
    return clientsList.filter((client) => {
      const cleanName = stripHtmlAndEntities(client.name).toLowerCase();
      const matchSearch =
        !q ||
        cleanName.includes(q) ||
        (client.description && stripHtmlAndEntities(client.description).toLowerCase().includes(q)) ||
        (client.type && client.type.toLowerCase().includes(q));

      const matchType =
        clientPickerTypeFilter === "All" ||
        (client.type && client.type.trim() === clientPickerTypeFilter);

      return matchSearch && matchType;
    });
  }, [clientsList, clientPickerSearch, clientPickerTypeFilter]);

  // Compute category pills with counts for modal
  const clientCategoryPills = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const c of clientsList) {
      const t = c.type?.trim() || "Govt & Public";
      counts[t] = (counts[t] || 0) + 1;
    }
    const pills = [
      { key: "All", label: "All Clients", count: clientsList.length },
    ];
    for (const [key, count] of Object.entries(counts)) {
      pills.push({ key, label: key, count });
    }
    return pills;
  }, [clientsList]);

  const handlePlayVideo = (url: string, title: string) => {
    if (!url) return;
    setPreviewVideoModal({ url, title });
  };

  const handleOpenAddBtsModal = (target: "bts" | "project" = "bts") => {
    setBtsModalMode("add");
    setBtsEditingIndex(null);
    setBtsModalTarget(target);
    setBtsModalTab("portfolio");
    setBtsTitle("");
    setBtsAlt("");
    setBtsUploadUrl("");
    setBtsUploadType("image");
    setIsBtsUploading(false);
    setBtsVimeoUrl("");
    setBtsVimeoPoster("");
    setBtsCapturedTimestamp(null);
    setBtsModalErrors({});
    setBtsSelectedPortfolioIds(new Set());
    setBtsPortfolioSearch("");
    setBtsPortfolioCategory("All");
    setIsAddBtsModalOpen(true);
  };

  const handleOpenEditBtsModal = (index: number, target: "bts" | "project" = "bts") => {
    const list = target === "bts" ? behindScenes : projectGallery;
    const item = list[index];
    if (!item) return;

    setBtsModalMode("edit");
    setBtsEditingIndex(index);
    setBtsModalTarget(target);
    setBtsTitle(item.title ? item.title.replace(/<[^>]*>/g, "") : "");
    setBtsAlt(item.alt || "");
    setBtsModalErrors({});
    setBtsCapturedTimestamp(null);

    const hasVid = Boolean(item.videoUrl && item.videoUrl.trim());
    const vInfo = hasVid ? resolveVideoSource(item.videoUrl!) : null;

    if (hasVid) {
      setBtsModalTab("vimeo");
      setBtsVimeoUrl(item.videoUrl || "");
      setBtsVimeoPoster(item.image || item.thumbnail || vInfo?.thumbnailUrl || "");
      setBtsUploadUrl("");
      setBtsSelectedPortfolioIds(new Set());
    } else {
      // Find if matches portfolio item
      const match = portfolioItems.find((p) => (p.image && p.image === item.image) || (p.image && p.image === item.thumbnail));
      if (match) {
        setBtsModalTab("portfolio");
        setBtsSelectedPortfolioIds(new Set([String(match.id)]));
        setBtsUploadUrl(item.image || "");
        setBtsVimeoPoster(item.image || "");
      } else {
        setBtsModalTab("upload");
        setBtsUploadUrl(item.image || item.thumbnail || "");
        setBtsUploadType("image");
        setBtsVimeoPoster(item.image || item.thumbnail || "");
        setBtsSelectedPortfolioIds(new Set());
      }
      setBtsVimeoUrl("");
    }

    setBtsPortfolioSearch("");
    setBtsPortfolioCategory("All");
    setIsAddBtsModalOpen(true);
  };

  const handleBtsFileUpload = async (file: File) => {
    setIsBtsUploading(true);
    setBtsModalErrors({});
    try {
      const isVideo = file.type.startsWith("video/");
      setBtsUploadType(isVideo ? "video" : "image");

      if (isVideo) {
        const result = await uploadFileToFirebase(file, {
          folder: "projects/bts/videos",
          autoCompress: false,
        });
        if (result.url) {
          setBtsUploadUrl(result.url);
          // Auto extract first frame thumbnail for the video
          try {
            const thumb = await extractVideoThumbnail(result.url, "first");
            if (thumb?.dataUrl) {
              const posterUrl = await uploadExtractedFrameToFirebase(thumb.dataUrl, {
                folder: "projects/bts/posters",
                filename: `bts-poster-${Date.now()}.jpg`,
              });
              setBtsVimeoPoster(posterUrl);
            }
          } catch (e) {
            console.warn("Could not extract video poster:", e);
          }
        }
      } else {
        const result = await uploadFileToFirebase(file, {
          folder: "projects/bts/images",
          autoCompress: true,
          compressionOptions: {
            maxSizeMB: 1.5,
            maxWidthOrHeight: 2560,
            fileType: "image/webp",
            initialQuality: 0.85,
          },
        });
        if (result.url) {
          setBtsUploadUrl(result.url);
          setBtsVimeoPoster(result.url);
        }
      }
    } catch (err: any) {
      console.error("BTS upload error:", err);
      alert("Upload failed: " + (err?.message || "Unknown error"));
    } finally {
      setIsBtsUploading(false);
      if (btsFileInputRef.current) btsFileInputRef.current.value = "";
    }
  };

  const handleSaveAddBtsModal = () => {
    const isEdit = btsModalMode === "edit" && btsEditingIndex !== null;
    const targetSetter = btsModalTarget === "bts" ? setBehindScenes : setProjectGallery;

    if (btsModalTab === "portfolio") {
      const selectedItems = portfolioItems.filter((p) => btsSelectedPortfolioIds.has(String(p.id)));
      if (selectedItems.length === 0) return;

      if (isEdit) {
        const item = selectedItems[0];
        const rawItem = item as any;
        let mediaSource = (item.image || item.videoUrl || "").trim();
        if (mediaSource.toLowerCase().startsWith("public/")) {
          mediaSource = "/" + mediaSource.slice(7);
        }
        targetSetter((prev) => {
          const next = [...prev];
          next[btsEditingIndex] = {
            ...next[btsEditingIndex],
            image: item.image || rawItem.thumbnail || mediaSource || "/images/blog/detail/hero.jpg",
            thumbnail: rawItem.thumbnail || item.image || mediaSource || "",
            alt: btsAlt.trim(),
            title: btsTitle.trim() || item.title?.replace(/<[^>]*>/g, "") || item.client || (btsModalTarget === "project" ? "Gallery Item" : "Behind the scenes"),
            videoUrl: item.videoUrl || (isVideoSource(mediaSource) ? mediaSource : ""),
          };
          return next;
        });
      } else {
        const newItems: ProjectPhotoItem[] = selectedItems.map((item) => {
          const rawItem = item as any;
          let mediaSource = (item.image || item.videoUrl || "").trim();
          if (mediaSource.toLowerCase().startsWith("public/")) {
            mediaSource = "/" + mediaSource.slice(7);
          }
          return {
            id: `${btsModalTarget}-${item.id}-${Date.now()}`,
            image: item.image || rawItem.thumbnail || mediaSource || "/images/blog/detail/hero.jpg",
            thumbnail: rawItem.thumbnail || item.image || mediaSource || "",
            alt: rawItem.alt || "",
            title: item.title?.replace(/<[^>]*>/g, "") || item.client || (btsModalTarget === "project" ? "Gallery Item" : "Behind the scenes"),
            videoUrl: item.videoUrl || (isVideoSource(mediaSource) ? mediaSource : ""),
          };
        });
        targetSetter((prev) => [...newItems, ...prev]);
      }
      setIsAddBtsModalOpen(false);
    } else if (btsModalTab === "upload") {
      if (!btsUploadUrl) return;
      const finalPoster = btsVimeoPoster || btsUploadUrl;

      if (isEdit) {
        targetSetter((prev) => {
          const next = [...prev];
          next[btsEditingIndex] = {
            ...next[btsEditingIndex],
            image: finalPoster,
            thumbnail: finalPoster,
            alt: btsAlt.trim(),
            videoUrl: btsUploadType === "video" ? btsUploadUrl : "",
            title: btsTitle.trim() || next[btsEditingIndex].title || (btsUploadType === "video" ? (btsModalTarget === "project" ? "Gallery video" : "Behind the scenes video") : (btsModalTarget === "project" ? "Gallery photo" : "Behind the scenes photo")),
          };
          return next;
        });
      } else {
        targetSetter((prev) => [
          {
            id: `${btsModalTarget}-${Date.now()}`,
            image: finalPoster,
            thumbnail: finalPoster,
            alt: btsAlt.trim(),
            videoUrl: btsUploadType === "video" ? btsUploadUrl : "",
            title: btsTitle.trim() || (btsUploadType === "video" ? (btsModalTarget === "project" ? "Gallery video" : "Behind the scenes video") : (btsModalTarget === "project" ? "Gallery photo" : "Behind the scenes photo")),
          },
          ...prev,
        ]);
      }
      setIsAddBtsModalOpen(false);
    } else if (btsModalTab === "vimeo") {
      if (!btsVimeoUrl.trim()) {
        setBtsModalErrors({ vimeoUrl: "Vimeo link or video URL is required." });
        return;
      }
      const finalPoster = btsVimeoPoster || resolveVideoSource(btsVimeoUrl.trim())?.thumbnailUrl || "";

      if (isEdit) {
        targetSetter((prev) => {
          const next = [...prev];
          next[btsEditingIndex] = {
            ...next[btsEditingIndex],
            image: finalPoster,
            thumbnail: finalPoster,
            alt: btsAlt.trim(),
            videoUrl: btsVimeoUrl.trim(),
            title: btsTitle.trim() || next[btsEditingIndex].title || (btsModalTarget === "project" ? "Gallery video" : "Behind the scenes video"),
          };
          return next;
        });
      } else {
        targetSetter((prev) => [
          {
            id: `${btsModalTarget}-${Date.now()}`,
            image: finalPoster,
            thumbnail: finalPoster,
            alt: btsAlt.trim(),
            videoUrl: btsVimeoUrl.trim(),
            title: btsTitle.trim() || (btsModalTarget === "project" ? "Gallery video" : "Behind the scenes video"),
          },
          ...prev,
        ]);
      }
      setIsAddBtsModalOpen(false);
    }
  };

  // Close modals on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (previewVideoModal) setPreviewVideoModal(null);
        else if (isAddBtsModalOpen) setIsAddBtsModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [previewVideoModal, isAddBtsModalOpen]);

  const openPortfolioPicker = (target: "bts" | "final" | "project", replaceIdx?: number) => {
    setPortfolioPickerTarget(target);
    setPortfolioPickerReplaceIdx(replaceIdx ?? null);
    setPortfolioSearchQuery("");
    setPortfolioCategoryFilter("All");

    if (replaceIdx !== undefined && replaceIdx !== null) {
      const currentList = target === "bts" ? behindScenes : target === "final" ? finalWork : projectGallery;
      const currentItem = currentList[replaceIdx];
      const match = portfolioItems.find((p) => (p.image && p.image === currentItem?.image) || (p.videoUrl && p.videoUrl === currentItem?.image));
      setSelectedPortfolioIds(match ? new Set([String(match.id)]) : new Set());
    } else {
      setSelectedPortfolioIds(new Set());
    }

    setIsPortfolioPickerOpen(true);
  };

  const togglePortfolioItem = (item: PortfolioShowcaseItem) => {
    const idStr = String(item.id);
    if (portfolioPickerReplaceIdx !== null) {
      // Single selection mode for replace
      setSelectedPortfolioIds(new Set([idStr]));
    } else {
      // Multi selection mode
      setSelectedPortfolioIds((prev) => {
        const next = new Set(prev);
        if (next.has(idStr)) next.delete(idStr);
        else next.add(idStr);
        return next;
      });
    }
  };

  const applyPortfolioSelection = () => {
    const selectedItems = portfolioItems.filter((p) => selectedPortfolioIds.has(String(p.id)));
    if (selectedItems.length === 0) {
      setIsPortfolioPickerOpen(false);
      return;
    }

    const newPhotoItems: ProjectPhotoItem[] = selectedItems.map((item) => {
      let mediaSource = (item.image || item.videoUrl || "").trim();
      if (mediaSource.toLowerCase().startsWith("public/")) {
        mediaSource = "/" + mediaSource.slice(7);
      }
      const rawItem = item as any;
      return {
        id: `pg-${item.id}-${Date.now()}`,
        image: item.image || rawItem.thumbnail || mediaSource || "/images/blog/detail/hero.jpg",
        title: item.title?.replace(/<[^>]*>/g, "") || item.client || "Photography Showcase",
        description: rawItem.description || "",
        videoUrl: item.videoUrl || (isVideoSource(mediaSource) ? mediaSource : ""),
        thumbnail: rawItem.thumbnail || item.image || mediaSource || "",
      };
    });

    if (portfolioPickerTarget === "bts") {
      if (portfolioPickerReplaceIdx !== null && newPhotoItems[0]) {
        const updated = [...behindScenes];
        updated[portfolioPickerReplaceIdx] = newPhotoItems[0];
        setBehindScenes(updated);
      } else {
        setBehindScenes([...newPhotoItems, ...behindScenes]);
      }
    } else if (portfolioPickerTarget === "final") {
      if (portfolioPickerReplaceIdx !== null && newPhotoItems[0]) {
        const updated = [...finalWork];
        updated[portfolioPickerReplaceIdx] = newPhotoItems[0];
        setFinalWork(updated);
      } else {
        setFinalWork([...newPhotoItems, ...finalWork]);
      }
    } else {
      if (portfolioPickerReplaceIdx !== null && newPhotoItems[0]) {
        const updated = [...projectGallery];
        updated[portfolioPickerReplaceIdx] = newPhotoItems[0];
        setProjectGallery(updated);
      } else {
        setProjectGallery([...newPhotoItems, ...projectGallery]);
      }
    }

    setIsPortfolioPickerOpen(false);
  };

  const handleOpenAddFinalWorkModal = () => {
    setFinalWorkModalMode("add");
    setFinalWorkModalErrors({});
    setCapturedTimestamp(null);
    setEditingFinalWorkItem({
      id: `fw-${Date.now()}`,
      title: "",
      description: "",
      videoUrl: "",
      thumbnail: "",
      image: "",
    });
    setIsFinalWorkModalOpen(true);
  };

  const handleOpenEditFinalWorkModal = (index: number) => {
    setFinalWorkModalMode("edit");
    setFinalWorkModalErrors({});
    setCapturedTimestamp(null);
    setEditingFinalWorkItem({
      ...finalWork[index],
      _index: index,
    });
    setIsFinalWorkModalOpen(true);
  };

  const handleSaveFinalWorkModal = () => {
    if (!editingFinalWorkItem) return;

    const errors: { title?: string; videoUrl?: string } = {};
    const plainTitle = (editingFinalWorkItem.title || "").replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();
    const rawVideoUrl = (editingFinalWorkItem.videoUrl || editingFinalWorkItem.vimeoEmbedUrl || editingFinalWorkItem.image || "").trim();

    if (!plainTitle) {
      errors.title = "Video title is required.";
    }
    if (!rawVideoUrl) {
      errors.videoUrl = "Video URL / Vimeo link is required.";
    }

    if (Object.keys(errors).length > 0) {
      setFinalWorkModalErrors(errors);
      return;
    }

    setFinalWorkModalErrors({});

    const finalItem: ProjectPhotoItem = {
      id: editingFinalWorkItem.id || `fw-${Date.now()}`,
      title: plainTitle,
      description: editingFinalWorkItem.description || "",
      alt: (editingFinalWorkItem.alt || "").trim(),
      videoUrl: rawVideoUrl,
      thumbnail: editingFinalWorkItem.thumbnail || editingFinalWorkItem.image || "",
      image: editingFinalWorkItem.image || editingFinalWorkItem.thumbnail || "",
    };

    if (finalWorkModalMode === "add") {
      setFinalWork((prev) => [finalItem, ...prev]);
    } else {
      setFinalWork((prev) => {
        const next = [...prev];
        const idx = editingFinalWorkItem._index ?? next.findIndex((p) => p.id === editingFinalWorkItem.id);
        if (idx >= 0) {
          next[idx] = finalItem;
        }
        return next;
      });
    }
    setIsFinalWorkModalOpen(false);
  };

  const handleDeleteFinalWorkItem = (index: number) => {
    if (confirm("Are you sure you want to remove this video from Final Work?")) {
      setFinalWork((prev) => prev.filter((_, i) => i !== index));
    }
  };

  const { getRowProps: getFinalWorkRowProps } = useDragReorder((from, to) => {
    if (from !== to) setFinalWork((prev) => arrayMove(prev, from, to));
  });

  // Toolbar popovers
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showHighlightPicker, setShowHighlightPicker] = useState(false);
  const [showLinkDialog, setShowLinkDialog] = useState(false);
  const [linkInputUrl, setLinkInputUrl] = useState("https://");

  // Challenges state
  const [newChallenge, setNewChallenge] = useState("");

  // Tag state
  const [newTag, setNewTag] = useState("");

  // Hero Image Upload & Compression State
  const [heroUploadStatus, setHeroUploadStatus] = useState<"idle" | "compressing" | "uploading" | "completed" | "error">("idle");
  const [heroUploadProgress, setHeroUploadProgress] = useState<number>(0);
  const [heroUploadStats, setHeroUploadStats] = useState<{ originalSize: number; compressedSize: number } | null>(null);
  const [heroUploadError, setHeroUploadError] = useState<string | null>(null);
  const heroFileInputRef = useRef<HTMLInputElement>(null);

  const handleHeroImageUpload = async (file: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setHeroUploadError("Please select a valid image file (JPG, PNG, WEBP).");
      return;
    }
    setHeroUploadError(null);
    setHeroUploadStats(null);
    setHeroUploadProgress(0);

    try {
      const result = await uploadFileToFirebase(file, {
        folder: "projects/heroes",
        autoCompress: true,
        compressionOptions: {
          maxSizeMB: 1.5,
          maxWidthOrHeight: 2560,
          fileType: "image/webp",
          initialQuality: 0.85,
        },
        onStatusChange: (status) => setHeroUploadStatus(status),
        onProgress: (p) => setHeroUploadProgress(p),
      });

      updateField("hero", "image", result.url);
      setHeroUploadStats({
        originalSize: result.originalSize,
        compressedSize: result.compressedSize,
      });
      setHeroUploadStatus("completed");
    } catch (e: any) {
      console.error("Hero image upload error:", e);
      setHeroUploadStatus("error");
      setHeroUploadError(e?.message || "Failed to upload image.");
    } finally {
      if (heroFileInputRef.current) {
        heroFileInputRef.current.value = "";
      }
    }
  };

  // Toolbar active formats detection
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
      const formatBlock = (document.queryCommandValue("formatBlock") || "").toLowerCase().replace(/<|>/g, "");
      const sel = window.getSelection();
      let isCode = false;
      let isLink = false;
      let isQuote = formatBlock === "blockquote";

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
        h1: formatBlock === "h1",
        h2: formatBlock === "h2",
        h3: formatBlock === "h3",
        h4: formatBlock === "h4",
        h5: formatBlock === "h5",
        h6: formatBlock === "h6",
        p: formatBlock === "p" || (!formatBlock.startsWith("h") && !isQuote && !isCode),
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
    return () => document.removeEventListener("selectionchange", handleSelectionChange);
  }, []);

  useEffect(() => {
    if (!showColorPicker && !showHighlightPicker) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (
        !target.closest?.(".color-picker-dropdown") &&
        !target.closest?.(".highlight-picker-dropdown") &&
        !target.closest?.(".toolbar-color-btn") &&
        !target.closest?.(".toolbar-highlight-btn")
      ) {
        setShowColorPicker(false);
        setShowHighlightPicker(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showColorPicker, showHighlightPicker]);

  const saveSelection = () => {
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
  const applyColor = (color: string) => { executeCommand("foreColor", color); setShowColorPicker(false); };
  const applyHighlight = (color: string) => { executeCommand("hiliteColor", color); setShowHighlightPicker(false); };

  const applyCode = () => {
    restoreSelection();
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
      const range = sel.getRangeAt(0);
      const selectedText = range.toString();
      const codeEl = document.createElement("code");
      codeEl.className = "bg-zinc-100 text-pink-600 px-1.5 py-0.5 rounded font-mono text-[13px] sm:text-xs border border-zinc-200";
      codeEl.textContent = selectedText;
      range.deleteContents();
      range.insertNode(codeEl);
      const activeEl = activeEditableRef.current || (document.activeElement as HTMLElement);
      if (activeEl && (activeEl.getAttribute("contenteditable") === "true" || activeEl.closest?.('[contenteditable="true"]'))) {
        const target = activeEl.getAttribute("contenteditable") === "true" ? activeEl : activeEl.closest('[contenteditable="true"]')!;
        target.dispatchEvent(new Event("input", { bubbles: true }));
      }
    } else {
      executeCommand("insertHTML", `<code class="bg-zinc-100 text-pink-600 px-1.5 py-0.5 rounded font-mono text-[13px] sm:text-xs border border-zinc-200">code</code>`);
    }
  };

  const applyQuote = () => { executeCommand("formatBlock", "<blockquote>"); };

  const openLinkDialog = () => {
    saveSelection();
    setShowLinkDialog(true);
    setShowColorPicker(false);
    setShowHighlightPicker(false);
  };

  const applyCustomLink = (url: string) => {
    restoreSelection();
    if (url && url.trim()) {
      document.execCommand("createLink", false, url.trim());
      const activeEl = document.activeElement;
      if (activeEl && activeEl.getAttribute("contenteditable") === "true") {
        activeEl.dispatchEvent(new Event("input", { bubbles: true }));
      }
    }
    setShowLinkDialog(false);
  };

  const cleanRichHtml = (str: string) => {
    if (!str || typeof str !== "string") return str;
    return str
      .replace(/\s+data-pm-slice=(?:"[^"]*"|'[^']*')/gi, "")
      .replace(/--tw-[\w-]+\s*:[^;"']*;?\s*/g, "")
      .replace(/\s+style=(?:"\s*"|'\s*')/gi, "")
      .replace(/<a\b[^>]*>\s*<\/a>/gi, " ")
      .replace(/<a(\s+[^>]*)>([\s\S]*?)(\s+)<\/a>/gi, "<a$1>$2</a>$3")
      .replace(/<a(\s+[^>]*)>(\s+)([\s\S]*?)<\/a>/gi, "$2<a$1>$3</a>");
  };

  const updateField = (section: keyof ProjectDetailPageContent, field: string, value: any) => {
    setContent((prev: any) => ({
      ...prev,
      [section]: { ...prev[section], [field]: value },
    }));
  };

  const handleFocus = (section: string, field: string, label: string, isUrlOrSlug: boolean = false) => {
    setActiveField({ section, field, label, isUrlOrSlug });
    saveSelection();
  };

  const detailSnapshot = JSON.stringify({ content, slugInput, projectLogos, projectLogoNames, questions, behindScenes, finalWork, projectGallery });
  const detailBaselineRef = useRef<string | null>(null);
  if (detailBaselineRef.current === null) detailBaselineRef.current = detailSnapshot;
  const hasUnsavedChanges = detailSnapshot !== detailBaselineRef.current;
  useUnsavedGuard({ dirty: hasUnsavedChanges, isPending, onDraft: () => handleSave("draft"), onPublish: () => handleSave("publish") });

  const handleSave = (mode: "draft" | "publish" = "publish") => {
    setPendingMode(mode);
    startTransition(async () => {
      setErrorMessage(null);
      const formData = new FormData();
      formData.append("newSlug", slugInput);
      formData.append("overviewIntroduction", cleanRichHtml(content.overview.introduction));
      formData.append("overviewDate", content.overview.date);
      formData.append("overviewLocation", cleanRichHtml(content.overview.location));
      formData.append("overviewCategory", content.overview.category);
      formData.append("overviewServices", content.overview.services);

      formData.append("heroImage", content.hero.image);
      formData.append("heroImageAlt", content.hero.imageAlt || "");
      formData.append("projectTitle", cleanRichHtml(content.project.title));
      formData.append("projectShortTitle", cleanRichHtml(content.project.shortTitle || ""));
      formData.append("projectDescription", cleanRichHtml(content.project.description || ""));
      formData.append("projectLogoUrl", projectLogos[0] || content.project.logoUrl || "");
      formData.append("projectLogos", JSON.stringify(projectLogos));
      const effectiveClientName =
        (content.project.clientName || "").trim() ||
        (projectLogoNames[0] || "").trim() ||
        resolveClientForLogo(projectLogos[0], clientsList).name;
      formData.append("projectClientName", effectiveClientName);
      formData.append(
        "projectLogoNames",
        JSON.stringify(
          projectLogos.map(
            (url, i) => (projectLogoNames[i] || "").trim() || resolveClientForLogo(url, clientsList).name
          )
        )
      );
      formData.append("projectIntroPhotos", JSON.stringify(content.project.introPhotos));
      formData.append("projectIntroPhotosAlt", JSON.stringify(content.project.introPhotosAlt || []));

      const cleanedQuestions = questions.map((q) => ({
        ...q,
        lead: cleanRichHtml(q.lead || ""),
        rest: cleanRichHtml(q.rest || ""),
        answer: cleanRichHtml(q.answer || ""),
      }));
      formData.append("projectQuestions", JSON.stringify(cleanedQuestions));

      formData.append("briefText", cleanRichHtml(content.brief.briefText));
      const cleanedChallenges = (content.brief.challengesList || []).map((c) => cleanRichHtml(c || ""));
      formData.append("challengesList", JSON.stringify(cleanedChallenges));

      formData.append("approachText", cleanRichHtml(content.production.approachText));
      formData.append("productionTags", JSON.stringify(content.production.tags));

      const cleanedBts = behindScenes.map((p) => ({ ...p, title: cleanRichHtml(p.title || "") }));
      const cleanedFinal = finalWork.map((p) => ({ ...p, title: cleanRichHtml(p.title || "") }));
      const cleanedProjectGallery = projectGallery.map((p) => ({ ...p, title: cleanRichHtml(p.title || "") }));

      formData.append("behindScenesTitle", cleanRichHtml(content.galleries?.behindScenesTitle || "Behind the Scenes"));
      formData.append("behindScenes", JSON.stringify(cleanedBts));
      formData.append("finalWorkTitle", cleanRichHtml(content.galleries?.finalWorkTitle || "The Final WORK"));
      formData.append("finalWork", JSON.stringify(cleanedFinal));
      formData.append("projectGalleryTitle", cleanRichHtml(content.galleries?.projectGalleryTitle || "PROJECT GALLERY"));
      formData.append("projectGallery", JSON.stringify(cleanedProjectGallery));

      formData.append("inquiryTitle", content.inquiry?.title ?? "Have a Story to Tell?");
      formData.append("inquirySubtitle", content.inquiry?.subtitle ?? "From a single production to a large-scale campaign or event, let's create visual content that connects.");
      formData.append("inquiryBtnText", content.inquiry?.btnText ?? "Contact Us");
      formData.append("inquiryBtnLink", content.inquiry?.btnLink ?? "/contact");
      formData.append("inquiryVideoUrl", content.inquiry?.videoUrl ?? "https://vimeo.com/1192975907");
      formData.append("inquiryEmail", content.inquiry?.email ?? "hello@pixelogik.ae");

      Object.entries(seoToFormValues(content.seo)).forEach(([k, v]) => formData.append(k, v));

      const res = await saveProjectDetailContent(content.slug, formData, mode);
      if (res.success) {
        const savedSlug = (res as any).slug as string | undefined;
        if (mode === "publish" && savedSlug && savedSlug !== content.slug) {
          // URL was renamed: move the editor to the new address
          detailBaselineRef.current = JSON.stringify({ content: { ...content, slug: savedSlug }, slugInput: savedSlug, projectLogos, projectLogoNames, questions, behindScenes, finalWork, projectGallery });
          setContent((prev: any) => ({ ...prev, slug: savedSlug }));
          setSlugInput(savedSlug);
          // Full page load on the new address so the editor, slug field and list all show the saved data
          if ((res as any).warning) alert((res as any).warning);
          // (short delay lets the unsaved-changes guard clear first, so no "Leave site?" prompt appears)
          setTimeout(() => window.location.replace(`/admin/projects/${savedSlug}`), 150);
          return;
        } else {
          detailBaselineRef.current = detailSnapshot;
        }
        if ((res as any).warning) setErrorMessage((res as any).warning);
        setSavedMode(mode);
        setHasDraft(mode === "draft");
        setDraftSavedAt(mode === "draft" ? (res as any).draftSavedAt : undefined);
        setSavedSuccess(true);
        setTimeout(() => setSavedSuccess(false), 3000);
      } else {
        setErrorMessage(res.error || "Failed to save story changes");
      }
    });
  };

  // Challenges Management
  const addChallenge = () => {
    if (newChallenge.trim()) {
      updateField("brief", "challengesList", [...content.brief.challengesList, newChallenge.trim()]);
      setNewChallenge("");
    }
  };

  const { getRowProps: getChallengeRowProps, getHandleProps: getChallengeHandleProps } = useDragReorder((from, to) => {
    if (from === to) return;
    updateField("brief", "challengesList", arrayMove(content.brief.challengesList, from, to));
  });

  // Tag Management
  const addTag = (tagToAdd?: string) => {
    const val = tagToAdd || newTag;
    if (val.trim()) {
      const cleanTag = val.toUpperCase().trim();
      if (!content.production.tags.includes(cleanTag)) {
        updateField("production", "tags", [...content.production.tags, cleanTag]);
      }
      if (!tagToAdd) setNewTag("");
    }
  };

  const removeTag = (idx: number) => {
    updateField("production", "tags", content.production.tags.filter((_, i) => i !== idx));
  };

  // Move Questions
  const { getRowProps: getQuestionRowProps, getHandleProps: getQuestionHandleProps } = useDragReorder((from, to) => {
    if (from !== to) setQuestions(arrayMove(questions, from, to));
  });

  // Move Gallery Photos
  const moveGalleryItem = (
    list: ProjectPhotoItem[],
    setList: React.Dispatch<React.SetStateAction<ProjectPhotoItem[]>>,
    idx: number,
    dir: "up" | "down"
  ) => {
    const targetIdx = dir === "up" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= list.length) return;
    const updated = [...list];
    const temp = updated[idx];
    updated[idx] = updated[targetIdx];
    updated[targetIdx] = temp;
    setList(updated);
  };

  return (
    <div className="space-y-8 pb-16 animate-in fade-in duration-300">
      {/* ── 1. PAGE HEADER ──────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link href="/admin/projects" className="inline-flex items-center gap-1.5 text-[15px] sm:text-sm text-zinc-400 hover:text-zinc-700 mb-3 transition-colors">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
            Back to Projects
          </Link>
          <h1 className="text-[20px] sm:text-2xl font-semibold text-zinc-900 tracking-tight">
            {content.project.title ? `${stripHtmlAndEntities(content.project.title)} Content Editor` : "Project Content Editor"}
          </h1>
          <p className="text-[15px] sm:text-sm text-zinc-500 mt-1">
            Edit all text, links and media across this project. Select text in any field to format it with the editor toolbar.
          </p>
        </div>
      </div>

      {/* ── 2. STATUS FEEDBACK NOTIFICATIONS ────────────────── */}
      {hasDraft && (
        <div className="flex">
          <DraftBadge show savedAt={draftSavedAt} />
        </div>
      )}
      {savedSuccess && (
        <div className="flex items-center gap-2 p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-[13px] sm:text-xs font-semibold rounded-xl animate-in fade-in zoom-in-95">
          <Check size={16} className="text-emerald-600" />
          <span>{savedMode === "draft" ? "Draft saved. It is not live until you click Publish." : "Story page details updated and published successfully!"}</span>
        </div>
      )}
      {errorMessage && (
        <div className="flex items-center gap-2 p-3.5 bg-red-50 border border-red-200 text-red-800 text-[13px] sm:text-xs font-semibold rounded-xl animate-in fade-in zoom-in-95">
          <X size={16} className="text-red-600" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* ── 3. STICKY TOOLBAR ───────────────────────────────── */}
      <div className="sticky top-3 z-40 bg-white border border-zinc-200 shadow-sm rounded-2xl">
        {/* Row 1: Active Field Context (Left) */}
        <div className="flex items-center justify-between gap-4 px-4 py-2.5 border-b border-zinc-100 bg-white rounded-t-2xl">
          <div className="flex items-center gap-2 text-[13px] sm:text-xs min-w-0">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                activeField?.isUrlOrSlug
                  ? "bg-amber-400"
                  : "bg-[#267298] animate-pulse"
              }`}
            />
            <span className="text-zinc-400 shrink-0">Active Field:</span>
            <span className="font-semibold text-zinc-700 shrink-0">{activeField?.section || "Story Section"}</span>
            <span className="text-zinc-300">›</span>
            <span className="font-semibold text-[#267298] truncate">{activeField?.label || "Content Field"}</span>
            {activeField?.isUrlOrSlug && (
              <span className="ml-1.5 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[11px] sm:text-[10px] font-semibold shrink-0">
                URL / Slug
              </span>
            )}
          </div>
        </div>

        {/* Row 2: Formatting Tools (Left) + Save All Changes Button (Right) */}
        <div className="flex items-center justify-between gap-3 px-4 py-2 bg-white rounded-b-2xl">
          <div className={`flex flex-wrap items-center gap-1.5 transition-all duration-200 ${activeField?.isUrlOrSlug ? "opacity-30 pointer-events-none select-none" : ""}`}>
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
                  className="font-bold text-[11px] sm:text-[10px] w-7"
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
                className="gap-0.5 font-semibold text-[13px] sm:text-xs px-2"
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
                className="font-mono text-[13px] sm:text-xs px-2"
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
                <ToolbarBtn
                  onMouseDown={(e) => {
                    e.preventDefault();
                    saveSelection();
                    setShowColorPicker(!showColorPicker);
                    setShowHighlightPicker(false);
                  }}
                  title="Text Color"
                  className="gap-1 text-[13px] sm:text-xs font-medium px-2"
                >
                  <Palette size={13} className="text-[#267298]" />
                  <span>Color</span>
                  <ChevronDown size={10} />
                </ToolbarBtn>
                {showColorPicker && (
                  <div className="absolute left-0 top-full mt-2 p-3 bg-white rounded-xl shadow-xl border border-zinc-100 z-50 w-52 animate-in fade-in zoom-in-95">
                    <p className="text-[11px] sm:text-[10px] font-semibold text-zinc-400 uppercase tracking-widest mb-2">Colors</p>
                    <div className="grid grid-cols-3 gap-1.5 mb-3">
                      {PRESET_COLORS.map((c) => (
                        <button
                          key={c.value}
                          type="button"
                          onMouseDown={(e) => { e.preventDefault(); applyColor(c.value); }}
                          className="flex items-center gap-1.5 p-1 rounded-lg hover:bg-zinc-50 text-[12px] sm:text-[11px]"
                        >
                          <span className={`w-3 h-3 rounded-full ${c.class} shrink-0`} />
                          <span className="truncate text-zinc-600">{c.label}</span>
                        </button>
                      ))}
                    </div>
                    <div className="pt-2 border-t border-zinc-100 flex items-center justify-between">
                      <label className="text-[12px] sm:text-[11px] text-zinc-500 font-medium">Custom</label>
                      <input type="color" onChange={(e) => applyColor(e.target.value)} className="w-6 h-6 rounded cursor-pointer border-0 p-0" />
                    </div>
                  </div>
                )}
              </div>
              <div className="relative">
                <ToolbarBtn
                  onMouseDown={(e) => {
                    e.preventDefault();
                    saveSelection();
                    setShowHighlightPicker(!showHighlightPicker);
                    setShowColorPicker(false);
                  }}
                  title="Highlight"
                  className="gap-1 text-[13px] sm:text-xs font-medium px-2"
                >
                  <Highlighter size={13} className="text-amber-500" />
                  <span>Highlight</span>
                  <ChevronDown size={10} />
                </ToolbarBtn>
                {showHighlightPicker && (
                  <div className="absolute left-0 top-full mt-2 p-2.5 bg-white rounded-xl shadow-xl border border-zinc-100 z-50 w-44 animate-in fade-in zoom-in-95">
                    <p className="text-[11px] sm:text-[10px] font-semibold text-zinc-400 uppercase tracking-widest mb-2">Highlight</p>
                    <div className="grid grid-cols-2 gap-1">
                      {PRESET_HIGHLIGHTS.map((h) => (
                        <button
                          key={h.value}
                          type="button"
                          onMouseDown={(e) => { e.preventDefault(); applyHighlight(h.value); }}
                          className="flex items-center gap-1.5 p-1 rounded-lg hover:bg-zinc-50 text-[12px] sm:text-[11px]"
                        >
                          <span className={`w-3 h-3 rounded-full ${h.class} shrink-0`} />
                          <span className="truncate text-zinc-600">{h.label}</span>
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
              <div className="relative">
                <ToolbarBtn
                  isActive={activeFormats.link}
                  onMouseDown={(e) => { e.preventDefault(); openLinkDialog(); }}
                  title="Insert Link"
                >
                  <LinkIcon size={14} />
                </ToolbarBtn>
                {showLinkDialog && (
                  <div className="absolute right-0 top-full mt-2 p-3 bg-white rounded-xl shadow-xl border border-zinc-100 z-50 w-72 animate-in fade-in zoom-in-95">
                    <p className="text-[13px] sm:text-xs font-semibold text-zinc-800 mb-2">Insert Link</p>
                    <input
                      type="text"
                      value={linkInputUrl}
                      onChange={(e) => setLinkInputUrl(e.target.value)}
                      placeholder="https://... or /projects/..."
                      className="w-full px-3 py-2 text-[13px] sm:text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#267298]/20 focus:border-[#267298] font-mono text-zinc-800 mb-2.5"
                      autoFocus
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowLinkDialog(false)}
                        className="h-8 px-3 text-[13px] sm:text-xs font-medium text-zinc-600 hover:bg-zinc-100 rounded-lg"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => applyCustomLink(linkInputUrl)}
                        className="h-8 px-3 text-[13px] sm:text-xs font-semibold bg-[#267298] text-white hover:bg-[#1a4f6a] rounded-lg"
                      >
                        Apply
                      </button>
                    </div>
                  </div>
                )}
              </div>
              <ToolbarBtn
                onMouseDown={(e) => { e.preventDefault(); executeCommand("unlink"); }}
                title="Remove Link"
              >
                <Unlink size={14} />
              </ToolbarBtn>
              <ToolbarBtn
                onMouseDown={(e) => { e.preventDefault(); executeCommand("removeFormat"); }}
                title="Clear Formatting"
                className="text-red-500 hover:text-red-700 hover:bg-red-50"
              >
                <Eraser size={14} />
              </ToolbarBtn>
            </ToolbarGroup>
          </div>

          <div className="shrink-0 pl-2">
            <DraftPublishButtons isPending={isPending} pendingMode={pendingMode} savedSuccess={savedSuccess} savedMode={savedMode} onDraft={() => handleSave("draft")} onPublish={() => handleSave("publish")} />
          </div>
        </div>
      </div>

      {/* ── 4. MAIN FORM SECTION CARDS ──────────────────────── */}
      <div className="space-y-8">

        {/* SECTION 1: HERO & OVERVIEW METADATA */}
        <div className="bg-white rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] border border-zinc-100 p-8 space-y-6">
          <SectionHeader
            eyebrow="SECTION 01"
            title="Hero & Overview Metadata"
            description="The top hero banner, project title, and 4-column overview metadata (Date, Location, Category, Services)."
          />

          <FieldGrid cols={1}>
            {/* ── HERO COVER IMAGE UPLOAD WITH COMPRESSION ── */}
            <div className="space-y-2.5 p-4 bg-zinc-50/80 rounded-xl border border-zinc-200/80">
              <input
                ref={heroFileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/jpg"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleHeroImageUpload(f);
                }}
                className="hidden"
              />

              <div className="flex items-center justify-between">
                <div>
                  <label className="block text-[13px] sm:text-xs font-bold uppercase tracking-wider text-zinc-700">
                    Hero Cover Image
                  </label>
                  <p className="text-[12px] sm:text-[11px] text-zinc-500">
                    High-resolution banner displayed across the top of the story article (Auto-compressed to WebP)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => heroFileInputRef.current?.click()}
                  disabled={heroUploadStatus === "compressing" || heroUploadStatus === "uploading"}
                  className="inline-flex items-center gap-1.5 h-7 px-2.5 bg-white hover:bg-zinc-100 text-zinc-700 text-xs font-semibold rounded-lg border border-zinc-200 shadow-2xs transition-all active:scale-95 disabled:opacity-40 cursor-pointer"
                >
                  {heroUploadStatus === "compressing" ? (
                    <>
                      <Sparkles size={12} className="text-amber-500 animate-spin" />
                      <span className="text-amber-600">Compressing...</span>
                    </>
                  ) : heroUploadStatus === "uploading" ? (
                    <>
                      <Loader2 size={12} className="text-[#267298] animate-spin" />
                      <span className="text-[#267298]">{heroUploadProgress}%</span>
                    </>
                  ) : (
                    <>
                      <Upload size={12} className="text-[#267298]" />
                      <span>{content.hero.image ? "Change Photo" : "Upload Photo"}</span>
                    </>
                  )}
                </button>
              </div>

              {/* Error Banner */}
              {heroUploadError && (
                <div className="flex items-center gap-2 p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                  <AlertCircle size={13} className="shrink-0 text-amber-600" />
                  <span className="flex-1">{heroUploadError}</span>
                </div>
              )}

              {/* Compression Progress */}
              {heroUploadStatus === "compressing" && (
                <div className="flex items-center gap-2 p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-700 text-xs font-medium animate-pulse">
                  <Sparkles size={13} className="animate-spin text-amber-500" />
                  <span>Optimizing & compressing hero image to WebP...</span>
                </div>
              )}

              {/* Upload Progress Bar */}
              {heroUploadStatus === "uploading" && (
                <div className="space-y-1.5 p-2 rounded-lg bg-[#267298]/10 border border-[#267298]/20">
                  <div className="flex items-center justify-between text-xs text-[#267298] font-medium">
                    <span className="flex items-center gap-1.5">
                      <Loader2 size={12} className="animate-spin" /> Uploading to Firebase Storage...
                    </span>
                    <span>{heroUploadProgress}%</span>
                  </div>
                  <div className="w-full bg-zinc-200 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-[#267298] h-full transition-all duration-200"
                      style={{ width: `${heroUploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Upload Success Badge */}
              {heroUploadStatus === "completed" && (
                <div className="flex items-center gap-1.5 p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
                  <CheckCircle2 size={13} className="text-emerald-600 shrink-0" />
                  <span>
                    Photo compressed & uploaded successfully
                    {heroUploadStats && heroUploadStats.compressedSize > 0 && (
                      <span className="ml-1 text-emerald-700 font-semibold">
                        (Final size: {heroUploadStats.compressedSize >= 1024 * 1024
                          ? `${(heroUploadStats.compressedSize / (1024 * 1024)).toFixed(1)} MB`
                          : `${Math.round(heroUploadStats.compressedSize / 1024)} KB`})
                      </span>
                    )}
                  </span>
                </div>
              )}

              {/* Image Preview / Empty Dropzone */}
              {content.hero.image ? (
                <div className="relative w-full h-44 sm:h-56 rounded-xl overflow-hidden bg-neutral-900 border border-zinc-200 shadow-xs group">
                  <Image
                    src={content.hero.image}
                    alt="Hero Cover Preview"
                    fill
                    className="object-cover"
                    unoptimized
                  />
                  <button
                    type="button"
                    onClick={() => {
                      updateField("hero", "image", "");
                      setHeroUploadStats(null);
                    }}
                    className="absolute top-2 right-2 w-7 h-7 rounded-lg bg-black/60 hover:bg-red-600 text-white flex items-center justify-center transition-colors shadow-sm cursor-pointer z-10"
                    title="Remove hero image"
                  >
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const dropped = e.dataTransfer.files?.[0];
                    if (dropped) handleHeroImageUpload(dropped);
                  }}
                  onClick={() => heroFileInputRef.current?.click()}
                  className="border-2 border-dashed border-zinc-300 hover:border-[#267298] rounded-xl p-6 text-center bg-white hover:bg-zinc-50/80 cursor-pointer transition-all duration-200 group flex flex-col items-center justify-center gap-2"
                >
                  <div className="w-12 h-12 rounded-full bg-[#267298]/10 text-[#267298] flex items-center justify-center group-hover:scale-105 transition-transform">
                    <UploadCloud size={24} />
                  </div>
                  <p className="font-semibold text-zinc-700 text-sm">
                    <span className="text-[#267298] underline">Click to upload photo</span> or drag and drop
                  </p>
                  <p className="text-xs text-zinc-400">
                    High-res JPG, PNG, WebP (Auto-compressed to WebP)
                  </p>
                </div>
              )}
              <AltTextField
                className="mt-3"
                label="Hero Image Alt Text"
                value={content.hero.imageAlt || ""}
                onChange={(val) => updateField("hero", "imageAlt", val)}
              />
            </div>
            <RichInputField
              label="Project Title"
              value={content.project.title}
              onChange={(val: string) => updateField("project", "title", val)}
              onFocus={() => handleFocus("Section 01: Hero", "title", "Project Title")}
              isActive={activeField?.field === "title"}
              helperText="The main story title"
            />
            <RichInputField
              label="Introduction Overview Text"
              value={content.overview.introduction}
              rows={3}
              onChange={(val: string) => updateField("overview", "introduction", val)}
              onFocus={() => handleFocus("Section 01: Hero", "introduction", "Introduction Text")}
              isActive={activeField?.field === "introduction"}
              helperText="Introductory paragraph shown next to the 4-column metadata"
            />
          </FieldGrid>

          <FieldGrid cols={4}>
            <DatePickerField
              label="Date / Client"
              value={content.overview.date}
              onChange={(val: string) => updateField("overview", "date", val)}
              onFocus={() => handleFocus("Section 01: Hero", "date", "Date / Client")}
              isActive={activeField?.field === "date"}
            />
            <RichInputField
              label="Location"
              value={content.overview.location}
              onChange={(val: string) => updateField("overview", "location", val)}
              onFocus={() => handleFocus("Section 01: Hero", "location", "Location")}
              isActive={activeField?.field === "location"}
              placeholder="e.g. Abu Dhabi, UAE"
            />
            <DropdownSelectField
              label="Category"
              value={content.overview.category}
              onChange={(val: string) => updateField("overview", "category", val)}
              onFocus={() => handleFocus("Section 01: Hero", "category", "Category")}
              isActive={activeField?.field === "category"}
              options={categoryOptions}
              placeholder="Select Category..."
            />
            <DropdownSelectField
              label="Services"
              value={content.overview.services}
              onChange={(val: string) => updateField("overview", "services", val)}
              onFocus={() => handleFocus("Section 01: Hero", "services", "Services")}
              isActive={activeField?.field === "services"}
              options={serviceOptions}
              multiple
              placeholder="Select Services..."
            />
          </FieldGrid>
        </div>

        {/* SECTION 2: PROJECT OVERVIEW & INTRO PHOTO STRIP */}
        <div className="bg-white rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] border border-zinc-100 p-8 space-y-6">
          <SectionHeader
            eyebrow="SECTION 02"
            title="Project Spotlight & Intro Photos"
            description="Project short title, narrative description, and the 3-column intro photo strip."
          />

          <FieldGrid cols={1}>
            <RichInputField
              label="URL Slug"
              value={slugInput}
              isUrlOrSlug
              hideUpload
              onChange={(val: string) =>
                setSlugInput(val.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/-{2,}/g, "-").replace(/^-+/, ""))
              }
              onFocus={() => handleFocus("Section 02: Spotlight", "slug", "URL Slug", true)}
              isActive={activeField?.field === "slug"}
              helperText={`Page address: /projects/${slugInput || content.slug}. Changing it takes effect when you Publish, and the old link will stop working.`}
              placeholder="e.g. adnec-exhibition-immersive-booth"
            />
          </FieldGrid>

          <FieldGrid cols={1}>
            <RichInputField
              label="Project Short Title"
              value={content.project.shortTitle || ""}
              onChange={(val: string) => updateField("project", "shortTitle", val)}
              onFocus={() => handleFocus("Section 02: Spotlight", "shortTitle", "Project Short Title")}
              isActive={activeField?.field === "shortTitle"}
              helperText="Used in the '[ Project ] ShortTitle' section header"
              placeholder="e.g. Formula"
            />
          </FieldGrid>

          <FieldGrid cols={1}>
            <RichInputField
              label="Project Description"
              value={content.project.description || ""}
              rows={3}
              onChange={(val: string) => updateField("project", "description", val)}
              onFocus={() => handleFocus("Section 02: Spotlight", "description", "Project Description")}
              isActive={activeField?.field === "description"}
              helperText="The rich narrative displayed right below the project heading"
            />
          </FieldGrid>

          {/* PROJECT CLIENT / PARTNER LOGOS (Single or Pop-up Animation Multiple) */}
          <div className="pt-4 border-t border-zinc-100 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <label className="block text-[15px] sm:text-sm font-semibold text-zinc-900">
                  Client / Partner Logos
                </label>
                <p className="text-[13px] sm:text-xs text-zinc-400 mt-0.5">
                  Displayed next to the project description. If more than 1 logo is added, they will appear one by one with a smart pop-up animation.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleOpenClientPickerForAdd}
                  className={BTN_PRIMARY}
                  title="Select client logo from library"
                >
                  <Building2 size={14} />
                  <span>Select from Clients</span>
                </button>
              </div>
            </div>

            {(() => {
              const defaultClientResolved =
                (content.project.clientName || "").trim() ||
                (projectLogoNames[0] || "").trim() ||
                (projectLogos[0] ? resolveClientForLogo(projectLogos[0], clientsList).name : "");

              return (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-[15px] sm:text-sm font-medium text-zinc-700">Default Client Name</label>
                    {defaultClientResolved && (
                      <span className="text-[12px] font-semibold text-[#267298] bg-[#267298]/10 px-2 py-0.5 rounded-md">
                        {defaultClientResolved}
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    value={content.project.clientName || ""}
                    onChange={(e) => updateField("project", "clientName", e.target.value)}
                    placeholder={defaultClientResolved || "e.g. Department of Government Enablement"}
                    className="w-full h-10 px-3.5 bg-zinc-50 border border-zinc-200 rounded-xl text-[15px] sm:text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-[#267298]/20 focus:border-[#267298] hover:border-zinc-300 transition-all font-medium"
                  />
                  <p className="text-[13px] sm:text-xs text-zinc-400">Used for any logo that has no name of its own below.</p>
                </div>
              );
            })()}

            {projectLogos.length === 0 ? (
              <div className="border border-dashed border-zinc-200 rounded-xl p-8 text-center bg-zinc-50/50 flex flex-col items-center justify-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-[#267298]/10 text-[#267298] flex items-center justify-center">
                  <Building2 size={24} />
                </div>
                <div className="max-w-sm">
                  <h4 className="text-sm font-semibold text-zinc-800">No client logos added yet</h4>
                  <p className="text-xs text-zinc-400 mt-1">
                    Select a client from your added clients library on the admin page to display on this project.
                  </p>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <button
                    type="button"
                    onClick={handleOpenClientPickerForAdd}
                    className={BTN_PRIMARY}
                  >
                    <Building2 size={14} />
                    <span>Select from Clients</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {projectLogos.map((logoUrl, lIdx) => {
                  const assignedName = (projectLogoNames[lIdx] || "").trim();
                  const resolvedInfo = resolveClientForLogo(logoUrl, clientsList);
                  const effectiveName = assignedName || resolvedInfo.name;

                  return (
                    <div
                      key={lIdx}
                      className="relative group bg-white border border-zinc-200/90 hover:border-[#267298] rounded-xl p-3 flex flex-col justify-between min-h-[220px] transition-all shadow-xs hover:shadow-md"
                    >
                      {/* Top badges & actions */}
                      <div className="w-full flex items-center justify-between gap-1 mb-1.5">
                        <span className="text-[11px] font-mono font-bold text-zinc-500 bg-zinc-100 border border-zinc-200/60 px-2 py-0.5 rounded-md">
                          Client #{lIdx + 1}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenClientPickerForSlot(lIdx)}
                            className="w-7 h-7 rounded-lg bg-zinc-50 hover:bg-[#267298]/10 text-zinc-600 hover:text-[#267298] border border-zinc-200 hover:border-[#267298]/30 flex items-center justify-center transition-all cursor-pointer shadow-2xs"
                            title="Change client from library"
                          >
                            <Building2 size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setProjectLogos((prev) => prev.filter((_, i) => i !== lIdx));
                              setProjectLogoNames((prev) => prev.filter((_, i) => i !== lIdx));
                            }}
                            className="w-7 h-7 rounded-lg bg-zinc-50 hover:bg-red-50 text-zinc-400 hover:text-red-600 border border-zinc-200 hover:border-red-200 flex items-center justify-center transition-all cursor-pointer shadow-2xs"
                            title="Remove client logo"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>

                      {/* Logo Clickable Preview Box */}
                      <button
                        type="button"
                        onClick={() => handleOpenClientPickerForSlot(lIdx)}
                        title="Click to select which client should be placed here"
                        className="relative w-full h-18 flex items-center justify-center rounded-lg bg-zinc-50/70 border border-zinc-100 group/logo overflow-hidden transition-all hover:border-[#267298]/50 hover:bg-white cursor-pointer p-2"
                      >
                        <img
                          src={logoUrl}
                          alt={effectiveName || `Client Logo ${lIdx + 1}`}
                          className="max-h-12 max-w-[125px] object-contain transition-transform group-hover/logo:scale-105"
                        />
                        {/* Hover overlay hint */}
                        <div className="absolute inset-0 bg-[#267298]/90 backdrop-blur-2xs opacity-0 group-hover/logo:opacity-100 transition-all flex items-center justify-center gap-1.5 text-white text-[12px] font-semibold">
                          <Building2 size={13} />
                          <span>Change Client</span>
                        </div>
                      </button>

                      {/* Prominently visible Client Name title */}
                      <div className="w-full mt-2 px-0.5 text-center">
                        <p
                          className="text-[12px] sm:text-[13px] font-bold text-zinc-900 leading-snug line-clamp-2 min-h-[32px] flex items-center justify-center text-center"
                          title={effectiveName || "No client name assigned"}
                        >
                          {effectiveName ? (
                            effectiveName
                          ) : (
                            <span className="text-zinc-400 font-normal italic text-xs">
                              Select client from library
                            </span>
                          )}
                        </p>
                      </div>

                      {/* Client Name Input Field */}
                      <div className="w-full mt-1.5 space-y-1">
                        <div className="flex items-center justify-between px-0.5">
                          <label className="text-[10px] uppercase tracking-wider font-semibold text-zinc-400">Client Name</label>
                          <span className="text-[10px] text-[#267298] font-medium">Editable</span>
                        </div>
                        <input
                          type="text"
                          value={projectLogoNames[lIdx] ?? effectiveName}
                          onChange={(e) => {
                            const val = e.target.value;
                            setProjectLogoNames((prev) => {
                              const next = [...prev];
                              next[lIdx] = val;
                              return next;
                            });
                          }}
                          placeholder={`Client name #${lIdx + 1}`}
                          className="w-full h-8 px-2.5 text-[12px] rounded-lg border border-zinc-200 bg-white text-zinc-900 focus:outline-none focus:border-[#267298] focus:ring-2 focus:ring-[#267298]/15 font-medium"
                        />
                      </div>

                      {/* Quick change client button */}
                      <button
                        type="button"
                        onClick={() => handleOpenClientPickerForSlot(lIdx)}
                        className="w-full mt-2 py-1 text-[11px] font-semibold text-[#267298] hover:text-[#1a4f6a] hover:bg-[#267298]/10 rounded-md transition-colors flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Building2 size={12} />
                        <span>Change client &rarr;</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-zinc-100 space-y-3">
            <div>
              <label className="block text-[15px] sm:text-sm font-semibold text-zinc-900">
                Introductory Photo Strip (3 Images)
              </label>
              <p className="text-[13px] sm:text-xs text-zinc-400 mt-0.5">
                Three featured images displayed in the 3-column horizontal grid on the public story page.
              </p>
            </div>

            <div className="border border-zinc-100 rounded-xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-zinc-50/80 border-b border-zinc-100">
                      <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 w-14 text-center">#</th>
                      <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 w-28">Preview</th>
                      <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400">Photo Upload</th>
                      <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 w-44">Position</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 text-[15px] sm:text-sm bg-white">
                    {[0, 1, 2].map((idx) => {
                      const photoUrl = content.project.introPhotos?.[idx] || "";
                      const positions = ["Left Photo (Col 1)", "Center Photo (Col 2)", "Right Photo (Col 3)"];
                      return (
                        <tr key={idx} className="hover:bg-zinc-50/40 transition-colors group align-middle">
                          <td className="py-3.5 px-4 text-center">
                            <span className="inline-flex items-center justify-center font-mono text-[13px] sm:text-xs font-semibold text-[#267298] bg-[#267298]/10 px-2 py-0.5 rounded">
                              0{idx + 1}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="relative w-20 h-12 rounded-lg overflow-hidden bg-neutral-900 border border-zinc-200 shrink-0 shadow-xs">
                              {photoUrl ? (
                                <Image
                                  src={photoUrl}
                                  alt={`Intro Photo ${idx + 1}`}
                                  fill
                                  className="object-cover group-hover:scale-105 transition-transform duration-200"
                                  unoptimized
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-[11px] sm:text-[10px] text-zinc-400 font-medium">
                                  No Image
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            {photoUrl ? (
                              <div className="flex items-center gap-2">
                                <ImageUploadButton
                                  onUpload={(url) => {
                                    const newPhotos = [...(content.project.introPhotos || ["", "", ""])];
                                    newPhotos[idx] = url;
                                    updateField("project", "introPhotos", newPhotos);
                                  }}
                                  className="h-8 px-3 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-semibold shadow-2xs gap-1.5"
                                  title="Change Photo"
                                >
                                  <Upload size={12} className="text-[#267298]" />
                                  <span>Change Photo</span>
                                </ImageUploadButton>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const newPhotos = [...(content.project.introPhotos || ["", "", ""])];
                                    newPhotos[idx] = "";
                                    updateField("project", "introPhotos", newPhotos);
                                  }}
                                  className="w-7 h-7 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center transition-colors shadow-2xs cursor-pointer"
                                  title="Remove photo"
                                >
                                  <X size={13} />
                                </button>
                                <span className="text-[11px] text-emerald-600 font-medium flex items-center gap-1">
                                  <CheckCircle2 size={12} /> Photo ready
                                </span>
                              </div>
                            ) : (
                              <ImageUploadButton
                                onUpload={(url) => {
                                  const newPhotos = [...(content.project.introPhotos || ["", "", ""])];
                                  newPhotos[idx] = url;
                                  updateField("project", "introPhotos", newPhotos);
                                }}
                                className="h-8 px-3 rounded-lg border border-dashed border-[#267298]/40 hover:border-[#267298] bg-[#267298]/5 hover:bg-[#267298]/10 text-[#267298] text-xs font-semibold gap-1.5"
                                title="Upload Photo"
                              >
                                <UploadCloud size={13} />
                                <span>Upload Photo</span>
                              </ImageUploadButton>
                            )}
                            {photoUrl && (
                              <AltTextField
                                className="mt-2 min-w-[220px]"
                                label="Alt Text"
                                value={content.project.introPhotosAlt?.[idx] || ""}
                                onChange={(val) => {
                                  const newAlts = [...(content.project.introPhotosAlt || [])];
                                  while (newAlts.length <= idx) newAlts.push("");
                                  newAlts[idx] = val;
                                  updateField("project", "introPhotosAlt", newAlts);
                                }}
                              />
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="inline-block font-medium text-zinc-600 bg-zinc-100 px-2.5 py-1 rounded-md text-[12px] sm:text-[11px]">
                              {positions[idx]}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 3: QUESTIONS & ANSWERS (ACCORDIONS) */}
        <div className="bg-white rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] border border-zinc-100 p-8 space-y-6">
          <SectionHeader
            eyebrow="SECTION 03"
            title="Questions & Answers (Interactive Accordions)"
            description="The interactive Q&A accordion section. Each item has a leading keyword (e.g. 'What', 'Who'), question text, and detailed answer."
            action={
              <button
                type="button"
                onClick={() =>
                  setQuestions([
                    ...questions,
                    {
                      id: `q-${Date.now()}`,
                      lead: "",
                      rest: "",
                      answer: "",
                    },
                  ])
                }
                className={BTN_PRIMARY}
              >
                <Plus size={14} />
                <span>Add Q&amp;A Item</span>
              </button>
            }
          />

          {/* Q&A Table */}
          <div className="border border-zinc-100 rounded-xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-zinc-50/80 border-b border-zinc-100">
                    <th className="py-3.5 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 w-14 text-center">#</th>
                    <th className="py-3.5 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 w-36">Lead Keyword</th>
                    <th className="py-3.5 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 w-64">Question Text</th>
                    <th className="py-3.5 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 min-w-[280px]">Answer (Rich Text)</th>
                    <th className="py-3.5 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 text-right w-28">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 text-[15px] sm:text-sm bg-white">
                  {questions.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-zinc-400 text-[13px] sm:text-xs bg-zinc-50/50">
                        No questions configured. Click &quot;Add Q&amp;A Item&quot; to create interactive accordion items.
                      </td>
                    </tr>
                  ) : (
                    questions.map((q, idx) => (
                      <tr
                        key={q.id || idx}
                        {...getQuestionRowProps(idx, { handleOnly: true })}
                        className={`hover:bg-zinc-50/40 transition-colors group align-top ${getQuestionRowProps(idx, { handleOnly: true }).className}`}
                      >
                        <td className="py-4 px-4 text-center">
                          <div className="inline-flex items-center gap-1">
                            <GripVertical {...getQuestionHandleProps(idx)} size={14} className="text-zinc-300 hover:text-zinc-600 shrink-0 cursor-grab active:cursor-grabbing" aria-label="Drag to reorder" />
                            <span className="inline-flex items-center justify-center font-mono text-[13px] sm:text-xs font-semibold text-[#267298] bg-[#267298]/10 px-2 py-0.5 rounded">
                              Q{idx + 1}
                            </span>
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <TableRichCell
                            value={q.lead}
                            placeholder="e.g. What"
                            onFocus={() => handleFocus("Section 03: Q&A", `q_lead_${idx}`, `Q${idx + 1} Lead Keyword`)}
                            onChange={(html) => {
                              const n = [...questions];
                              n[idx].lead = html;
                              setQuestions(n);
                            }}
                            className={`w-full bg-zinc-50 border rounded-lg px-3 py-2 text-[13px] sm:text-xs text-zinc-900 min-h-[38px] focus:outline-none focus:bg-white prose prose-xs max-w-none empty:before:content-[attr(data-placeholder)] empty:before:text-zinc-400 transition-all ${
                              activeField?.field === `q_lead_${idx}`
                                ? "border-[#267298] ring-2 ring-[#267298]/15 bg-white"
                                : "border-zinc-200 hover:border-zinc-300"
                            }`}
                          />
                        </td>
                        <td className="py-4 px-4">
                          <TableRichCell
                            value={q.rest}
                            placeholder="e.g. was the project/event?"
                            onFocus={() => handleFocus("Section 03: Q&A", `q_rest_${idx}`, `Q${idx + 1} Question Text`)}
                            onChange={(html) => {
                              const n = [...questions];
                              n[idx].rest = html;
                              setQuestions(n);
                            }}
                            className={`w-full bg-zinc-50 border rounded-lg px-3 py-2 text-[13px] sm:text-xs text-zinc-900 min-h-[38px] focus:outline-none focus:bg-white prose prose-xs max-w-none empty:before:content-[attr(data-placeholder)] empty:before:text-zinc-400 transition-all ${
                              activeField?.field === `q_rest_${idx}`
                                ? "border-[#267298] ring-2 ring-[#267298]/15 bg-white"
                                : "border-zinc-200 hover:border-zinc-300"
                            }`}
                          />
                        </td>
                        <td className="py-4 px-4">
                          <TableRichCell
                            value={q.answer}
                            onFocus={() => handleFocus("Section 03: Q&A", `q_ans_${idx}`, `Q${idx + 1} Answer`)}
                            onChange={(html) => {
                              const n = [...questions];
                              n[idx].answer = html;
                              setQuestions(n);
                            }}
                            className={`w-full bg-zinc-50 border rounded-lg px-3 py-2 text-[13px] sm:text-xs text-zinc-900 min-h-[42px] focus:outline-none focus:bg-white prose prose-xs max-w-none transition-all ${
                              activeField?.field === `q_ans_${idx}`
                                ? "border-[#267298] ring-2 ring-[#267298]/15 bg-white"
                                : "border-zinc-200 hover:border-zinc-300"
                            }`}
                          />
                        </td>
                        <td className="py-4 px-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => setQuestions(questions.filter((_, i) => i !== idx))}
                              className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                              title="Delete Q&A"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* SECTION 4: THE BRIEF & CHALLENGES */}
        <div className="bg-white rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] border border-zinc-100 p-8 space-y-6">
          <SectionHeader
            eyebrow="SECTION 04"
            title="The Brief & Challenges"
            description="The brief overview editorial text and the list of challenges faced during the production."
          />

          <FieldGrid cols={1}>
            <RichInputField
              label="The Brief Narrative"
              value={content.brief.briefText}
              rows={4}
              onChange={(val: string) => updateField("brief", "briefText", val)}
              onFocus={() => handleFocus("Section 04: Brief", "briefText", "The Brief Narrative")}
              isActive={activeField?.field === "briefText"}
              helperText="Shown in the 'The Brief' editorial section on the story page"
              placeholder="The project required a clear and engaging visual story with high production value across multiple formats."
            />
          </FieldGrid>

          <div className="space-y-4 pt-4 border-t border-zinc-100">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <label className="block text-[15px] sm:text-sm font-semibold text-zinc-900">
                    Key Challenges
                  </label>
                  <span className="text-[12px] sm:text-[11px] font-semibold text-[#267298] bg-[#267298]/10 px-2 py-0.5 rounded-full">
                    {content.brief.challengesList.length} Items
                  </span>
                </div>
                <p className="text-[13px] sm:text-xs text-zinc-400 mt-0.5">
                  Bullet points displayed under the challenges section on the story page.
                </p>
              </div>
            </div>

            {/* Challenges Table */}
            <div className="border border-zinc-100 rounded-xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-zinc-50/80 border-b border-zinc-100">
                      <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 w-14 text-center">#</th>
                      <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400">Challenge Description</th>
                      <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 text-right w-28">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 text-[15px] sm:text-sm bg-white">
                    {content.brief.challengesList.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="py-8 text-center text-zinc-400 text-[13px] sm:text-xs bg-zinc-50/50">
                          No challenges added yet. Type a challenge below and press &quot;Add Challenge&quot;.
                        </td>
                      </tr>
                    ) : (
                      content.brief.challengesList.map((chal, i) => (
                        <tr
                          key={i}
                          {...getChallengeRowProps(i, { handleOnly: true })}
                          className={`hover:bg-zinc-50/40 transition-colors group align-middle ${getChallengeRowProps(i, { handleOnly: true }).className}`}
                        >
                          <td className="py-3.5 px-4 text-center">
                            <div className="inline-flex items-center gap-1">
                              <GripVertical {...getChallengeHandleProps(i)} size={14} className="text-zinc-300 hover:text-zinc-600 shrink-0 cursor-grab active:cursor-grabbing" aria-label="Drag to reorder" />
                              <span className="inline-flex items-center justify-center font-mono text-[13px] sm:text-xs font-semibold text-[#267298] bg-[#267298]/10 px-2 py-0.5 rounded">
                                {String(i + 1).padStart(2, "0")}
                              </span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <TableRichCell
                              value={chal}
                              placeholder="Describe the project challenge in detail"
                              onFocus={() => handleFocus("Section 04: Brief", `chal_${i}`, `Challenge ${i + 1}`)}
                              onChange={(html) => {
                                const newList = [...content.brief.challengesList];
                                newList[i] = html;
                                updateField("brief", "challengesList", newList);
                              }}
                              className={`w-full bg-zinc-50 hover:bg-white focus:bg-white border rounded-xl px-3.5 py-2.5 min-h-[40px] text-[13px] sm:text-xs text-zinc-900 leading-relaxed focus:outline-none transition-all prose prose-xs max-w-none empty:before:content-[attr(data-placeholder)] empty:before:text-zinc-400 ${
                                activeField?.field === `chal_${i}`
                                  ? "border-[#267298] ring-2 ring-[#267298]/15 bg-white"
                                  : "border-zinc-200 hover:border-zinc-300"
                              }`}
                            />
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  updateField(
                                    "brief",
                                    "challengesList",
                                    content.brief.challengesList.filter((_, idx) => idx !== i)
                                  )
                                }
                                className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                                title="Delete Challenge"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Add New Challenge Footer Row */}
              <div className="p-3 bg-zinc-50/80 border-t border-zinc-100 flex items-center gap-2">
                <input
                  type="text"
                  value={newChallenge}
                  onChange={(e) => setNewChallenge(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addChallenge();
                    }
                  }}
                  placeholder="Type a new challenge and press Enter or Add"
                  className="flex-1 bg-white border border-zinc-200 rounded-xl px-3.5 h-10 text-[13px] sm:text-xs text-zinc-900 focus:outline-none focus:border-[#267298] focus:ring-2 focus:ring-[#267298]/15"
                />
                <button
                  type="button"
                  onClick={addChallenge}
                  className={BTN_PRIMARY}
                >
                  <Plus size={14} />
                  <span>Add Challenge</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 5: OUR APPROACH & PRODUCTION TAGS */}
        <div className="bg-white rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] border border-zinc-100 p-8 space-y-6">
          <SectionHeader
            eyebrow="SECTION 05"
            title="Our Approach & Production Tags"
            description="Detailed explanation of the creative direction, execution approach, and uppercase production capability tags."
          />

          <FieldGrid cols={1}>
            <RichInputField
              label="Our Approach Narrative"
              value={content.production.approachText}
              rows={4}
              onChange={(val: string) => updateField("production", "approachText", val)}
              onFocus={() => handleFocus("Section 05: Approach", "approachText", "Our Approach Narrative")}
              isActive={activeField?.field === "approachText"}
              helperText="The editorial text shown in the 'Our Approach' section"
            />
          </FieldGrid>

          <div className="space-y-4 pt-4 border-t border-zinc-100">
            <div>
              <label className="block text-[15px] sm:text-sm font-semibold text-zinc-900">
                Production Tags
              </label>
              <p className="text-[13px] sm:text-xs text-zinc-400 mt-0.5">
                Uppercase badge tags displayed beneath the approach narrative.
              </p>
            </div>

            {/* Tag adder input */}
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addTag();
                  }
                }}
                placeholder="TYPE PRODUCTION TAG (E.G. LIGHTING) AND PRESS ADD"
                className="flex-1 px-3.5 py-2.5 bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-[13px] sm:text-xs uppercase tracking-wider focus:outline-none focus:border-[#267298]"
              />
              <button
                type="button"
                onClick={() => addTag()}
                className={BTN_PRIMARY}
              >
                <Plus size={14} />
                <span>Add Tag</span>
              </button>
            </div>

            {/* Active Tags list */}
            <div className="flex flex-wrap gap-2 pt-1">
              {content.production.tags.length === 0 ? (
                <span className="text-[13px] sm:text-xs text-zinc-400 italic">No production tags added yet.</span>
              ) : (
                content.production.tags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-100 hover:bg-zinc-200/80 text-zinc-800 rounded-lg text-[13px] sm:text-xs font-mono font-medium border border-zinc-200 transition-colors shadow-xs"
                  >
                    <span>{tag}</span>
                    <button
                      type="button"
                      onClick={() => removeTag(idx)}
                      className="text-zinc-400 hover:text-red-500 cursor-pointer"
                      title="Remove tag"
                    >
                      <X size={13} />
                    </button>
                  </span>
                ))
              )}
            </div>
          </div>
        </div>

        {/* SECTION 6: BEHIND THE SCENES */}
        <div className="bg-white rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] border border-zinc-100 p-8 space-y-6">
          <SectionHeader
            eyebrow="SECTION 06"
            title="Behind The Scenes Grid"
            description="Manage the section heading and the 6-photo behind the scenes grid."
            action={
              <button
                type="button"
                onClick={() => handleOpenAddBtsModal("bts")}
                className={BTN_PRIMARY}
                title="Add Behind The Scenes Media"
              >
                <Plus size={14} />
                <span>Add BTS</span>
              </button>
            }
          />

          <FieldGrid cols={1}>
            <RichInputField
              label="Section Heading"
              value={content.galleries?.behindScenesTitle ?? "Behind the Scenes"}
              onChange={(val: string) => updateField("galleries", "behindScenesTitle", val)}
              onFocus={() => handleFocus("Section 06: Behind The Scenes", "behindScenesTitle", "Behind the Scenes Heading")}
              isActive={activeField?.field === "behindScenesTitle"}
              helperText="Heading displayed above the behind the scenes photo grid (e.g. 'Behind the Scenes')"
              placeholder="Behind the Scenes"
            />
          </FieldGrid>

          <GalleryTable
            photos={behindScenes}
            setPhotos={setBehindScenes}
            onFocusField={(field, label) => handleFocus("Section 06: Behind The Scenes", field, label, field.startsWith("img_"))}
            activeFieldKey={activeField?.field}
            sectionName="bts"
            addLabel="Add BTS"
            defaultImage=""
            defaultTitle=""
            onOpenPortfolioPicker={(idx) => openPortfolioPicker("bts", idx)}
            onPlayVideo={handlePlayVideo}
            onEditMedia={(idx) => handleOpenEditBtsModal(idx, "bts")}
          />
        </div>

        {/* SECTION 7: THE FINAL WORK CARDS SHOWCASE */}
        <div className="bg-white rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] border border-zinc-100 p-8 space-y-6">
          <SectionHeader
            eyebrow="SECTION 07"
            title="Final Work Cards Showcase"
            description="Manage the showcase videos, Vimeo links, and media cards for this project."
            action={
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openPortfolioPicker("final")}
                  className={BTN_SECONDARY}
                >
                  <Sparkles size={14} className="text-[#267298]" />
                  <span>Select from Portfolio</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenAddFinalWorkModal}
                  className={BTN_PRIMARY}
                  title="Add Final Work Video"
                >
                  <Plus size={14} />
                  <span>Add Video</span>
                </button>
              </div>
            }
          />

          <FieldGrid cols={1}>
            <RichInputField
              label="Section Main Heading"
              value={content.galleries?.finalWorkTitle ?? "The Final WORK"}
              onChange={(val: string) => updateField("galleries", "finalWorkTitle", val)}
              onFocus={() => handleFocus("Section 07: Final Work", "finalWorkTitle", "Final Work Heading")}
              isActive={activeField?.field === "finalWorkTitle"}
              helperText="Heading displayed above the final work cards (e.g. 'The Final WORK')"
              placeholder="The Final WORK"
            />
          </FieldGrid>

          {/* Final Work Videos Table */}
          <div className="border border-zinc-100 rounded-xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-zinc-50/80 border-b border-zinc-100">
                    <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 w-12 text-center">#</th>
                    <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 w-24">Frame / Poster</th>
                    <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400">Video URL / Stream</th>
                    <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 w-72">Title &amp; Narrative</th>
                    <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 text-right w-36">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 text-[15px] sm:text-sm bg-white">
                  {finalWork.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-zinc-400 text-[13px] sm:text-xs bg-zinc-50/50">
                        No videos in this section. Click &quot;Add Video&quot; above to add a Vimeo or direct video link.
                      </td>
                    </tr>
                  ) : (
                    finalWork.map((item, idx) => {
                      const vInfo = resolveVideoSource(item.videoUrl || item.vimeoEmbedUrl || item.image);
                      return (
                        <tr
                          key={item.id || idx}
                          {...getFinalWorkRowProps(idx)}
                          className={`hover:bg-zinc-50/40 transition-colors group align-middle ${getFinalWorkRowProps(idx).className}`}
                        >
                          <td className="py-3.5 px-4 text-center">
                            <div className="inline-flex items-center gap-1">
                              <GripVertical size={14} className="text-zinc-300 group-hover:text-zinc-500 shrink-0" aria-label="Drag to reorder" />
                              <span className="inline-flex items-center justify-center font-mono text-[13px] sm:text-xs font-semibold text-[#267298] bg-[#267298]/10 px-2 py-0.5 rounded">
                                {String(idx + 1).padStart(2, "0")}
                              </span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <FinalWorkTableThumbnail
                              item={item}
                              onPlay={() => handlePlayVideo(item.videoUrl || item.vimeoEmbedUrl || item.image || "", item.title ? item.title.replace(/<[^>]*>/g, "") : "Final Work Video")}
                            />
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex flex-col gap-1 max-w-sm">
                              <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-medium w-fit border ${vInfo.badge.bg} ${vInfo.badge.text} ${vInfo.badge.border}`}>
                                <Video size={10} />
                                <span>{vInfo.label}</span>
                              </span>
                              <span className="font-mono text-[12px] text-zinc-600 truncate" title={item.videoUrl || item.vimeoEmbedUrl || item.image || ""}>
                                {item.videoUrl || item.vimeoEmbedUrl || item.image || "No video URL set"}
                              </span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex flex-col gap-0.5">
                              <span className="font-medium text-zinc-900 line-clamp-1">
                                {item.title ? stripHtmlAndEntities(item.title) : `Video ${idx + 1}`}
                              </span>
                              {item.description && (
                                <span className="text-[12px] text-zinc-400 line-clamp-1">
                                  {stripHtmlAndEntities(item.description)}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => handleOpenEditFinalWorkModal(idx)}
                                className={BTN_GHOST_EDIT}
                                title="Edit Video"
                              >
                                <Pencil size={12} />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteFinalWorkItem(idx)}
                                className={BTN_GHOST_DELETE}
                                title="Delete Video"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* SECTION 8: PROJECT GALLERY */}
        <div className="bg-white rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] border border-zinc-100 p-8 space-y-6">
          <SectionHeader
            eyebrow="SECTION 08"
            title="Project Gallery Grid"
            description="Manage the large watermark section title and select bento mosaic gallery items from your Portfolio."
            action={
              <button
                type="button"
                onClick={() => handleOpenAddBtsModal("project")}
                className={BTN_PRIMARY}
                title="Add Gallery Media"
              >
                <Plus size={14} />
                <span>Add Gallery Media</span>
              </button>
            }
          />

          <FieldGrid cols={1}>
            <RichInputField
              label="Section Watermark Title"
              value={content.galleries?.projectGalleryTitle ?? "PROJECT GALLERY"}
              onChange={(val: string) => updateField("galleries", "projectGalleryTitle", val)}
              onFocus={() => handleFocus("Section 08: Project Gallery", "projectGalleryTitle", "Project Gallery Watermark Title")}
              isActive={activeField?.field === "projectGalleryTitle"}
              helperText="Large background headline displayed above the mosaic grid (e.g. 'PROJECT GALLERY')"
              placeholder="PROJECT GALLERY"
            />
          </FieldGrid>

          <GalleryTable
            photos={projectGallery}
            setPhotos={setProjectGallery}
            onFocusField={(field, label) => handleFocus("Section 08: Project Gallery", field, label, field.startsWith("img_"))}
            activeFieldKey={activeField?.field}
            sectionName="project"
            addLabel="Add Gallery Media"
            defaultImage=""
            defaultTitle=""
            onOpenPortfolioPicker={(idx) => openPortfolioPicker("project", idx)}
            onPlayVideo={handlePlayVideo}
            onEditMedia={(idx) => handleOpenEditBtsModal(idx, "project")}
          />
        </div>

        {/* ── SECTION 09: GLOBAL CALL TO ACTION BANNER NOTICE ── */}
        <div className="bg-gradient-to-r from-blue-50/70 to-indigo-50/50 border border-[#267298]/20 rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-[#267298]/10 text-[#267298] flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
              <Megaphone size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-[15px] sm:text-base font-semibold text-zinc-900">SECTION 09 · Global Call to Action Banner</h3>
                <span className="px-2 py-0.5 rounded-full bg-[#267298]/10 text-[#267298] text-[10px] font-semibold">Centralized</span>
              </div>
              <p className="text-[13px] sm:text-xs text-zinc-600 mt-1 max-w-xl leading-relaxed">
                The bottom inquiry banner, video background, and connected custom form are centrally managed across all pages from the dedicated Call to Action editor.
              </p>
            </div>
          </div>
          <Link
            href="/admin/call-to-action"
            className="inline-flex items-center gap-2 h-9 px-4 bg-[#267298] text-white text-xs font-medium rounded-xl hover:bg-[#1a4f6a] transition-all shrink-0 shadow-xs cursor-pointer"
          >
            <Megaphone size={14} />
            Manage Call to Action
          </Link>
        </div>

        {/* ── SECTION 10: SEO & SOCIAL SHARING ─────────────────── */}
        <SeoSection
          eyebrow="Section 10"
          values={seoToFormValues(content.seo)}
          onChange={(key, value) => {
            const prop = (Object.keys(SEO_FORM_KEYS) as (keyof typeof SEO_FORM_KEYS)[]).find((p) => SEO_FORM_KEYS[p] === key);
            if (prop) updateField("seo", prop, value);
          }}
          pagePath={`/projects/${slugInput || content.slug}`}
          defaultTitle={`${stripHtmlAndEntities(content.project?.title || content.slug)} | Projects | Pixelogik`}
          defaultDescription={stripHtmlAndEntities(content.overview?.introduction || "")}
          uploadFolder="projects/seo"
        />

      </div>

      {/* ── MODAL: PORTFOLIO SHOWCASE PICKER ────────────────── */}
      {isPortfolioPickerOpen && (() => {
        const portfolioCategories = Array.from(
          new Set(
            portfolioItems
              .map((item) => item.category?.trim())
              .filter((cat): cat is string => Boolean(cat))
          )
        );
        const categories = ["All", ...portfolioCategories];

        const filteredPortfolio = portfolioItems.filter((item) => {
          const matchesCategory =
            portfolioCategoryFilter === "All" ||
            (item.category && item.category.toLowerCase() === portfolioCategoryFilter.toLowerCase());
          const query = portfolioSearchQuery.toLowerCase().trim();
          const matchesQuery =
            !query ||
            (item.title && item.title.toLowerCase().includes(query)) ||
            (item.client && item.client.toLowerCase().includes(query)) ||
            (item.category && item.category.toLowerCase().includes(query)) ||
            (item.subcategory && item.subcategory.toLowerCase().includes(query));
          return matchesCategory && matchesQuery;
        });

        const targetLabel =
          portfolioPickerTarget === "bts"
            ? "Section 06: Behind The Scenes Grid"
            : portfolioPickerTarget === "final"
            ? "Section 07: The Final Work Cards"
            : "Section 08: Project Gallery Grid";

        return (
          <div className="fixed inset-0 z-[999999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
            <div className="bg-white rounded-2xl shadow-2xl border border-zinc-100 max-w-4xl w-full overflow-hidden my-6 animate-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
              {/* Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100">
                <div>
                  <h3 className="text-[18px] sm:text-base font-semibold text-zinc-900 flex items-center gap-2">
                    <Sparkles size={16} className="text-[#267298]" />
                    <span>Select Media from Portfolio</span>
                  </h3>
                  <p className="text-[13px] sm:text-xs text-zinc-500 mt-0.5">
                    Target: <span className="font-medium text-zinc-700">{targetLabel}</span>
                    {portfolioPickerReplaceIdx !== null ? (
                      <span className="text-[#267298] font-medium ml-2">
                        (Replacing item #{portfolioPickerReplaceIdx + 1})
                      </span>
                    ) : (
                      <span className="ml-2">({selectedPortfolioIds.size} selected)</span>
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsPortfolioPickerOpen(false)}
                  className="text-zinc-400 hover:text-zinc-700 p-1.5 rounded-lg hover:bg-zinc-100 transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Search & Category Filter Bar */}
              <div className="px-6 py-3 bg-zinc-50 border-b border-zinc-100 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                <div className="relative flex-1 max-w-md">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="text"
                    value={portfolioSearchQuery}
                    onChange={(e) => setPortfolioSearchQuery(e.target.value)}
                    placeholder="Search by title, client, or category..."
                    className="w-full pl-9 pr-8 py-2 bg-white border border-zinc-200 rounded-xl text-[13px] sm:text-xs focus:outline-none focus:ring-2 focus:ring-[#267298]/15 focus:border-[#267298]"
                  />
                  {portfolioSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setPortfolioSearchQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 cursor-pointer"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>

                {/* Category Pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                  {categories.map((cat) => {
                    const isCatActive = portfolioCategoryFilter === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setPortfolioCategoryFilter(cat)}
                        className={`h-7 px-3 rounded-lg text-[13px] sm:text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                          isCatActive
                            ? "bg-[#267298] text-white shadow-xs"
                            : "bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Items Grid */}
              <div className="p-6 overflow-y-auto flex-1">
                {filteredPortfolio.length === 0 ? (
                  <div className="py-16 text-center text-zinc-400 text-[13px] sm:text-xs">
                    No portfolio items match your search or filter criteria.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                    {filteredPortfolio.map((item) => {
                      const isSelected = selectedPortfolioIds.has(String(item.id));
                      return (
                        <div
                          key={item.id}
                          onClick={() => togglePortfolioItem(item)}
                          className={`relative border rounded-xl overflow-hidden cursor-pointer transition-all flex flex-col group ${
                            isSelected
                              ? "border-[#267298] ring-2 ring-[#267298]/30 bg-[#267298]/5 shadow-xs"
                              : "border-zinc-200 bg-white hover:border-zinc-300 hover:shadow-xs"
                          }`}
                        >
                          {/* Image Thumbnail */}
                          <div className="relative h-28 bg-zinc-100 overflow-hidden">
                            <ShowcaseItemThumbnail item={item} />

                            {/* Selection Checkmark */}
                            <div
                              className={`absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center transition-all ${
                                isSelected
                                  ? "bg-[#267298] text-white shadow-sm"
                                  : "bg-white/80 backdrop-blur-xs text-transparent border border-zinc-300 group-hover:border-zinc-400"
                              }`}
                            >
                              <Check size={12} strokeWidth={3} className={isSelected ? "opacity-100" : "opacity-0"} />
                            </div>
                          </div>

                          {/* Info */}
                          <div className="p-3 flex-1 flex flex-col justify-between gap-1">
                            <h4
                              className="font-semibold text-zinc-900 text-[13px] sm:text-xs line-clamp-1 group-hover:text-[#267298] transition-colors"
                              dangerouslySetInnerHTML={{ __html: item.title || "Untitled Project" }}
                            />
                            <div className="flex items-center justify-between gap-1 text-[12px] sm:text-[11px] text-zinc-400">
                              <span
                                className="truncate"
                                dangerouslySetInnerHTML={{ __html: item.client || "Client project" }}
                              />
                              <span className="px-1.5 py-0.2 rounded bg-zinc-100 text-zinc-600 text-[11px] sm:text-[10px] shrink-0">
                                {item.category}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="px-6 py-4 bg-zinc-50 border-t border-zinc-100 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {portfolioPickerReplaceIdx === null && (
                    <>
                      <span className="text-[13px] sm:text-xs font-semibold text-zinc-700">
                        {selectedPortfolioIds.size} items selected
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const allIds = new Set(filteredPortfolio.map((p) => String(p.id)));
                          setSelectedPortfolioIds((prev) => new Set([...Array.from(prev), ...Array.from(allIds)]));
                        }}
                        className="text-[12px] sm:text-[11px] text-[#267298] hover:underline font-medium ml-2 cursor-pointer"
                      >
                        Select filtered ({filteredPortfolio.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedPortfolioIds(new Set())}
                        className="text-[12px] sm:text-[11px] text-zinc-500 hover:text-red-600 hover:underline font-medium ml-1 cursor-pointer"
                      >
                        Clear selection
                      </button>
                    </>
                  )}
                  {portfolioPickerReplaceIdx !== null && (
                    <span className="text-[13px] sm:text-xs font-medium text-zinc-600">
                      Select 1 item to replace the current photo
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsPortfolioPickerOpen(false)}
                    className={BTN_SECONDARY}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={applyPortfolioSelection}
                    className={BTN_PRIMARY}
                    disabled={selectedPortfolioIds.size === 0}
                  >
                    <Check size={14} />
                    <span>
                      {portfolioPickerReplaceIdx !== null
                        ? "Replace Item"
                        : `Add Selected (${selectedPortfolioIds.size})`}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ── MODAL: ADD / EDIT FINAL WORK VIDEO ─────────────── */}
      {isFinalWorkModalOpen && editingFinalWorkItem && (
        <div className="fixed inset-0 z-[999999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl border border-zinc-100 max-w-xl w-full overflow-hidden my-6 animate-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100">
              <div>
                <h3 className="text-base font-semibold text-zinc-900 flex items-center gap-2">
                  <Video size={16} className="text-[#267298]" />
                  <span>{finalWorkModalMode === "add" ? "Add Final Work Video" : "Edit Final Work Video"}</span>
                </h3>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Paste a Vimeo link or direct video file, then capture or select a frame poster.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsFinalWorkModalOpen(false)}
                className="text-zinc-400 hover:text-zinc-700 p-1.5 rounded-lg hover:bg-zinc-100 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-5 flex-1 text-sm">
              {/* Video Title */}
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Video Title / Deliverable Name <span className="text-red-500 font-bold">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editingFinalWorkItem.title || ""}
                  onChange={(e) => {
                    if (finalWorkModalErrors.title) setFinalWorkModalErrors((prev) => ({ ...prev, title: undefined }));
                    setEditingFinalWorkItem((prev: any) => ({ ...prev, title: e.target.value }));
                  }}
                  placeholder="e.g. Cinematic Brand Showcase"
                  className={`w-full bg-zinc-50 hover:bg-white focus:bg-white border rounded-xl px-3.5 h-10 text-sm text-zinc-900 transition-all ${
                    finalWorkModalErrors.title
                      ? "border-red-400 ring-2 ring-red-400/20"
                      : "border-zinc-200 focus:border-[#267298] focus:ring-2 focus:ring-[#267298]/15"
                  }`}
                />
                {finalWorkModalErrors.title && (
                  <p className="text-xs text-red-500 font-medium mt-1">{finalWorkModalErrors.title}</p>
                )}
              </div>


              {/* Video URL Input */}
              <VideoUrlInput
                label="Video URL / Vimeo Link"
                helperText="Paste a full Vimeo URL (e.g. https://vimeo.com/1192975907), Vimeo embed link, or MP4 URL"
                value={editingFinalWorkItem.videoUrl || editingFinalWorkItem.vimeoEmbedUrl || editingFinalWorkItem.image || ""}
                error={finalWorkModalErrors.videoUrl}
                onChange={(val) => {
                  if (finalWorkModalErrors.videoUrl) setFinalWorkModalErrors((prev) => ({ ...prev, videoUrl: undefined }));
                  setEditingFinalWorkItem((prev: any) => ({ ...prev, videoUrl: val, vimeoEmbedUrl: val }));
                }}
                onCaptureFrame={(dataUrl, timestamp) => {
                  setEditingFinalWorkItem((prev: any) => ({ ...prev, thumbnail: dataUrl, image: dataUrl }));
                  setCapturedTimestamp(timestamp);
                }}
              />

              {/* Video First Frame / Poster */}
              <VideoPosterField
                value={editingFinalWorkItem.thumbnail || editingFinalWorkItem.image || ""}
                videoUrl={editingFinalWorkItem.videoUrl || editingFinalWorkItem.vimeoEmbedUrl || ""}
                uploadFolder="projects/final-work"
                capturedTimestamp={capturedTimestamp}
                helperText="Captured frame is shown while the video preloads to prevent black screen or video cover flash."
                onChange={(val, timestamp) => {
                  setEditingFinalWorkItem((prev: any) => ({ ...prev, thumbnail: val, image: val }));
                  setCapturedTimestamp(timestamp);
                }}
              />

              <AltTextField
                mediaType="video"
                value={editingFinalWorkItem.alt || ""}
                onChange={(val) => setEditingFinalWorkItem((prev: any) => ({ ...prev, alt: val }))}
              />
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-zinc-50 border-t border-zinc-100 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsFinalWorkModalOpen(false)}
                className={BTN_SECONDARY}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveFinalWorkModal}
                className={BTN_PRIMARY}
              >
                <Check size={14} />
                <span>{finalWorkModalMode === "add" ? "Add Video to Slider" : "Save Changes"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: ADD BEHIND THE SCENES MEDIA ── */}
      {isAddBtsModalOpen && (
        <div className="fixed inset-0 z-[999999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl border border-zinc-100 max-w-2xl w-full overflow-hidden my-6 animate-in zoom-in-95 duration-150 flex flex-col max-h-[92vh]">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
                  {btsModalTarget === "bts" ? "SECTION 06 • BEHIND THE SCENES" : "SECTION 08 • PROJECT GALLERY"}
                </p>
                <h3 className="text-base font-semibold text-zinc-900 flex items-center gap-2 mt-0.5">
                  {btsModalMode === "edit" ? (
                    <Pencil size={16} className="text-[#267298]" />
                  ) : (
                    <Plus size={16} className="text-[#267298]" />
                  )}
                  <span>
                    {btsModalMode === "edit"
                      ? `Edit ${btsModalTarget === "bts" ? "Behind The Scenes" : "Gallery"} Media (Item #${(btsEditingIndex ?? 0) + 1})`
                      : `Add ${btsModalTarget === "bts" ? "Behind The Scenes" : "Gallery"} Media`}
                  </span>
                </h3>
                <p className="text-xs text-zinc-500 mt-0.5">
                  {btsModalMode === "edit"
                    ? "Update media source from portfolio, direct upload, or Vimeo link."
                    : "Select from portfolio, upload photo or video, or enter a Vimeo link."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddBtsModalOpen(false)}
                className="text-zinc-400 hover:text-zinc-700 p-1.5 rounded-lg hover:bg-zinc-100 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Tabs */}
            <div className="px-6 pt-4 pb-2 border-b border-zinc-100 bg-zinc-50/60">
              <div className="grid grid-cols-3 gap-1.5 bg-zinc-100/90 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setBtsModalTab("portfolio")}
                  className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    btsModalTab === "portfolio"
                      ? "bg-white text-[#267298] shadow-xs"
                      : "text-zinc-600 hover:text-zinc-900"
                  }`}
                >
                  <Sparkles size={14} className={btsModalTab === "portfolio" ? "text-[#267298]" : "text-zinc-500"} />
                  <span className="truncate">From Portfolio</span>
                </button>

                <button
                  type="button"
                  onClick={() => setBtsModalTab("upload")}
                  className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    btsModalTab === "upload"
                      ? "bg-white text-[#267298] shadow-xs"
                      : "text-zinc-600 hover:text-zinc-900"
                  }`}
                >
                  <UploadCloud size={14} className={btsModalTab === "upload" ? "text-[#267298]" : "text-zinc-500"} />
                  <span className="truncate">Upload Media</span>
                </button>

                <button
                  type="button"
                  onClick={() => setBtsModalTab("vimeo")}
                  className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    btsModalTab === "vimeo"
                      ? "bg-white text-[#267298] shadow-xs"
                      : "text-zinc-600 hover:text-zinc-900"
                  }`}
                >
                  <Video size={14} className={btsModalTab === "vimeo" ? "text-[#267298]" : "text-zinc-500"} />
                  <span className="truncate">Enter Vimeo Link</span>
                </button>
              </div>
            </div>

            {/* Body Content */}
            <div className="p-6 overflow-y-auto space-y-5 flex-1 text-sm">
              {/* TAB 1: PORTFOLIO */}
              {btsModalTab === "portfolio" && (
                <div className="space-y-4">
                  {/* Search and Filters */}
                  <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between">
                    <div className="relative flex-1">
                      <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                      <input
                        type="text"
                        value={btsPortfolioSearch}
                        onChange={(e) => setBtsPortfolioSearch(e.target.value)}
                        placeholder="Search portfolio by title, client..."
                        className="w-full pl-9 pr-7 py-2 bg-zinc-50 hover:bg-white focus:bg-white border border-zinc-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#267298]/15 focus:border-[#267298]"
                      />
                      {btsPortfolioSearch && (
                        <button
                          type="button"
                          onClick={() => setBtsPortfolioSearch("")}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 cursor-pointer"
                        >
                          <X size={12} />
                        </button>
                      )}
                    </div>

                    {/* Categories */}
                    <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
                      {["All", ...Array.from(new Set(portfolioItems.map((p) => p.category?.trim()).filter(Boolean)))].map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setBtsPortfolioCategory(cat as string)}
                          className={`h-7 px-2.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                            btsPortfolioCategory === cat
                              ? "bg-[#267298] text-white shadow-xs"
                              : "bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[360px] overflow-y-auto p-0.5">
                    {portfolioItems
                      .filter((item) => {
                        const matchCat = btsPortfolioCategory === "All" || item.category === btsPortfolioCategory;
                        const q = btsPortfolioSearch.toLowerCase().trim();
                        const matchQ = !q || item.title?.toLowerCase().includes(q) || item.client?.toLowerCase().includes(q);
                        return matchCat && matchQ;
                      })
                      .map((item) => {
                        const isSelected = btsSelectedPortfolioIds.has(String(item.id));
                        return (
                          <div
                            key={item.id}
                            onClick={() => {
                              setBtsSelectedPortfolioIds((prev) => {
                                const next = new Set(prev);
                                if (next.has(String(item.id))) next.delete(String(item.id));
                                else next.add(String(item.id));
                                return next;
                              });
                            }}
                            className={`relative border rounded-xl overflow-hidden cursor-pointer transition-all flex flex-col group ${
                              isSelected
                                ? "border-[#267298] ring-2 ring-[#267298]/30 bg-[#267298]/5 shadow-xs"
                                : "border-zinc-200 bg-white hover:border-zinc-300 hover:shadow-xs"
                            }`}
                          >
                            <div className="relative h-24 bg-zinc-100 overflow-hidden">
                              <ShowcaseItemThumbnail item={item} />
                              <div
                                className={`absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center transition-all ${
                                  isSelected
                                    ? "bg-[#267298] text-white shadow-sm"
                                    : "bg-white/80 backdrop-blur-xs text-transparent border border-zinc-300 group-hover:border-zinc-400"
                                }`}
                              >
                                <Check size={12} strokeWidth={3} className={isSelected ? "opacity-100" : "opacity-0"} />
                              </div>
                            </div>
                            <div className="p-2.5 flex-1 flex flex-col justify-between gap-1">
                              <h4
                                className="font-semibold text-zinc-900 text-xs line-clamp-1 group-hover:text-[#267298] transition-colors"
                                dangerouslySetInnerHTML={{ __html: item.title || "Untitled" }}
                              />
                              <span className="text-[11px] text-zinc-400 line-clamp-1">
                                {item.client || item.category}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                  </div>

                  {/* Selection info */}
                  <div className="flex items-center justify-between text-xs text-zinc-500 pt-1">
                    <span>{btsSelectedPortfolioIds.size} item(s) selected</span>
                    {btsSelectedPortfolioIds.size > 0 && (
                      <button
                        type="button"
                        onClick={() => setBtsSelectedPortfolioIds(new Set())}
                        className="text-red-600 hover:underline cursor-pointer"
                      >
                        Clear selection
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: UPLOAD MEDIA */}
              {btsModalTab === "upload" && (
                <div className="space-y-4">
                  {/* Title / Caption */}
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                      Title / Caption (Optional)
                    </label>
                    <input
                      type="text"
                      value={btsTitle}
                      onChange={(e) => setBtsTitle(e.target.value)}
                      placeholder="e.g. Setting up camera rig on set"
                      className="w-full bg-zinc-50 hover:bg-white focus:bg-white border border-zinc-200 focus:border-[#267298] focus:ring-2 focus:ring-[#267298]/15 rounded-xl px-3.5 h-10 text-xs text-zinc-900 transition-all outline-none"
                    />
                  </div>

                  {/* Media Upload Area */}
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                      Upload Photo or Video <span className="text-red-500">*</span>
                    </label>

                    {!btsUploadUrl ? (
                      <div
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={async (e) => {
                          e.preventDefault();
                          const file = e.dataTransfer.files?.[0];
                          if (file) handleBtsFileUpload(file);
                        }}
                        onClick={() => btsFileInputRef.current?.click()}
                        className="border-2 border-dashed border-zinc-300 hover:border-[#267298] rounded-xl p-8 text-center bg-zinc-50/80 hover:bg-zinc-100/80 cursor-pointer transition-all duration-200 group flex flex-col items-center justify-center gap-2.5"
                      >
                        <div className="w-12 h-12 rounded-full bg-[#267298]/10 text-[#267298] flex items-center justify-center group-hover:scale-110 transition-transform">
                          {isBtsUploading ? (
                            <Loader2 size={24} className="animate-spin text-[#267298]" />
                          ) : (
                            <UploadCloud size={24} />
                          )}
                        </div>
                        <div>
                          <p className="font-semibold text-zinc-800 text-sm">
                            {isBtsUploading ? (
                              "Uploading and processing media..."
                            ) : (
                              <>
                                <span className="text-[#267298] underline">Click to upload photo or video</span> or drag and drop
                              </>
                            )}
                          </p>
                          <p className="text-xs text-zinc-400 mt-1">
                            Supports High-res Photos (JPG, PNG, WebP) or Videos (MP4, WebM)
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="relative rounded-xl border border-zinc-200 bg-zinc-900 overflow-hidden shadow-xs flex items-center justify-center p-2">
                        <div className="relative w-full h-44 rounded-lg overflow-hidden flex items-center justify-center bg-black">
                          {btsUploadType === "video" ? (
                            <>
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={btsVimeoPoster || btsUploadUrl}
                                alt="Video thumbnail"
                                className="w-full h-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={() => handlePlayVideo(btsUploadUrl, btsTitle || (btsModalTarget === "project" ? "Uploaded Gallery Video" : "Uploaded BTS Video"))}
                                className="absolute inset-0 flex items-center justify-center bg-black/40 hover:bg-black/60 transition-colors cursor-pointer group"
                              >
                                <div className="w-12 h-12 rounded-full bg-white/95 text-[#267298] flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                                  <Play size={20} className="ml-1 fill-[#267298]" />
                                </div>
                              </button>
                              <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/75 text-white text-[10px] font-semibold">
                                VIDEO READY
                              </span>
                            </>
                          ) : (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={btsUploadUrl}
                              alt="Uploaded photo"
                              className="w-full h-full object-contain"
                            />
                          )}
                        </div>

                        <div className="absolute top-4 right-4 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => btsFileInputRef.current?.click()}
                            className="px-2.5 py-1 rounded-lg bg-white/90 hover:bg-white text-zinc-800 text-xs font-semibold shadow-md transition-all cursor-pointer"
                          >
                            Change
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setBtsUploadUrl("");
                              setBtsVimeoPoster("");
                            }}
                            className="p-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white shadow-md transition-all cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    )}

                    <input
                      type="file"
                      ref={btsFileInputRef}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleBtsFileUpload(file);
                      }}
                      accept="image/jpeg,image/png,image/webp,image/jpg,video/mp4,video/webm,video/quicktime"
                      className="hidden"
                    />
                  </div>
                </div>
              )}

              {/* TAB 3: ENTER VIMEO LINK */}
              {btsModalTab === "vimeo" && (
                <div className="space-y-5">
                  {/* Title / Caption */}
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                      Title / Caption (Optional)
                    </label>
                    <input
                      type="text"
                      value={btsTitle}
                      onChange={(e) => setBtsTitle(e.target.value)}
                      placeholder="e.g. Multi-camera Behind The Scenes Reel"
                      className="w-full bg-zinc-50 hover:bg-white focus:bg-white border border-zinc-200 focus:border-[#267298] focus:ring-2 focus:ring-[#267298]/15 rounded-xl px-3.5 h-10 text-xs text-zinc-900 transition-all outline-none"
                    />
                  </div>

                  {/* Video URL Input */}
                  <VideoUrlInput
                    label="Video URL / Vimeo Link"
                    helperText="Paste a full Vimeo URL (e.g. https://vimeo.com/1192975907), Vimeo embed link, or MP4 URL"
                    value={btsVimeoUrl}
                    error={btsModalErrors.vimeoUrl}
                    onChange={(val) => {
                      if (btsModalErrors.vimeoUrl) setBtsModalErrors((prev) => ({ ...prev, vimeoUrl: undefined }));
                      setBtsVimeoUrl(val);
                    }}
                    onCaptureFrame={(dataUrl, timestamp) => {
                      setBtsVimeoPoster(dataUrl);
                      setBtsCapturedTimestamp(timestamp);
                    }}
                  />

                  {/* Video Poster Field with Slider Scrubber */}
                  <VideoPosterField
                    value={btsVimeoPoster}
                    videoUrl={btsVimeoUrl}
                    uploadFolder="projects/bts/posters"
                    capturedTimestamp={btsCapturedTimestamp}
                    autoExtract={true}
                    helperText="Captured frame is shown while video starts. Auto-extracts first frame or click Scrub to slide through the video timeline."
                    onChange={(val, timestamp) => {
                      setBtsVimeoPoster(val);
                      setBtsCapturedTimestamp(timestamp);
                    }}
                  />
                </div>
              )}

              {/* Alt text (SEO) - for portfolio picks it applies when editing a single item */}
              {(btsModalTab !== "portfolio" || btsModalMode === "edit") && (
                <AltTextField
                  className="mt-4"
                  mediaType={btsModalTab === "vimeo" || (btsModalTab === "upload" && btsUploadType === "video") ? "video" : "image"}
                  value={btsAlt}
                  onChange={setBtsAlt}
                />
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-zinc-50 border-t border-zinc-100 flex items-center justify-between gap-3">
              <div className="text-xs text-zinc-500">
                {btsModalMode === "edit"
                  ? `Editing item #${(btsEditingIndex ?? 0) + 1} (${btsModalTab === "portfolio" ? "Portfolio item" : btsModalTab === "upload" ? "Direct upload" : "Vimeo link"})`
                  : btsModalTab === "portfolio"
                  ? `${btsSelectedPortfolioIds.size} portfolio item(s) selected`
                  : btsModalTab === "upload"
                  ? btsUploadUrl
                    ? "Media ready to add"
                    : "Upload a file to continue"
                  : btsVimeoUrl
                  ? "Vimeo link entered"
                  : "Enter a Vimeo URL to continue"}
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsAddBtsModalOpen(false)}
                  className={BTN_SECONDARY}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveAddBtsModal}
                  disabled={
                    btsModalTab === "portfolio"
                      ? btsSelectedPortfolioIds.size === 0
                      : btsModalTab === "upload"
                      ? !btsUploadUrl
                      : !btsVimeoUrl.trim()
                  }
                  className={`${BTN_PRIMARY} disabled:opacity-40 disabled:pointer-events-none`}
                >
                  <Check size={14} />
                  <span>
                    {btsModalMode === "edit"
                      ? "Save Changes"
                      : btsModalTab === "portfolio"
                      ? `Add Selected (${btsSelectedPortfolioIds.size}) to ${btsModalTarget === "bts" ? "BTS" : "Gallery"}`
                      : `Add to ${btsModalTarget === "bts" ? "Behind The Scenes" : "Gallery"}`}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: POP-UP VIDEO PLAYER ── */}
      {previewVideoModal && (
        <div
          className="fixed inset-0 z-[9999999] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200"
          onClick={() => setPreviewVideoModal(null)}
        >
          <div
            className="bg-neutral-950 rounded-2xl border border-white/10 shadow-2xl overflow-hidden max-w-4xl w-full flex flex-col animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-neutral-900/80">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-[#267298]/20 text-[#267298] flex items-center justify-center shrink-0">
                  <Play size={13} className="ml-0.5 fill-[#267298]" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-white truncate">
                    {previewVideoModal.title || "Video Preview"}
                  </h3>
                  <span className="font-mono text-[11px] text-zinc-400 truncate block">
                    {previewVideoModal.url}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewVideoModal(null)}
                className="text-zinc-400 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer shrink-0 ml-3"
                title="Close Preview (Esc)"
              >
                <X size={18} />
              </button>
            </div>

            {/* Video Viewport */}
            <div className="relative aspect-video w-full bg-black flex items-center justify-center overflow-hidden">
              <UniversalVideoPlayer
                src={previewVideoModal.url}
                autoPlay={true}
                controls={true}
                playsInline={true}
                className="w-full h-full"
              />
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: CLIENT SELECTOR MODAL ────────────────── */}
      {isClientPickerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[999999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-150"
          onClick={() => setIsClientPickerOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden border border-zinc-100 my-auto animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-zinc-100 flex items-center justify-between gap-4 bg-zinc-50/50 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#267298]/10 text-[#267298] flex items-center justify-center shrink-0">
                  <Building2 size={20} />
                </div>
                <div>
                  <h3 className="font-semibold text-zinc-900 text-base">
                    {clientPickerTargetIndex !== null
                      ? `Change Client Logo (Slot #${clientPickerTargetIndex + 1})`
                      : "Select Client from Library"}
                  </h3>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Select a client from your added clients library ({clientsList.length} total) to place their logo and name.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={refreshClientsList}
                  disabled={isLoadingClients}
                  title="Reload clients from admin"
                  className="h-8 px-2.5 rounded-lg border border-zinc-200 text-zinc-600 hover:text-[#267298] hover:border-[#267298]/40 hover:bg-zinc-50 transition-all flex items-center gap-1.5 text-xs font-medium cursor-pointer"
                >
                  <RefreshCw size={12} className={isLoadingClients ? "animate-spin text-[#267298]" : ""} />
                  <span className="hidden sm:inline">Refresh</span>
                </button>
                <Link
                  href="/admin/clients"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden sm:inline-flex items-center gap-1.5 text-xs text-[#267298] hover:underline font-medium px-2 py-1"
                  title="Open Clients manager in new tab"
                >
                  <ExternalLink size={12} />
                  <span>Clients Manager</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setIsClientPickerOpen(false)}
                  className="w-8 h-8 rounded-lg text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 flex items-center justify-center transition-colors cursor-pointer"
                  title="Close (Esc)"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Filter and Search Bar */}
            <div className="px-6 py-3 border-b border-zinc-100 bg-white space-y-3 shrink-0">
              <div className="relative w-full">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={clientPickerSearch}
                  onChange={(e) => setClientPickerSearch(e.target.value)}
                  placeholder="Search by client name, industry, or keyword..."
                  className="w-full h-10 pl-9.5 pr-8 bg-zinc-50 hover:bg-white focus:bg-white border border-zinc-200 rounded-xl text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-[#267298]/15 focus:border-[#267298] transition-all"
                />
                {clientPickerSearch && (
                  <button
                    type="button"
                    onClick={() => setClientPickerSearch("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full hover:bg-zinc-200 text-zinc-400 hover:text-zinc-600 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>

              {/* Category Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none text-xs">
                {clientCategoryPills.map((cat) => {
                  const isActive = clientPickerTypeFilter === cat.key;
                  return (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => setClientPickerTypeFilter(cat.key)}
                      className={`h-7 px-3 rounded-lg font-medium whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                        isActive
                          ? "bg-[#267298] text-white shadow-2xs font-semibold"
                          : "bg-zinc-100 hover:bg-zinc-200/70 text-zinc-600"
                      }`}
                    >
                      <span>{cat.label}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                          isActive ? "bg-white/20 text-white" : "bg-white text-zinc-500"
                        }`}
                      >
                        {cat.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Clients Grid Body */}
            <div className="flex-1 overflow-y-auto p-6 min-h-[300px]">
              {filteredAdminClients.length === 0 ? (
                <div className="h-64 flex flex-col items-center justify-center text-center p-6 border border-dashed border-zinc-200 rounded-2xl bg-zinc-50/50">
                  <Building2 size={36} className="text-zinc-300 mb-2" />
                  <p className="text-sm font-semibold text-zinc-700">No clients found</p>
                  <p className="text-xs text-zinc-400 mt-1 max-w-sm">
                    {clientPickerSearch
                      ? `No clients matched "${clientPickerSearch}". Try a different search keyword or category.`
                      : "No clients are currently available in this category."}
                  </p>
                  {clientPickerSearch && (
                    <button
                      type="button"
                      onClick={() => setClientPickerSearch("")}
                      className="mt-3 text-xs text-[#267298] hover:underline font-medium cursor-pointer"
                    >
                      Clear search filter
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {filteredAdminClients.map((client, idx) => {
                    const cleanName = stripHtmlAndEntities(client.name);
                    const isSelected =
                      (client.id && client.id === clientPickerSelectedId) ||
                      client.src === clientPickerSelectedId;

                    return (
                      <div
                        key={client.id || `${client.src}-${idx}`}
                        onClick={() => setClientPickerSelectedId(client.id || client.src)}
                        onDoubleClick={() => handleApplyClientSelection(client)}
                        className={`group relative p-3 rounded-xl border flex flex-col items-center justify-between transition-all cursor-pointer select-none text-center ${
                          isSelected
                            ? "bg-[#267298]/5 border-[#267298] ring-2 ring-[#267298]/20 shadow-xs"
                            : "bg-white border-zinc-200 hover:border-[#267298]/50 hover:bg-zinc-50/60 hover:shadow-2xs"
                        }`}
                      >
                        {/* Selection Checkmark */}
                        <div
                          className={`absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center transition-all ${
                            isSelected
                              ? "bg-[#267298] text-white shadow-xs"
                              : "bg-zinc-100 text-transparent group-hover:border group-hover:border-zinc-300"
                          }`}
                        >
                          <Check size={11} strokeWidth={3} className={isSelected ? "opacity-100" : "opacity-0"} />
                        </div>

                        {/* Logo Thumbnail Container */}
                        <div className="w-full h-14 bg-zinc-50/70 border border-zinc-100 rounded-lg p-1.5 flex items-center justify-center mb-2.5 transition-transform group-hover:scale-[1.03]">
                          <img
                            src={client.src}
                            alt={cleanName}
                            className="max-h-12 max-w-[120px] object-contain drop-shadow-2xs pointer-events-none"
                            loading="lazy"
                          />
                        </div>

                        {/* Client Name */}
                        <div className="w-full">
                          <h4
                            className={`text-xs font-semibold line-clamp-2 leading-snug transition-colors ${
                              isSelected ? "text-[#267298]" : "text-zinc-800 group-hover:text-[#267298]"
                            }`}
                            title={cleanName}
                          >
                            {cleanName}
                          </h4>
                          {client.type && (
                            <span className="inline-block text-[10px] text-zinc-400 bg-zinc-100 px-2 py-0.5 rounded-full mt-1.5 truncate max-w-full font-medium">
                              {client.type}
                            </span>
                          )}
                        </div>

                        {/* Quick action button on card */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleApplyClientSelection(client);
                          }}
                          className={`mt-2.5 w-full h-7 px-2 rounded-lg text-[11px] font-medium transition-all flex items-center justify-center gap-1 cursor-pointer ${
                            isSelected
                              ? "bg-[#267298] text-white shadow-2xs"
                              : "bg-zinc-100 hover:bg-[#267298] hover:text-white text-zinc-600 opacity-0 group-hover:opacity-100"
                          }`}
                        >
                          <Check size={11} />
                          <span>Select Client</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-zinc-50 border-t border-zinc-100 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
              <div className="text-xs text-zinc-500">
                {clientPickerSelectedId ? (
                  <span className="text-[#267298] font-medium">
                    1 client selected &bull; Click &ldquo;{clientPickerTargetIndex !== null ? "Replace Client Logo" : "Place Client Logo"}&rdquo; or double-click to confirm
                  </span>
                ) : (
                  <span>Click a client to select, or double-click to place immediately</span>
                )}
              </div>
              <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
                <button
                  type="button"
                  onClick={() => setIsClientPickerOpen(false)}
                  className={BTN_SECONDARY}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyClientSelection()}
                  disabled={!clientPickerSelectedId}
                  className={`${BTN_PRIMARY} disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  <Check size={14} />
                  <span>
                    {clientPickerTargetIndex !== null
                      ? "Replace Client Logo"
                      : "Place Client Logo"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
