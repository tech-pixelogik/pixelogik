"use client";

import { useRouter } from "next/navigation";
import React, { useState, useRef, useTransition, useEffect } from "react";
import { useUnsavedGuard } from "@/components/admin/UnsavedChangesGuard";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  Save,
  Check,
  Loader2,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  List,
  ListOrdered,
  Indent,
  Outdent,
  Link as LinkIcon,
  Unlink,
  Undo,
  Redo,
  Palette,
  Highlighter,
  Plus,
  Pencil,
  Trash2,
  X,
  Sparkles,
  GripVertical,
  Quote,
  Code,
  Eraser,
  Video,
  Layers,
  ExternalLink,
  Pilcrow,
  ChevronDown,
  Tag as TagIcon,
  HelpCircle,
  MessageSquare,
  Globe,
  ImageIcon,
  Search,
  CheckCircle2,
  Camera,
  Film,
  AlertCircle,
  UploadCloud,
  Upload,
  Megaphone,
} from "lucide-react";
import {
  ServiceDetailPageContent,
  SubOfferingItem,
  FeaturedProjectItem,
  FaqItem,
} from "@/data/service-page-defaults";
import { PortfolioShowcaseItem, DEFAULT_SHOWCASE_ITEMS } from "@/data/portfolio-defaults";
import { saveServiceDetailContent } from "./actions";
import VideoUrlInput from "@/components/admin/VideoUrlInput";
import { isVideoSource, isImageSource, resolveVideoSource } from "@/lib/media/video";
import { useDragReorder, arrayMove } from "@/hooks/useDragReorder";
import { uploadFileToFirebase } from "@/lib/upload/lazyUpload";
import SeoSection from "@/components/admin/SeoSection";
import { seoToFormValues } from "@/lib/seo/seo";
import VideoPosterField from "@/components/admin/VideoPosterField";
import AltTextField from "@/components/admin/AltTextField";
import { stripHtmlAndEntities, cleanRichHtml as sanitizeRichHtml } from "@/lib/text/richText";

