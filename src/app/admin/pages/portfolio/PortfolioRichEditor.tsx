"use client";
import { useDragReorder, arrayMove } from "@/hooks/useDragReorder";

import { DraftPublishButtons, DraftBadge } from "@/components/admin/DraftPublishButtons";
import { useUnsavedGuard } from "@/components/admin/UnsavedChangesGuard";
import React, { useState, useRef, useEffect, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import { 
  ArrowLeft, Save, Check, Bold, Italic, Underline, 
  Strikethrough, AlignLeft, AlignCenter, AlignRight, AlignJustify, 
  List, ListOrdered, Link as LinkIcon, Unlink, Undo, Redo, 
  Palette, Highlighter, Plus, Pencil, Trash2, X, Sparkles, Film, 
  GripVertical, Quote, Code, Eraser, Video, Layers, 
  ExternalLink, Pilcrow, ChevronDown, AlertCircle,
  Megaphone, Eye, CheckCircle2, ArrowUpRight,
  Indent,
  Outdent,
} from "lucide-react";
import { savePortfolioContent } from "./actions";
import VideoUrlInput from "@/components/admin/VideoUrlInput";
import VideoPosterField from "@/components/admin/VideoPosterField";
import AltTextField from "@/components/admin/AltTextField";
import { resolveVideoSource } from "@/lib/media/video";
import { stripHtmlAndEntities } from "@/lib/text/richText";
import { handlePlainTextPaste } from "@/lib/text/plainPaste";
import SeoSection from "@/components/admin/SeoSection";
import { seoToFormValues } from "@/lib/seo/seo";

function HeroTableThumbnail({ project }: { project: any }) {
  const [imgFailed, setImgFailed] = useState(false);
  const rawThumb = (project.thumbnail || "").trim();
  const rawVid = (project.videoUrl || project.vimeoEmbedUrl || "").trim();
  const vInfo = rawVid ? resolveVideoSource(rawVid) : null;

  if (rawThumb && !imgFailed) {
    return (
      <div className="w-16 h-10 rounded-lg overflow-hidden bg-zinc-900 relative border border-zinc-200 shrink-0 shadow-2xs">
        <img
          src={rawThumb}
          alt={project.title ? project.title.replace(/<[^>]*>/g, "") : "Thumbnail"}
          className="w-full h-full object-cover"
          onError={() => setImgFailed(true)}
        />
      </div>
    );
  }

  if (vInfo) {
    if (vInfo.thumbnailUrl) {
      return (
        <div className="w-16 h-10 rounded-lg overflow-hidden bg-zinc-900 relative border border-zinc-200 shrink-0 shadow-2xs">
          <img
            src={vInfo.thumbnailUrl}
            alt="Video Poster"
            className="w-full h-full object-cover"
          />
        </div>
      );
    }
    const videoSrc = vInfo.normalizedUrl.startsWith("http://") || vInfo.normalizedUrl.startsWith("https://")
      ? `/api/video-proxy?url=${encodeURIComponent(vInfo.normalizedUrl)}#t=0.5`
      : `${vInfo.normalizedUrl}#t=0.5`;
    return (
      <div className="w-16 h-10 rounded-lg overflow-hidden bg-zinc-900 relative border border-zinc-200 shrink-0 shadow-2xs">
        <video
          src={videoSrc}
          preload="metadata"
          muted
          playsInline
          className="w-full h-full object-cover pointer-events-none"
        />
      </div>
    );
  }

  return (
    <div className="w-16 h-10 rounded-lg overflow-hidden bg-zinc-100 relative border border-zinc-200 flex items-center justify-center text-zinc-400 shrink-0">
      <Film size={14} className="text-[#267298]" />
    </div>
  );
}

// Default Hero Projects
const DEFAULT_HERO_PROJECTS = [
  {
    id: 1,
    title: "Brand Storytelling",
    description: "We transform bold ideas into cinematic visuals that captivate and convert. From concept to final cut, your story deserves to be seen in full definition.",
    videoUrl: "https://player.vimeo.com/progressive_redirect/playback/1237202703/rendition/1080p/file.mp4%20%281080p%29.mp4?loc=external&signature=f4e1ace8fa435871988563e8e256579d6bf345ba9f504913beb44d4728f5d965",
    thumbnail: "/images/portfolio/hero-thumb-1.webp",
  },
  {
    id: 2,
    title: "Commercial Production",
    description: "Dynamic urban activations and immersive multimedia experiences that engage communities and elevate brand awareness across the region.",
    videoUrl: "https://player.vimeo.com/progressive_redirect/playback/1234629469/rendition/1080p/file.mp4%20%281080p%29.mp4?loc=external&signature=0bf3cd0ca68f980aae9e7cfc5deabbf36bdcf10e433935069f0cfea881a79607",
    thumbnail: "/images/portfolio/hero-thumb-2.webp",
  },
  {
    id: 3,
    title: "Event Highlights",
    description: "Precision-captured aerial spectacles and defense event coverage showcasing cutting-edge innovation and high-speed maneuvers.",
    videoUrl: "https://player.vimeo.com/progressive_redirect/playback/1202810017/rendition/1080p/file.mp4%20%281080p%29.mp4?loc=external&signature=cb723608e2706f4d7f921de0ff0dc55d7144668c4adbe7622ba8ec8b10398854",
    thumbnail: "/images/portfolio/hero-thumb-3.webp",
  },
  {
    id: 4,
    title: "Creative Visuals",
    description: "World-class architectural exhibition visual production and interactive lighting installations for premier global summits.",
    videoUrl: "https://player.vimeo.com/progressive_redirect/playback/1237202609/rendition/1080p/file.mp4%20%281080p%29.mp4?loc=external&signature=ff53ff69e141d685c170a500f2498a3017a56db5d5afabfd8e2aa2864ab5f9db",
    thumbnail: "/images/portfolio/hero-thumb-4.webp",
  },
  {
    id: 5,
    title: "Cinematic Showcase",
    description: "Captivating documentary cinematography and grand-scale stage productions capturing every monumental moment in breathtaking detail.",
    videoUrl: "https://player.vimeo.com/progressive_redirect/playback/1237202299/rendition/1080p/file.mp4%20%281080p%29.mp4?loc=external&signature=581357343b2c36aeebcd521fb327a9a9a3b9ba8c7756fd95262684e33c7a205b",
    thumbnail: "/images/portfolio/hero-thumb-5.webp",
  }
];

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
  introTitle: { section: "Narrative Intro", label: "Intro Section Title" },
  introNarrative: { section: "Narrative Intro", label: "Overview Narrative Paragraph" },
  introPrimaryBtnText: { section: "Narrative Intro", label: "Primary Button Label (Explore Our Work)" },
  introPrimaryBtnLink: { section: "Narrative Intro", label: "Primary Button Destination Link", isUrlOrSlug: true },
  introBtnText: { section: "Narrative Intro", label: "Secondary Button Label (Discuss Your Project)" },
  introBtnLink: { section: "Narrative Intro", label: "Secondary Button Destination Link", isUrlOrSlug: true },
};

