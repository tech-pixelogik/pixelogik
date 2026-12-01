"use client";

import { DraftPublishButtons, DraftBadge } from "@/components/admin/DraftPublishButtons";
import { useUnsavedGuard } from "@/components/admin/UnsavedChangesGuard";
import AltTextField from "@/components/admin/AltTextField";
import React, { useState, useRef, useTransition, useEffect, useMemo } from "react";
import {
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
  Indent, Outdent,
  Link as LinkIcon,
  Unlink,
  Code,
  Quote,
  Pilcrow,
  Undo,
  Redo,
  Eraser,
  Palette,
  Highlighter,
  ChevronDown,
  Save,
  Check,
  X,
  ExternalLink,
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  Loader2,
  Layers,
  Globe,
  UploadCloud,
  Upload,
  Image as ImageIcon,
} from "lucide-react";
import Link from "next/link";
import { saveContactContent } from "./actions";
import {
  CustomFormSchema,
  DEFAULT_CUSTOM_FORMS,
} from "@/lib/forms/customFormSchemas";
import { ContactPageData, ContactSocialItem, DEFAULT_CONTACT_CONTENT } from "@/types/contact";
import { uploadFileToFirebase } from "@/lib/upload/lazyUpload";
import { CustomSelect } from "@/components/ui/CustomSelect";
import SeoSection from "@/components/admin/SeoSection";
import { seoToFormValues } from "@/lib/seo/seo";

