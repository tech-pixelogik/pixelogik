"use client";

import React, { useState, useRef, useTransition, useEffect, useMemo } from "react";
import { useUnsavedGuard } from "@/components/admin/UnsavedChangesGuard";
import { 
  Bold, Italic, Underline, Strikethrough, 
  AlignLeft, AlignCenter, AlignRight, AlignJustify,
  List, ListOrdered, Link as LinkIcon, Unlink,
  Code, Quote, Pilcrow,
  Undo, Redo, Eraser, Palette, Highlighter, 
  ChevronDown, Save, Check,
  AlertCircle, CheckCircle2, Loader2, Sparkles, Megaphone, ArrowLeft,
  ExternalLink,
  Indent,
  Outdent,
} from "lucide-react";
import Link from "next/link";
import VideoUrlInput from "@/components/admin/VideoUrlInput";
import VideoPosterField from "@/components/admin/VideoPosterField";
import AltTextField from "@/components/admin/AltTextField";
import { saveCallToActionContent } from "./actions";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { 
  CustomFormSchema, 
  DEFAULT_CUSTOM_FORMS, 
  CONTACT_CTA_FORM 
} from "@/lib/forms/customFormSchemas";
import { DEFAULT_GLOBAL_CTA, DEFAULT_FAVICON, type CallToActionData } from "@/types/callToAction";
import FaviconField from "@/components/admin/FaviconField";
import { handlePlainTextPaste } from "@/lib/text/plainPaste";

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