const BTN_PRIMARY = "inline-flex items-center gap-2 h-9 px-4 bg-[#267298] text-white text-[15px] sm:text-sm font-medium rounded-xl hover:bg-[#1a4f6a] transition-all active:scale-95 shrink-0 shadow-sm cursor-pointer";
const BTN_PRIMARY_SUCCESS = "inline-flex items-center gap-2 h-9 px-4 bg-emerald-600 text-white text-[15px] sm:text-sm font-medium rounded-xl hover:bg-emerald-700 transition-all active:scale-95 shrink-0 shadow-sm cursor-pointer";
const BTN_SECONDARY = "inline-flex items-center gap-2 h-9 px-4 text-[15px] sm:text-sm font-medium text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all active:scale-95 shrink-0 cursor-pointer";
const BTN_GHOST_EDIT = "inline-flex items-center gap-1.5 h-8 px-3 text-[13px] sm:text-xs font-medium text-[#267298] border border-[#267298]/20 rounded-lg hover:bg-[#267298]/5 transition-all active:scale-95 cursor-pointer";
const BTN_GHOST_DELETE = "inline-flex items-center gap-1.5 h-8 px-3 text-[13px] sm:text-xs font-medium text-red-600 border border-red-100 rounded-lg hover:bg-red-50 transition-all active:scale-95 cursor-pointer";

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

export function SectionHeader({
  eyebrow,
  title,
  description,
  action,
  border = true,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  border?: boolean;
}) {
  return (
    <div className={`flex flex-col sm:flex-row sm:items-start justify-between gap-4 ${border ? 'pb-6 border-b border-zinc-100' : ''}`}>
      <div>
        <p className="text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 mb-1">{eyebrow}</p>
        <h2 className="text-[18px] sm:text-lg font-semibold text-zinc-900">{title}</h2>
        {description && <p className="text-[14px] sm:text-sm text-zinc-500 mt-1 max-w-2xl">{description}</p>}
      </div>
      {action && <div className="shrink-0 sm:mt-1">{action}</div>}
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
  return <div className={`grid ${colClass} gap-5`}>{children}</div>;
}

export function RichInputField({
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
  const contentRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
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

  const baseInput = `w-full bg-zinc-50 hover:bg-white focus:bg-white border rounded-xl px-3.5 text-[15px] sm:text-sm text-zinc-900 leading-relaxed focus:outline-none transition-all ${
    isActive
      ? isUrlOrSlug
        ? "border-amber-400 ring-2 ring-amber-400/15 bg-white font-mono text-[13px] sm:text-xs"
        : "border-[#267298] ring-2 ring-[#267298]/15 bg-white"
      : "border-zinc-200 hover:border-zinc-300"
  }`;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 min-h-[22px]">
        <label className={`block text-[15px] sm:text-sm font-medium transition-colors ${isActive ? (isUrlOrSlug ? "text-amber-600" : "text-[#267298]") : "text-zinc-700"}`}>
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
          onPaste={handlePlainTextPaste}
          onKeyDown={handleKeyDown}
          suppressHydrationWarning
          onFocus={onFocus}
          onInput={handleInput}
          onBlur={handleInput}
          onKeyUp={() => { if (onFocus) onFocus(); }}
          onMouseUp={() => { if (onFocus) onFocus(); }}
          className={`${baseInput} py-2.5 prose prose-sm max-w-none empty:before:content-[attr(data-placeholder)] empty:before:text-zinc-400 ${rows > 1 ? "min-h-[100px]" : "min-h-[42px]"}`}
          data-placeholder={placeholder || `Enter ${label.toLowerCase()}…`}
        />
      )}
      {helperText && <p className="text-[13px] sm:text-xs text-zinc-400 leading-normal">{helperText}</p>}
    </div>
  );
}