/* ─────────────────────────────────────────────────────────────
    DESIGN TOKENS (MATCHING PIXELOGIK ADMIN BLUEPRINT)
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

  // Normalize media candidates
  let rawImg = (item.image || "").trim();
  let rawVid = (item.videoUrl || "").trim();

  // If rawImg is actually a video source and rawVid is empty, treat as video
  if (rawImg && isVideoSource(rawImg) && !rawVid) {
    rawVid = rawImg;
    rawImg = "";
  }

  // If rawVid is actually an image source and rawImg is empty, treat as image
  if (rawVid && isImageSource(rawVid) && !rawImg) {
    rawImg = rawVid;
    rawVid = "";
  }

  // Fallback to DEFAULT_SHOWCASE_ITEMS by id or title
  if (!rawImg && !rawVid) {
    const defaultItem = DEFAULT_SHOWCASE_ITEMS.find(
      (d) => String(d.id) === String(item.id) || d.title === (item.title || item.alt)
    );
    if (defaultItem) {
      if (defaultItem.image) rawImg = defaultItem.image.trim();
      if (defaultItem.videoUrl) rawVid = defaultItem.videoUrl.trim();
    }
  }

  // Normalize image path for Next.js / web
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

  // 1. Primary: Image is available and has not failed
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

  // 2. Video fallback (YouTube / Vimeo / MP4 stream)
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
          preload="metadata"
          muted
          playsInline
          className="w-full h-full object-cover pointer-events-none transition-transform duration-300 group-hover:scale-105"
        />
        {showBadge && (
          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#267298] text-white text-[11px] sm:text-[10px] font-medium z-10 pointer-events-none">
            <Video size={10} /> Video
          </span>
        )}
      </div>
    );
  }

  // 3. Fallback placeholder with Category Icon
  return (
    <div className={`w-full h-full bg-zinc-100 flex items-center justify-center text-zinc-400 ${className}`}>
      {item.category === "Photography" ? (
        <Camera size={20} className="text-[#267298]" />
      ) : item.category === "Videos" || item.category === "High-end productions" || item.category === "Productions" ? (
        <Video size={20} className="text-[#267298]" />
      ) : (
        <Sparkles size={20} className="text-[#267298]" />
      )}
    </div>
  );
}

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
        {description && <p className="text-[15px] sm:text-sm text-zinc-500 mt-1 max-w-2xl">{description}</p>}
      </div>
      {action && <div className="shrink-0 mt-1">{action}</div>}
    </div>
  );
}

export function FieldGrid({ children, cols = 2 }: { children: React.ReactNode; cols?: 1 | 2 | 3 | 4 }) {
  const colClass = {
    1: "grid-cols-1",
    2: "grid-cols-1 md:grid-cols-2",
    3: "grid-cols-1 md:grid-cols-3",
    4: "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4",
  }[cols];
  return <div className={`grid ${colClass} gap-6`}>{children}</div>;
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
        : "border-[#267298] ring-2 ring-[#267298]/15 bg-white shadow-sm"
      : "border-zinc-200 hover:border-zinc-300"
  }`;

  return (
    <div className="flex flex-col gap-1.5 group">
      <div className="flex items-center justify-between gap-2 min-h-[22px]">
        <label className={`text-[15px] sm:text-sm font-medium transition-colors ${isActive ? (isUrlOrSlug ? "text-amber-600" : "text-[#267298]") : "text-zinc-700"}`}>
          {label}
        </label>
        {isActive && isUrlOrSlug && (
          <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 text-[11px] sm:text-[10px] font-semibold animate-in fade-in duration-150">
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
          className={`${baseInput} h-10 font-mono text-[13px] sm:text-xs`}
        />
      ) : (
        <div
          ref={contentRef}
          contentEditable
          suppressContentEditableWarning
          onInput={handleInput}
          onBlur={handleInput}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          onFocus={() => {
            try { document.execCommand("defaultParagraphSeparator", false, "div"); } catch (err) {}
            if (onFocus) onFocus();
          }}
          onKeyUp={() => { if (onFocus) onFocus(); }}
          onMouseUp={() => { if (onFocus) onFocus(); }}
          data-placeholder={placeholder || `Enter ${label.toLowerCase()}…`}
          style={{ minHeight: rows === 1 ? "42px" : `${rows * 36}px` }}
          className={`${baseInput} py-2.5 prose prose-sm max-w-none empty:before:content-[attr(data-placeholder)] empty:before:text-zinc-400 text-zinc-900`}
        />
      )}
      {helperText && <p className="text-[13px] sm:text-xs text-zinc-400 leading-normal">{helperText}</p>}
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

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    let text = e.clipboardData.getData("text/plain") || "";
    if (rows === 1) {
      text = text.replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();
    }
    document.execCommand("insertText", false, text);
    handleInput();
  };

  const handleInput = () => {
    if (contentRef.current) {
      onChange(contentRef.current.innerHTML);
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label className={`font-semibold transition-colors ${error ? "text-red-600" : isActive ? "text-[#267298]" : "text-zinc-700"}`}>
          {label} {required && <span className="text-red-500 font-bold">*</span>}
        </label>
        {isActive && (
          <span className="text-[11px] sm:text-[10px] text-[#267298] font-medium bg-[#267298]/10 px-2 py-0.5 rounded-md">
            Active for formatting
          </span>
        )}
      </div>
      <div
        ref={contentRef}
        contentEditable
        suppressContentEditableWarning
        onFocus={onFocus}
        onInput={handleInput}
        onBlur={handleInput}
        onPaste={handlePaste}
        onKeyDown={(e) => { if (rows === 1 && e.key === "Enter") e.preventDefault(); }}
        onKeyUp={() => { if (onFocus) onFocus(); }}
        onMouseUp={() => { if (onFocus) onFocus(); }}
        data-placeholder={placeholder || `Enter ${label.toLowerCase()}…`}
        className={`w-full bg-zinc-50 hover:bg-white focus:bg-white border rounded-xl px-3.5 py-2.5 text-[13px] sm:text-xs text-zinc-900 leading-relaxed focus:outline-none transition-all prose prose-sm max-w-none empty:before:content-[attr(data-placeholder)] empty:before:text-zinc-400 ${
          error
            ? "border-red-400 ring-2 ring-red-400/20 bg-white"
            : isActive
            ? "border-[#267298] ring-2 ring-[#267298]/15 bg-white"
            : "border-zinc-200 focus:border-[#267298] focus:ring-2 focus:ring-[#267298]/15"
        } ${rows > 1 ? "min-h-[96px]" : "min-h-[42px]"} ${className}`}
      />
      {error && <p className="text-xs text-red-500 font-medium">{error}</p>}
      {helperText && <p className="text-xs text-zinc-400 leading-normal">{helperText}</p>}
    </div>
  );
}

function getCombinedTitle(primary?: string, secondary?: string) {
  const p = (primary || "").trim();
  const s = (secondary || "").trim();
  if (!s) return p;
  if (!p) return s;
  if (p.toLowerCase().includes(s.toLowerCase())) return p;
  return `${p} ${s}`;
}

const FIELD_META: Record<string, { section: string; label: string; isUrlOrSlug?: boolean }> = {
  // Catalog / Overview
  catalogTitlePrimary: { section: "Common Settings", label: "Primary Title" },
  catalogVideo: { section: "Common Settings", label: "Showcase Video URL", isUrlOrSlug: true },
  catalogCtaLink: { section: "Common Settings", label: "CTA Destination Link", isUrlOrSlug: true },
  catalogSlug: { section: "Common Settings", label: "URL Slug", isUrlOrSlug: true },

  catalogShortTitle: { section: "Homepage Display", label: "Short Title" },
  catalogCta: { section: "Homepage Display", label: "CTA Button Label" },

  catalogDescription: { section: "Listing Cards", label: "Catalog Card Description" },
  catalogTag: { section: "Listing Cards", label: "Category Tag Badge" },
  catalogHighlightPhrase: { section: "Listing Cards", label: "Highlight Phrase" },
  catalogImage: { section: "Listing Cards", label: "Cover Image URL", isUrlOrSlug: true },

  // Hero
  heroTitle: { section: "Hero Banner", label: "Hero Title Headline" },
  heroVideoUrl: { section: "Hero Banner", label: "Background Video URL", isUrlOrSlug: true },
  heroPoster: { section: "Hero Banner", label: "Hero First Frame / Video Poster", isUrlOrSlug: true },
  heroScrollIndicator: { section: "Hero Banner", label: "Scroll Indicator Text" },

  // Intro
  introHeading: { section: "Introduction", label: "Intro Headline Title" },
  introProjectLinkText: { section: "Introduction", label: "CTA Button Text" },
  introProjectLinkHref: { section: "Introduction", label: "CTA Destination Link", isUrlOrSlug: true },
  introDescription: { section: "Introduction", label: "Overview Narrative" },

  // What We Do
  whatWeDoSectionTitle: { section: "What We Do", label: "Section Title" },
  whatWeDoHeadingDescription: { section: "What We Do", label: "Section Description" },
  whatWeDoHeadingTitle: { section: "What We Do", label: "Cards Section Header" },

  // Featured
  featuredHeadingTitle: { section: "Featured Projects", label: "Featured Section Title" },
  featuredHeadingDescription: { section: "Featured Projects", label: "Featured Section Description" },
  featuredCtaText: { section: "Featured Projects", label: "Bottom CTA Button Text" },
  featuredCtaLink: { section: "Featured Projects", label: "Bottom CTA Destination Link", isUrlOrSlug: true },

  // Explore Other Services
  remainingTitle: { section: "Explore Other Services", label: "Section Title" },
  remainingSubtitle: { section: "Explore Other Services", label: "Section Description" },

  // FAQ
  faqEyebrow: { section: "FAQ Section", label: "Eyebrow Label" },
  faqTitle: { section: "FAQ Section", label: "Headline Title" },

  // Story / Inquiry
  storyTitle: { section: "Project Inquiry", label: "Inquiry Headline Title" },
  storySubtitle: { section: "Project Inquiry", label: "Subtitle Description" },
  storyBtnText: { section: "Project Inquiry", label: "Button Label" },
  storyBtnLink: { section: "Project Inquiry", label: "Button Destination Link", isUrlOrSlug: true },
  storyVideoUrl: { section: "Project Inquiry", label: "Background Video URL", isUrlOrSlug: true },
};

interface ServiceDetailRichEditorProps {
  initialContent: ServiceDetailPageContent;
  slug: string;
  portfolioItems?: PortfolioShowcaseItem[];
}

export default function ServiceDetailRichEditor({
  initialContent,
  slug,
  portfolioItems = [],
}: ServiceDetailRichEditorProps) {
  const allPortfolioList: PortfolioShowcaseItem[] =
    portfolioItems && portfolioItems.length > 0 ? portfolioItems : DEFAULT_SHOWCASE_ITEMS;

  const [formValues, setFormValues] = useState<Record<string, string>>({
    // Catalog overview card
    catalogTitlePrimary: getCombinedTitle(initialContent.catalog?.titlePrimary, initialContent.catalog?.titleSecondary),
    catalogTitleSecondary: "",
    catalogShortTitle: initialContent.catalog?.shortTitle || "",
    catalogTag: initialContent.catalog?.tag || "",
    catalogDescription: initialContent.catalog?.description || "",
    catalogHighlightPhrase: initialContent.catalog?.highlightPhrase || "",
    catalogImage: initialContent.catalog?.image || "",
    catalogImageAlt: initialContent.catalog?.imageAlt || "",
    catalogVideo: initialContent.catalog?.video || "",
    catalogCta: initialContent.catalog?.cta || "Explore Service",
    catalogCtaLink: initialContent.catalog?.ctaLink || `/services/${slug}`,

    // Hero Section
    heroTitle: initialContent.hero?.title || "",
    heroVideoUrl: (initialContent.hero?.videoUrl && initialContent.hero?.videoUrl !== "/videos/hero-bg.mp4")
      ? initialContent.hero?.videoUrl
      : (initialContent.catalog?.video || ""),
    heroPoster: initialContent.hero?.poster || "",
    heroPosterAlt: initialContent.hero?.posterAlt || "",
    heroScrollIndicator: initialContent.hero?.scrollIndicator || "Scroll to Explore",

    // Intro Section
    introHeading: initialContent.intro?.heading || "",
    introProjectLinkText: initialContent.intro?.projectLinkText || "Discuss Your Project",
    introProjectLinkHref: initialContent.intro?.projectLinkHref || "/contact",
    introDescription: initialContent.intro?.description || [
      initialContent.intro?.paragraph1,
      initialContent.intro?.paragraph2,
      initialContent.intro?.paragraph3
    ].filter((p): p is string => Boolean(p)).map(p => p.startsWith('<p') ? p : `<p>${p}</p>`).join('') || "",

    // What We Do Section
    // Pre-filled with what the public page shows, so every field is editable and matches the page
    whatWeDoSectionTitle:
      initialContent.whatWeDo?.sectionTitle ||
      (initialContent.whatWeDo?.headingTitle || "")
        .replace(/<[^>]*>/g, " ")
        .replace(/\s+/g, " ")
        .replace(/\s*what we do$/i, "")
        .trim() ||
      initialContent.catalog?.titlePrimary ||
      "",
    whatWeDoHeadingTitle: (() => {
      const t = initialContent.whatWeDo?.headingTitle || "";
      const plain = t.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
      if (!plain || /\bwhat we do$/i.test(plain)) return "What We Do";
      return t;
    })(),
    whatWeDoHeadingDescription:
      initialContent.whatWeDo?.headingDescription ||
      initialContent.intro?.description ||
      initialContent.intro?.paragraph1 ||
      "",

    // Featured Projects
    featuredHeadingTitle: initialContent.featured?.headingTitle || "",
    featuredHeadingDescription: initialContent.featured?.headingDescription || "",
    featuredCtaText: initialContent.featured?.ctaText || "Discuss Your Project",
    featuredCtaLink: initialContent.featured?.ctaLink || "/contact",

    // Explore Other Services
    remainingTitle: initialContent.remaining?.title || "Explore Other Services",
    remainingSubtitle: initialContent.remaining?.subtitle || "Explore more of Pixelogik's media production services, creative capabilities and visual solutions. Discover how our different services can support your next project.",

    // FAQ
    faqEyebrow: initialContent.faq?.eyebrow || "FAQ'S",
    faqTitle: initialContent.faq?.title || "Frequently Asked Questions",

    // Story / Inquiry
    storyTitle: initialContent.story?.title || "Have a Story to Tell?\nLet's Work Together",
    storySubtitle: initialContent.story?.subtitle || "Let's connect and discuss how Pixelogik can help elevate your brand's presence across the UAE and the region.",
    storyBtnText: initialContent.story?.btnText || "Contact Us",
    storyBtnLink: initialContent.story?.btnLink || "/contact",
    storyVideoUrl: (initialContent.story?.videoUrl && initialContent.story?.videoUrl !== "/videos/hero-bg.mp4")
      ? initialContent.story?.videoUrl
      : (initialContent.catalog?.video || ""),

    // SEO
    ...seoToFormValues(initialContent.seo),
  });

  // Dynamic Lists
  const [catalogTags, setCatalogTags] = useState<string[]>(initialContent.catalog?.tags || []);
  const [catalogTagInput, setCatalogTagInput] = useState<string>("");
  const [whatWeDoItems, setWhatWeDoItems] = useState<SubOfferingItem[]>(initialContent.whatWeDo?.items || []);
  const [featuredProjects, setFeaturedProjects] = useState<FeaturedProjectItem[]>(initialContent.featured?.projects || []);
  const [faqItems, setFaqItems] = useState<FaqItem[]>(initialContent.faq?.items || []);

  const [activeFieldKey, setActiveFieldKey] = useState<string>("catalogTitlePrimary");
  const [showColorPicker, setShowColorPicker] = useState<boolean>(false);
  const [showHighlightPicker, setShowHighlightPicker] = useState<boolean>(false);
  const [mainShowLinkDialog, setMainShowLinkDialog] = useState<boolean>(false);
  const [mainLinkInputUrl, setMainLinkInputUrl] = useState<string>("");
  const [savedSuccess, setSavedSuccess] = useState<"draft" | "publish" | null>(null);
  const [pendingMode, setPendingMode] = useState<"draft" | "publish">("publish");
  const [hasDraft, setHasDraft] = useState<boolean>(!!initialContent.hasDraft);
  const [draftSavedAt, setDraftSavedAt] = useState<string | undefined>(initialContent.draftSavedAt);
  const [isPending, startTransition] = useTransition();
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);
  const adminRouter = useRouter();
  const [slugInput, setSlugInput] = useState<string>(((initialContent as any)?.pendingSlug as string) || slug);
  const [mounted, setMounted] = useState<boolean>(false);

  const [capturedTimestamp, setCapturedTimestamp] = useState<number | null>(null);
  const [heroCapturedTimestamp, setHeroCapturedTimestamp] = useState<number | null>(null);

  // Sub-Offering Modal Image Upload State & Compressor
  const [subModalUploadStatus, setSubModalUploadStatus] = useState<"idle" | "compressing" | "uploading" | "completed" | "error">("idle");
  const [subModalUploadProgress, setSubModalUploadProgress] = useState<number>(0);
  const [subModalUploadStats, setSubModalUploadStats] = useState<{ originalSize: number; compressedSize: number } | null>(null);
  const [subModalUploadError, setSubModalUploadError] = useState<string | null>(null);
  const subModalFileInputRef = useRef<HTMLInputElement>(null);

  // Active formats tracking
  const [activeFormats, setActiveFormats] = useState<{
    bold: boolean;
    italic: boolean;
    underline: boolean;
    strikeThrough: boolean;
    code: boolean;
    quote: boolean;
    h1: boolean;
    h2: boolean;
    h3: boolean;
    h4: boolean;
    h5: boolean;
    h6: boolean;
    p: boolean;
    alignLeft: boolean;
    alignCenter: boolean;
    alignRight: boolean;
    alignJustify: boolean;
    unorderedList: boolean;
    orderedList: boolean;
    link: boolean;
  }>({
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

  // Modals
  const [isSubModalOpen, setIsSubModalOpen] = useState(false);
  const [subModalMode, setSubModalMode] = useState<"add" | "edit">("add");
  const [editingSubIndex, setEditingSubIndex] = useState(-1);
  const [subModalErrors, setSubModalErrors] = useState<{ title?: string }>({});
  const [subModalData, setSubModalData] = useState<SubOfferingItem>({
    id: `sub-${Date.now()}`,
    title: "",
    description: "",
    image: "",
    includes: [],
  });
  const [subTagInput, setSubTagInput] = useState("");

  // Portfolio Showcase Selection Picker Modal state
  const [isPortfolioPickerOpen, setIsPortfolioPickerOpen] = useState(false);
  const [portfolioSearchQuery, setPortfolioSearchQuery] = useState("");
  const [portfolioCategoryFilter, setPortfolioCategoryFilter] = useState("All");
  const [selectedPortfolioIds, setSelectedPortfolioIds] = useState<Set<string>>(
    new Set(initialContent.featured?.projects?.map((p) => String(p.id)) || [])
  );

  const [isFaqModalOpen, setIsFaqModalOpen] = useState(false);
  const [faqModalMode, setFaqModalMode] = useState<"add" | "edit">("add");
  const [editingFaqIndex, setEditingFaqIndex] = useState(-1);
  const [faqModalErrors, setFaqModalErrors] = useState<{ question?: string; answer?: string }>({});
  const [faqModalData, setFaqModalData] = useState<FaqItem>({
    id: `faq-${Date.now()}`,
    question: "",
    answer: "",
  });

  // Modal Rich Text Editor state
  const [modalActiveField, setModalActiveField] = useState<string>("title");
  const [modalShowColorPicker, setModalShowColorPicker] = useState<boolean>(false);
  const [modalShowHighlightPicker, setModalShowHighlightPicker] = useState<boolean>(false);
  const [modalShowLinkDialog, setModalShowLinkDialog] = useState<boolean>(false);
  const [modalLinkInputUrl, setModalLinkInputUrl] = useState<string>("https://");
  const modalSavedSelectionRef = useRef<Range | null>(null);
  const modalActiveEditableRef = useRef<HTMLElement | null>(null);

  const formRef = useRef<HTMLFormElement>(null);
  const savedSelectionRef = useRef<Range | null>(null);
  const activeEditableRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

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
    return () => {
      document.removeEventListener("selectionchange", handleSelectionChange);
    };
  }, []);

  useEffect(() => {
    if (!showColorPicker && !showHighlightPicker && !modalShowColorPicker && !modalShowHighlightPicker) return;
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
        setModalShowColorPicker(false);
        setModalShowHighlightPicker(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showColorPicker, showHighlightPicker, modalShowColorPicker, modalShowHighlightPicker]);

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

  const applyHeading = (tag: string) => {
    executeCommand("formatBlock", tag);
  };

  const applyParagraph = () => {
    executeCommand("formatBlock", "<p>");
  };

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
      const activeEl = document.activeElement;
      if (activeEl && activeEl.getAttribute("contenteditable") === "true") {
        activeEl.dispatchEvent(new Event("input", { bubbles: true }));
      }
    } else {
      executeCommand("insertHTML", `<code class="bg-zinc-100 text-pink-600 px-1.5 py-0.5 rounded font-mono text-[13px] sm:text-xs border border-zinc-200">code</code>`);
    }
  };

  const applyQuote = () => {
    executeCommand("formatBlock", "<blockquote>");
  };

  const applyColor = (color: string) => {
    executeCommand("foreColor", color);
    setShowColorPicker(false);
  };

  const applyHighlight = (color: string) => {
    executeCommand("hiliteColor", color);
    setShowHighlightPicker(false);
  };

  const openMainLinkDialog = () => {
    saveCurrentSelection();
    setMainShowLinkDialog(true);
    setShowColorPicker(false);
    setShowHighlightPicker(false);
  };

  const applyMainCustomLink = (url: string) => {
    restoreSelection();
    if (url && url.trim()) {
      executeCommand("createLink", url.trim());
    }
    setMainShowLinkDialog(false);
  };

  // Modal Selection & Formatting Helpers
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
  };

  const executeModalIndent = () => {
    restoreModalSelection();
    const sel = window.getSelection();
    const anchorNode = sel?.anchorNode;
    const isListItem =
      anchorNode &&
      (anchorNode.nodeType === Node.ELEMENT_NODE
        ? (anchorNode as Element).closest("li")
        : anchorNode.parentElement?.closest("li"));

    if (isListItem) {
      executeModalCommand("indent");
    } else {
      executeModalCommand("insertHTML", "&emsp;");
    }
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
      codeEl.className = "bg-zinc-100 text-pink-600 px-1.5 py-0.5 rounded font-mono text-[13px] sm:text-xs border border-zinc-200";
      codeEl.textContent = selectedText;
      range.deleteContents();
      range.insertNode(codeEl);
      const activeEl = modalActiveEditableRef.current || (document.activeElement as HTMLElement);
      if (activeEl && (activeEl.getAttribute("contenteditable") === "true" || activeEl.closest?.('[contenteditable="true"]'))) {
        const target = activeEl.getAttribute("contenteditable") === "true" ? activeEl : activeEl.closest('[contenteditable="true"]')!;
        target.dispatchEvent(new Event("input", { bubbles: true }));
      }
    } else {
      executeModalCommand("insertHTML", `<code class="bg-zinc-100 text-pink-600 px-1.5 py-0.5 rounded font-mono text-[13px] sm:text-xs border border-zinc-200">code</code>`);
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
            <span className="text-[12px] sm:text-[11px] text-zinc-400">
              Active field: <span className="font-semibold text-zinc-700 capitalize">{currentLabel}</span>
            </span>
          </div>
          <span className="text-[12px] sm:text-[11px] text-zinc-400 hidden sm:block">Select text in title or description to format</span>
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
                className="font-bold text-[11px] sm:text-[10px] w-6"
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
              className="gap-0.5 font-semibold text-[11px] sm:text-[10px]"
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
              <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); saveModalSelection(); setModalShowColorPicker(!modalShowColorPicker); setModalShowHighlightPicker(false); }} title="Text Color" className="gap-1 text-[11px] sm:text-[10px] font-medium px-2">
                <Palette size={12} className="text-[#267298]" /><span>Color</span><ChevronDown size={9} />
              </ToolbarBtn>
              {modalShowColorPicker && (
                <div className="absolute left-0 top-full mt-1.5 p-3 bg-white rounded-xl shadow-xl border border-zinc-100 z-50 w-52 animate-in fade-in zoom-in-95 color-picker-dropdown">
                  <p className="text-[11px] sm:text-[10px] font-semibold text-zinc-400 uppercase tracking-widest mb-2">Colors</p>
                  <div className="grid grid-cols-3 gap-1.5 mb-3">
                    {PRESET_COLORS.map((c) => (
                      <button key={c.value} type="button" onMouseDown={(e) => { e.preventDefault(); applyModalColor(c.value); }} className="flex items-center gap-1.5 p-1 rounded-lg hover:bg-zinc-50 text-[12px] sm:text-[11px] cursor-pointer">
                        <span className={`w-3 h-3 rounded-full ${c.class} shrink-0`} /><span className="truncate text-zinc-600">{c.label}</span>
                      </button>
                    ))}
                  </div>
                  <div className="pt-2 border-t border-zinc-100 flex items-center justify-between">
                    <label className="text-[12px] sm:text-[11px] text-zinc-500 font-medium">Custom</label>
                    <input type="color" onChange={(e) => applyModalColor(e.target.value)} className="w-6 h-6 rounded cursor-pointer border-0 p-0" />
                  </div>
                </div>
              )}
            </div>
            <div className="relative">
              <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); saveModalSelection(); setModalShowHighlightPicker(!modalShowHighlightPicker); setModalShowColorPicker(false); }} title="Highlight" className="gap-1 text-[11px] sm:text-[10px] font-medium px-2">
                <Highlighter size={12} className="text-amber-500" /><span>Highlight</span><ChevronDown size={9} />
              </ToolbarBtn>
              {modalShowHighlightPicker && (
                <div className="absolute left-0 top-full mt-1.5 p-2.5 bg-white rounded-xl shadow-xl border border-zinc-100 z-50 w-44 animate-in fade-in zoom-in-95 highlight-picker-dropdown">
                  <p className="text-[11px] sm:text-[10px] font-semibold text-zinc-400 uppercase tracking-widest mb-2">Highlight</p>
                  <div className="grid grid-cols-2 gap-1">
                    {PRESET_HIGHLIGHTS.map((h) => (
                      <button key={h.value} type="button" onMouseDown={(e) => { e.preventDefault(); applyModalHighlight(h.value); }} className="flex items-center gap-1.5 p-1 rounded-lg hover:bg-zinc-50 text-[12px] sm:text-[11px] cursor-pointer">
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
            <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); executeModalIndent(); }} title="Tab / Indent (Tab)"><Indent size={13} /></ToolbarBtn>
            <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); executeModalCommand("outdent"); }} title="Outdent (Shift+Tab)"><Outdent size={13} /></ToolbarBtn>
          </ToolbarGroup>
          <ToolbarGroup>
            <div className="relative">
              <ToolbarBtn isActive={activeFormats.link} onMouseDown={(e) => { e.preventDefault(); openModalLinkDialog(); }} title="Insert Link"><LinkIcon size={13} /></ToolbarBtn>
              {modalShowLinkDialog && (
                <div className="absolute right-0 top-full mt-1.5 p-3 bg-white rounded-xl shadow-xl border border-zinc-100 z-50 w-72 animate-in fade-in zoom-in-95">
                  <p className="text-[13px] sm:text-xs font-semibold text-zinc-800 mb-2">Insert Link</p>
                  <input
                    type="text"
                    value={modalLinkInputUrl}
                    onChange={(e) => setModalLinkInputUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 text-[13px] sm:text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#267298]/20 focus:border-[#267298] font-mono text-zinc-800 mb-2.5"
                    autoFocus
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button type="button" onClick={() => setModalShowLinkDialog(false)} className="h-7 px-2.5 text-[13px] sm:text-xs font-medium text-zinc-600 hover:bg-zinc-100 rounded-lg cursor-pointer">Cancel</button>
                    <button type="button" onClick={() => applyModalCustomLink(modalLinkInputUrl)} className="h-7 px-2.5 text-[13px] sm:text-xs font-semibold bg-[#267298] text-white hover:bg-[#1a4f6a] rounded-lg cursor-pointer">Apply</button>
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
    setFormValues((prev) => ({ ...prev, [key]: val }));
    setHasUnsavedChanges(true);
  };

  const cleanRichHtml = (str: string) => {
    if (!str || typeof str !== "string") return str;
    return sanitizeRichHtml(str)
      .replace(/--tw-[\w-]+\s*:[^;"']*;?\s*/g, "")
      .replace(/\s+style=(?:"\s*"|'\s*')/gi, "");
  };

  // Catalog Tag Helpers
  const addCatalogTag = () => {
    if (catalogTagInput.trim() && !catalogTags.includes(catalogTagInput.trim().toUpperCase())) {
      setCatalogTags([...catalogTags, catalogTagInput.trim().toUpperCase()]);
      setCatalogTagInput("");
      setHasUnsavedChanges(true);
    }
  };

  const removeCatalogTag = (idx: number) => {
    setCatalogTags(catalogTags.filter((_, i) => i !== idx));
    setHasUnsavedChanges(true);
  };

  const handleSubModalFileUpload = async (file: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setSubModalUploadError("Please select a valid image file (JPG, PNG, WEBP).");
      return;
    }
    setSubModalUploadError(null);
    setSubModalUploadStats(null);
    setSubModalUploadProgress(0);

    try {
      const result = await uploadFileToFirebase(file, {
        folder: "services/sub-offerings",
        autoCompress: true,
        compressionOptions: {
          maxSizeMB: 1.2,
          maxWidthOrHeight: 1920,
          fileType: "image/webp",
          initialQuality: 0.85,
        },
        onStatusChange: (s) => setSubModalUploadStatus(s),
        onProgress: (p) => setSubModalUploadProgress(p),
      });

      setSubModalData((prev) => ({ ...prev, image: result.url }));
      setSubModalUploadStats({
        originalSize: result.originalSize,
        compressedSize: result.compressedSize,
      });
      setSubModalUploadStatus("completed");
    } catch (err: any) {
      console.error("Sub-offering upload error:", err);
      setSubModalUploadStatus("error");
      setSubModalUploadError(err?.message || "Failed to upload and compress image.");
    } finally {
      if (subModalFileInputRef.current) {
        subModalFileInputRef.current.value = "";
      }
    }
  };

  useUnsavedGuard({ dirty: hasUnsavedChanges, isPending, onDraft: () => handleFormSubmit("draft"), onPublish: () => handleFormSubmit("publish") });

  const handleFormSubmit = async (mode: "draft" | "publish" = "publish") => {
    setPendingMode(mode);
    startTransition(async () => {
      const formData = new FormData();
      Object.entries(formValues).forEach(([k, v]) => {
        formData.set(k, cleanRichHtml(v || ""));
      });

      formData.set("newSlug", slugInput);
      formData.set("catalogTagsJson", JSON.stringify(catalogTags));
      formData.set("whatWeDoItemsJson", JSON.stringify(whatWeDoItems));
      formData.set("featuredProjectsJson", JSON.stringify(featuredProjects));
      formData.set("faqItemsJson", JSON.stringify(faqItems));

      const result = await saveServiceDetailContent(slug, formData, mode);
      if (result && !result.success) {
        alert((mode === "draft" ? "Failed to save draft: " : "Failed to publish: ") + (result.error || "Unknown error"));
        return;
      }
      setHasUnsavedChanges(false);
      if (mode === "draft") {
        setHasDraft(true);
        setDraftSavedAt((result as any).draftSavedAt);
      } else {
        setHasDraft(false);
        setDraftSavedAt(undefined);
      }
      setSavedSuccess(mode);
      setTimeout(() => setSavedSuccess(null), 3500);
      if ((result as any)?.warning) alert((result as any).warning);
      const savedSlug = (result as any)?.slug as string | undefined;
      if (mode === "publish" && savedSlug && savedSlug !== slug) {
        // URL was renamed: move the editor to the new address
        setSlugInput(savedSlug);
        // Full page load on the new address so the editor, slug field and list all show the saved data
        // (short delay lets the unsaved-changes guard clear first, so no "Leave site?" prompt appears)
        setTimeout(() => window.location.replace(`/admin/services/${savedSlug}`), 150);
      }
    });
  };

  // Sub-offerings Modal Helpers
  const openAddSubOffering = () => {
    setSubModalData({
      id: `sub-${Date.now()}`,
      title: "",
      description: "",
      image: "",
      includes: [],
    });
    setEditingSubIndex(-1);
    setSubModalMode("add");
    setSubModalErrors({});
    setModalActiveField("title");
    setIsSubModalOpen(true);
  };

  const openEditSubOffering = (item: SubOfferingItem, index: number) => {
    setSubModalData({ ...item, includes: [...(item.includes || [])] });
    setEditingSubIndex(index);
    setSubModalMode("edit");
    setSubModalErrors({});
    setModalActiveField("title");
    setIsSubModalOpen(true);
  };

  const saveSubOfferingModal = () => {
    const rawTitle = subModalData.title?.replace(/<[^>]*>?/gm, "").replace(/&nbsp;/g, " ").trim();
    if (!rawTitle) {
      setSubModalErrors({ title: "Sub-offering title is required." });
      setModalActiveField("title");
      return;
    }
    setSubModalErrors({});
    setHasUnsavedChanges(true);
    const cleanedData: SubOfferingItem = {
      ...subModalData,
      title: cleanRichHtml(subModalData.title),
      description: cleanRichHtml(subModalData.description),
    };
    if (subModalMode === "add") {
      setWhatWeDoItems((prev) => [cleanedData, ...prev]);
    } else {
      setWhatWeDoItems((prev) =>
        prev.map((item, idx) => (idx === editingSubIndex ? cleanedData : item))
      );
    }
    setIsSubModalOpen(false);
  };

  const deleteSubOffering = (index: number) => {
    if (confirm("Are you sure you want to remove this deliverable card?")) {
      setHasUnsavedChanges(true);
      setWhatWeDoItems((prev) => prev.filter((_, i) => i !== index));
    }
  };

  const { getRowProps: getSubRowProps } = useDragReorder((from, to) => {
    if (from === to) return;
    setHasUnsavedChanges(true);
    setWhatWeDoItems((prev) => arrayMove(prev, from, to));
  });

  // Portfolio Showcase Selection Helpers
  const openPortfolioPickerModal = () => {
    setSelectedPortfolioIds(new Set(featuredProjects.map((p) => String(p.id))));
    setPortfolioSearchQuery("");
    setPortfolioCategoryFilter("All");
    setIsPortfolioPickerOpen(true);
  };

  const togglePortfolioItemSelection = (item: PortfolioShowcaseItem) => {
    const key = String(item.id);
    setSelectedPortfolioIds((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const applyPortfolioSelection = () => {
    const existingMap = new Map(featuredProjects.map((p) => [String(p.id), p]));
    const allPortfolioMap = new Map(allPortfolioList.map((p) => [String(p.id), p]));

    // 1. Newly selected items go FIRST
    const newlySelected: FeaturedProjectItem[] = [];
    for (const idStr of Array.from(selectedPortfolioIds)) {
      if (!existingMap.has(idStr)) {
        const item = allPortfolioMap.get(idStr);
        if (item) {
          let itemImg = (item.image || "").trim();
          let itemVid = (item.videoUrl || "").trim();

          if (itemImg && isVideoSource(itemImg) && !itemVid) {
            itemVid = itemImg;
            itemImg = "";
          }

          if (itemVid && isImageSource(itemVid) && !itemImg) {
            itemImg = itemVid;
            itemVid = "";
          }

          if (!itemImg && !itemVid) {
            const def = DEFAULT_SHOWCASE_ITEMS.find(
              (d) => String(d.id) === String(item.id) || d.title === item.title
            );
            if (def) {
              itemImg = def.image || "";
              itemVid = def.videoUrl || "";
            }
          }

          newlySelected.push({
            id: item.id,
            image: itemImg,
            alt: item.title,
            tag: item.category || item.subcategory || "Portfolio",
            videoUrl: itemVid,
            client: item.client || "",
            category: item.category || "",
            subcategory: item.subcategory || "",
          });
        }
      }
    }

    // 2. Keep already attached items in order if still selected
    const keptExisting: FeaturedProjectItem[] = [];
    for (const proj of featuredProjects) {
      if (selectedPortfolioIds.has(String(proj.id))) {
        keptExisting.push(proj);
      }
    }

    setFeaturedProjects([...newlySelected, ...keptExisting]);
    setHasUnsavedChanges(true);
    setIsPortfolioPickerOpen(false);
  };

  const deleteProject = (index: number) => {
    setHasUnsavedChanges(true);
    setFeaturedProjects((prev) => prev.filter((_, i) => i !== index));
  };

  const { getRowProps: getProjRowProps } = useDragReorder((from, to) => {
    if (from === to) return;
    setHasUnsavedChanges(true);
    setFeaturedProjects((prev) => arrayMove(prev, from, to));
  });

  // FAQ Modal Helpers
  const openAddFaq = () => {
    setFaqModalData({
      id: `faq-${Date.now()}`,
      question: "",
      answer: "",
    });
    setEditingFaqIndex(-1);
    setFaqModalMode("add");
    setFaqModalErrors({});
    setModalActiveField("question");
    setIsFaqModalOpen(true);
  };

  const openEditFaq = (item: FaqItem, index: number) => {
    setFaqModalData({ ...item });
    setEditingFaqIndex(index);
    setFaqModalMode("edit");
    setFaqModalErrors({});
    setModalActiveField("question");
    setIsFaqModalOpen(true);
  };

  const saveFaqModal = () => {
    const rawQuestion = faqModalData.question?.replace(/<[^>]*>?/gm, "").replace(/&nbsp;/g, " ").trim();
    const rawAnswer = faqModalData.answer?.replace(/<[^>]*>?/gm, "").replace(/&nbsp;/g, " ").trim();
    const errors: { question?: string; answer?: string } = {};

    if (!rawQuestion) {
      errors.question = "Question is required.";
    }
    if (!rawAnswer) {
      errors.answer = "Answer is required.";
    }

    if (Object.keys(errors).length > 0) {
      setFaqModalErrors(errors);
      if (errors.question) setModalActiveField("question");
      else if (errors.answer) setModalActiveField("answer");
      return;
    }

    setFaqModalErrors({});
    setHasUnsavedChanges(true);
    const cleanedData: FaqItem = {
      ...faqModalData,
      question: cleanRichHtml(faqModalData.question),
      answer: cleanRichHtml(faqModalData.answer),
    };
    if (faqModalMode === "add") {
      setFaqItems((prev) => [cleanedData, ...prev]);
    } else {
      setFaqItems((prev) =>
        prev.map((item, idx) => (idx === editingFaqIndex ? cleanedData : item))
      );
    }
    setIsFaqModalOpen(false);
  };

  const deleteFaq = (index: number) => {
    if (confirm("Are you sure you want to delete this FAQ item?")) {
      setHasUnsavedChanges(true);
      setFaqItems((prev) => prev.filter((_, i) => i !== index));
    }
  };

  const { getRowProps: getFaqRowProps } = useDragReorder((from, to) => {
    if (from === to) return;
    setHasUnsavedChanges(true);
    setFaqItems((prev) => arrayMove(prev, from, to));
  });

  const currentFieldMeta = FIELD_META[activeFieldKey] || { section: "Service Page", label: "Selected Element" };
  const isCurrentFieldUrl = currentFieldMeta.isUrlOrSlug;

  return (
    <div className="space-y-6 pb-24">
      {/* ── 1. PAGE HEADER ──────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/admin/services"
            className="inline-flex items-center gap-1.5 text-[15px] sm:text-sm text-zinc-400 hover:text-zinc-700 mb-3 transition-colors"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back to Services
          </Link>
          <h1 className="text-[20px] sm:text-2xl font-semibold text-zinc-900 tracking-tight">
            {formValues.catalogTitlePrimary ? `${stripHtmlAndEntities(formValues.catalogTitlePrimary)} Content Editor` : "Service Content Editor"}
          </h1>
          <p className="text-[15px] sm:text-sm text-zinc-500 mt-1">
            Edit all text, links and media across this service page. Select text in any field to format it with the editor toolbar.
          </p>
        </div>
      </div>

      {/* ── 2. STICKY RICH TOOLBAR ──────────────────────────── */}
      <div className="sticky top-3 z-40 bg-white border border-zinc-200 shadow-sm rounded-2xl">
        {/* Row 1: Active Field Context & Unsaved Changes */}
        <div className="flex items-center justify-between gap-4 px-4 py-2.5 border-b border-zinc-100 bg-white rounded-t-2xl">
          <div className="flex items-center gap-2 text-[13px] sm:text-xs min-w-0">
            <span className={`w-2 h-2 rounded-full shrink-0 ${isCurrentFieldUrl ? "bg-amber-400" : "bg-[#267298] animate-pulse"}`} />
            <span className="text-zinc-400 shrink-0">Active Field:</span>
            <span className="font-semibold text-zinc-700 shrink-0">{currentFieldMeta.section}</span>
            <span className="text-zinc-300">›</span>
            <span className="font-semibold text-[#267298] truncate">{currentFieldMeta.label}</span>
            {isCurrentFieldUrl && (
              <span className="ml-1.5 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[11px] sm:text-[10px] font-semibold shrink-0">
                URL / Slug Field (Rich formatting restricted)
              </span>
            )}
          </div>
          {hasDraft && !hasUnsavedChanges && (
            <div
              title="Draft changes are saved but not visible on the live website until you click Publish."
              className="flex items-center gap-1.5 text-[12px] sm:text-[11px] font-medium text-violet-700 bg-violet-50 px-2.5 py-0.5 rounded-md border border-violet-200 shrink-0"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-violet-500" />
              Draft · not live{draftSavedAt ? ` · saved ${new Date(draftSavedAt).toLocaleString()}` : ""}
            </div>
          )}
          {hasUnsavedChanges && (
            <div className="flex items-center gap-1.5 text-[12px] sm:text-[11px] font-medium text-amber-600 bg-amber-50 px-2.5 py-0.5 rounded-md border border-amber-200 shrink-0 animate-in fade-in zoom-in-95 duration-200">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
              Unsaved Changes
            </div>
          )}
        </div>

        {/* Row 2: Formatting Tools (Left) + Save All Changes Button (Right) */}
        <div className="flex items-center justify-between gap-3 px-4 py-2 bg-white rounded-b-2xl">
          <div className={`flex flex-wrap items-center gap-1.5 transition-all duration-200 ${isCurrentFieldUrl ? "opacity-30 pointer-events-none select-none" : ""}`}>
            {/* History */}
            <ToolbarGroup>
              <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); executeCommand("undo"); }} title="Undo (Ctrl+Z)"><Undo size={14} /></ToolbarBtn>
              <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); executeCommand("redo"); }} title="Redo (Ctrl+Y)"><Redo size={14} /></ToolbarBtn>
            </ToolbarGroup>

            {/* Headings */}
            <ToolbarGroup>
              {(["h1", "h2", "h3", "h4", "h5", "h6"] as const).map((tag) => (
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

            {/* Text Formats */}
            <ToolbarGroup>
              <ToolbarBtn
                isActive={activeFormats.p}
                onMouseDown={(e) => { e.preventDefault(); applyParagraph(); }}
                title="Paragraph"
                className="gap-0.5 font-semibold text-[13px] sm:text-xs px-2"
              >
                <Pilcrow size={13} className={activeFormats.p ? "text-white" : "text-[#267298]"} />
                <span>p</span>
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
                <Code size={13} className={activeFormats.code ? "text-white" : "text-[#267298]"} />
                <span className="ml-0.5">`</span>
              </ToolbarBtn>
              <ToolbarBtn
                isActive={activeFormats.quote}
                onMouseDown={(e) => { e.preventDefault(); applyQuote(); }}
                title="Blockquote"
              >
                <Quote size={14} />
              </ToolbarBtn>
            </ToolbarGroup>

            {/* Colors & Highlights */}
            <ToolbarGroup>
              <div className="relative">
                <ToolbarBtn
                  onMouseDown={(e) => {
                    e.preventDefault();
                    saveCurrentSelection();
                    setShowColorPicker(!showColorPicker);
                    setShowHighlightPicker(false);
                  }}
                  title="Text Color"
                  className="gap-1 text-[13px] sm:text-xs font-medium px-2 toolbar-color-btn"
                >
                  <Palette size={13} className="text-[#267298]" />
                  <span>Color</span>
                  <ChevronDown size={10} />
                </ToolbarBtn>
                {showColorPicker && (
                  <div className="absolute left-0 top-full mt-2 p-3 bg-white rounded-xl shadow-xl border border-zinc-100 z-50 w-52 animate-in fade-in zoom-in-95 color-picker-dropdown">
                    <p className="text-[11px] sm:text-[10px] font-semibold text-zinc-400 uppercase tracking-widest mb-2">Colors</p>
                    <div className="grid grid-cols-3 gap-1.5 mb-3">
                      {PRESET_COLORS.map((c) => (
                        <button
                          key={c.value}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            applyColor(c.value);
                          }}
                          className="flex items-center gap-1.5 p-1 rounded-lg hover:bg-zinc-50 text-[12px] sm:text-[11px] cursor-pointer"
                        >
                          <span className={`w-3 h-3 rounded-full ${c.class} shrink-0`} />
                          <span className="truncate text-zinc-600">{c.label}</span>
                        </button>
                      ))}
                    </div>
                    <div className="pt-2 border-t border-zinc-100 flex items-center justify-between">
                      <label className="text-[12px] sm:text-[11px] text-zinc-500 font-medium">Custom</label>
                      <input
                        type="color"
                        onChange={(e) => applyColor(e.target.value)}
                        className="w-6 h-6 rounded cursor-pointer border-0 p-0"
                      />
                    </div>
                  </div>
                )}
              </div>
              <div className="relative">
                <ToolbarBtn
                  onMouseDown={(e) => {
                    e.preventDefault();
                    saveCurrentSelection();
                    setShowHighlightPicker(!showHighlightPicker);
                    setShowColorPicker(false);
                  }}
                  title="Highlight"
                  className="gap-1 text-[13px] sm:text-xs font-medium px-2 toolbar-highlight-btn"
                >
                  <Highlighter size={13} className="text-amber-500" />
                  <span>Highlight</span>
                  <ChevronDown size={10} />
                </ToolbarBtn>
                {showHighlightPicker && (
                  <div className="absolute left-0 top-full mt-2 p-2.5 bg-white rounded-xl shadow-xl border border-zinc-100 z-50 w-44 animate-in fade-in zoom-in-95 highlight-picker-dropdown">
                    <p className="text-[11px] sm:text-[10px] font-semibold text-zinc-400 uppercase tracking-widest mb-2">Highlight</p>
                    <div className="grid grid-cols-2 gap-1">
                      {PRESET_HIGHLIGHTS.map((h) => (
                        <button
                          key={h.value}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            applyHighlight(h.value);
                          }}
                          className="flex items-center gap-1.5 p-1 rounded-lg hover:bg-zinc-50 text-[12px] sm:text-[11px] cursor-pointer"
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

            {/* Alignments */}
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

            {/* Lists, Indent/Tab, Links, Eraser */}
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
                  onMouseDown={(e) => { e.preventDefault(); openMainLinkDialog(); }}
                  title="Insert Link"
                >
                  <LinkIcon size={14} />
                </ToolbarBtn>
                {mainShowLinkDialog && (
                  <div className="absolute right-0 top-full mt-2 p-3 bg-white rounded-xl shadow-xl border border-zinc-100 z-50 w-72 animate-in fade-in zoom-in-95">
                    <p className="text-[13px] sm:text-xs font-semibold text-zinc-800 mb-2">Insert Link</p>
                    <input
                      type="text"
                      value={mainLinkInputUrl}
                      onChange={(e) => setMainLinkInputUrl(e.target.value)}
                      placeholder="https://... or /contact..."
                      className="w-full px-3 py-2 text-[13px] sm:text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#267298]/20 focus:border-[#267298] font-mono text-zinc-800 mb-2.5"
                      autoFocus
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setMainShowLinkDialog(false)}
                        className="h-8 px-3 text-[13px] sm:text-xs font-medium text-zinc-600 hover:bg-zinc-100 rounded-lg cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => applyMainCustomLink(mainLinkInputUrl)}
                        className="h-8 px-3 text-[13px] sm:text-xs font-semibold bg-[#267298] text-white hover:bg-[#1a4f6a] rounded-lg cursor-pointer"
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

          {/* Draft + Publish Actions */}
          <div className="shrink-0 pl-2 flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleFormSubmit("draft")}
              disabled={isPending}
              title="Save your edits privately. The live website keeps showing the last published version."
              className={`${BTN_SECONDARY} disabled:opacity-50`}
            >
              {isPending && pendingMode === "draft" ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-zinc-500 border-t-transparent rounded-full animate-spin" />
                  <span>Saving…</span>
                </>
              ) : savedSuccess === "draft" ? (
                <>
                  <Check size={14} />
                  <span>Draft Saved</span>
                </>
              ) : (
                <>
                  <Save size={14} />
                  <span>Save Draft</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => handleFormSubmit("publish")}
              disabled={isPending}
              title="Make your edits live on the website."
              className={savedSuccess === "publish" ? BTN_PRIMARY_SUCCESS : BTN_PRIMARY}
            >
              {isPending && pendingMode === "publish" ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Publishing…</span>
                </>
              ) : savedSuccess === "publish" ? (
                <>
                  <Check size={14} />
                  <span>Published!</span>
                </>
              ) : (
                <>
                  <Check size={14} />
                  <span>Publish</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* ── 3. FORM SECTIONS ────────────────────────────────── */}
      <form ref={formRef} onSubmit={(e) => { e.preventDefault(); handleFormSubmit("publish"); }} className="space-y-8">
        
        {/* ── SECTION 1: CATALOG OVERVIEW & CARDS ─────────────── */}
        <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-8">
          <SectionHeader
            eyebrow="Section 1 · Overview & Cards"
            title="Service Cards Configuration"
            description="Manage core service titles, media assets, homepage interactive slider settings, and the /services catalog listing card."
          />

          {/* ── 1.1 COMMON / SHARED SETTINGS ── */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-zinc-100">
              <span className="px-2.5 py-0.5 rounded-full bg-zinc-100 text-zinc-700 text-[11px] sm:text-[10px] font-semibold uppercase tracking-wider">
                Common Core Settings
              </span>
              <span className="text-[13px] sm:text-xs text-zinc-400">Shared across Homepage, Listing page, and Inner service page</span>
            </div>

            <RichInputField
              label="Primary Title"
              helperText="Main category title displayed in full view on Homepage, /services listing, and inner page (e.g. Video Production in UAE)"
              value={formValues.catalogTitlePrimary}
              isActive={activeFieldKey === "catalogTitlePrimary"}
              onFocus={() => setActiveFieldKey("catalogTitlePrimary")}
              onChange={(val) => updateField("catalogTitlePrimary", val)}
              placeholder="Video Production in UAE"
            />

            <FieldGrid cols={1}>
              <VideoUrlInput
                label="Showcase Video URL"
                helperText="Paste the Vimeo direct video link (1080p MP4 file link) used on the homepage services slider and listing card hover"
                value={formValues.catalogVideo}
                isActive={activeFieldKey === "catalogVideo"}
                onFocus={() => setActiveFieldKey("catalogVideo")}
                onChange={(val) => updateField("catalogVideo", val)}
                onCaptureFrame={(dataUrl, timestamp) => {
                  updateField("catalogImage", dataUrl);
                  setCapturedTimestamp(timestamp);
                }}
                placeholder="https://player.vimeo.com/progressive_redirect/playback/.../1080p/file.mp4?..."
              />
            </FieldGrid>

            {/* Card Cover — Video First Frame / Poster */}
            <VideoPosterField
              label="Card Cover Thumbnail Image"
              helperText="Shown on cards and while the video starts to prevent black screen or video cover flash."
              value={formValues.catalogImage}
              videoUrl={formValues.catalogVideo || formValues.heroVideoUrl || ""}
              uploadFolder="services/thumbnails"
              capturedTimestamp={capturedTimestamp}
              onChange={(val, timestamp) => {
                updateField("catalogImage", val);
                setCapturedTimestamp(timestamp);
              }}
            />

            <AltTextField
              label="Card Cover Alt Text"
              mediaType={formValues.catalogVideo ? "video" : "image"}
              value={formValues.catalogImageAlt}
              onChange={(val) => updateField("catalogImageAlt", val)}
            />

            <FieldGrid cols={1}>
              <RichInputField
                label="URL Slug"
                helperText={`Page address: /services/${slugInput || slug}. Changing it takes effect when you Publish, and the old link will stop working.`}
                value={slugInput}
                isActive={activeFieldKey === "catalogSlug"}
                isUrlOrSlug
                onFocus={() => setActiveFieldKey("catalogSlug")}
                onChange={(val) => {
                  setSlugInput(val.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/-{2,}/g, "-").replace(/^-+/, ""));
                  setHasUnsavedChanges(true);
                }}
                placeholder="e.g. video-production"
              />
            </FieldGrid>
          </div>

          {/* ── 1.2 HOMEPAGE SLIDER & CARDS DISPLAY ── */}
          <div className="bg-zinc-50/70 border border-zinc-200/70 rounded-xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-zinc-200/60">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-[#267298]/10 text-[#267298] text-[11px] sm:text-[10px] font-semibold uppercase tracking-wider border border-[#267298]/20">
                  1. Homepage Display
                </span>
                <h3 className="text-[15px] sm:text-sm font-semibold text-zinc-900">Homepage Interactive Slider & Cards</h3>
              </div>
              <span className="text-[12px] sm:text-[11px] text-zinc-500">Appears in the homepage media production carousel</span>
            </div>

            <FieldGrid cols={2}>
              <RichInputField
                label="Short Title"
                helperText="Short title displayed on small carousel cards below the index number (e.g. Video, Motion Graphics)"
                value={formValues.catalogShortTitle}
                isActive={activeFieldKey === "catalogShortTitle"}
                onFocus={() => setActiveFieldKey("catalogShortTitle")}
                onChange={(val) => updateField("catalogShortTitle", val)}
                placeholder="Video"
              />
              <RichInputField
                label="CTA Button Label"
                helperText="Button label on the left side of the homepage full view (e.g. Explore Video Production)"
                value={formValues.catalogCta}
                isActive={activeFieldKey === "catalogCta"}
                onFocus={() => setActiveFieldKey("catalogCta")}
                onChange={(val) => updateField("catalogCta", val)}
                placeholder="Explore Video Production"
              />
            </FieldGrid>
          </div>

          {/* ── 1.3 SERVICES LISTING CARDS (/services) ── */}
          <div className="bg-zinc-50/70 border border-zinc-200/70 rounded-xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-zinc-200/60">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] sm:text-[10px] font-semibold uppercase tracking-wider border border-emerald-200">
                  2. Listing Cards
                </span>
                <h3 className="text-[15px] sm:text-sm font-semibold text-zinc-900">Services Overview Page Card (/services)</h3>
              </div>
              <span className="text-[12px] sm:text-[11px] text-zinc-500">Appears on the main /services catalog listing page</span>
            </div>

            <RichInputField
              label="Catalog Card Description"
              helperText="Concise summary paragraph shown on the /services catalog card"
              value={formValues.catalogDescription}
              isActive={activeFieldKey === "catalogDescription"}
              onFocus={() => setActiveFieldKey("catalogDescription")}
              onChange={(val) => updateField("catalogDescription", val)}
              rows={3}
              placeholder="From high-impact commercials to compelling brand documentaries, describe your services in detail."
            />

            {/* Sub-Offerings Pill Badges */}
            <div className="space-y-3 pt-1">
              <div>
                <label className="text-[15px] sm:text-sm font-medium text-zinc-700">
                  Deliverable Tags on Card
                </label>
                <p className="text-[13px] sm:text-xs text-zinc-400 mt-0.5">
                  Deliverable tags shown at the bottom of the card on /services (e.g. COMMERCIALS, DOCUMENTARY)
                </p>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={catalogTagInput}
                  onChange={(e) => setCatalogTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addCatalogTag();
                    }
                  }}
                  placeholder="Type tag and press Add"
                  className="flex-1 px-3.5 py-2 bg-white border border-zinc-200 rounded-xl text-[13px] sm:text-xs uppercase tracking-wider focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#267298]/15 focus:border-[#267298]"
                />
                <button
                  type="button"
                  onClick={addCatalogTag}
                  className={BTN_PRIMARY}
                >
                  <Plus size={14} />
                  <span>Add Tag</span>
                </button>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                {catalogTags.length === 0 ? (
                  <span className="text-[13px] sm:text-xs text-zinc-400 italic">No deliverable tags configured yet.</span>
                ) : (
                  catalogTags.map((tag, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 px-3 py-1 bg-white hover:bg-zinc-100 text-zinc-800 rounded-lg text-[13px] sm:text-xs font-mono font-medium border border-zinc-200 transition-colors shadow-xs"
                    >
                      <span>{tag}</span>
                      <button
                        type="button"
                        onClick={() => removeCatalogTag(idx)}
                        className="text-zinc-400 hover:text-red-500 cursor-pointer"
                      >
                        <X size={13} />
                      </button>
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ── SECTION 2: HERO BANNER ──────────────────────────── */}
        <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-6">
          <SectionHeader
            eyebrow="Section 2 · Hero Banner"
            title="Inner Service Page Hero Banner"
            description="Full-screen video cover and high-impact headline displayed at the top of the inner service category page."
          />
          <RichInputField
            label="Hero Title Headline"
            helperText="Main H1 heading on the inner page hero"
            value={formValues.heroTitle}
            isActive={activeFieldKey === "heroTitle"}
            onFocus={() => setActiveFieldKey("heroTitle")}
            onChange={(val) => updateField("heroTitle", val)}
            placeholder="VIDEO PRODUCTION"
          />
          <FieldGrid cols={2}>
            <VideoUrlInput
              label="Background Video URL"
              helperText="YouTube link, Vimeo link, or project /videos/... path"
              value={formValues.heroVideoUrl}
              isActive={activeFieldKey === "heroVideoUrl"}
              onFocus={() => setActiveFieldKey("heroVideoUrl")}
              onChange={(val) => updateField("heroVideoUrl", val)}
              placeholder="/videos/hero-bg.mp4"
            />
            <RichInputField
              label="Scroll Indicator Text"
              helperText="Bottom scroll hint label"
              value={formValues.heroScrollIndicator}
              isActive={activeFieldKey === "heroScrollIndicator"}
              onFocus={() => setActiveFieldKey("heroScrollIndicator")}
              onChange={(val) => updateField("heroScrollIndicator", val)}
              placeholder="Scroll to Explore"
            />
          </FieldGrid>

          {/* Hero — Video First Frame / Poster */}
          <VideoPosterField
            label="Hero First Frame / Video Poster"
            helperText="Extracted from the hero background video. Shown instantly while the video loads to prevent a black screen."
            value={formValues.heroPoster}
            videoUrl={formValues.heroVideoUrl}
            uploadFolder="services/hero"
            capturedTimestamp={heroCapturedTimestamp}
            onChange={(val, timestamp) => {
              updateField("heroPoster", val);
              setHeroCapturedTimestamp(timestamp);
            }}
          />
          <AltTextField
            className="pt-2"
            label="Hero Poster Alt Text"
            mediaType="video"
            value={formValues.heroPosterAlt || ""}
            onChange={(val) => updateField("heroPosterAlt", val)}
          />
        </div>

        {/* ── SECTION 3: INTRODUCTION & NARRATIVE ─────────────── */}
        <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-6">
          <SectionHeader
            eyebrow="Section 3 · Narrative Intro"
            title="Overview Narrative & Methodology"
            description="Narrative section introducing the category's craft, production methodology, and project consultation link."
          />
          <FieldGrid cols={3}>
            <div className="md:col-span-2">
              <RichInputField
                label="Intro Headline Title"
                helperText="Left-column heading in the intro grid"
                value={formValues.introHeading}
                isActive={activeFieldKey === "introHeading"}
                onFocus={() => setActiveFieldKey("introHeading")}
                onChange={(val) => updateField("introHeading", val)}
                placeholder="Cinematic Visuals Engineered for Impact"
              />
            </div>
            <div className="space-y-4">
              <RichInputField
                label="CTA Button Text"
                helperText="CTA button label"
                value={formValues.introProjectLinkText}
                isActive={activeFieldKey === "introProjectLinkText"}
                onFocus={() => setActiveFieldKey("introProjectLinkText")}
                onChange={(val) => updateField("introProjectLinkText", val)}
                placeholder="Discuss Your Project"
              />
              <RichInputField
                label="CTA Destination Link"
                helperText="Target route"
                value={formValues.introProjectLinkHref}
                isActive={activeFieldKey === "introProjectLinkHref"}
                isUrlOrSlug={FIELD_META.introProjectLinkHref?.isUrlOrSlug}
                onFocus={() => setActiveFieldKey("introProjectLinkHref")}
                onChange={(val) => updateField("introProjectLinkHref", val)}
                placeholder="/contact"
              />
            </div>
          </FieldGrid>

          <RichInputField
            label="Overview Narrative Content"
            helperText="Main narrative content introducing the service craft, process, and audience (paragraphs can be formatted using the rich toolbar)"
            value={formValues.introDescription}
            isActive={activeFieldKey === "introDescription"}
            onFocus={() => setActiveFieldKey("introDescription")}
            onChange={(val) => updateField("introDescription", val)}
            rows={5}
            placeholder="Enter the full narrative overview paragraph..."
          />
        </div>

        {/* ── SECTION 4: WHAT WE DO (SUB-OFFERINGS) ───────────── */}
        <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-6">
          <SectionHeader
            eyebrow="Section 4 · Sub-Offerings"
            title="What We Do & Detailed Deliverables"
            description="Manage the comprehensive sub-service cards, deliverables tags, and visual previews under this category."
            action={
              <button
                type="button"
                onClick={openAddSubOffering}
                className={BTN_PRIMARY}
              >
                <Plus size={15} />
                <span>Add Sub-Offering</span>
              </button>
            }
          />

          <FieldGrid cols={2}>
            <RichInputField
              label="Section Title"
              helperText="Title on the left, e.g. the service name"
              value={formValues.whatWeDoSectionTitle}
              isActive={activeFieldKey === "whatWeDoSectionTitle"}
              onFocus={() => setActiveFieldKey("whatWeDoSectionTitle")}
              onChange={(val) => updateField("whatWeDoSectionTitle", val)}
              placeholder="Video Production"
            />
            <RichInputField
              label="Section Description"
              helperText="Description shown on the right of the title"
              value={formValues.whatWeDoHeadingDescription}
              isActive={activeFieldKey === "whatWeDoHeadingDescription"}
              onFocus={() => setActiveFieldKey("whatWeDoHeadingDescription")}
              onChange={(val) => updateField("whatWeDoHeadingDescription", val)}
              rows={3}
            />
          </FieldGrid>

          <FieldGrid cols={1}>
            <RichInputField
              label="Cards Section Header"
              helperText="Header shown directly above the service cards, like the Services listing page (default: What We Do)."
              value={formValues.whatWeDoHeadingTitle}
              isActive={activeFieldKey === "whatWeDoHeadingTitle"}
              onFocus={() => setActiveFieldKey("whatWeDoHeadingTitle")}
              onChange={(val) => updateField("whatWeDoHeadingTitle", val)}
              placeholder="What We Do"
            />
          </FieldGrid>

          {/* Sub-Offerings Table */}
          <div className="border border-zinc-100 rounded-xl overflow-hidden shadow-xs">
            <table className="w-full text-left text-[13px] sm:text-xs border-collapse">
              <thead>
                <tr className="bg-zinc-50/50 border-b border-zinc-100">
                  <th className="py-3.5 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 text-center w-14">
                    #
                  </th>
                  <th className="py-3.5 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 w-1/3">
                    Sub-Offering & Cover
                  </th>
                  <th className="py-3.5 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
                    Description
                  </th>
                  <th className="py-3.5 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 text-center w-36">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-50 bg-white">
                {whatWeDoItems.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-zinc-400 text-[13px] sm:text-xs">
                      No sub-offerings configured. Click &quot;Add Sub-Offering&quot; to create one.
                    </td>
                  </tr>
                ) : (
                  whatWeDoItems.map((item, idx) => (
                    <tr
                      key={item.id || idx}
                      {...getSubRowProps(idx)}
                      className={`hover:bg-zinc-50/60 transition-colors group ${getSubRowProps(idx).className}`}
                    >
                      {/* Index Number */}
                      <td className="py-4 px-4 text-center font-mono font-medium text-zinc-400 text-[13px] sm:text-xs">
                        <div className="flex items-center justify-center gap-1">
                          <GripVertical size={14} className="text-zinc-300 group-hover:text-zinc-500 shrink-0" aria-label="Drag to reorder" />
                          {String(idx + 1).padStart(2, "0")}
                        </div>
                      </td>

                      {/* Sub-Offering Info */}
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3.5">
                          <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-zinc-100 shrink-0 border border-zinc-200/80 shadow-xs flex items-center justify-center group-hover:border-[#267298]/30 transition-all">
                            {item.image ? (
                              <img
                                src={
                                  item.image.startsWith("public/")
                                    ? "/" + item.image.slice(7)
                                    : !item.image.startsWith("/") && !item.image.startsWith("http") && !item.image.startsWith("data:")
                                    ? "/" + item.image
                                    : item.image
                                }
                                alt={item.title?.replace(/<[^>]*>?/gm, "") || ""}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  (e.currentTarget as HTMLElement).style.display = "none";
                                }}
                              />
                            ) : (
                              <Layers size={16} className="text-zinc-400" />
                            )}
                          </div>
                          <div className="min-w-0 max-w-xs space-y-0.5">
                            <h4
                              className="font-semibold text-zinc-900 text-[13px] sm:text-xs truncate"
                              dangerouslySetInnerHTML={{ __html: item.title || "Untitled Offering" }}
                            />
                            {item.id && (
                              <p className="font-mono text-[11px] sm:text-[10px] text-zinc-400 truncate">
                                ID: {item.id}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Description */}
                      <td className="py-4 px-4">
                        <p
                          className="text-[12px] sm:text-[11px] text-zinc-500 line-clamp-2 leading-relaxed"
                          dangerouslySetInnerHTML={{ __html: item.description || "No description provided." }}
                        />
                      </td>

                      {/* Action Buttons */}
                      <td className="py-4 px-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditSubOffering(item, idx)}
                            className={BTN_GHOST_EDIT}
                          >
                            <Pencil size={12} />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteSubOffering(idx)}
                            className={BTN_GHOST_DELETE}
                          >
                            <Trash2 size={12} />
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

        {/* ── SECTION 5: FEATURED PROJECTS SHOWCASE ───────────── */}
        <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-6">
          <SectionHeader
            eyebrow="Section 5 · Portfolio Showcase"
            title="Featured Projects & Showcase Items"
            description="Select and highlight showcase photos and videos directly from your Portfolio for this service."
            action={
              <button
                type="button"
                onClick={openPortfolioPickerModal}
                className={BTN_PRIMARY}
              >
                <Sparkles size={15} />
                <span>Select from Portfolio ({featuredProjects.length})</span>
              </button>
            }
          />

          <FieldGrid cols={2}>
            <RichInputField
              label="Featured Section Title"
              helperText="Heading for the portfolio showcase section"
              value={formValues.featuredHeadingTitle}
              isActive={activeFieldKey === "featuredHeadingTitle"}
              onFocus={() => setActiveFieldKey("featuredHeadingTitle")}
              onChange={(val) => updateField("featuredHeadingTitle", val)}
              placeholder="FEATURED PROJECTS"
            />
            <RichInputField
              label="Featured Section Description"
              helperText="Short narrative under the heading"
              value={formValues.featuredHeadingDescription}
              isActive={activeFieldKey === "featuredHeadingDescription"}
              onFocus={() => setActiveFieldKey("featuredHeadingDescription")}
              onChange={(val) => updateField("featuredHeadingDescription", val)}
              rows={2}
            />
          </FieldGrid>

          <FieldGrid cols={2}>
            <RichInputField
              label="Bottom CTA Button Text"
              helperText="Button at the bottom of the showcase grid"
              value={formValues.featuredCtaText}
              isActive={activeFieldKey === "featuredCtaText"}
              onFocus={() => setActiveFieldKey("featuredCtaText")}
              onChange={(val) => updateField("featuredCtaText", val)}
              placeholder="Discuss Your Project"
            />
            <RichInputField
              label="Bottom CTA Destination Link"
              helperText="Target route"
              value={formValues.featuredCtaLink}
              isActive={activeFieldKey === "featuredCtaLink"}
              isUrlOrSlug={FIELD_META.featuredCtaLink?.isUrlOrSlug}
              onFocus={() => setActiveFieldKey("featuredCtaLink")}
              onChange={(val) => updateField("featuredCtaLink", val)}
              placeholder="/contact"
            />
          </FieldGrid>

          {/* Selected Portfolio Items Table */}
          <div className="border border-zinc-100 rounded-xl overflow-hidden shadow-xs">
            <table className="w-full text-left text-[13px] sm:text-xs border-collapse">
              <thead>
                <tr className="bg-zinc-50/50 border-b border-zinc-100">
                  <th className="py-3.5 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 text-center w-14">
                    #
                  </th>
                  <th className="py-3.5 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
                    Portfolio Item
                  </th>
                  <th className="py-3.5 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 hidden sm:table-cell">
                    Category / Client
                  </th>
                  <th className="py-3.5 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 text-center w-36">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-50 bg-white">
                {featuredProjects.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-12 text-center text-zinc-400 text-[13px] sm:text-xs">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <ImageIcon size={24} className="text-zinc-300" />
                        <p className="font-medium text-zinc-600">No showcase items attached yet</p>
                        <p className="text-[12px] sm:text-[11px] text-zinc-400">
                          Click &quot;Select from Portfolio&quot; above to choose photos and videos from your portfolio.
                        </p>
                        <button
                          type="button"
                          onClick={openPortfolioPickerModal}
                          className={`${BTN_PRIMARY} mt-2 text-[13px] sm:text-xs`}
                        >
                          <Sparkles size={13} />
                          <span>Select from Portfolio</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  featuredProjects.map((proj, idx) => (
                    <tr
                      key={proj.id || idx}
                      {...getProjRowProps(idx)}
                      className={`hover:bg-zinc-50/60 transition-colors group ${getProjRowProps(idx).className}`}
                    >
                      {/* Index Number */}
                      <td className="py-3.5 px-4 text-center font-mono font-medium text-zinc-400 text-[13px] sm:text-xs">
                        <div className="flex items-center justify-center gap-1">
                          <GripVertical size={14} className="text-zinc-300 group-hover:text-zinc-500 shrink-0" aria-label="Drag to reorder" />
                          {String(idx + 1).padStart(2, "0")}
                        </div>
                      </td>

                      {/* Item Thumbnail & Title */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3.5">
                          <div className="relative w-14 h-11 rounded-lg overflow-hidden bg-zinc-100 shrink-0 border border-zinc-200 shadow-xs flex items-center justify-center group-hover:border-[#267298]/30 transition-all">
                            <ShowcaseItemThumbnail item={proj} showBadge={false} />
                          </div>
                          <div className="min-w-0 max-w-sm space-y-0.5">
                            <h5 
                              className="font-semibold text-zinc-900 text-[13px] sm:text-xs truncate"
                              dangerouslySetInnerHTML={{ __html: proj.alt || (proj as any).title || "Untitled Item" }}
                            />
                            {proj.client && (
                              <p className="text-[12px] sm:text-[11px] text-zinc-500 truncate">
                                Client: <span className="font-medium text-zinc-700" dangerouslySetInnerHTML={{ __html: proj.client }} />
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Category / Subcategory Badge */}
                      <td className="py-3.5 px-4 hidden sm:table-cell">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {proj.tag && (
                            <span className="px-2 py-0.5 rounded-md bg-zinc-100 text-zinc-700 text-[11px] sm:text-[10px] font-medium border border-zinc-200/60">
                              {proj.tag}
                            </span>
                          )}
                          {proj.subcategory && (
                            <span className="px-1.5 py-0.5 rounded-md bg-[#267298]/8 text-[#267298] text-[11px] sm:text-[10px] font-medium">
                              {proj.subcategory}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Action Buttons */}
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => deleteProject(idx)}
                            className={BTN_GHOST_DELETE}
                            title="Remove from featured"
                          >
                            <Trash2 size={12} />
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

        {/* ── EXPLORE OTHER SERVICES ────────────────────────── */}
        <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-6">
          <SectionHeader
            eyebrow="Explore Other Services"
            title="Explore Other Services Header"
            description="Headline and description shown above the other-services carousel. The last word of a plain-text title is highlighted in the blue shimmer."
          />
          <FieldGrid cols={2}>
            <RichInputField
              label="Section Title"
              helperText="Left-aligned headline (last word is highlighted)"
              value={formValues.remainingTitle}
              isActive={activeFieldKey === "remainingTitle"}
              onFocus={() => setActiveFieldKey("remainingTitle")}
              onChange={(val) => updateField("remainingTitle", val)}
              placeholder="Explore Other Services"
            />
            <RichInputField
              label="Section Description"
              helperText="Paragraph displayed on the right side of the title"
              value={formValues.remainingSubtitle}
              isActive={activeFieldKey === "remainingSubtitle"}
              onFocus={() => setActiveFieldKey("remainingSubtitle")}
              onChange={(val) => updateField("remainingSubtitle", val)}
              placeholder="Explore more of Pixelogik's media production services..."
            />
          </FieldGrid>
        </div>

        {/* ── SECTION 6: FAQ ACCORDION ────────────────────────── */}
        <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-6">
          <SectionHeader
            eyebrow="Section 6 · FAQ"
            title="Frequently Asked Questions"
            description="Manage common inquiries and expert responses regarding this specific service offering."
            action={
              <button
                type="button"
                onClick={openAddFaq}
                className={BTN_PRIMARY}
              >
                <Plus size={15} />
                <span>Add FAQ Item</span>
              </button>
            }
          />

          <FieldGrid cols={2}>
            <RichInputField
              label="FAQ Eyebrow Label"
              helperText="Small uppercase tag above the title"
              value={formValues.faqEyebrow}
              isActive={activeFieldKey === "faqEyebrow"}
              onFocus={() => setActiveFieldKey("faqEyebrow")}
              onChange={(val) => updateField("faqEyebrow", val)}
              placeholder="FAQ'S"
            />
            <RichInputField
              label="FAQ Headline Title"
              helperText="Main heading for the FAQ accordion section"
              value={formValues.faqTitle}
              isActive={activeFieldKey === "faqTitle"}
              onFocus={() => setActiveFieldKey("faqTitle")}
              onChange={(val) => updateField("faqTitle", val)}
              placeholder="Frequently Asked Questions"
            />
          </FieldGrid>

          {/* FAQs List */}
          <div className="space-y-3 pt-2">
            {faqItems.length === 0 ? (
              <div className="py-10 text-center border-2 border-dashed border-zinc-200 rounded-xl text-zinc-400 text-[13px] sm:text-xs">
                No FAQ items configured yet. Click &quot;Add FAQ Item&quot; to create one.
              </div>
            ) : (
              faqItems.map((item, idx) => (
                <div
                  key={item.id || idx}
                  {...getFaqRowProps(idx)}
                  className={`bg-zinc-50 border border-zinc-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 group ${getFaqRowProps(idx).className}`}
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <GripVertical size={14} className="text-zinc-300 group-hover:text-zinc-500 shrink-0 mt-1" aria-label="Drag to reorder" />
                    <span className="w-5 h-5 rounded bg-[#267298]/10 text-[#267298] font-bold text-[13px] sm:text-xs flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="font-semibold text-zinc-900 text-[15px] sm:text-sm">{item.question || "Untitled Question"}</p>
                      <p className="text-[13px] sm:text-xs text-zinc-500 line-clamp-2 leading-relaxed">{item.answer}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 self-end md:self-center">
                    <button
                      type="button"
                      onClick={() => openEditFaq(item, idx)}
                      className={BTN_GHOST_EDIT}
                    >
                      <Pencil size={12} />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteFaq(idx)}
                      className={BTN_GHOST_DELETE}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* ── SECTION 7: GLOBAL CALL TO ACTION BANNER NOTICE ── */}
        <div className="bg-gradient-to-r from-blue-50/70 to-indigo-50/50 border border-[#267298]/20 rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-[#267298]/10 text-[#267298] flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
              <Megaphone size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-[15px] sm:text-base font-semibold text-zinc-900">Section 7 · Global Call to Action Banner</h3>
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

        {/* ── SECTION 8: SEO & SOCIAL SHARING ─────────────────── */}
        <SeoSection
          eyebrow="Section 8"
          values={formValues}
          onChange={updateField}
          pagePath={`/services/${slugInput || slug}`}
          defaultTitle={`${stripHtmlAndEntities(formValues.heroTitle || slug).replace(/\n/g, " ")} | Pixelogik`}
          defaultDescription="Media Production Services in UAE"
          uploadFolder="services/seo"
        />

      </form>

      {/* ── MODAL: SUB-OFFERING ────────────────────────────── */}
      {mounted && isSubModalOpen && (
        <div className="fixed inset-0 z-[999999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl border border-zinc-100 max-w-2xl w-full overflow-hidden my-6 animate-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100">
              <div>
                <h3 className="text-[18px] sm:text-base font-semibold text-zinc-900">
                  {subModalMode === "add" ? "Add Sub-Offering Deliverable" : "Edit Sub-Offering Deliverable"}
                </h3>
                <p className="text-[13px] sm:text-xs text-zinc-400 mt-0.5">
                  Customize title, description, cover image, and deliverables tags.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsSubModalOpen(false)}
                className="text-zinc-400 hover:text-zinc-700 p-1.5 rounded-lg hover:bg-zinc-100 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Sticky Rich Text Toolbar inside Modal */}
            <ModalToolbar currentLabel={modalActiveField === "title" ? "Offering Title" : "Description"} />

            <div className="p-6 overflow-y-auto space-y-4 text-[13px] sm:text-xs">
              <ModalRichInputField
                label="Offering Title"
                required
                value={subModalData.title}
                isActive={modalActiveField === "title"}
                error={subModalErrors.title}
                placeholder="e.g. Corporate Video Production"
                onFocus={() => {
                  setModalActiveField("title");
                  saveModalSelection();
                }}
                onChange={(html) => {
                  saveModalSelection();
                  if (subModalErrors.title) setSubModalErrors({});
                  setSubModalData((prev) => ({ ...prev, title: html }));
                }}
              />

              <ModalRichInputField
                label="Description"
                value={subModalData.description}
                isActive={modalActiveField === "description"}
                rows={3}
                placeholder="Enter full detailed description of this offering"
                onFocus={() => {
                  setModalActiveField("description");
                  saveModalSelection();
                }}
                onChange={(html) => {
                  saveModalSelection();
                  setSubModalData((prev) => ({ ...prev, description: html }));
                }}
              />

              {/* ── SUB-OFFERING COVER IMAGE UPLOAD WITH COMPRESSION ── */}
              <div className="space-y-2">
                <input
                  ref={subModalFileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/jpg"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleSubModalFileUpload(f);
                  }}
                  className="hidden"
                />

                <div className="flex items-center justify-between">
                  <div>
                    <label className="font-semibold text-zinc-700 text-sm">Cover Image</label>
                    <p className="text-[11px] text-zinc-500">Auto-compressed to WebP & uploaded to Firebase</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => subModalFileInputRef.current?.click()}
                    disabled={subModalUploadStatus === "compressing" || subModalUploadStatus === "uploading"}
                    className="inline-flex items-center gap-1.5 h-7 px-2.5 bg-white hover:bg-zinc-100 text-zinc-700 text-xs font-semibold rounded-lg border border-zinc-200 shadow-2xs transition-all active:scale-95 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                  >
                    {subModalUploadStatus === "compressing" ? (
                      <>
                        <Sparkles size={12} className="text-amber-500 animate-spin" />
                        <span className="text-amber-600">Compressing...</span>
                      </>
                    ) : subModalUploadStatus === "uploading" ? (
                      <>
                        <Loader2 size={12} className="text-[#267298] animate-spin" />
                        <span className="text-[#267298]">{subModalUploadProgress}%</span>
                      </>
                    ) : (
                      <>
                        <Upload size={12} className="text-[#267298]" />
                        <span>{subModalData.image ? "Change Photo" : "Upload Photo"}</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Error Banner */}
                {subModalUploadError && (
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                    <AlertCircle size={13} className="shrink-0 text-amber-600" />
                    <span className="flex-1">{subModalUploadError}</span>
                  </div>
                )}

                {/* Compression Progress */}
                {subModalUploadStatus === "compressing" && (
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-700 text-xs font-medium animate-pulse">
                    <Sparkles size={13} className="animate-spin text-amber-500" />
                    <span>Optimizing & compressing image...</span>
                  </div>
                )}

                {/* Upload Progress Bar */}
                {subModalUploadStatus === "uploading" && (
                  <div className="space-y-1.5 p-2 rounded-lg bg-[#267298]/10 border border-[#267298]/20">
                    <div className="flex items-center justify-between text-xs text-[#267298] font-medium">
                      <span className="flex items-center gap-1.5">
                        <Loader2 size={12} className="animate-spin" /> Uploading to Firebase...
                      </span>
                      <span>{subModalUploadProgress}%</span>
                    </div>
                    <div className="w-full bg-zinc-200 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-[#267298] h-full transition-all duration-200"
                        style={{ width: `${subModalUploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Upload Success Badge */}
                {subModalUploadStatus === "completed" && (
                  <div className="flex items-center gap-1.5 p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
                    <CheckCircle2 size={13} className="text-emerald-600 shrink-0" />
                    <span>
                      Photo compressed & uploaded successfully
                      {subModalUploadStats && subModalUploadStats.compressedSize > 0 && (
                        <span className="ml-1 text-emerald-700 font-semibold">
                          (Final size: {subModalUploadStats.compressedSize >= 1024 * 1024
                            ? `${(subModalUploadStats.compressedSize / (1024 * 1024)).toFixed(1)} MB`
                            : `${Math.round(subModalUploadStats.compressedSize / 1024)} KB`})
                        </span>
                      )}
                    </span>
                  </div>
                )}

                {/* Image Preview / Empty Dropzone */}
                {subModalData.image ? (
                  <div className="relative aspect-video w-full max-h-48 rounded-xl overflow-hidden border border-zinc-200 bg-zinc-900 shadow-sm flex items-center justify-center group">
                    <img
                      src={subModalData.image}
                      alt="Cover Preview"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setSubModalData({ ...subModalData, image: "" });
                        setSubModalUploadStats(null);
                      }}
                      className="absolute top-2 right-2 w-6 h-6 rounded-md bg-black/60 hover:bg-red-600 text-white flex items-center justify-center transition-colors shadow-sm cursor-pointer"
                      title="Remove image"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ) : (
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const dropped = e.dataTransfer.files?.[0];
                      if (dropped) handleSubModalFileUpload(dropped);
                    }}
                    onClick={() => subModalFileInputRef.current?.click()}
                    className="border-2 border-dashed border-zinc-300 hover:border-[#267298] rounded-xl p-5 text-center bg-zinc-50 hover:bg-zinc-100/80 cursor-pointer transition-all duration-200 group flex flex-col items-center justify-center gap-1.5"
                  >
                    <div className="w-10 h-10 rounded-full bg-[#267298]/10 text-[#267298] flex items-center justify-center group-hover:scale-105 transition-transform">
                      <UploadCloud size={20} />
                    </div>
                    <p className="font-semibold text-zinc-700 text-xs">
                      <span className="text-[#267298] underline">Click to upload photo</span> or drag and drop
                    </p>
                    <p className="text-[11px] text-zinc-400">
                      JPG, PNG, WEBP (Auto-compressed to WebP)
                    </p>
                  </div>
                )}

                <AltTextField
                  label="Cover Photo Alt Text"
                  value={subModalData.alt || ""}
                  onChange={(val) => setSubModalData({ ...subModalData, alt: val })}
                />
              </div>

              <div className="space-y-2">
                <label className="font-semibold text-zinc-700">Includes / Deliverables Tags</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={subTagInput}
                    onChange={(e) => setSubTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && subTagInput.trim()) {
                        e.preventDefault();
                        if (!subModalData.includes.includes(subTagInput.trim())) {
                          setSubModalData({ ...subModalData, includes: [...subModalData.includes, subTagInput.trim()] });
                        }
                        setSubTagInput("");
                      }
                    }}
                    placeholder="Type tag and click Add or press Enter"
                    className="flex-1 px-3.5 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-[13px] sm:text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#267298]/15 focus:border-[#267298]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (subTagInput.trim() && !subModalData.includes.includes(subTagInput.trim())) {
                        setSubModalData({ ...subModalData, includes: [...subModalData.includes, subTagInput.trim()] });
                        setSubTagInput("");
                      }
                    }}
                    className={BTN_PRIMARY}
                  >
                    Add Tag
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {(subModalData.includes || []).map((tag, tIdx) => (
                    <span
                      key={tIdx}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-zinc-100 text-zinc-800 rounded-lg text-[13px] sm:text-xs"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() =>
                          setSubModalData({
                            ...subModalData,
                            includes: subModalData.includes.filter((_, i) => i !== tIdx),
                          })
                        }
                        className="text-zinc-400 hover:text-red-500 cursor-pointer"
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-zinc-50 border-t border-zinc-100 flex items-center justify-end gap-3">
              <button type="button" onClick={() => setIsSubModalOpen(false)} className={BTN_SECONDARY}>
                Cancel
              </button>
              <button type="button" onClick={saveSubOfferingModal} className={BTN_PRIMARY}>
                {subModalMode === "add" ? "Add Sub-Offering" : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: PORTFOLIO SHOWCASE PICKER ────────────────── */}
      {mounted && isPortfolioPickerOpen && (() => {
        const categories = ["All", ...Array.from(new Set(allPortfolioList.map((p) => p.category).filter(Boolean)))];
        const filteredPortfolio = allPortfolioList.filter((item) => {
          const matchesCategory = portfolioCategoryFilter === "All" || item.category === portfolioCategoryFilter;
          const query = portfolioSearchQuery.toLowerCase().trim();
          const matchesQuery =
            !query ||
            (item.title && item.title.toLowerCase().includes(query)) ||
            (item.client && item.client.toLowerCase().includes(query)) ||
            (item.category && item.category.toLowerCase().includes(query)) ||
            (item.subcategory && item.subcategory.toLowerCase().includes(query));
          return matchesCategory && matchesQuery;
        });

        return (
          <div className="fixed inset-0 z-[999999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
            <div className="bg-white rounded-2xl shadow-2xl border border-zinc-100 max-w-4xl w-full overflow-hidden my-6 animate-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
              {/* Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100">
                <div>
                  <h3 className="text-[18px] sm:text-base font-semibold text-zinc-900">
                    Select Showcase Items from Portfolio
                  </h3>
                  <p className="text-[13px] sm:text-xs text-zinc-400 mt-0.5">
                    Click items to toggle selection for this service page ({selectedPortfolioIds.size} selected).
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
                    No portfolio items match your filter criteria.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                    {filteredPortfolio.map((item) => {
                      const isSelected = selectedPortfolioIds.has(String(item.id));
                      return (
                        <div
                          key={item.id}
                          onClick={() => togglePortfolioItemSelection(item)}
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
                  >
                    <Check size={14} />
                    <span>Apply Selection ({selectedPortfolioIds.size})</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ── MODAL: FAQ ITEM ────────────────────────────────── */}
      {mounted && isFaqModalOpen && (
        <div className="fixed inset-0 z-[999999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl border border-zinc-100 max-w-lg w-full overflow-hidden my-6 animate-in zoom-in-95 duration-150 flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100">
              <h3 className="text-[18px] sm:text-base font-semibold text-zinc-900">
                {faqModalMode === "add" ? "Add FAQ Item" : "Edit FAQ Item"}
              </h3>
              <button
                type="button"
                onClick={() => setIsFaqModalOpen(false)}
                className="text-zinc-400 hover:text-zinc-700 p-1.5 rounded-lg hover:bg-zinc-100 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <ModalToolbar currentLabel={modalActiveField} />

            <div className="p-6 space-y-4 text-[13px] sm:text-xs">
              <ModalRichInputField
                label="Question"
                required
                value={faqModalData.question}
                isActive={modalActiveField === "question"}
                error={faqModalErrors.question}
                placeholder="e.g. What is the typical production timeline?"
                className="font-semibold"
                onFocus={() => {
                  setModalActiveField("question");
                  saveModalSelection();
                }}
                onChange={(html) => {
                  saveModalSelection();
                  if (faqModalErrors.question) setFaqModalErrors((prev) => ({ ...prev, question: undefined }));
                  setFaqModalData((prev) => ({ ...prev, question: html }));
                }}
              />

              <ModalRichInputField
                label="Answer"
                required
                value={faqModalData.answer}
                isActive={modalActiveField === "answer"}
                error={faqModalErrors.answer}
                rows={3}
                placeholder="Enter full detailed answer for this question"
                onFocus={() => {
                  setModalActiveField("answer");
                  saveModalSelection();
                }}
                onChange={(html) => {
                  saveModalSelection();
                  if (faqModalErrors.answer) setFaqModalErrors((prev) => ({ ...prev, answer: undefined }));
                  setFaqModalData((prev) => ({ ...prev, answer: html }));
                }}
              />
            </div>

            <div className="px-6 py-4 bg-zinc-50 border-t border-zinc-100 flex items-center justify-end gap-3">
              <button type="button" onClick={() => setIsFaqModalOpen(false)} className={BTN_SECONDARY}>
                Cancel
              </button>
              <button type="button" onClick={saveFaqModal} className={BTN_PRIMARY}>
                {faqModalMode === "add" ? "Add FAQ" : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: EXACT FRAME SELECTOR / VIDEO SCRUBBER ── */}
    </div>
  );
}