const BTN_PRIMARY = "inline-flex items-center gap-2 h-9 px-4 bg-[#267298] text-white text-[15px] sm:text-sm font-medium rounded-xl hover:bg-[#1a4f6a] transition-all active:scale-95 shrink-0 cursor-pointer shadow-sm";
const BTN_PRIMARY_SUCCESS = "inline-flex items-center gap-2 h-9 px-4 bg-emerald-600 text-white text-[15px] sm:text-sm font-medium rounded-xl hover:bg-emerald-700 transition-all active:scale-95 shrink-0 shadow-sm";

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
      className={`p-1.5 rounded-md transition-all text-xs flex items-center justify-center cursor-pointer ${
        isActive 
          ? "bg-white text-[#267298] shadow-xs font-semibold" 
          : "text-zinc-600 hover:text-zinc-900 hover:bg-white/60"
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
}: {
  eyebrow: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 pb-6 border-b border-zinc-100">
      <div>
        <p className="text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 mb-1">{eyebrow}</p>
        <h2 className="text-[18px] sm:text-lg font-semibold text-zinc-900">{title}</h2>
        {description && <p className="text-[14px] sm:text-sm text-zinc-500 mt-1 max-w-2xl">{description}</p>}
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
  placeholder = ""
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
    if (contentRef.current) { onChange(contentRef.current.innerHTML); }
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
      ? (isUrlOrSlug
          ? "border-amber-400 ring-2 ring-amber-400/15 bg-white font-mono text-[13px] sm:text-xs"
          : "border-[#267298] ring-2 ring-[#267298]/15 bg-white")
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
          placeholder={placeholder || `Enter URL…`}
          className={`${baseInput} h-10 font-mono text-[13px] sm:text-xs`}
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
          onKeyUp={() => { if (onFocus) onFocus(); }}
          onMouseUp={() => { if (onFocus) onFocus(); }}
          className={`${baseInput} py-2.5 prose prose-sm max-w-none empty:before:content-[attr(data-placeholder)] empty:before:text-zinc-400 ${rows > 1 ? "min-h-[88px]" : "min-h-[42px]"}`}
          data-placeholder={placeholder || `Enter ${label.toLowerCase()}…`}
        />
      )}
      {helperText && (
        <p className="text-[13px] sm:text-xs text-zinc-400 leading-normal">{helperText}</p>
      )}
    </div>
  );
}

const FIELD_META: Record<string, { section: string; label: string; isUrlOrSlug?: boolean }> = {
  title: { section: "Project Inquiry", label: "Headline Title" },
  subtitle: { section: "Project Inquiry", label: "Subtitle Description" },
  btnText: { section: "Project Inquiry", label: "Button Label" },
  btnLink: { section: "Project Inquiry", label: "Button Destination Link", isUrlOrSlug: true },
  videoUrl: { section: "Project Inquiry", label: "Background Video URL", isUrlOrSlug: true },
  poster: { section: "Project Inquiry", label: "Video First Frame / Poster", isUrlOrSlug: true },
  formId: { section: "Custom Form Integration", label: "Selected Inquiry Form" },
};

export default function CallToActionRichEditor({ 
  initialContent,
  availableForms = [],
}: { 
  initialContent: CallToActionData;
  availableForms?: CustomFormSchema[];
}) {
  const formsPool = availableForms && availableForms.length > 0 ? availableForms : DEFAULT_CUSTOM_FORMS;

  const [formValues, setFormValues] = useState<CallToActionData>({
    title: initialContent.title ?? DEFAULT_GLOBAL_CTA.title,
    subtitle: initialContent.subtitle ?? DEFAULT_GLOBAL_CTA.subtitle,
    btnText: initialContent.btnText ?? DEFAULT_GLOBAL_CTA.btnText,
    btnLink: initialContent.btnLink ?? DEFAULT_GLOBAL_CTA.btnLink,
    videoUrl: initialContent.videoUrl ?? DEFAULT_GLOBAL_CTA.videoUrl,
    poster: initialContent.poster ?? DEFAULT_GLOBAL_CTA.poster ?? "",
    posterAlt: initialContent.posterAlt ?? "",
    formId: initialContent.formId ?? DEFAULT_GLOBAL_CTA.formId ?? "contact-cta",
    email: initialContent.email ?? DEFAULT_GLOBAL_CTA.email,
    footerAddress: initialContent.footerAddress ?? DEFAULT_GLOBAL_CTA.footerAddress,
    footerEmail: initialContent.footerEmail ?? DEFAULT_GLOBAL_CTA.footerEmail,
    footerPhone: initialContent.footerPhone ?? DEFAULT_GLOBAL_CTA.footerPhone,
    favicon: initialContent.favicon ?? "",
  });

  const formOptions = useMemo(() => {
    return formsPool.map((f) => ({
      label: `${f.formTitle} (Sheet: ${f.sheetName})`,
      value: f.id,
    }));
  }, [formsPool]);

  const [capturedTimestamp, setCapturedTimestamp] = useState<number | null>(null);
  const [activeFieldKey, setActiveFieldKey] = useState<string>("title");
  const [showColorPicker, setShowColorPicker] = useState<boolean>(false);
  const [showHighlightPicker, setShowHighlightPicker] = useState<boolean>(false);
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);
  const [isPending, startTransition] = useTransition();
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);

  const savedSelectionRef = useRef<Range | null>(null);
  const activeEditableRef = useRef<HTMLElement | null>(null);
  const [showLinkDialog, setShowLinkDialog] = useState<boolean>(false);
  const [linkInputUrl, setLinkInputUrl] = useState<string>("https://");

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
    p: true,
    alignLeft: false,
    alignCenter: false,
    alignRight: false,
    alignJustify: false,
    unorderedList: false,
    orderedList: false,
    link: false,
  });

  const updateField = (key: keyof CallToActionData, value: string) => {
    setFormValues(prev => ({ ...prev, [key]: value }));
    setHasUnsavedChanges(true);
    setSavedSuccess(false);
  };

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
  const applyColor = (color: string) => { executeCommand("foreColor", color); setShowColorPicker(false); };
  const applyHighlight = (color: string) => { executeCommand("hiliteColor", color); setShowHighlightPicker(false); };

  const openMainLinkDialog = () => {
    saveCurrentSelection();
    setShowLinkDialog(true);
    setShowColorPicker(false);
    setShowHighlightPicker(false);
  };

  const applyMainCustomLink = (url: string) => {
    restoreSelection();
    if (url && url.trim()) { executeCommand("createLink", url.trim()); }
    setShowLinkDialog(false);
  };

  const updateActiveFormats = () => {
    if (typeof document === "undefined") return;
    try {
      const formatBlock = (document.queryCommandValue("formatBlock") || "").toLowerCase().replace(/<|>/g, '');
      const sel = window.getSelection();
      let isCode = false;
      let isQuote = false;
      let isLink = false;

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
      if (!target.closest(".relative")) {
        setShowColorPicker(false);
        setShowHighlightPicker(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showColorPicker, showHighlightPicker]);

  useUnsavedGuard({ dirty: hasUnsavedChanges, isPending, onSave: () => handleSubmit() });

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    startTransition(async () => {
      const formData = new FormData();
      Object.entries(formValues).forEach(([k, v]) => {
        if (v !== undefined && v !== null) {
          formData.append(k, v);
        }
      });

      const res = await saveCallToActionContent(formData);
      if (res.success) {
        setSavedSuccess(true);
        setHasUnsavedChanges(false);
        setTimeout(() => setSavedSuccess(false), 3000);
      } else {
        alert("Failed to save changes: " + (res.error || "Unknown error"));
      }
    });
  };

  const currentFieldInfo = FIELD_META[activeFieldKey] || { section: "Global CTA", label: activeFieldKey, isUrlOrSlug: false };
  const isUrlOrSlug = currentFieldInfo?.isUrlOrSlug === true;

  return (
    <div className="space-y-8 pb-16 animate-in fade-in duration-300">
      {/* ── HEADER ──────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link href="/admin/pages" className="inline-flex items-center gap-1.5 text-[15px] sm:text-sm text-zinc-400 hover:text-zinc-700 mb-3 transition-colors">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
            Back to Pages
          </Link>
          <h1 className="text-[20px] sm:text-2xl font-semibold text-zinc-900 tracking-tight">Call to Action Content Editor</h1>
          <p className="text-[15px] sm:text-sm text-zinc-500 mt-1">Manage the headline, subtitle, button destination, background video mask, and custom inquiry form for the global bottom CTA across all pages.</p>
        </div>
      </div>

      {/* ── STICKY TOOLBAR ──────────────────────────────────── */}
      <div className="sticky top-3 z-40 bg-white border border-zinc-200 shadow-sm rounded-2xl">

        {/* Row 1: Active Field Context (Left) & Unsaved Changes Indicator (Right) */}
        <div className="flex items-center justify-between gap-4 px-4 py-2.5 border-b border-zinc-100 bg-white rounded-t-2xl">
          <div className="flex items-center gap-2 text-[13px] sm:text-xs min-w-0">
            <span className={`w-2 h-2 rounded-full shrink-0 ${isUrlOrSlug ? "bg-amber-400" : "bg-[#267298] animate-pulse"}`} />
            <span className="text-zinc-400 shrink-0">Active Field:</span>
            <span className="font-semibold text-zinc-700 shrink-0">{currentFieldInfo.section}</span>
            <span className="text-zinc-300">›</span>
            <span className="font-semibold text-[#267298] truncate">{currentFieldInfo.label}</span>
            {isUrlOrSlug && (
              <span className="ml-1.5 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[11px] sm:text-[10px] font-semibold shrink-0">URL / Slug</span>
            )}
          </div>
          {hasUnsavedChanges && (
            <div className="flex items-center gap-1.5 text-[12px] sm:text-[11px] font-medium text-amber-600 bg-amber-50 px-2.5 py-0.5 rounded-md border border-amber-200 shrink-0 animate-in fade-in zoom-in-95 duration-200">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
              Unsaved Changes
            </div>
          )}
        </div>

        {/* Row 2: Formatting Tools (Left) + Save All Changes Button (Right) */}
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
                        <button key={c.value} type="button" onMouseDown={(e) => { e.preventDefault(); applyColor(c.value); }} className="flex items-center gap-1.5 p-1 rounded-lg hover:bg-zinc-50 text-[12px] sm:text-[11px]">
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
                        <button key={h.value} type="button" onMouseDown={(e) => { e.preventDefault(); applyHighlight(h.value); }} className="flex items-center gap-1.5 p-1 rounded-lg hover:bg-zinc-50 text-[12px] sm:text-[11px]">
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
                {showLinkDialog && (
                  <div className="absolute right-0 top-full mt-2 p-3 bg-white rounded-xl shadow-xl border border-zinc-100 z-50 w-72 animate-in fade-in zoom-in-95">
                    <p className="text-[13px] sm:text-xs font-semibold text-zinc-800 mb-2">Insert Link</p>
                    <input
                      type="text"
                      value={linkInputUrl}
                      onChange={(e) => setLinkInputUrl(e.target.value)}
                      placeholder="https://... or /contact"
                      className="w-full px-3 py-2 text-[13px] sm:text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#267298]/20 focus:border-[#267298] font-mono text-zinc-800 mb-2.5"
                      autoFocus
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button type="button" onClick={() => setShowLinkDialog(false)} className="h-8 px-3 text-[13px] sm:text-xs font-medium text-zinc-600 hover:bg-zinc-100 rounded-lg">Cancel</button>
                      <button type="button" onClick={() => applyMainCustomLink(linkInputUrl)} className="h-8 px-3 text-[13px] sm:text-xs font-semibold bg-[#267298] text-white hover:bg-[#1a4f6a] rounded-lg">Apply</button>
                    </div>
                  </div>
                )}
              </div>
              <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); executeCommand("unlink"); }} title="Remove Link"><Unlink size={14} /></ToolbarBtn>
              <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); executeCommand("removeFormat"); }} title="Clear Formatting" className="text-red-500 hover:text-red-700 hover:bg-red-50"><Eraser size={14} /></ToolbarBtn>
            </ToolbarGroup>

          </div>

          {/* Save All Changes Button placed to the right of editor options */}
          <div className="shrink-0 pl-2">
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isPending}
              className={savedSuccess ? BTN_PRIMARY_SUCCESS : BTN_PRIMARY}
            >
              {isPending ? (
                <><div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" /><span>Saving…</span></>
              ) : savedSuccess ? (
                <><Check size={15} /><span>Saved!</span></>
              ) : (
                <><Save size={15} /><span>Save All Changes</span></>
              )}
            </button>
          </div>
        </div>

      </div>

      {/* ── 3. FORM CARD ─────────────────────────────────── */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-6">
          <SectionHeader
            eyebrow="Section 8 · Project Inquiry"
            title="Bottom Call-to-Action Banner"
            description="Manage the headline, subtitle, button label, and background video mask."
          />

          <FieldGrid cols={2}>
            <RichInputField 
              label="Headline Title" 
              helperText="Main call to action heading" 
              value={formValues.title || ""} 
              isActive={activeFieldKey === "title"} 
              onFocus={() => { saveCurrentSelection(); setActiveFieldKey("title"); }} 
              onChange={(val) => updateField("title", val)} 
              placeholder="Have a Story to Tell?"
            />
            <RichInputField 
              label="Button Label" 
              helperText="Call to action button text" 
              value={formValues.btnText || ""} 
              isActive={activeFieldKey === "btnText"} 
              onFocus={() => { saveCurrentSelection(); setActiveFieldKey("btnText"); }} 
              onChange={(val) => updateField("btnText", val)} 
              placeholder="Contact Us"
            />
          </FieldGrid>

          <RichInputField 
            label="Subtitle Description" 
            helperText="Supporting text below headline" 
            value={formValues.subtitle || ""} 
            rows={3} 
            isActive={activeFieldKey === "subtitle"} 
            onFocus={() => { saveCurrentSelection(); setActiveFieldKey("subtitle"); }} 
            onChange={(val) => updateField("subtitle", val)} 
            placeholder="From a single production to a large-scale campaign or event, let's create visual content that connects."
          />

          <FieldGrid cols={1}>
            <RichInputField
              label="Button Destination Link"
              helperText="Target route or anchor URL" 
              value={formValues.btnLink || ""} 
              isUrlOrSlug={true} 
              isActive={activeFieldKey === "btnLink"} 
              onFocus={() => { saveCurrentSelection(); setActiveFieldKey("btnLink"); }} 
              onChange={(val) => updateField("btnLink", val)} 
              placeholder="/contact"
            />
            <VideoUrlInput 
              label="Background Video URL" 
              helperText="Paste the Vimeo direct video link (1080p MP4 file link) shown in the inquiry block" 
              value={formValues.videoUrl || ""} 
              isActive={activeFieldKey === "videoUrl"} 
              uploadFolder="call-to-action"
              onFocus={() => setActiveFieldKey("videoUrl")} 
              onChange={(val) => updateField("videoUrl", val)} 
              onCaptureFrame={(dataUrl, timestamp) => {
                updateField("poster", dataUrl);
                setCapturedTimestamp(timestamp);
              }}
              placeholder="https://player.vimeo.com/progressive_redirect/playback/.../1080p/file.mp4?..." 
            />
            <VideoPosterField
              label="Video First Frame / Poster"
              helperText="Extracted first frame or custom image displayed while the background video buffers to avoid black screens."
              value={formValues.poster || ""}
              videoUrl={formValues.videoUrl || ""}
              uploadFolder="call-to-action"
              capturedTimestamp={capturedTimestamp}
              autoExtract
              onChange={(val, timestamp) => {
                updateField("poster", val);
                setCapturedTimestamp(timestamp);
              }}
            />
            <AltTextField
              label="Poster Alt Text"
              mediaType="video"
              value={formValues.posterAlt || ""}
              onChange={(val) => updateField("posterAlt", val)}
            />
          </FieldGrid>

          {/* ── CUSTOM FORM INTEGRATION BOX ─────────────────── */}
          <div className="p-6 rounded-2xl bg-zinc-50 border border-zinc-200/80 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-[15px] sm:text-sm font-semibold text-zinc-900">
                    Custom Form Integration
                  </h3>
                  <span className="px-2 py-0.5 rounded-full bg-[#267298]/10 text-[#267298] text-[11px] sm:text-[10px] font-semibold">
                    Dynamic Fields
                  </span>
                </div>
                <p className="text-[13px] sm:text-xs text-zinc-500 mt-0.5">
                  Select a custom form to display in the website&apos;s call-to-action footer. Submissions are synced directly to Google Sheets.
                </p>
              </div>

              <Link
                href="/admin/forms"
                target="_blank"
                className="inline-flex items-center gap-1.5 h-8 px-3.5 bg-white border border-zinc-200 text-zinc-700 hover:text-[#267298] hover:border-[#267298]/30 text-[13px] sm:text-xs font-medium rounded-xl transition-all shadow-2xs shrink-0 cursor-pointer"
              >
                <ExternalLink size={13} className="text-[#267298]" />
                <span>Manage Forms</span>
              </Link>
            </div>

            {/* Custom Form Selection Dropdown */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 min-h-[22px]">
                <label className={`block text-[15px] sm:text-sm font-medium transition-colors ${activeFieldKey === "formId" ? "text-[#267298]" : "text-zinc-700"}`}>
                  Inquiry Form
                </label>
                <span className="text-xs text-zinc-400">
                  {formsPool.length} custom forms available
                </span>
              </div>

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
                Choose which custom form visitors will see in the bottom call-to-action. You can build new forms or customize fields on the{" "}
                <Link href="/admin/forms" target="_blank" className="text-[#267298] underline">
                  Forms manager page
                </Link>.
              </p>
            </div>
          </div>

          {/* ── FOOTER CONTACT DETAILS BOX ─────────────────── */}
          <div className="p-6 rounded-2xl bg-zinc-50 border border-zinc-200/80 space-y-5">
            <div>
              <h3 className="text-[15px] sm:text-sm font-semibold text-zinc-900">Footer Contact Details</h3>
              <p className="text-[13px] sm:text-xs text-zinc-500 mt-0.5">
                Shown under &ldquo;Contact Details&rdquo; in the website footer.
              </p>
            </div>
            {([
              { key: "footerAddress", label: "Address", helper: "One line per row, as it appears in the footer.", multiline: true, placeholder: "Lamar Tower - L5\nAl Nahyan E25\nAbu Dhabi, UAE" },
              { key: "footerEmail", label: "Email", helper: "", multiline: false, placeholder: "connect@pixelogik.ae" },
              { key: "footerPhone", label: "Phone", helper: "", multiline: false, placeholder: "+971 50 736 6245" },
            ] as const).map((f) => (
              <div key={f.key} className="space-y-1.5">
                <label className={`block text-[15px] sm:text-sm font-medium transition-colors ${activeFieldKey === f.key ? "text-[#267298]" : "text-zinc-700"}`}>
                  {f.label}
                </label>
                {f.multiline ? (
                  <textarea
                    rows={3}
                    value={formValues[f.key] || ""}
                    onFocus={() => setActiveFieldKey(f.key)}
                    onChange={(e) => updateField(f.key, e.target.value)}
                    placeholder={f.placeholder}
                    className="w-full px-3.5 py-2.5 bg-white border border-zinc-200 rounded-xl text-[15px] sm:text-sm text-zinc-900 outline-none focus:border-[#267298] focus:ring-2 focus:ring-[#267298]/15"
                  />
                ) : (
                  <input
                    type="text"
                    value={formValues[f.key] || ""}
                    onFocus={() => setActiveFieldKey(f.key)}
                    onChange={(e) => updateField(f.key, e.target.value)}
                    placeholder={f.placeholder}
                    className="w-full h-10 px-3.5 bg-white border border-zinc-200 rounded-xl text-[15px] sm:text-sm text-zinc-900 outline-none focus:border-[#267298] focus:ring-2 focus:ring-[#267298]/15"
                  />
                )}
                {f.helper && <p className="text-[13px] sm:text-xs text-zinc-400">{f.helper}</p>}
              </div>
            ))}
          </div>

          {/* ── SITE FAVICON ─────────────────── */}
          <FaviconField
            value={formValues.favicon || ""}
            onChange={(url) => updateField("favicon", url)}
            fallbackSrc={DEFAULT_FAVICON}
          />
        </div>

        {/* ── BOTTOM SAVE BUTTON ───────────────────────────── */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={isPending}
            className={savedSuccess ? BTN_PRIMARY_SUCCESS : BTN_PRIMARY}
            style={{ height: 40, paddingLeft: 24, paddingRight: 24, fontSize: 14 }}
          >
            {isPending ? (
              <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Saving All Changes…</>
            ) : savedSuccess ? (
              <><Check size={16} />All Changes Saved!</>
            ) : (
              <><Save size={16} />Save All Changes</>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