export function ModalRichInputField({
  label,
  helperText,
  value,
  isActive = false,
  onChange,
  onFocus,
  rows = 1,
  placeholder = "",
  required = false,
  error,
}: {
  label: string;
  helperText?: string;
  value: string;
  isActive?: boolean;
  onChange: (val: string) => void;
  onFocus?: () => void;
  rows?: number;
  placeholder?: string;
  required?: boolean;
  error?: string;
}) {
  const contentRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!contentRef.current) return;
    const currentHtml = contentRef.current.innerHTML;
    const targetHtml = value || "";
    // Avoid resetting if already matching to preserve cursor during rich editing
    if (currentHtml !== targetHtml) {
      // If content was cleared externally or newly set
      if (!targetHtml && currentHtml !== "") {
        contentRef.current.innerHTML = "";
      } else if (targetHtml && currentHtml === "") {
        contentRef.current.innerHTML = targetHtml;
      } else if (currentHtml !== targetHtml && document.activeElement !== contentRef.current) {
        contentRef.current.innerHTML = targetHtml;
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
      <div className="flex items-center justify-between gap-2 min-h-[20px]">
        <label className={`block text-[13px] sm:text-xs font-semibold uppercase tracking-wider transition-colors ${error ? "text-red-600" : isActive ? "text-[#267298]" : "text-zinc-600"}`}>
          {label}
          {required && <span className="text-red-500 font-bold ml-1" title="Required">*</span>}
        </label>
      </div>
      <div
        ref={contentRef}
        contentEditable
        onPaste={handlePlainTextPaste}
        suppressHydrationWarning
        onFocus={onFocus}
        onInput={handleInput}
        onBlur={handleInput}
        onKeyUp={() => { if (onFocus) onFocus(); }}
        onMouseUp={() => { if (onFocus) onFocus(); }}
        className={`w-full bg-zinc-50 hover:bg-white focus:bg-white border rounded-xl px-3.5 py-2.5 text-[15px] sm:text-sm text-zinc-900 leading-relaxed focus:outline-none transition-all prose prose-sm max-w-none empty:before:content-[attr(data-placeholder)] empty:before:text-zinc-400 ${
          error
            ? "border-red-400 ring-2 ring-red-400/15 bg-white"
            : isActive
            ? "border-[#267298] ring-2 ring-[#267298]/15 bg-white"
            : "border-zinc-200 hover:border-zinc-300"
        } ${rows > 1 ? "min-h-[92px]" : "min-h-[42px]"}`}
        data-placeholder={placeholder || `Enter ${label.toLowerCase()}…`}
      />
      {error ? (
        <p className="text-[12px] sm:text-[11px] text-red-500 font-medium leading-normal flex items-center gap-1">
          <AlertCircle size={12} className="shrink-0 text-red-500" />
          <span>{error}</span>
        </p>
      ) : helperText ? (
        <p className="text-[12px] sm:text-[11px] text-zinc-400 leading-normal">{helperText}</p>
      ) : null}
    </div>
  );
}

interface PortfolioRichEditorProps {
  initialContent?: any;
}