function ImageUploadField({
  label,
  helperText,
  value,
  onChange,
  onFocus,
  folder = "contact",
}: {
  label: string;
  helperText?: string;
  value: string;
  onChange: (val: string) => void;
  onFocus?: () => void;
  folder?: string;
}) {
  const [status, setStatus] = useState<"idle" | "compressing" | "uploading" | "completed">("idle");
  const [progress, setProgress] = useState<number>(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
      alert("Error uploading image. Please try again.");
      setStatus("idle");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const isBusy = status === "compressing" || status === "uploading";

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 min-h-[22px]">
        <label className="block text-[15px] sm:text-sm font-medium text-zinc-700">
          {label}
        </label>
        {value && (
          <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] sm:text-[10px] font-semibold animate-in fade-in duration-150">
            Image Ready
          </span>
        )}
      </div>

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="image/*"
        className="hidden"
      />

      {value ? (
        <div className="border border-zinc-200 rounded-xl p-3.5 bg-zinc-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-16 h-16 rounded-lg bg-zinc-200 border border-zinc-300 overflow-hidden relative shrink-0 shadow-xs">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={value}
                alt={label}
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = "/images/contact/desert-card.jpg";
                }}
              />
            </div>
            <div className="min-w-0 space-y-0.5">
              <p className="text-[13px] sm:text-xs font-semibold text-zinc-800 truncate max-w-md">
                {value.startsWith("http") || value.startsWith("/") ? value.split("/").pop()?.split("?")[0] : value}
              </p>
              <p className="text-[12px] sm:text-[11px] text-zinc-400 font-mono truncate max-w-md">
                {value}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium text-[#267298] border border-[#267298]/30 bg-white hover:bg-[#267298]/5 rounded-lg transition-all cursor-pointer disabled:opacity-50"
            >
              {isBusy ? (
                <>
                  <Loader2 size={12} className="animate-spin" />
                  <span>{status === "compressing" ? "Optimizing…" : `Uploading ${progress}%`}</span>
                </>
              ) : status === "completed" ? (
                <>
                  <CheckCircle2 size={12} className="text-emerald-600" />
                  <span>Uploaded!</span>
                </>
              ) : (
                <>
                  <Upload size={12} />
                  <span>Change Image</span>
                </>
              )}
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onChange("")}
              className="w-8 h-8 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
              title="Remove image"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={isBusy}
          onClick={() => fileInputRef.current?.click()}
          className="w-full py-6 px-4 rounded-xl border-2 border-dashed border-zinc-200 hover:border-[#267298] bg-zinc-50 hover:bg-[#267298]/5 flex flex-col items-center justify-center gap-2 text-zinc-600 transition-all cursor-pointer disabled:opacity-50 group"
        >
          {isBusy ? (
            <div className="flex flex-col items-center gap-2 text-[#267298]">
              <Loader2 size={24} className="animate-spin" />
              <span className="text-xs font-semibold">
                {status === "compressing" ? "Compressing & optimizing image…" : `Uploading image ${progress}%…`}
              </span>
            </div>
          ) : (
            <>
              <div className="w-10 h-10 rounded-full bg-zinc-100 group-hover:bg-[#267298]/10 text-zinc-500 group-hover:text-[#267298] flex items-center justify-center transition-colors">
                <UploadCloud size={20} />
              </div>
              <div className="text-center">
                <span className="text-xs font-semibold text-zinc-700 group-hover:text-[#267298] block">
                  Click to upload {label.toLowerCase()}
                </span>
                <span className="text-[11px] text-zinc-400">
                  PNG, JPG, WebP up to 10MB (auto-compressed & hosted)
                </span>
              </div>
            </>
          )}
        </button>
      )}

      {helperText && (
        <p className="text-[13px] sm:text-xs text-zinc-400 leading-normal">{helperText}</p>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
    DESIGN SYSTEM CONSTANTS & TOKENS
───────────────────────────────────────────────────────────── */
const PRESET_COLORS = [
  { label: "Dark", value: "#080808", class: "bg-[#080808]" },
  { label: "Brand Blue", value: "#267298", class: "bg-[#267298]" },
  { label: "Teal", value: "#1E5A78", class: "bg-[#1E5A78]" },
  { label: "Indigo", value: "#4F46E5", class: "bg-[#4F46E5]" },
  { label: "Rose", value: "#E11D48", class: "bg-[#E11D48]" },
  { label: "Emerald", value: "#059669", class: "bg-[#059669]" },
  { label: "Amber", value: "#D97706", class: "bg-[#D97706]" },
  { label: "Muted", value: "#6B7280", class: "bg-[#6B7280]" },
  { label: "White", value: "#FFFFFF", class: "bg-white border border-gray-300" },
];

const PRESET_HIGHLIGHTS = [
  { label: "None", value: "transparent", class: "bg-transparent border border-gray-200" },
  { label: "Yellow", value: "#FEF08A", class: "bg-[#FEF08A]" },
  { label: "Cyan", value: "#A5F3FC", class: "bg-[#A5F3FC]" },
  { label: "Green", value: "#BBF7D0", class: "bg-[#BBF7D0]" },
  { label: "Pink", value: "#FBCFE8", class: "bg-[#FBCFE8]" },
  { label: "Lavender", value: "#E0E7FF", class: "bg-[#E0E7FF]" },
];

const FIELD_META: Record<string, { section: string; label: string; isUrlOrSlug?: boolean }> = {
  // Hero
  heroTitlePrefix: { section: "Hero Section", label: "Title Prefix" },
  heroTitle: { section: "Hero Section", label: "Main Title" },
  heroSubtitle: { section: "Hero Section", label: "Subtitle Description" },
  heroBtnText: { section: "Hero Section", label: "Scroll Button Label" },

  // Form Section
  formId: { section: "Contact Form", label: "Selected Inquiry Form" },
  formSubmitBtnText: { section: "Contact Form", label: "Submit Button Text" },

  // Desert Info Card
  infoTag: { section: "Desert Info Card", label: "Top Tag Badge" },
  infoCompanyName: { section: "Desert Info Card", label: "Company Name" },
  infoLocationSub: { section: "Desert Info Card", label: "Location Subtitle" },
  infoAddressLabel: { section: "Desert Info Card", label: "Address Header" },
  infoAddressValue: { section: "Desert Info Card", label: "Address Text" },
  infoEmailLabel: { section: "Desert Info Card", label: "Email Header" },
  infoEmailValue: { section: "Desert Info Card", label: "Email Value" },
  infoPhoneLabel: { section: "Desert Info Card", label: "Phone Header" },
  infoPhoneValue: { section: "Desert Info Card", label: "Phone Number" },
  infoBgImage: { section: "Desert Info Card", label: "Background Image URL", isUrlOrSlug: true },

  // Social Showcase
  socialTitlePrefix: { section: "Social Showcase", label: "Title Prefix" },
  socialTitle: { section: "Social Showcase", label: "Main Title" },
  socialSubtitle: { section: "Social Showcase", label: "Section Subtitle" },

  // Map Section
  mapTitlePrefix: { section: "Map & Office", label: "Map Heading Prefix" },
  mapTitle: { section: "Map & Office", label: "Map Heading Title" },
  mapBtnText: { section: "Map & Office", label: "Directions Button Text" },
  mapDirectionsUrl: { section: "Map & Office", label: "Directions Map URL", isUrlOrSlug: true },
  mapCompanyName: { section: "Map & Office", label: "Office Company Name" },
  mapBuildingName: { section: "Map & Office", label: "Office Building Name" },
  mapAddress: { section: "Map & Office", label: "Full Physical Address" },
  mapImage: { section: "Map & Office", label: "Studio Photo URL", isUrlOrSlug: true },
  mapMapsUrl: { section: "Map & Office", label: "Direct Google Maps Link", isUrlOrSlug: true },

  // SEO & Social
  seoMetaTitle: { section: "SEO & Social", label: "Meta Title" },
  seoCanonicalUrl: { section: "SEO & Social", label: "Canonical URL", isUrlOrSlug: true },
  seoMetaDescription: { section: "SEO & Social", label: "Meta Description" },
  seoKeywords: { section: "SEO & Social", label: "Keywords" },
  seoRobots: { section: "SEO & Social", label: "Robots Directive" },
  seoOgImage: { section: "SEO & Social", label: "OpenGraph Image URL", isUrlOrSlug: true },
  seoOgTitle: { section: "SEO & Social", label: "OpenGraph Title" },
  seoOgDescription: { section: "SEO & Social", label: "OpenGraph Description" },
  seoTwitterCard: { section: "SEO & Social", label: "Twitter Card" },
};

const BTN_PRIMARY =
  "inline-flex items-center gap-2 h-9 px-4 bg-[#267298] text-white text-[15px] sm:text-sm font-medium rounded-xl hover:bg-[#1a4f6a] transition-all active:scale-95 shrink-0 shadow-sm cursor-pointer";
const BTN_PRIMARY_SUCCESS =
  "inline-flex items-center gap-2 h-9 px-4 bg-emerald-600 text-white text-[15px] sm:text-sm font-medium rounded-xl hover:bg-emerald-700 transition-all active:scale-95 shrink-0 shadow-sm cursor-pointer";
const BTN_SECONDARY =
  "inline-flex items-center gap-2 h-9 px-4 text-[15px] sm:text-sm font-medium text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all active:scale-95 shrink-0 cursor-pointer";
const BTN_GHOST_EDIT =
  "inline-flex items-center gap-1.5 h-8 px-3 text-[13px] sm:text-xs font-medium text-[#267298] border border-[#267298]/20 rounded-lg hover:bg-[#267298]/5 transition-all active:scale-95 cursor-pointer";
const BTN_GHOST_DELETE =
  "inline-flex items-center gap-1.5 h-8 px-3 text-[13px] sm:text-xs font-medium text-red-600 border border-red-100 rounded-lg hover:bg-red-50 transition-all active:scale-95 cursor-pointer";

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
  disabled = false,
}: {
  onMouseDown: (e: React.MouseEvent) => void;
  title: string;
  children: React.ReactNode;
  className?: string;
  isActive?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onMouseDown={onMouseDown}
      disabled={disabled}
      title={title}
      className={`h-7 px-1.5 rounded-md transition-all active:scale-95 flex items-center justify-center font-medium disabled:opacity-30 disabled:pointer-events-none cursor-pointer ${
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
    <div className={`flex items-start justify-between gap-4 ${border ? "pb-6 border-b border-zinc-100" : ""}`}>
      <div>
        <p className="text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 mb-1">
          {eyebrow}
        </p>
        <h2 className="text-[15px] sm:text-lg font-semibold text-zinc-900">{title}</h2>
        {description && (
          <p className="text-[15px] sm:text-sm text-zinc-500 mt-1 max-w-xl">{description}</p>
        )}
      </div>
      {action && <div className="shrink-0 mt-1">{action}</div>}
    </div>
  );
}

function FieldGrid({
  children,
  cols = 2,
}: {
  children: React.ReactNode;
  cols?: 1 | 2 | 3 | 4;
}) {
  const colClass = {
    1: "grid-cols-1",
    2: "grid-cols-1 md:grid-cols-2",
    3: "grid-cols-1 md:grid-cols-3",
    4: "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4",
  }[cols];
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
      if (document.activeElement !== contentRef.current && contentRef.current.innerHTML !== value) {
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
        <label
          className={`block text-[15px] sm:text-sm font-medium transition-colors ${
            isActive
              ? isUrlOrSlug
                ? "text-amber-600"
                : "text-[#267298]"
              : "text-zinc-700"
          }`}
        >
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
          onKeyDown={handleKeyDown}
          suppressHydrationWarning
          onFocus={onFocus}
          onInput={handleInput}
          onBlur={handleInput}
          onPaste={(e) => {
            e.preventDefault();
            const text = e.clipboardData.getData("text/plain");
            document.execCommand("insertText", false, text);
          }}
          onKeyUp={() => {
            if (onFocus) onFocus();
          }}
          onMouseUp={() => {
            if (onFocus) onFocus();
          }}
          className={`${baseInput} py-2.5 prose prose-sm max-w-none empty:before:content-[attr(data-placeholder)] empty:before:text-zinc-400 ${
            rows > 1 ? "min-h-[88px]" : "min-h-[42px]"
          }`}
          data-placeholder={placeholder || `Enter ${label.toLowerCase()}…`}
        />
      )}
      {helperText && (
        <p className="text-[13px] sm:text-xs text-zinc-400 leading-normal">{helperText}</p>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
    MAIN CONTACT RICH EDITOR
───────────────────────────────────────────────────────────── */
export default function ContactRichEditor({
  initialContent,
  availableForms = [],
}: {
  initialContent: ContactPageData;
  availableForms?: CustomFormSchema[];
}) {
  const formsPool = availableForms && availableForms.length > 0 ? availableForms : DEFAULT_CUSTOM_FORMS;
  const [isPending, startTransition] = useTransition();
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [savedMode, setSavedMode] = useState<"draft" | "publish">("publish");
  const [pendingMode, setPendingMode] = useState<"draft" | "publish">("publish");
  const [hasDraft, setHasDraft] = useState<boolean>(!!(initialContent as any)?.hasDraft);
  const [draftSavedAt, setDraftSavedAt] = useState<string | undefined>((initialContent as any)?.draftSavedAt);
  const markSaved = (mode: "draft" | "publish", res: any) => {
    setSavedMode(mode);
    setHasDraft(mode === "draft");
    setDraftSavedAt(mode === "draft" ? res?.draftSavedAt : undefined);
  };
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [activeFieldKey, setActiveFieldKey] = useState<string>("heroTitle");

  // Selection & Editable Preservation
  const savedSelectionRef = useRef<Range | null>(null);
  const activeEditableRef = useRef<HTMLElement | null>(null);

  // Link Dialog
  const [showLinkDialog, setShowLinkDialog] = useState(false);
  const [linkInputUrl, setLinkInputUrl] = useState("https://");

  // Dropdown Popovers
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showHighlightPicker, setShowHighlightPicker] = useState(false);

  // Active Format States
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
    try {
      const isQuote =
        document.queryCommandState("formatBlock") &&
        document.queryCommandValue("formatBlock") === "blockquote";
      const isCode = document.queryCommandValue("formatBlock") === "pre";
      const formatBlock = (document.queryCommandValue("formatBlock") || "").toLowerCase();
      const isLink = document.queryCommandState("createLink");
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

  // Form State Values
  const [formValues, setFormValues] = useState<Record<string, string>>({
    // Hero
    heroTitlePrefix: initialContent?.hero?.titlePrefix ?? "Let's",
    heroTitle: initialContent?.hero?.title ?? "Create Something Together",
    heroSubtitle:
      initialContent?.hero?.subtitle ??
      "Tell us what you're looking to create. From video production and photography to event coverage and digital content, our team is ready to discuss your project.",
    heroBtnText: initialContent?.hero?.btnText ?? "Get In Touch",

    // Form Section
    formId: initialContent?.formSection?.formId ?? DEFAULT_CONTACT_CONTENT.formSection.formId ?? "contact-cta",
    formSubmitBtnText: initialContent?.formSection?.submitBtnText ?? "Send Request",

    // Desert Info Card
    infoTag: initialContent?.infoCard?.tag ?? "[ FIND US ]",
    infoCompanyName:
      initialContent?.infoCard?.companyName ?? "PIXELOGIK MEDIA & ADVERTISING",
    infoLocationSub:
      initialContent?.infoCard?.locationSub ?? "Abu Dhabi, United Arab Emirates",
    infoAddressLabel: initialContent?.infoCard?.addressLabel ?? "[ADDRESS]",
    infoAddressValue:
      initialContent?.infoCard?.addressValue ?? "Lamar Tower Al Nahyan E25",
    infoEmailLabel: initialContent?.infoCard?.emailLabel ?? "[EMAIL ID]",
    infoEmailValue: initialContent?.infoCard?.emailValue ?? "connect@pixelogik.ae",
    infoPhoneLabel: initialContent?.infoCard?.phoneLabel ?? "[PHONE]",
    infoPhoneValue: initialContent?.infoCard?.phoneValue ?? "+971 50 736 6245",
    infoBgImage:
      initialContent?.infoCard?.bgImage ?? "/images/contact/desert-card.jpg",
    infoBgImageAlt: initialContent?.infoCard?.bgImageAlt ?? "",

    // Social Showcase
    socialTitlePrefix: initialContent?.socialSection?.titlePrefix ?? "Follow",
    socialTitle: initialContent?.socialSection?.title ?? "Pixelogik",
    socialSubtitle:
      initialContent?.socialSection?.subtitle ??
      "Follow our latest productions, projects and creative work.",

    // Map Section
    mapTitlePrefix: initialContent?.mapSection?.titlePrefix ?? "Find Us in",
    mapTitle: initialContent?.mapSection?.title ?? "Abu Dhabi",
    mapBtnText: initialContent?.mapSection?.btnText ?? "Get Directions",
    mapDirectionsUrl:
      initialContent?.mapSection?.directionsUrl ??
      "https://maps.app.goo.gl/ZZquess5cxijQZdLA",
    mapBuildingName:
      initialContent?.mapSection?.locationCard?.buildingName ?? "Lamar Tower",
    mapCompanyName:
      initialContent?.mapSection?.locationCard?.companyName ??
      "Pixelogik Media & Advertising",
    mapAddress:
      initialContent?.mapSection?.locationCard?.address ??
      "Lamar Tower, Level 08, Al Nahyan (E25), Abu Dhabi, United Arab Emirates",
    mapImage:
      initialContent?.mapSection?.locationCard?.image ??
      "/images/blog/detail/bts-studio.jpg",
    mapImageAlt: initialContent?.mapSection?.locationCard?.imageAlt ?? "",
    mapMapsUrl:
      initialContent?.mapSection?.locationCard?.mapsUrl ??
      "https://maps.app.goo.gl/ZZquess5cxijQZdLA",

    // SEO & Social
    ...seoToFormValues(initialContent?.seo),
  });

  // Social Channels List with all standard profiles
  const [socials, setSocials] = useState<ContactSocialItem[]>(() => {
    const saved: ContactSocialItem[] = Array.isArray(initialContent?.socialSection?.socials)
      ? [...initialContent.socialSection.socials]
      : [...DEFAULT_CONTACT_CONTENT.socialSection.socials];
    // The website always shows three Instagram profiles (missing ones fall back to the defaults),
    // so list the missing defaults here too, otherwise they can't be seen or edited.
    const norm = (u?: string) => (u || "").toLowerCase().replace(/^https?:\/\/(www\.)?/, "").replace(/\/+$/, "");
    const instaCount = saved.filter((x) => x.platform === "instagram").length;
    const have = new Set(saved.map((x) => norm(x.url)));
    const defaults = DEFAULT_CONTACT_CONTENT.socialSection.socials;
    // Missing Instagram profiles go right after the last saved Instagram row.
    const missingInsta = defaults
      .filter((d) => d.platform === "instagram" && !have.has(norm(d.url)))
      .slice(0, Math.max(0, 3 - instaCount));
    let at = -1;
    saved.forEach((x, i) => { if (x.platform === "instagram") at = i; });
    if (missingInsta.length > 0) saved.splice(at + 1, 0, ...missingInsta.map((d) => ({ ...d })));
    // Any other platform the website shows by default but that isn't saved at all (e.g. Threads) is appended.
    const platforms = new Set(saved.map((x) => x.platform));
    defaults.forEach((d) => {
      if (d.platform !== "instagram" && !platforms.has(d.platform)) saved.push({ ...d });
    });
    return saved;
  });

  // Social Item Modal
  const [socialModalOpen, setSocialModalOpen] = useState(false);
  const [editingSocial, setEditingSocial] = useState<ContactSocialItem | null>(null);

  // Custom Form Selection
  const formOptions = useMemo(
    () =>
      formsPool.map((f) => ({
        label: `${f.formTitle} (Sheet: ${f.sheetName})`,
        value: f.id,
      })),
    [formsPool]
  );

  const activeFieldInfo = FIELD_META[activeFieldKey] || {
    section: "Page Content",
    label: activeFieldKey,
    isUrlOrSlug: false,
  };
  const isUrlOrSlug = activeFieldInfo.isUrlOrSlug === true;

  const updateField = (key: string, val: string) => {
    setFormValues((prev) => ({ ...prev, [key]: val }));
    setHasUnsavedChanges(true);
  };

  // --- Selection Preservation & Formatting ---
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
    if (isUrlOrSlug) return;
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
    if (
      activeEl &&
      (activeEl.getAttribute("contenteditable") === "true" ||
        activeEl.closest?.('[contenteditable="true"]'))
    ) {
      const target =
        activeEl.getAttribute("contenteditable") === "true"
          ? activeEl
          : activeEl.closest('[contenteditable="true"]')!;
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
      codeEl.className =
        "bg-zinc-100 text-pink-600 px-1.5 py-0.5 rounded font-mono text-[13px] sm:text-xs border border-zinc-200";
      codeEl.textContent = selectedText;
      range.deleteContents();
      range.insertNode(codeEl);
      const activeEl = document.activeElement;
      if (activeEl && activeEl.getAttribute("contenteditable") === "true") {
        activeEl.dispatchEvent(new Event("input", { bubbles: true }));
      }
    } else {
      executeCommand(
        "insertHTML",
        `<code class="bg-zinc-100 text-pink-600 px-1.5 py-0.5 rounded font-mono text-[13px] sm:text-xs border border-zinc-200">code</code>`
      );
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

  const openLinkDialog = () => {
    if (isUrlOrSlug) return;
    saveCurrentSelection();
    setLinkInputUrl("https://");
    setShowLinkDialog(true);
    setShowColorPicker(false);
    setShowHighlightPicker(false);
  };

  const applyCustomLink = (url: string) => {
    restoreSelection();
    if (url && url.trim()) {
      executeCommand("createLink", url.trim());
    }
    setShowLinkDialog(false);
  };

  const cleanRichHtml = (str: string) => {
    if (!str || typeof str !== "string") return str;
    return str
      .replace(/\s+data-pm-slice=(?:"[^"]*"|'[^']*')/gi, "")
      .replace(
        /style="[^"]*color:\s*(rgb\(\s*(?:31|17|0)\s*,\s*(?:31|17|0)\s*,\s*(?:31|17|0)\s*\)|#111111|#000000|black)[^"]*"/gi,
        ""
      )
      .replace(/font-family:[^;"]+;?/gi, "")
      .replace(/<a\b[^>]*>\s*<\/a>/gi, " ")
      .replace(/<a(\s+[^>]*)>([\s\S]*?)(\s+)<\/a>/gi, "<a$1>$2</a>$3")
      .replace(/<a(\s+[^>]*)>(\s+)([\s\S]*?)<\/a>/gi, "$2<a$1>$3</a>");
  };

  // --- Save Handler ---
  useUnsavedGuard({ dirty: hasUnsavedChanges, isPending, onDraft: () => handleSaveAll("draft"), onPublish: () => handleSaveAll("publish") });

  const handleSaveAll = (mode: "draft" | "publish" = "publish") => {
    setPendingMode(mode);
    startTransition(async () => {
      const formData = new FormData();

      // Hero
      formData.append("heroTitlePrefix", cleanRichHtml(formValues.heroTitlePrefix || ""));
      formData.append("heroTitle", cleanRichHtml(formValues.heroTitle || ""));
      formData.append("heroSubtitle", cleanRichHtml(formValues.heroSubtitle || ""));
      formData.append("heroBtnText", cleanRichHtml(formValues.heroBtnText || ""));

      // Form & Info Card
      formData.append("formId", formValues.formId || "contact-cta");
      formData.append("formSubmitBtnText", cleanRichHtml(formValues.formSubmitBtnText || ""));
      formData.append("infoTag", cleanRichHtml(formValues.infoTag || ""));
      formData.append("infoCompanyName", cleanRichHtml(formValues.infoCompanyName || ""));
      formData.append("infoLocationSub", cleanRichHtml(formValues.infoLocationSub || ""));
      formData.append("infoAddressLabel", cleanRichHtml(formValues.infoAddressLabel || ""));
      formData.append("infoAddressValue", cleanRichHtml(formValues.infoAddressValue || ""));
      formData.append("infoEmailLabel", cleanRichHtml(formValues.infoEmailLabel || ""));
      formData.append("infoEmailValue", cleanRichHtml(formValues.infoEmailValue || ""));
      formData.append("infoPhoneLabel", cleanRichHtml(formValues.infoPhoneLabel || ""));
      formData.append("infoPhoneValue", cleanRichHtml(formValues.infoPhoneValue || ""));
      formData.append("infoBgImage", formValues.infoBgImage || "");
      formData.append("infoBgImageAlt", formValues.infoBgImageAlt || "");

      // Social Showcase
      formData.append("socialTitlePrefix", cleanRichHtml(formValues.socialTitlePrefix || ""));
      formData.append("socialTitle", cleanRichHtml(formValues.socialTitle || ""));
      formData.append("socialSubtitle", cleanRichHtml(formValues.socialSubtitle || ""));
      formData.append("socialsJson", JSON.stringify(socials));

      // Map Section
      formData.append("mapTitlePrefix", cleanRichHtml(formValues.mapTitlePrefix || ""));
      formData.append("mapTitle", cleanRichHtml(formValues.mapTitle || ""));
      formData.append("mapBtnText", cleanRichHtml(formValues.mapBtnText || ""));
      formData.append("mapDirectionsUrl", formValues.mapDirectionsUrl || "");
      formData.append("mapBuildingName", cleanRichHtml(formValues.mapBuildingName || ""));
      formData.append("mapCompanyName", cleanRichHtml(formValues.mapCompanyName || ""));
      formData.append("mapAddress", cleanRichHtml(formValues.mapAddress || ""));
      formData.append("mapImage", formValues.mapImage || "");
      formData.append("mapImageAlt", formValues.mapImageAlt || "");
      formData.append("mapMapsUrl", formValues.mapMapsUrl || "");

      // SEO
      formData.append("seoMetaTitle", formValues.seoMetaTitle || "");
      formData.append("seoMetaDescription", formValues.seoMetaDescription || "");
      formData.append("seoKeywords", formValues.seoKeywords || "");
      formData.append("seoCanonicalUrl", formValues.seoCanonicalUrl || "");
      formData.append("seoOgImage", formValues.seoOgImage || "");
      formData.append("seoRobots", formValues.seoRobots || "index, follow");
      formData.append("seoOgTitle", formValues.seoOgTitle || "");
      formData.append("seoOgDescription", formValues.seoOgDescription || "");
      formData.append("seoTwitterCard", formValues.seoTwitterCard || "summary_large_image");

      const res = await saveContactContent(formData, mode);
      if (res.success) {
        setHasUnsavedChanges(false);
        setSavedSuccess(true);
      markSaved(mode, res);
        setTimeout(() => setSavedSuccess(false), 3500);
      } else {
        alert("Failed to save changes: " + (res.error || "Unknown error"));
      }
    });
  };

  // Add / Edit Social Item
  const handleSaveSocial = (item: ContactSocialItem) => {
    if (editingSocial) {
      setSocials(socials.map((s) => (s.id === item.id ? item : s)));
    } else {
      setSocials([{ ...item, id: `soc-${Date.now()}` }, ...socials]);
    }
    setHasUnsavedChanges(true);
    setSocialModalOpen(false);
    setEditingSocial(null);
  };


  return (
    <div className="space-y-8 pb-20 font-dm-sans animate-in fade-in duration-300">
      {/* 1. Page Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <Link
            href="/admin/pages"
            className="inline-flex items-center gap-1.5 text-[15px] sm:text-sm text-zinc-400 hover:text-zinc-700 mb-3 transition-colors"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back to Pages
          </Link>
          <h1 className="text-[20px] sm:text-2xl font-bold text-zinc-900 tracking-tight">Contact Page Editor</h1>
          <p className="text-[15px] sm:text-sm text-zinc-500 mt-1">
            Edit all text, links and media across the Contact page. Select text in any field to format it with the editor toolbar.
          </p>
        </div>
      </div>

      {/* 2. Sticky Floating Rich Toolbar */}
      <div className="sticky top-3 z-40 bg-white border border-zinc-200 shadow-sm rounded-2xl">
        {/* Row 1: Active Field Context (Left) & Unsaved Changes Indicator (Right) */}
        <div className="flex items-center justify-between gap-4 px-4 py-2.5 border-b border-zinc-100 bg-white rounded-t-2xl">
          <div className="flex items-center gap-2 text-[13px] sm:text-xs min-w-0">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                isUrlOrSlug ? "bg-amber-400" : "bg-[#267298] animate-pulse"
              }`}
            />
            <span className="text-zinc-400 shrink-0">Active Field:</span>
            <span className="font-semibold text-zinc-700 shrink-0">
              {activeFieldInfo.section}
            </span>
            <span className="text-zinc-300">›</span>
            <span className="font-semibold text-[#267298] truncate">
              {activeFieldInfo.label}
            </span>
            {isUrlOrSlug && (
              <span className="ml-1.5 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[11px] sm:text-[10px] font-semibold shrink-0">
                URL / Slug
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

        {/* Row 2: Formatting Tools & Save CTA */}
        <div className="flex items-center justify-between gap-3 px-4 py-2 bg-white rounded-b-2xl">
          <div
            className={`flex flex-wrap items-center gap-1.5 transition-all duration-200 ${
              isUrlOrSlug ? "opacity-30 pointer-events-none select-none" : ""
            }`}
          >
            {/* Undo / Redo */}
            <ToolbarGroup>
              <ToolbarBtn
                onMouseDown={(e) => {
                  e.preventDefault();
                  executeCommand("undo");
                }}
                title="Undo (Ctrl+Z)"
              >
                <Undo size={14} />
              </ToolbarBtn>
              <ToolbarBtn
                onMouseDown={(e) => {
                  e.preventDefault();
                  executeCommand("redo");
                }}
                title="Redo (Ctrl+Y)"
              >
                <Redo size={14} />
              </ToolbarBtn>
            </ToolbarGroup>

            {/* Headings */}
            <ToolbarGroup>
              {(["h1", "h2", "h3", "h4", "h5", "h6"] as const).map((tag) => (
                <ToolbarBtn
                  key={tag}
                  isActive={activeFormats[tag]}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    applyHeading(`<${tag}>`);
                  }}
                  title={`Heading ${tag.toUpperCase()}`}
                  className="font-bold text-[11px] sm:text-[10px] w-7"
                >
                  {tag.toUpperCase()}
                </ToolbarBtn>
              ))}
            </ToolbarGroup>

            {/* Inline Formatting */}
            <ToolbarGroup>
              <ToolbarBtn
                isActive={activeFormats.p}
                onMouseDown={(e) => {
                  e.preventDefault();
                  applyParagraph();
                }}
                title="Paragraph"
                className="gap-0.5 font-semibold text-[13px] sm:text-xs px-2"
              >
                <Pilcrow
                  size={13}
                  className={activeFormats.p ? "text-white" : "text-[#267298]"}
                />
                <span>p</span>
              </ToolbarBtn>
              <div className="w-px h-4 bg-zinc-200 mx-0.5" />
              <ToolbarBtn
                isActive={activeFormats.bold}
                onMouseDown={(e) => {
                  e.preventDefault();
                  executeCommand("bold");
                }}
                title="Bold (Ctrl+B)"
              >
                <Bold size={14} />
              </ToolbarBtn>
              <ToolbarBtn
                isActive={activeFormats.italic}
                onMouseDown={(e) => {
                  e.preventDefault();
                  executeCommand("italic");
                }}
                title="Italic (Ctrl+I)"
              >
                <Italic size={14} />
              </ToolbarBtn>
              <ToolbarBtn
                isActive={activeFormats.underline}
                onMouseDown={(e) => {
                  e.preventDefault();
                  executeCommand("underline");
                }}
                title="Underline (Ctrl+U)"
              >
                <Underline size={14} />
              </ToolbarBtn>
              <ToolbarBtn
                isActive={activeFormats.strikeThrough}
                onMouseDown={(e) => {
                  e.preventDefault();
                  executeCommand("strikeThrough");
                }}
                title="Strikethrough"
              >
                <Strikethrough size={14} />
              </ToolbarBtn>
              <ToolbarBtn
                isActive={activeFormats.code}
                onMouseDown={(e) => {
                  e.preventDefault();
                  applyCode();
                }}
                title="Inline Code (`)"
                className="font-mono text-[13px] sm:text-xs px-2"
              >
                <Code
                  size={13}
                  className={activeFormats.code ? "text-white" : "text-[#267298]"}
                />
                <span className="ml-0.5">`</span>
              </ToolbarBtn>
              <ToolbarBtn
                isActive={activeFormats.quote}
                onMouseDown={(e) => {
                  e.preventDefault();
                  applyQuote();
                }}
                title="Blockquote"
              >
                <Quote size={14} />
              </ToolbarBtn>
            </ToolbarGroup>

            {/* Colors */}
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
                  className="toolbar-color-btn gap-1 text-[13px] sm:text-xs font-medium px-2"
                >
                  <Palette size={13} className="text-[#267298]" />
                  <span>Color</span>
                  <ChevronDown size={10} />
                </ToolbarBtn>
                {showColorPicker && (
                  <div className="color-picker-dropdown absolute left-0 top-full mt-2 p-3 bg-white rounded-xl shadow-xl border border-zinc-100 z-50 w-52 animate-in fade-in zoom-in-95">
                    <p className="text-[11px] sm:text-[10px] font-semibold text-zinc-400 uppercase tracking-widest mb-2">
                      Colors
                    </p>
                    <div className="grid grid-cols-3 gap-1.5 mb-3">
                      {PRESET_COLORS.map((c) => (
                        <button
                          key={c.value}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            applyColor(c.value);
                          }}
                          className="flex items-center gap-1.5 p-1 rounded-lg hover:bg-zinc-50 text-[12px] sm:text-[11px]"
                        >
                          <span className={`w-3 h-3 rounded-full ${c.class} shrink-0`} />
                          <span className="truncate text-zinc-600">{c.label}</span>
                        </button>
                      ))}
                    </div>
                    <div className="pt-2 border-t border-zinc-100 flex items-center justify-between">
                      <label className="text-[12px] sm:text-[11px] text-zinc-500 font-medium">
                        Custom
                      </label>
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
                  className="toolbar-highlight-btn gap-1 text-[13px] sm:text-xs font-medium px-2"
                >
                  <Highlighter size={13} className="text-amber-500" />
                  <span>Highlight</span>
                  <ChevronDown size={10} />
                </ToolbarBtn>
                {showHighlightPicker && (
                  <div className="highlight-picker-dropdown absolute left-0 top-full mt-2 p-2.5 bg-white rounded-xl shadow-xl border border-zinc-100 z-50 w-44 animate-in fade-in zoom-in-95">
                    <p className="text-[11px] sm:text-[10px] font-semibold text-zinc-400 uppercase tracking-widest mb-2">
                      Highlight
                    </p>
                    <div className="grid grid-cols-2 gap-1">
                      {PRESET_HIGHLIGHTS.map((h) => (
                        <button
                          key={h.value}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            applyHighlight(h.value);
                          }}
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

            {/* Alignments */}
            <ToolbarGroup>
              <ToolbarBtn
                isActive={activeFormats.alignLeft}
                onMouseDown={(e) => {
                  e.preventDefault();
                  executeCommand("justifyLeft");
                }}
                title="Align Left"
              >
                <AlignLeft size={14} />
              </ToolbarBtn>
              <ToolbarBtn
                isActive={activeFormats.alignCenter}
                onMouseDown={(e) => {
                  e.preventDefault();
                  executeCommand("justifyCenter");
                }}
                title="Align Center"
              >
                <AlignCenter size={14} />
              </ToolbarBtn>
              <ToolbarBtn
                isActive={activeFormats.alignRight}
                onMouseDown={(e) => {
                  e.preventDefault();
                  executeCommand("justifyRight");
                }}
                title="Align Right"
              >
                <AlignRight size={14} />
              </ToolbarBtn>
              <ToolbarBtn
                isActive={activeFormats.alignJustify}
                onMouseDown={(e) => {
                  e.preventDefault();
                  executeCommand("justifyFull");
                }}
                title="Justify"
              >
                <AlignJustify size={14} />
              </ToolbarBtn>
            </ToolbarGroup>

            {/* Lists & Link */}
            <ToolbarGroup>
              <ToolbarBtn
                isActive={activeFormats.unorderedList}
                onMouseDown={(e) => {
                  e.preventDefault();
                  executeCommand("insertUnorderedList");
                }}
                title="Bullet List / Pointer (•)"
              >
                <List size={14} />
              </ToolbarBtn>
              <ToolbarBtn
                isActive={activeFormats.orderedList}
                onMouseDown={(e) => {
                  e.preventDefault();
                  executeCommand("insertOrderedList");
                }}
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
              <ToolbarBtn
                isActive={activeFormats.link}
                onMouseDown={(e) => {
                  e.preventDefault();
                  openLinkDialog();
                }}
                title="Insert Link"
              >
                <LinkIcon size={14} />
              </ToolbarBtn>
              <ToolbarBtn
                onMouseDown={(e) => {
                  e.preventDefault();
                  executeCommand("unlink");
                }}
                title="Remove Link"
              >
                <Unlink size={14} />
              </ToolbarBtn>
              <ToolbarBtn
                onMouseDown={(e) => {
                  e.preventDefault();
                  executeCommand("removeFormat");
                }}
                title="Clear Formatting"
                className="text-red-500 hover:text-red-700 hover:bg-red-50"
              >
                <Eraser size={14} />
              </ToolbarBtn>
            </ToolbarGroup>
          </div>

          {/* Primary Save All Changes CTA */}
          <DraftPublishButtons isPending={isPending} pendingMode={pendingMode} savedSuccess={savedSuccess} savedMode={savedMode} onDraft={() => handleSaveAll("draft")} onPublish={() => handleSaveAll("publish")} />
        </div>
      </div>

      {/* 3. Section 1: Hero Section */}
      <div className="bg-white rounded-2xl p-8 border border-zinc-100 shadow-[0_1px_4px_rgba(0,0,0,0.04)] space-y-6">
        <SectionHeader
          eyebrow="Section 01"
          title="Hero Header"
          description="Main headline, highlighted teal/blue brand prefix, subtitle narrative, and scroll-down CTA button."
        />

        <FieldGrid cols={2}>
          <RichInputField
            label="Hero Title Prefix (Teal/Blue Accent)"
            value={formValues.heroTitlePrefix}
            isActive={activeFieldKey === "heroTitlePrefix"}
            onChange={(val) => updateField("heroTitlePrefix", val)}
            onFocus={() => {
              saveCurrentSelection();
              setActiveFieldKey("heroTitlePrefix");
            }}
            placeholder="Let's"
            helperText="Highlighted prefix rendered in brand teal/blue font."
          />

          <RichInputField
            label="Hero Main Title"
            value={formValues.heroTitle}
            isActive={activeFieldKey === "heroTitle"}
            onChange={(val) => updateField("heroTitle", val)}
            onFocus={() => {
              saveCurrentSelection();
              setActiveFieldKey("heroTitle");
            }}
            placeholder="Create Something Together"
            helperText="Main heading rendered in bold font-schibsted-grotesk."
          />
        </FieldGrid>

        <FieldGrid cols={1}>
          <RichInputField
            label="Hero Subtitle Narrative"
            value={formValues.heroSubtitle}
            isActive={activeFieldKey === "heroSubtitle"}
            onChange={(val) => updateField("heroSubtitle", val)}
            onFocus={() => {
              saveCurrentSelection();
              setActiveFieldKey("heroSubtitle");
            }}
            rows={2}
            placeholder="Tell us what you're looking to create. From video production and photography to event coverage and digital content, our team is ready to discuss your project."
            helperText="Introductory paragraph rendered directly below the hero headline."
          />
        </FieldGrid>

        <FieldGrid cols={2}>
          <RichInputField
            label="Scroll Button Label"
            value={formValues.heroBtnText}
            isActive={activeFieldKey === "heroBtnText"}
            onChange={(val) => updateField("heroBtnText", val)}
            onFocus={() => {
              saveCurrentSelection();
              setActiveFieldKey("heroBtnText");
            }}
            placeholder="Get In Touch"
            helperText="Pill button text with smooth scroll anchor down to the inquiry form."
          />
        </FieldGrid>
      </div>

      {/* 4. Section 2: Contact Form */}
      <div className="bg-white rounded-2xl p-8 border border-zinc-100 shadow-[0_1px_4px_rgba(0,0,0,0.04)] space-y-6">
        <SectionHeader
          eyebrow="Section 02"
          title="Contact Form"
          description="Choose the inquiry form and submit button text."
        />

        {/* Custom Form Selection */}
        <div className="p-5 rounded-2xl bg-zinc-50 border border-zinc-200/80 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-zinc-900">
              Inquiry Form
            </h3>

            <div className="flex items-center gap-2">
              <Link
                href="/admin/forms"
                target="_blank"
                className="inline-flex items-center gap-1.5 h-8 px-3.5 bg-white border border-zinc-200 text-zinc-700 hover:text-[#267298] hover:border-[#267298]/30 text-[13px] sm:text-xs font-medium rounded-xl transition-all shadow-2xs shrink-0 cursor-pointer"
              >
                <ExternalLink size={13} className="text-[#267298]" />
                <span>Manage Forms</span>
              </Link>
            </div>
          </div>

          <div className="space-y-1.5">
            <CustomSelect
              value={formValues.formId || ""}
              onChange={(val) => {
                updateField("formId", val);
                setActiveFieldKey("formId");
              }}
              onFocus={() => setActiveFieldKey("formId")}
              options={formOptions}
              placeholder="Select an inquiry form..."
              variant="admin"
              size="md"
            />
            <p className="text-[13px] sm:text-xs text-zinc-400 leading-normal">
              Choose which custom form visitors see on the contact page. {formsPool.length} custom forms available.
            </p>
          </div>
        </div>

        <FieldGrid cols={2}>
          <RichInputField
            label="Submit Button Text"
            value={formValues.formSubmitBtnText}
            isActive={activeFieldKey === "formSubmitBtnText"}
            onChange={(val) => updateField("formSubmitBtnText", val)}
            onFocus={() => {
              saveCurrentSelection();
              setActiveFieldKey("formSubmitBtnText");
            }}
            placeholder="Send Request"
            helperText="CTA text for the contact form submit button."
          />
        </FieldGrid>
      </div>

      {/* 5. Section 3: Desert Info Card */}
      <div className="bg-white rounded-2xl p-8 border border-zinc-100 shadow-[0_1px_4px_rgba(0,0,0,0.04)] space-y-6">
        <SectionHeader
          eyebrow="Section 03"
          title="Desert Info Card (Find Us)"
          description="Company credentials, location tag badge, address, direct email, phone number, and background card visual."
        />

        <FieldGrid cols={3}>
          <RichInputField
            label="Card Top Tag Badge"
            value={formValues.infoTag}
            isActive={activeFieldKey === "infoTag"}
            onChange={(val) => updateField("infoTag", val)}
            onFocus={() => {
              saveCurrentSelection();
              setActiveFieldKey("infoTag");
            }}
            placeholder="[ FIND US ]"
            helperText="Upper-case bracketed tag badge."
          />
          <RichInputField
            label="Company Name"
            value={formValues.infoCompanyName}
            isActive={activeFieldKey === "infoCompanyName"}
            onChange={(val) => updateField("infoCompanyName", val)}
            onFocus={() => {
              saveCurrentSelection();
              setActiveFieldKey("infoCompanyName");
            }}
            placeholder="PIXELOGIK MEDIA & ADVERTISING"
            helperText="Full registered company name."
          />
          <RichInputField
            label="Location Subtitle"
            value={formValues.infoLocationSub}
            isActive={activeFieldKey === "infoLocationSub"}
            onChange={(val) => updateField("infoLocationSub", val)}
            onFocus={() => {
              saveCurrentSelection();
              setActiveFieldKey("infoLocationSub");
            }}
            placeholder="Abu Dhabi, United Arab Emirates"
            helperText="City and country subheading."
          />
        </FieldGrid>

        <FieldGrid cols={2}>
          <RichInputField
            label="Address Header / Label"
            value={formValues.infoAddressLabel}
            isActive={activeFieldKey === "infoAddressLabel"}
            onChange={(val) => updateField("infoAddressLabel", val)}
            onFocus={() => {
              saveCurrentSelection();
              setActiveFieldKey("infoAddressLabel");
            }}
            placeholder="[ADDRESS]"
            helperText="Bracketed section header."
          />
          <RichInputField
            label="Physical Address Value"
            value={formValues.infoAddressValue}
            isActive={activeFieldKey === "infoAddressValue"}
            onChange={(val) => updateField("infoAddressValue", val)}
            onFocus={() => {
              saveCurrentSelection();
              setActiveFieldKey("infoAddressValue");
            }}
            placeholder="Lamar Tower Al Nahyan E25"
            helperText="Primary studio / office address."
          />
        </FieldGrid>

        <FieldGrid cols={2}>
          <RichInputField
            label="Email Header / Label"
            value={formValues.infoEmailLabel}
            isActive={activeFieldKey === "infoEmailLabel"}
            onChange={(val) => updateField("infoEmailLabel", val)}
            onFocus={() => {
              saveCurrentSelection();
              setActiveFieldKey("infoEmailLabel");
            }}
            placeholder="[EMAIL ID]"
            helperText="Bracketed section header."
          />
          <RichInputField
            label="Email Address Value"
            value={formValues.infoEmailValue}
            isActive={activeFieldKey === "infoEmailValue"}
            onChange={(val) => updateField("infoEmailValue", val)}
            onFocus={() => {
              saveCurrentSelection();
              setActiveFieldKey("infoEmailValue");
            }}
            placeholder="connect@pixelogik.ae"
            helperText="General inquiry email address."
          />
        </FieldGrid>

        <FieldGrid cols={2}>
          <RichInputField
            label="Phone Header / Label"
            value={formValues.infoPhoneLabel}
            isActive={activeFieldKey === "infoPhoneLabel"}
            onChange={(val) => updateField("infoPhoneLabel", val)}
            onFocus={() => {
              saveCurrentSelection();
              setActiveFieldKey("infoPhoneLabel");
            }}
            placeholder="[PHONE]"
            helperText="Bracketed section header."
          />
          <RichInputField
            label="Phone Number Value"
            value={formValues.infoPhoneValue}
            isActive={activeFieldKey === "infoPhoneValue"}
            onChange={(val) => updateField("infoPhoneValue", val)}
            onFocus={() => {
              saveCurrentSelection();
              setActiveFieldKey("infoPhoneValue");
            }}
            placeholder="+971 50 736 6245"
            helperText="Direct contact phone number."
          />
        </FieldGrid>

        <FieldGrid cols={1}>
          <ImageUploadField
            label="Card Background Image"
            value={formValues.infoBgImage}
            onChange={(val) => updateField("infoBgImage", val)}
            onFocus={() => {
              saveCurrentSelection();
              setActiveFieldKey("infoBgImage");
            }}
            folder="contact/cards"
            helperText="Desert dune card visual background photo uploaded to Firebase Storage or located in /images/contact/."
          />
          <AltTextField
            label="Background Image Alt Text"
            value={formValues.infoBgImageAlt}
            onChange={(val) => updateField("infoBgImageAlt", val)}
          />
        </FieldGrid>
      </div>

      {/* 6. Section 4: Follow Pixelogik Social Showcase */}
      <div className="bg-white rounded-2xl p-8 border border-zinc-100 shadow-[0_1px_4px_rgba(0,0,0,0.04)] space-y-6">
        <SectionHeader
          eyebrow="Section 04"
          title="Social Showcase Section"
          description="Manage social media section headers, subtitle narrative, and interactive social profile badges."
        />

        <FieldGrid cols={2}>
          <RichInputField
            label="Social Section Prefix"
            value={formValues.socialTitlePrefix}
            isActive={activeFieldKey === "socialTitlePrefix"}
            onChange={(val) => updateField("socialTitlePrefix", val)}
            onFocus={() => {
              saveCurrentSelection();
              setActiveFieldKey("socialTitlePrefix");
            }}
            placeholder="Follow"
            helperText="Prefix headline text (e.g., 'Follow')."
          />
          <RichInputField
            label="Social Section Title (Teal/Blue Accent)"
            value={formValues.socialTitle}
            isActive={activeFieldKey === "socialTitle"}
            onChange={(val) => updateField("socialTitle", val)}
            onFocus={() => {
              saveCurrentSelection();
              setActiveFieldKey("socialTitle");
            }}
            placeholder="Pixelogik"
            helperText="Highlighted brand title rendered in blue accent."
          />
        </FieldGrid>

        <FieldGrid cols={1}>
          <RichInputField
            label="Social Section Subtitle"
            value={formValues.socialSubtitle}
            isActive={activeFieldKey === "socialSubtitle"}
            onChange={(val) => updateField("socialSubtitle", val)}
            onFocus={() => {
              saveCurrentSelection();
              setActiveFieldKey("socialSubtitle");
            }}
            rows={2}
            placeholder="Follow our latest productions, projects and creative work."
            helperText="Descriptive narrative positioned above the social badge bar."
          />
        </FieldGrid>

        {/* Social Channels Table */}
        <div className="pt-4 border-t border-zinc-100 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-[13px] sm:text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Active Social Profile Badges ({socials.length})
            </h3>
          </div>

          <div className="border border-zinc-100 rounded-xl overflow-hidden shadow-xs">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-zinc-50 border-b border-zinc-100">
                  <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 w-12">
                    #
                  </th>
                  <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
                    Platform
                  </th>
                  <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
                    Display Name / Handle
                  </th>
                  <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
                    Destination URL
                  </th>
                  <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-[15px] sm:text-sm">
                {socials.map((s, idx) => (
                  <tr key={s.id || idx} className="hover:bg-zinc-50/60 transition-colors">
                    <td className="py-3 px-4 font-mono text-zinc-400 text-[13px] sm:text-xs">
                      {String(idx + 1).padStart(2, "0")}
                    </td>
                    <td className="py-3 px-4 font-semibold text-zinc-800 capitalize">
                      {s.platform || s.name}
                    </td>
                    <td className="py-3 px-4 text-zinc-600 font-mono text-[13px] sm:text-xs">
                      {s.handle || s.name}
                    </td>
                    <td className="py-3 px-4 text-zinc-500 font-mono text-[13px] sm:text-xs truncate max-w-xs">
                      {s.url}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSocial(s);
                            setSocialModalOpen(true);
                          }}
                          className={BTN_GHOST_EDIT}
                        >
                          <Pencil size={12} />
                          <span>Edit</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 7. Section 5: Find Us in Abu Dhabi Map Section */}
      <div className="bg-white rounded-2xl p-8 border border-zinc-100 shadow-[0_1px_4px_rgba(0,0,0,0.04)] space-y-6">
        <SectionHeader
          eyebrow="Section 05"
          title="Map & Office Location"
          description="Abu Dhabi coordinates, Lamar Tower card details, studio photo, and Google Maps directions link."
        />

        <FieldGrid cols={2}>
          <RichInputField
            label="Map Heading Prefix"
            value={formValues.mapTitlePrefix}
            isActive={activeFieldKey === "mapTitlePrefix"}
            onChange={(val) => updateField("mapTitlePrefix", val)}
            onFocus={() => {
              saveCurrentSelection();
              setActiveFieldKey("mapTitlePrefix");
            }}
            placeholder="Find Us in"
            helperText="Prefix heading text (e.g., 'Find Us in')."
          />
          <RichInputField
            label="Map Heading Title (Teal/Blue Accent)"
            value={formValues.mapTitle}
            isActive={activeFieldKey === "mapTitle"}
            onChange={(val) => updateField("mapTitle", val)}
            onFocus={() => {
              saveCurrentSelection();
              setActiveFieldKey("mapTitle");
            }}
            placeholder="Abu Dhabi"
            helperText="Location title rendered in teal/blue accent (e.g., 'Abu Dhabi')."
          />
        </FieldGrid>

        <FieldGrid cols={2}>
          <RichInputField
            label="Directions Button Text"
            value={formValues.mapBtnText}
            isActive={activeFieldKey === "mapBtnText"}
            onChange={(val) => updateField("mapBtnText", val)}
            onFocus={() => {
              saveCurrentSelection();
              setActiveFieldKey("mapBtnText");
            }}
            placeholder="Get Directions"
            helperText="CTA button text opening external map navigation."
          />
          <RichInputField
            label="Google Maps Directions URL"
            value={formValues.mapDirectionsUrl}
            isActive={activeFieldKey === "mapDirectionsUrl"}
            isUrlOrSlug={true}
            onChange={(val) => updateField("mapDirectionsUrl", val)}
            onFocus={() => {
              saveCurrentSelection();
              setActiveFieldKey("mapDirectionsUrl");
            }}
            placeholder="https://maps.app.goo.gl/ZZquess5cxijQZdLA"
            helperText="Direct Google Maps URL for directions."
          />
        </FieldGrid>

        {/* Pinned Card Details */}
        <div className="pt-6 border-t border-zinc-100 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-[13px] sm:text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Pinned Lamar Tower Office Card
            </h3>
          </div>

          <FieldGrid cols={2}>
            <RichInputField
              label="Office Company Name"
              value={formValues.mapCompanyName}
              isActive={activeFieldKey === "mapCompanyName"}
              onChange={(val) => updateField("mapCompanyName", val)}
              onFocus={() => {
                saveCurrentSelection();
                setActiveFieldKey("mapCompanyName");
              }}
              placeholder="Pixelogik Media & Advertising"
              helperText="Company title displayed on the office pin card."
            />
            <RichInputField
              label="Office Building Name"
              value={formValues.mapBuildingName}
              isActive={activeFieldKey === "mapBuildingName"}
              onChange={(val) => updateField("mapBuildingName", val)}
              onFocus={() => {
                saveCurrentSelection();
                setActiveFieldKey("mapBuildingName");
              }}
              placeholder="Lamar Tower"
              helperText="Tower or commercial building name."
            />
          </FieldGrid>

          <FieldGrid cols={1}>
            <RichInputField
              label="Full Physical Address"
              value={formValues.mapAddress}
              isActive={activeFieldKey === "mapAddress"}
              onChange={(val) => updateField("mapAddress", val)}
              onFocus={() => {
                saveCurrentSelection();
                setActiveFieldKey("mapAddress");
              }}
              placeholder="Lamar Tower, Level 08, Al Nahyan (E25), Abu Dhabi, United Arab Emirates"
              helperText="Complete street and postal address."
            />
          </FieldGrid>

          <FieldGrid cols={2}>
            <ImageUploadField
              label="Studio Photo"
              value={formValues.mapImage}
              onChange={(val) => updateField("mapImage", val)}
              onFocus={() => {
                saveCurrentSelection();
                setActiveFieldKey("mapImage");
              }}
              folder="contact/map"
              helperText="Studio image asset shown inside the pinned location card."
            />
            <AltTextField
              label="Studio Photo Alt Text"
              value={formValues.mapImageAlt}
              onChange={(val) => updateField("mapImageAlt", val)}
            />
            <RichInputField
              label="Direct Google Maps Link"
              value={formValues.mapMapsUrl}
              isActive={activeFieldKey === "mapMapsUrl"}
              isUrlOrSlug={true}
              onChange={(val) => updateField("mapMapsUrl", val)}
              onFocus={() => {
                saveCurrentSelection();
                setActiveFieldKey("mapMapsUrl");
              }}
              placeholder="https://maps.app.goo.gl/ZZquess5cxijQZdLA"
              helperText="Link used by the pin card badge."
            />
          </FieldGrid>
        </div>
      </div>

      {/* ── 5. SEO & SOCIAL SHARING ─────────── */}
      <SeoSection
        eyebrow="Section 5"
        values={formValues}
        onChange={updateField}
        pagePath="/contact"
        defaultTitle="Contact Us | Pixelogik Media & Advertising Abu Dhabi"
        defaultDescription="Get in touch with Pixelogik Media Production in Abu Dhabi. Let's create your next video production, commercial film, or photography campaign."
        uploadFolder="contact/seo"
      />





      {/* Link Dialog Modal */}
      {showLinkDialog && (
        <div className="fixed inset-0 z-[999999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl border border-zinc-100 max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
              <h3 className="text-[18px] sm:text-base font-semibold text-zinc-900 flex items-center gap-2">
                <LinkIcon size={16} className="text-[#267298]" />
                <span>Insert Hyperlink</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowLinkDialog(false)}
                className="p-1 rounded-lg text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div>
              <label className="block text-[13px] sm:text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                Destination URL
              </label>
              <input
                type="url"
                value={linkInputUrl}
                onChange={(e) => setLinkInputUrl(e.target.value)}
                placeholder="https://example.com"
                className="w-full h-10 px-3.5 text-[15px] sm:text-sm rounded-xl border border-zinc-200 bg-zinc-50 focus:bg-white focus:outline-none focus:border-[#267298] font-mono text-[13px] sm:text-xs"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    applyCustomLink(linkInputUrl);
                  }
                }}
                autoFocus
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowLinkDialog(false)}
                className="px-4 h-9 text-[15px] sm:text-sm font-medium text-zinc-600 hover:bg-zinc-100 rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => applyCustomLink(linkInputUrl)}
                className="px-4 h-9 bg-[#267298] hover:bg-[#1a4f6a] text-white text-[15px] sm:text-sm font-medium rounded-xl transition-colors shadow-sm cursor-pointer"
              >
                Insert Link
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Social Item Add/Edit Modal */}
      {socialModalOpen && (
        <SocialModal
          initialData={editingSocial}
          onSave={handleSaveSocial}
          onClose={() => {
            setSocialModalOpen(false);
            setEditingSocial(null);
          }}
        />
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
    SOCIAL MODAL HELPER COMPONENT
───────────────────────────────────────────────────────────── */
function SocialModal({
  initialData,
  onSave,
  onClose,
}: {
  initialData: ContactSocialItem | null;
  onSave: (item: ContactSocialItem) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(initialData?.name || "");
  const [platform, setPlatform] = useState<ContactSocialItem["platform"] | "">(
    initialData?.platform || ""
  );
  const [url, setUrl] = useState(initialData?.url || "");
  const [handle, setHandle] = useState(initialData?.handle || "");
  const [image, setImage] = useState(initialData?.image || "");
  const [avatar, setAvatar] = useState(initialData?.avatar || "");
  const [imageAlt, setImageAlt] = useState(initialData?.imageAlt || "");
  const [avatarAlt, setAvatarAlt] = useState(initialData?.avatarAlt || "");
  const [errors, setErrors] = useState<{ name?: string; url?: string; platform?: string }>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: { name?: string; url?: string; platform?: string } = {};
    if (!platform) {
      newErrors.platform = "Select a platform.";
    }
    if (!name.trim()) {
      newErrors.name = "Display name is required.";
    }
    if (!url.trim()) {
      newErrors.url = "Destination URL is required.";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    onSave({
      ...initialData,
      id: initialData?.id || `soc-${Date.now()}`,
      name: name.trim(),
      platform: platform as ContactSocialItem["platform"],
      url: url.trim(),
      handle: handle.trim(),
      image: image.trim() || undefined,
      avatar: avatar.trim() || undefined,
      imageAlt: imageAlt.trim() || undefined,
      avatarAlt: avatarAlt.trim() || undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-[999999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
      <div className="bg-white rounded-2xl shadow-2xl border border-zinc-100 max-w-lg w-full max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between p-6 border-b border-zinc-100 shrink-0">
          <h3 className="text-[15px] sm:text-lg font-semibold text-zinc-900">
            {initialData ? "Edit Social Channel" : "Add Social Channel"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          <div>
            <CustomSelect
              label="Platform Type"
              value={platform}
              placeholder="Select a platform"
              error={errors.platform}
              onChange={(val) => {
                const pVal = val as ContactSocialItem["platform"];
                setPlatform(pVal);
                setErrors((prev) => ({ ...prev, platform: undefined }));
                if (!initialData || !name.trim()) setName(pVal.charAt(0).toUpperCase() + pVal.slice(1));
              }}
              options={[
                { label: "Instagram", value: "instagram" },
                { label: "Threads", value: "threads" },
                { label: "LinkedIn", value: "linkedin" },
                { label: "YouTube", value: "youtube" },
                { label: "Vimeo", value: "vimeo" },
                { label: "Facebook", value: "facebook" },
                { label: "TikTok", value: "tiktok" },
                { label: "Twitter / X", value: "twitter" },
              ]}
              variant="modal"
              size="md"
            />
          </div>

          <div>
            <label className="block text-[13px] sm:text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
              Display Name <span className="text-red-500 font-bold">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                setName(e.target.value);
              }}
              required
              className={`w-full h-10 px-3 text-[15px] sm:text-sm rounded-xl border bg-zinc-50 focus:bg-white focus:outline-none transition-all ${
                errors.name
                  ? "border-red-400 ring-2 ring-red-400/20"
                  : "border-zinc-200 focus:border-[#267298] focus:ring-2 focus:ring-[#267298]/15"
              }`}
            />
            {errors.name && (
              <p className="text-xs text-red-500 font-medium mt-1">{errors.name}</p>
            )}
          </div>

          <div>
            <label className="block text-[13px] sm:text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
              Handle / Username
            </label>
            <input
              type="text"
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              placeholder="@pixelogik"
              className="w-full h-10 px-3 text-[15px] sm:text-sm rounded-xl border border-zinc-200 bg-zinc-50 focus:bg-white focus:outline-none focus:border-[#267298] font-mono text-[13px] sm:text-xs"
            />
          </div>

          <div>
            <label className="block text-[13px] sm:text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
              Destination URL <span className="text-red-500 font-bold">*</span>
            </label>
            <input
              type="url"
              value={url}
              onChange={(e) => {
                if (errors.url) setErrors((prev) => ({ ...prev, url: undefined }));
                setUrl(e.target.value);
              }}
              required
              placeholder="https://..."
              className={`w-full h-10 px-3 text-[15px] sm:text-sm rounded-xl border bg-zinc-50 focus:bg-white focus:outline-none font-mono text-[13px] sm:text-xs transition-all ${
                errors.url
                  ? "border-red-400 ring-2 ring-red-400/20"
                  : "border-zinc-200 focus:border-[#267298] focus:ring-2 focus:ring-[#267298]/15"
              }`}
            />
            {errors.url && (
              <p className="text-xs text-red-500 font-medium mt-1">{errors.url}</p>
            )}
          </div>

          <ImageUploadField
            label="Profile Photo"
            helperText="Round profile picture in this card's header. Leave empty to use the Pixelogik logo."
            value={avatar}
            onChange={setAvatar}
            folder="contact/socials"
          />
          <AltTextField
            label="Profile Photo Alt Text"
            value={avatarAlt}
            onChange={setAvatarAlt}
          />

          <ImageUploadField
            label="Card Image"
            helperText="Shown in this channel's preview card on the contact page. Leave empty to use the default image."
            value={image}
            onChange={setImage}
            folder="contact/socials"
          />
          <AltTextField
            label="Card Image Alt Text"
            value={imageAlt}
            onChange={setImageAlt}
          />

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 h-9 text-[15px] sm:text-sm font-medium text-zinc-600 hover:bg-zinc-100 rounded-xl transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 h-9 bg-[#267298] hover:bg-[#1a4f6a] text-white text-[15px] sm:text-sm font-medium rounded-xl transition-colors shadow-sm cursor-pointer"
            >
              Save Channel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