export default function PortfolioRichEditor({ initialContent = {} }: PortfolioRichEditorProps) {
  const hero = initialContent?.hero || {};
  const intro = initialContent?.intro || {};

  const existingNarrative = intro.narrative?.trim();
  const initialNarrative =
    !existingNarrative || existingNarrative.startsWith("Explore a selection of Pixelogik")
      ? "Take a closer look at what we create across video production,\nphotography, events, exhibitions, AI visuals and high-end productions.\nExplore our work across different formats, industries and creative approaches."
      : intro.narrative;

  const [formValues, setFormValues] = useState({
    introTitle: intro.title || "Explore What We Create.",
    introNarrative: initialNarrative,
    introPrimaryBtnText: intro.primaryBtnText || "Explore Our Work",
    introPrimaryBtnLink: intro.primaryBtnLink || "#portfolio-showcase",
    introBtnText: intro.btnText || "Discuss Your Project",
    introBtnLink: intro.btnLink || "/contact",
    ...seoToFormValues(initialContent?.seo),
  });

  const [heroProjects, setHeroProjects] = useState<any[]>(
    hero.projects && Array.isArray(hero.projects) && hero.projects.length > 0
      ? hero.projects
      : DEFAULT_HERO_PROJECTS
  );

  const [activeFieldKey, setActiveFieldKey] = useState<string>("introNarrative");
  const [showColorPicker, setShowColorPicker] = useState<boolean>(false);
  const [showHighlightPicker, setShowHighlightPicker] = useState<boolean>(false);
  const [mainShowLinkDialog, setMainShowLinkDialog] = useState<boolean>(false);
  const [mainLinkInputUrl, setMainLinkInputUrl] = useState<string>("https://");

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

  // Hero Project Modal
  const [isHeroModalOpen, setIsHeroModalOpen] = useState(false);
  const [heroModalMode, setHeroModalMode] = useState<"add" | "edit">("edit");
  const [editingHeroProject, setEditingHeroProject] = useState<any>(null);
  const [modalErrors, setModalErrors] = useState<{ title?: string; videoUrl?: string }>({});
  const [capturedTimestamp, setCapturedTimestamp] = useState<number | null>(null);

  // Modal Rich Editor State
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
    if (!showColorPicker && !showHighlightPicker && !modalShowColorPicker && !modalShowHighlightPicker) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest?.(".color-picker-dropdown") && !target.closest?.(".highlight-picker-dropdown") && !target.closest?.(".toolbar-color-btn") && !target.closest?.(".toolbar-highlight-btn")) {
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

  const applyHeading = (tag: string) => { executeCommand("formatBlock", tag); };
  const applyParagraph = () => { executeCommand("formatBlock", "<p>"); };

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

      formData.set("heroProjectsJson", JSON.stringify(heroProjects));

      const result = await savePortfolioContent(formData, mode);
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

  // ── Modal Selection Helpers & Commands ───────────────────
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
    setTimeout(updateActiveFormats, 10);
  };

  const applyModalHeading = (tag: string) => { executeModalCommand("formatBlock", tag); };
  const applyModalParagraph = () => { executeModalCommand("formatBlock", "<p>"); };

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
  const applyModalColor = (color: string) => { executeModalCommand("foreColor", color); setModalShowColorPicker(false); };
  const applyModalHighlight = (color: string) => { executeModalCommand("hiliteColor", color); setModalShowHighlightPicker(false); };

  const openModalLinkDialog = () => {
    saveModalSelection();
    setModalShowLinkDialog(true);
    setModalShowColorPicker(false);
    setModalShowHighlightPicker(false);
  };

  const applyModalCustomLink = (url: string) => {
    restoreModalSelection();
    if (url && url.trim()) { executeModalCommand("createLink", url.trim()); }
    setModalShowLinkDialog(false);
  };

  /* ── MODAL TOOLBAR ────────────────────────────────────────── */
  const ModalToolbar = () => {
    const fieldLabels: Record<string, string> = {
      title: "Project Title",
      description: "Project Description",
    };
    const currentLabel = fieldLabels[modalActiveField] || modalActiveField;

    return (
      <div className="px-5 py-2.5 bg-zinc-50 border-b border-zinc-100 shrink-0">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#267298] animate-pulse" />
            <span className="text-[12px] sm:text-[11px] text-zinc-400">
              Active field: <span className="font-semibold text-zinc-700">{currentLabel}</span>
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
            {(['h1','h2','h3','h4','h5','h6'] as const).map(tag => (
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
                <div className="absolute left-0 top-full mt-1.5 p-3 bg-white rounded-xl shadow-xl border border-zinc-100 z-50 w-52 animate-in fade-in zoom-in-95">
                  <p className="text-[11px] sm:text-[10px] font-semibold text-zinc-400 uppercase tracking-widest mb-2">Colors</p>
                  <div className="grid grid-cols-3 gap-1.5 mb-3">
                    {PRESET_COLORS.map(c => (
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
                <div className="absolute left-0 top-full mt-1.5 p-2.5 bg-white rounded-xl shadow-xl border border-zinc-100 z-50 w-44 animate-in fade-in zoom-in-95">
                  <p className="text-[11px] sm:text-[10px] font-semibold text-zinc-400 uppercase tracking-widest mb-2">Highlight</p>
                  <div className="grid grid-cols-2 gap-1">
                    {PRESET_HIGHLIGHTS.map(h => (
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
                  <p className="text-[13px] sm:text-xs font-semibold text-zinc-800 mb-2">Insert Link</p>
                  <input
                    type="text"
                    value={modalLinkInputUrl}
                    onChange={(e) => setModalLinkInputUrl(e.target.value)}
                    placeholder="https://... or /contact"
                    className="w-full px-3 py-2 text-[13px] sm:text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#267298]/20 focus:border-[#267298] font-mono text-zinc-800 mb-2.5"
                    autoFocus
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button type="button" onClick={() => setModalShowLinkDialog(false)} className="h-8 px-3 text-[13px] sm:text-xs font-medium text-zinc-600 hover:bg-zinc-100 rounded-lg cursor-pointer">Cancel</button>
                    <button type="button" onClick={() => applyModalCustomLink(modalLinkInputUrl)} className="h-8 px-3 text-[13px] sm:text-xs font-semibold bg-[#267298] text-white hover:bg-[#1a4f6a] rounded-lg cursor-pointer">Apply</button>
                  </div>
                </div>
              )}
            </div>
            <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); executeModalCommand("unlink"); }} title="Remove Link"><Unlink size={13} /></ToolbarBtn>
            <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); executeModalCommand("removeFormat"); }} title="Clear Formatting" className="text-red-500 hover:text-red-700 cursor-pointer"><Eraser size={13} /></ToolbarBtn>
          </ToolbarGroup>
        </div>
      </div>
    );
  };

  // Hero Project Modal Handlers
  const handleOpenAddHeroModal = () => {
    setHeroModalMode("add");
    setModalActiveField("title");
    setModalShowColorPicker(false);
    setModalShowHighlightPicker(false);
    setModalShowLinkDialog(false);
    setModalErrors({});
    setCapturedTimestamp(null);
    setEditingHeroProject({
      id: Date.now(),
      title: "",
      description: "",
      videoUrl: "",
      thumbnail: "",
    });
    setIsHeroModalOpen(true);
  };

  const handleOpenEditHeroModal = (index: number) => {
    setHeroModalMode("edit");
    setModalActiveField("title");
    setModalShowColorPicker(false);
    setModalShowHighlightPicker(false);
    setModalShowLinkDialog(false);
    setModalErrors({});
    setCapturedTimestamp(null);
    setEditingHeroProject({ ...heroProjects[index], _index: index });
    setIsHeroModalOpen(true);
  };

  const handleSaveHeroProjectModal = () => {
    if (!editingHeroProject) return;

    const plainTitle = (editingHeroProject.title || "")
      .replace(/<[^>]*>/g, "")
      .replace(/&nbsp;/g, " ")
      .trim();
    const rawVideoUrl = (editingHeroProject.videoUrl || editingHeroProject.vimeoEmbedUrl || "").trim();

    const errors: { title?: string; videoUrl?: string } = {};
    if (!plainTitle) {
      errors.title = "Project title is required.";
    }
    if (!rawVideoUrl) {
      errors.videoUrl = "Video URL is required.";
    }

    if (Object.keys(errors).length > 0) {
      setModalErrors(errors);
      if (errors.title) {
        setModalActiveField("title");
      } else if (errors.videoUrl) {
        setModalActiveField("videoUrl");
      }
      return;
    }

    setModalErrors({});
    setHasUnsavedChanges(true);
    if (heroModalMode === "add") {
      setHeroProjects(prev => [{ ...editingHeroProject, id: Date.now() }, ...prev]);
    } else {
      setHeroProjects(prev => {
        const next = [...prev];
        const idx = editingHeroProject._index ?? next.findIndex(p => p.id === editingHeroProject.id);
        if (idx >= 0) next[idx] = editingHeroProject;
        return next;
      });
    }
    setIsHeroModalOpen(false);
  };

  const handleDeleteHeroProject = (index: number) => {
    if (confirm("Are you sure you want to remove this project from the hero slider?")) {
      setHasUnsavedChanges(true);
      setHeroProjects(prev => prev.filter((_, i) => i !== index));
    }
  };

  const { getRowProps: getHeroRowProps } = useDragReorder((from, to) => {
    if (from === to) return;
    setHasUnsavedChanges(true);
    setHeroProjects(prev => arrayMove(prev, from, to));
  });

  const currentFieldMeta = FIELD_META[activeFieldKey] || { section: "Portfolio Page", label: "Selected Element" };
  const isCurrentFieldUrl = currentFieldMeta.isUrlOrSlug;

  return (
    <div className="space-y-8 pb-20 animate-in fade-in duration-300">
      
      {/* ── 1. PAGE HEADER ──────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link href="/admin/pages" className="inline-flex items-center gap-1.5 text-[15px] sm:text-sm text-zinc-400 hover:text-zinc-700 mb-3 transition-colors">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
            Back to Pages
          </Link>
          <h1 className="text-[20px] sm:text-2xl font-semibold text-zinc-900 tracking-tight">Portfolio Page Editor</h1>
          <p className="text-[15px] sm:text-sm text-zinc-500 mt-1">Edit all text, links and media across the Portfolio page. Select text in any field to format it with the editor toolbar.</p>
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
          <DraftBadge show={hasDraft && !hasUnsavedChanges} savedAt={draftSavedAt} />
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
                <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); saveCurrentSelection(); setShowColorPicker(!showColorPicker); setShowHighlightPicker(false); }} title="Text Color" className="gap-1 text-[13px] sm:text-xs font-medium px-2">
                  <Palette size={13} className="text-[#267298]" /><span>Color</span><ChevronDown size={10} />
                </ToolbarBtn>
                {showColorPicker && (
                  <div className="absolute left-0 top-full mt-2 p-3 bg-white rounded-xl shadow-xl border border-zinc-100 z-50 w-52 animate-in fade-in zoom-in-95">
                    <p className="text-[11px] sm:text-[10px] font-semibold text-zinc-400 uppercase tracking-widest mb-2">Colors</p>
                    <div className="grid grid-cols-3 gap-1.5 mb-3">
                      {PRESET_COLORS.map(c => (
                        <button key={c.value} type="button" onMouseDown={(e) => { e.preventDefault(); applyColor(c.value); }} className="flex items-center gap-1.5 p-1 rounded-lg hover:bg-zinc-50 text-[12px] sm:text-[11px] cursor-pointer">
                          <span className={`w-3 h-3 rounded-full ${c.class} shrink-0`} /><span className="truncate text-zinc-600">{c.label}</span>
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
                <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); saveCurrentSelection(); setShowHighlightPicker(!showHighlightPicker); setShowColorPicker(false); }} title="Highlight" className="gap-1 text-[13px] sm:text-xs font-medium px-2">
                  <Highlighter size={13} className="text-amber-500" /><span>Highlight</span><ChevronDown size={10} />
                </ToolbarBtn>
                {showHighlightPicker && (
                  <div className="absolute left-0 top-full mt-2 p-2.5 bg-white rounded-xl shadow-xl border border-zinc-100 z-50 w-44 animate-in fade-in zoom-in-95">
                    <p className="text-[11px] sm:text-[10px] font-semibold text-zinc-400 uppercase tracking-widest mb-2">Highlight</p>
                    <div className="grid grid-cols-2 gap-1">
                      {PRESET_HIGHLIGHTS.map(h => (
                        <button key={h.value} type="button" onMouseDown={(e) => { e.preventDefault(); applyHighlight(h.value); }} className="flex items-center gap-1.5 p-1 rounded-lg hover:bg-zinc-50 text-[12px] sm:text-[11px] cursor-pointer">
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
                      <button type="button" onClick={() => setMainShowLinkDialog(false)} className="h-8 px-3 text-[13px] sm:text-xs font-medium text-zinc-600 hover:bg-zinc-100 rounded-lg cursor-pointer">Cancel</button>
                      <button type="button" onClick={() => applyMainCustomLink(mainLinkInputUrl)} className="h-8 px-3 text-[13px] sm:text-xs font-semibold bg-[#267298] text-white hover:bg-[#1a4f6a] rounded-lg cursor-pointer">Apply</button>
                    </div>
                  </div>
                )}
              </div>
              <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); executeCommand("unlink"); }} title="Remove Link"><Unlink size={14} /></ToolbarBtn>
              <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); executeCommand("removeFormat"); }} title="Clear Formatting" className="text-red-500 hover:text-red-700 hover:bg-red-50 cursor-pointer"><Eraser size={14} /></ToolbarBtn>
            </ToolbarGroup>

          </div>

          {/* Save All Changes Button placed to the right of editor options */}
          <div className="shrink-0 pl-2">
            <DraftPublishButtons isPending={isPending} pendingMode={pendingMode} savedSuccess={savedSuccess} savedMode={savedMode} onDraft={() => handleFormSubmit("draft")} onPublish={() => handleFormSubmit("publish")} />
          </div>
        </div>
      </div>

      {/* ── 3. FORM SECTIONS ────────────────────────────────── */}
      <form ref={formRef} onSubmit={handleFormSubmit} className="space-y-8">
        
        {/* Hidden inputs for form data preservation */}
        {Object.entries(formValues).map(([k, v]) => (
          <input key={k} type="hidden" name={k} value={v || ""} />
        ))}
        
        {/* ── SECTION 1 · HERO SHOWCASE SLIDER ───────────────── */}
        <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-6">
          <SectionHeader
            eyebrow="Section 1 · Hero Showcase"
            title="Featured Showcase Carousel"
            description="Manage the 5 full-viewport hero projects, persistent HTML5 video streams, high-resolution thumbnail frames, titles, and descriptions."
            action={
              <button
                type="button"
                onClick={handleOpenAddHeroModal}
                className={BTN_PRIMARY}
              >
                <Plus size={15} />
                Add Hero Project
              </button>
            }
          />

          <div className="border border-zinc-100 rounded-xl overflow-hidden shadow-xs">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-zinc-50/70 border-b border-zinc-100">
                  <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 w-12 text-center">#</th>
                  <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 w-24">Thumbnail</th>
                  <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400">Project Details</th>
                  <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 w-56">Video Stream</th>
                  <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 text-right w-28">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-50">
                {heroProjects.map((project, idx) => {
                  const plainTitle = stripHtmlAndEntities(project.title || "Untitled Project");
                  const plainDesc = stripHtmlAndEntities(project.description || "");
                  return (
                    <tr
                      key={project.id || idx}
                      {...getHeroRowProps(idx)}
                      className={`hover:bg-zinc-50/60 transition-colors group ${getHeroRowProps(idx).className}`}
                    >
                      <td className="py-4 px-4 font-mono text-[13px] sm:text-xs text-zinc-400 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <GripVertical size={14} className="text-zinc-300 group-hover:text-zinc-500 shrink-0" aria-label="Drag to reorder" />
                          {String(idx + 1).padStart(2, '0')}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <HeroTableThumbnail project={project} />
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-zinc-900 text-[15px] sm:text-sm">{plainTitle}</span>
                        </div>
                        <p className="text-[13px] sm:text-xs text-zinc-500 mt-1 line-clamp-1 max-w-md">{plainDesc}</p>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-100 text-zinc-700 font-mono text-[12px] sm:text-[11px] max-w-[220px]">
                          <Video size={12} className="text-[#267298] shrink-0" />
                          <span className="truncate">{project.videoUrl || project.vimeoEmbedUrl || "No Video URL"}</span>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEditHeroModal(idx)}
                            className={BTN_GHOST_EDIT}
                            title="Edit Project"
                          >
                            <Pencil size={12} />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteHeroProject(idx)}
                            className={BTN_GHOST_DELETE}
                            title="Delete Project"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {heroProjects.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-[15px] sm:text-sm text-zinc-400">
                      No hero projects added yet. Click "+ Add Hero Project" to create one.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* ── SECTION 2 · NARRATIVE INTRO ────────────────────── */}
        <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-6">
          <SectionHeader
            eyebrow="Section 2 · Narrative Intro"
            title="Overview & Narrative Intro"
            description="Manage the narrative overview copy and call to action button displayed beneath the hero carousel."
          />

          <FieldGrid cols={1}>
            <RichInputField 
              label="Intro Section Title" 
              helperText="Headline displayed prominently above the narrative copy (First 2 words in white, remaining words in shimmer gradient)" 
              value={formValues.introTitle} 
              isActive={activeFieldKey === "introTitle"} 
              isUrlOrSlug={FIELD_META.introTitle?.isUrlOrSlug} 
              onFocus={() => setActiveFieldKey("introTitle")} 
              onChange={(val) => updateField("introTitle", val)} 
              placeholder="Explore What We Create."
            />
          </FieldGrid>

          <FieldGrid cols={1}>
            <RichInputField 
              label="Overview Narrative Paragraph" 
              helperText="Centered copy revealed as the user scrolls into the viewport" 
              value={formValues.introNarrative} 
              isActive={activeFieldKey === "introNarrative"} 
              isUrlOrSlug={FIELD_META.introNarrative?.isUrlOrSlug} 
              onFocus={() => setActiveFieldKey("introNarrative")} 
              onChange={(val) => updateField("introNarrative", val)} 
              rows={3}
              placeholder="Take a closer look at what we create across video production..."
            />
          </FieldGrid>

          <FieldGrid cols={2}>
            <RichInputField 
              label="Primary Button Label (Explore Our Work)" 
              helperText="Left action button with down arrow" 
              value={formValues.introPrimaryBtnText} 
              isActive={activeFieldKey === "introPrimaryBtnText"} 
              isUrlOrSlug={FIELD_META.introPrimaryBtnText?.isUrlOrSlug} 
              onFocus={() => setActiveFieldKey("introPrimaryBtnText")} 
              onChange={(val) => updateField("introPrimaryBtnText", val)} 
              placeholder="Explore Our Work"
            />
            <RichInputField 
              label="Primary Button Link" 
              helperText="Target anchor or URL" 
              value={formValues.introPrimaryBtnLink} 
              isActive={activeFieldKey === "introPrimaryBtnLink"} 
              isUrlOrSlug={FIELD_META.introPrimaryBtnLink?.isUrlOrSlug} 
              onFocus={() => setActiveFieldKey("introPrimaryBtnLink")} 
              onChange={(val) => updateField("introPrimaryBtnLink", val)} 
              placeholder="#portfolio-showcase"
            />
          </FieldGrid>

          <FieldGrid cols={2}>
            <RichInputField 
              label="Secondary Button Label (Discuss Your Project)" 
              helperText="Right action button with diagonal arrow" 
              value={formValues.introBtnText} 
              isActive={activeFieldKey === "introBtnText"} 
              isUrlOrSlug={FIELD_META.introBtnText?.isUrlOrSlug} 
              onFocus={() => setActiveFieldKey("introBtnText")} 
              onChange={(val) => updateField("introBtnText", val)} 
              placeholder="Discuss Your Project"
            />
            <RichInputField 
              label="Secondary Button Link" 
              helperText="Destination URL or route path" 
              value={formValues.introBtnLink} 
              isActive={activeFieldKey === "introBtnLink"} 
              isUrlOrSlug={FIELD_META.introBtnLink?.isUrlOrSlug} 
              onFocus={() => setActiveFieldKey("introBtnLink")} 
              onChange={(val) => updateField("introBtnLink", val)} 
              placeholder="/contact"
            />
          </FieldGrid>
        </div>

        {/* ── SECTION 3 · PORTFOLIO SHOWCASE ─────────────────── */}
        <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8">
          <SectionHeader
            eyebrow="Section 3 · Portfolio Showcase"
            title="Portfolio Showcase & Categories"
            description="Manage all creative media projects, filter categories, tags, layout columns, and video lightboxes in the dedicated Portfolio CMS."
            border={false}
            action={
              <Link href="/admin/portfolio" className={BTN_SECONDARY}>
                Manage Portfolio in CMS
                <ArrowUpRight size={14} />
              </Link>
            }
          />
        </div>

        {/* ── SECTION 4 · GLOBAL CALL TO ACTION BANNER NOTICE ── */}
        <div className="bg-gradient-to-r from-blue-50/70 to-indigo-50/50 border border-[#267298]/20 rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 shadow-xs">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-[#267298]/10 text-[#267298] flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
              <Megaphone size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-[15px] sm:text-base font-semibold text-zinc-900">Section 4 · Global Call to Action Banner</h3>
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



        {/* ── 5. SEO & SOCIAL SHARING ─────────── */}
        <SeoSection
          eyebrow="Section 5"
          values={formValues}
          onChange={updateField}
          pagePath="/portfolio"
          defaultTitle="Portfolio | Pixelogik"
          defaultDescription="Explore our media production, photography, video and creative visual storytelling portfolio."
          uploadFolder="portfolio/seo"
        />
      </form>

      {/* ── MODAL: HERO PROJECT (ADD / EDIT) ────────────────── */}
      {isHeroModalOpen && editingHeroProject && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-zinc-100 max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100">
              <div>
                <h3 className="text-[18px] sm:text-base font-bold text-zinc-900">
                  {heroModalMode === "add" ? "Add Hero Project" : `Edit Hero Project (${(editingHeroProject.title || "Untitled").replace(/<[^>]*>/g, '')})`}
                </h3>
                <p className="text-[13px] sm:text-xs text-zinc-400 mt-0.5">Configure hero project heading, narrative description, and media</p>
              </div>
              <button
                type="button"
                onClick={() => setIsHeroModalOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Rich Toolbar */}
            <ModalToolbar />

            <div className="p-6 space-y-5 overflow-y-auto flex-1">
              <ModalRichInputField
                label="Project Title"
                helperText="Supports rich styling & brand accents"
                value={editingHeroProject.title || ""}
                isActive={modalActiveField === "title"}
                required
                error={modalErrors.title}
                onFocus={() => { setModalActiveField("title"); saveModalSelection(); }}
                onChange={(val) => {
                  setEditingHeroProject({ ...editingHeroProject, title: val });
                  if (modalErrors.title) {
                    const plain = (val || "").replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();
                    if (plain) {
                      setModalErrors(prev => ({ ...prev, title: undefined }));
                    }
                  }
                }}
                placeholder="e.g. Brand Storytelling"
              />

              <ModalRichInputField
                label="Project Description"
                helperText="Enter detailed project narrative and overview copy"
                value={editingHeroProject.description || ""}
                isActive={modalActiveField === "description"}
                onFocus={() => { setModalActiveField("description"); saveModalSelection(); }}
                onChange={(val) => setEditingHeroProject({ ...editingHeroProject, description: val })}
                placeholder="Enter detailed project overview narrative..."
                rows={3}
              />

              {/* Video URL / Stream Input */}
              <VideoUrlInput
                label="Video URL / Direct Stream URL"
                helperText="Paste YouTube link, Vimeo link, or project /videos/... path."
                value={editingHeroProject.videoUrl || editingHeroProject.vimeoEmbedUrl || ""}
                isActive={modalActiveField === "videoUrl"}
                required
                error={modalErrors.videoUrl}
                onFocus={() => setModalActiveField("videoUrl")}
                onChange={(val) => {
                  setEditingHeroProject((prev: any) => ({ ...prev, videoUrl: val }));
                  if (modalErrors.videoUrl && val.trim()) {
                    setModalErrors(prev => ({ ...prev, videoUrl: undefined }));
                  }
                }}
                onCaptureFrame={(dataUrl, timestamp) => {
                  setEditingHeroProject((prev: any) => ({ ...prev, thumbnail: dataUrl }));
                  setCapturedTimestamp(timestamp);
                }}
                placeholder="https://vimeo.com/... or /videos/hero-bg.mp4"
              />

              {/* Video First Frame / Poster */}
              <VideoPosterField
                label="Thumbnail Poster Image"
                value={editingHeroProject.thumbnail || ""}
                videoUrl={editingHeroProject.videoUrl || editingHeroProject.vimeoEmbedUrl || ""}
                uploadFolder="portfolio/hero"
                capturedTimestamp={capturedTimestamp}
                autoExtract
                onChange={(val, timestamp) => {
                  setEditingHeroProject((prev: any) => ({ ...prev, thumbnail: val }));
                  setCapturedTimestamp(timestamp);
                }}
              />
              <AltTextField
                label="Thumbnail Poster Alt Text"
                mediaType="video"
                value={editingHeroProject.thumbnailAlt || ""}
                onChange={(val) => setEditingHeroProject((prev: any) => ({ ...prev, thumbnailAlt: val }))}
              />
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-zinc-100 px-6 py-4 bg-zinc-50/50">
              <button
                type="button"
                onClick={() => setIsHeroModalOpen(false)}
                className={BTN_SECONDARY}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveHeroProjectModal}
                className={BTN_PRIMARY}
              >
                Save Project
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: MAIN LINK INSERT ─────────────────────────── */}
      {mainShowLinkDialog && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl border border-zinc-100">
            <h3 className="text-[15px] sm:text-sm font-bold text-zinc-900">Insert Hyperlink</h3>
            <p className="text-[13px] sm:text-xs text-zinc-500">Enter the destination URL for the highlighted text.</p>
            <input
              type="text"
              value={mainLinkInputUrl}
              onChange={(e) => setMainLinkInputUrl(e.target.value)}
              placeholder="https://pixelogik.ae/... or /contact"
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-[13px] sm:text-xs font-mono focus:bg-white focus:outline-none focus:border-[#267298]"
              autoFocus
            />
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMainShowLinkDialog(false)}
                className={BTN_SECONDARY}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => applyMainCustomLink(mainLinkInputUrl)}
                className={BTN_PRIMARY}
              >
                Apply Link
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
