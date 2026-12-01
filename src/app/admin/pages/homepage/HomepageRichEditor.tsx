"use client";

import { DraftPublishButtons, DraftBadge } from "@/components/admin/DraftPublishButtons";
import { useUnsavedGuard } from "@/components/admin/UnsavedChangesGuard";
import React, { useState, useRef, useTransition, useEffect } from "react";
import { 
  Bold, Italic, Underline, Strikethrough, 
  AlignLeft, AlignCenter, AlignRight, AlignJustify,
  List, ListOrdered, Link as LinkIcon, Unlink,
  Indent, Outdent,
  Code, Quote, Pilcrow,
  Undo, Redo, Eraser, Palette, Highlighter, 
  ChevronDown, Save, Check,
  Sparkles, Megaphone, ArrowUpRight,
  UploadCloud, Upload, Loader2, CheckCircle2, X,
  Camera, SlidersHorizontal, Trash2, Film, AlertCircle
} from "lucide-react";
import Link from "next/link";
import { saveHomepageContent } from "./actions";
import { toTitleTag, type TitleTag } from "@/lib/seo/titleTag";
import VideoUrlInput from "@/components/admin/VideoUrlInput";
import AltTextField from "@/components/admin/AltTextField";
import dynamic from "next/dynamic";
import { extractVideoThumbnail } from "@/lib/media/videoThumbnail";
import { uploadFileToFirebase, uploadExtractedFrameToFirebase } from "@/lib/upload/lazyUpload";
import { handlePlainTextPaste } from "@/lib/text/plainPaste";
import SeoSection from "@/components/admin/SeoSection";
import { seoToFormValues } from "@/lib/seo/seo";

// Scrubber modal is only fetched when it is opened
const VideoFrameSelectorModal = dynamic(() => import("@/components/admin/VideoFrameSelectorModal"), {
  ssr: false,
});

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
  heroTitle: { section: "Hero Section", label: "Title Prefix" },
  heroAnimatingWords: { section: "Hero Section", label: "Rotating Animated Words" },
  heroSubtitle: { section: "Hero Section", label: "Hero Subtitle" },
  heroVideoUrl: { section: "Hero Section", label: "Background Video URL", isUrlOrSlug: true },
  heroPoster: { section: "Hero Section", label: "Hero First Frame / Video Poster", isUrlOrSlug: true },
  heroPrimaryBtnText: { section: "Hero Section", label: "Primary Button Label (White Pill)" },
  heroPrimaryBtnLink: { section: "Hero Section", label: "Primary Button Destination Link", isUrlOrSlug: true },
  heroSecondaryBtnText: { section: "Hero Section", label: "Secondary Button Label (Translucent)" },
  heroSecondaryBtnLink: { section: "Hero Section", label: "Secondary Button Destination Link", isUrlOrSlug: true },
  introText1: { section: "Hero Intro Sequence", label: "Intro Cascade Line 1" },
  introText2: { section: "Hero Intro Sequence", label: "Intro Cascade Line 2" },
  introText3: { section: "Hero Intro Sequence", label: "Intro Cascade Line 3" },
  introDesc: { section: "Hero Intro Sequence", label: "Intro Narrative Description" },
  introImg: { section: "Hero Intro Sequence", label: "Center Capsule Image" },

  statsTitle: { section: "Statistics", label: "Headline Title" },
  statsDescription: { section: "Statistics", label: "Description Narrative Text" },
  statsBtnText: { section: "Statistics", label: "CTA Button Label" },
  statsBtnLink: { section: "Statistics", label: "CTA Button Destination Link", isUrlOrSlug: true },
  stat1: { section: "Statistics", label: "Stat 1 Value" },
  stat1Label: { section: "Statistics", label: "Stat 1 Label" },
  stat2: { section: "Statistics", label: "Stat 2 Value" },
  stat2Label: { section: "Statistics", label: "Stat 2 Label" },
  stat3: { section: "Statistics", label: "Stat 3 Value" },
  stat3Label: { section: "Statistics", label: "Stat 3 Label" },
  stat4: { section: "Statistics", label: "Stat 4 Value" },
  stat4Label: { section: "Statistics", label: "Stat 4 Label" },

  mediaTitle: { section: "Media Production", label: "Section Headline (Title)" },
  mediaSubtitle: { section: "Media Production", label: "Description Subtitle Narrative" },

  specialtyTitle: { section: "Specialty Callout", label: "Headline (Title)" },
  specialtySubtitle: { section: "Specialty Callout", label: "Description Subtitle Narrative" },
  specialtyBtn: { section: "Specialty Callout", label: "Button Label / Text" },
  specialtyBtnLink: { section: "Specialty Callout", label: "Button Target Link / URL", isUrlOrSlug: true },

  workTitle: { section: "Our Work", label: "Headline (Title)" },
  workSubtitle: { section: "Our Work", label: "Description Subtitle Narrative" },
  workBtn: { section: "Our Work", label: "Portfolio Button Label" },
  workBtnLink: { section: "Our Work", label: "Portfolio Destination Link / URL", isUrlOrSlug: true },

  clientsTitle: { section: "Trusted Clients", label: "Headline (Title)" },
  clientsSubtitle: { section: "Trusted Clients", label: "Description Subtitle Narrative" },
  clientsBtn: { section: "Trusted Clients", label: "CTA Button Label" },
  clientsBtnLink: { section: "Trusted Clients", label: "CTA Button Destination Link / URL", isUrlOrSlug: true },

  storiesTitle: { section: "Projects & Stories", label: "Headline (Title)" },
  storiesSubtitle: { section: "Projects & Stories", label: "Description Subtitle Narrative" },
  storiesBtn: { section: "Projects & Stories", label: "Projects CTA Button Label" },
  storiesBtnLink: { section: "Projects & Stories", label: "Projects Destination Link / URL", isUrlOrSlug: true },
};

/* ─────────────────────────────────────────────────────────────
    SHARED BUTTON CLASSES & TOOLBAR SUBCOMPONENTS
───────────────────────────────────────────────────────────── */
const BTN_PRIMARY = "inline-flex items-center gap-2 h-9 px-4 bg-[#267298] text-white text-[15px] sm:text-sm font-medium rounded-xl hover:bg-[#1a4f6a] transition-all active:scale-95 shrink-0 shadow-sm cursor-pointer";
const BTN_PRIMARY_SUCCESS = "inline-flex items-center gap-2 h-9 px-4 bg-emerald-600 text-white text-[15px] sm:text-sm font-medium rounded-xl hover:bg-emerald-700 transition-all active:scale-95 shrink-0 shadow-sm cursor-pointer";
const BTN_SECONDARY = "inline-flex items-center gap-2 h-9 px-4 text-[15px] sm:text-sm font-medium text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all active:scale-95 shrink-0 cursor-pointer";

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
        <p className="text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 mb-1">{eyebrow}</p>
        <h2 className="text-[15px] sm:text-lg font-semibold text-zinc-900">{title}</h2>
        {description && <p className="text-[15px] sm:text-sm text-zinc-500 mt-1 max-w-xl">{description}</p>}
      </div>
      {action && <div className="shrink-0 mt-1">{action}</div>}
    </div>
  );
}

function FieldGrid({ children, cols = 2 }: { children: React.ReactNode; cols?: 1 | 2 | 3 | 4 }) {
  const colClass = { 1: "grid-cols-1", 2: "grid-cols-1 md:grid-cols-2", 3: "grid-cols-1 md:grid-cols-3", 4: "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4" }[cols];
  return <div className={`grid ${colClass} gap-5`}>{children}</div>;
}

const FULL_MEDIA_SUBTITLE = 'From concept to final delivery, Pixelogik brings creative, production, and post-production together to create visual content for brands, businesses, and organisations.';
const FULL_WORK_SUBTITLE = 'From government initiatives and corporate campaigns to exhibitions, conferences, launches, and brand stories, our work spans sectors and markets.';
const FULL_CLIENTS_SUBTITLE = 'We work with government entities, public-sector organizations, leading brands and large-scale events across the UAE and beyond.';

function resolveFullSubtitle(text: string | undefined, fallbackFull: string, prefixKeyword: string): string {
  if (!text) return fallbackFull;
  const trimmed = text.trim();
  if (
    trimmed.endsWith("...") ||
    trimmed.endsWith("…") ||
    trimmed.includes("...") ||
    trimmed.includes("…") ||
    trimmed === prefixKeyword ||
    (trimmed.startsWith(prefixKeyword) && trimmed.length < fallbackFull.length * 0.8)
  ) {
    return fallbackFull;
  }
  return text;
}

export default function HomepageRichEditor({
  initialContent,
}: {
  initialContent: any;
}) {
  const hero = initialContent?.hero || {};
  const stats = initialContent?.statistics || {};
  const stories = initialContent?.stories || {};
  const media = initialContent?.media || {};
  const specialty = initialContent?.specialty || {};
  const work = initialContent?.work || {};
  const clients = initialContent?.clients || {};

  const [formValues, setFormValues] = useState<Record<string, string>>({
    heroTitle: hero.title || 'We ',
    heroAnimatingWords: hero.animatingWords || 'Capture, Create, Produce, Inspire',
    heroSubtitle: hero.subtitle || 'We create stunning visual experiences.',
    heroVideoUrl: hero.videoUrl || '/videos/hero-bg.mp4',
    heroPoster: hero.poster || hero.heroImg || '',
    heroPosterAlt: hero.posterAlt || '',
    introImgAlt: hero.introImgAlt || '',
    heroPrimaryBtnText: hero.primaryBtnText || 'View Our Work',
    heroPrimaryBtnLink: hero.primaryBtnLink || '/portfolio',
    heroSecondaryBtnText: hero.secondaryBtnText || 'Start a Project',
    heroSecondaryBtnLink: hero.secondaryBtnLink || '/contact',
    introTitleTag: toTitleTag(hero.introTitleTag),
    introText1: hero.introText1 || 'Photography',
    introText2: hero.introText2 || '& Video Production',
    introText3: hero.introText3 || 'Company in Abu Dhabi, UAE',
    introImg: hero.introImg || 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?q=80&w=400&auto=format&fit=crop',
    introDesc: hero.introDesc || 'Pixelogik is a creative media and video production company in Abu Dhabi, with 10+ years of experience creating visual stories for brands, events, campaigns, and digital experiences across the UAE and beyond.',
    
    statsTitle: stats.title
      ? `${stats.title_prefix ?? stats.titlePrefix ?? ''}${stats.title}`
      : 'Trusted by government entities,\nleading brands and major events',
    statsDescription: stats.description || stats.subtitle || 'We partner with leading government entities, visionary brands, and global events to produce world-class creative media and compelling visual stories.',
    statsBtnText: stats.btn_text || stats.buttonText || 'More About Us',
    statsBtnLink: (stats.btn_link && stats.btn_link !== '#about') ? stats.btn_link : (stats.buttonLink && stats.buttonLink !== '#about' ? stats.buttonLink : '/about'),
    stat1: stats.stat1 || '100+',
    stat1Label: stats.stat1_label || 'Projects',
    stat2: stats.stat2 || '50+',
    stat2Label: stats.stat2_label || 'Clients',
    stat3: stats.stat3 || '5',
    stat3Label: stats.stat3_label || 'Awards',
    stat4: stats.stat4 || '50+',
    stat4Label: stats.stat4_label || 'Creative Professionals',

    mediaTitle: media.title || 'Media Production <span style="color: #205B79">Services</span>',
    mediaSubtitle: resolveFullSubtitle(media.subtitle, FULL_MEDIA_SUBTITLE, 'From concept to final delivery'),

    specialtyTitle: specialty.title || 'Looking for something specific?',
    specialtySubtitle: specialty.subtitle || specialty.description || "Tell us what you're trying to create and we'll help you find the right production approach",
    specialtyBtn: specialty.btn || 'Discuss Your Project',
    specialtyBtnLink: specialty.btn_link || specialty.btnLink || '#contact',

    workTitle: work.title || 'Our Work',
    workBtn: work.btn || 'View Our Portfolio',
    workBtnLink: work.btn_link || work.btnLink || '/portfolio',
    workSubtitle: resolveFullSubtitle(work.subtitle, FULL_WORK_SUBTITLE, 'From government initiatives'),

    clientsTitle: clients.title || 'Trusted by 300+ Clients Across Sectors',
    clientsBtn: clients.btn || 'More About Pixelogik',
    clientsBtnLink: clients.btn_link || clients.btnLink || '/about',
    clientsSubtitle: resolveFullSubtitle(clients.subtitle, FULL_CLIENTS_SUBTITLE, 'We work with government entities'),

    storiesTitle: stories.title || 'Projects',
    storiesSubtitle: stories.subtitle || 'Explore our latest projects, productions and work',
    storiesBtn: stories.btn || 'Explore More',
    storiesBtnLink: stories.btn_link || stories.btnLink || '/projects',

    ...seoToFormValues(initialContent?.seo),
  });

  const [activeFieldKey, setActiveFieldKey] = useState<string>("heroTitle");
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

  // Hero First Frame / Video Poster States
  const [isHeroFrameSelectorOpen, setIsHeroFrameSelectorOpen] = useState(false);
  const [isExtractingHeroFirstFrame, setIsExtractingHeroFirstFrame] = useState(false);
  const [heroExtractError, setHeroExtractError] = useState<string | null>(null);
  const [heroCapturedTimestamp, setHeroCapturedTimestamp] = useState<number | null>(null);
  const heroPosterFileInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingHeroPoster, setIsUploadingHeroPoster] = useState(false);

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

  // The three intro lines form one title on the website, so for them the H1–H6 / p buttons
  // show and set the saved tag of that title instead of formatting the text inside the box.
  const isIntroTitleField = ["introText1", "introText2", "introText3"].includes(activeFieldKey);
  const isTagActive = (tag: TitleTag) => (isIntroTitleField ? formValues.introTitleTag === tag : activeFormats[tag]);
  const selectTag = (tag: TitleTag) => {
    if (isIntroTitleField) {
      if (formValues.introTitleTag !== tag) updateField("introTitleTag", tag);
    } else if (tag === "p") {
      applyParagraph();
    } else {
      applyHeading(`<${tag}>`);
    }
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

  const handleExtractHeroFirstFrame = async () => {
    if (!formValues.heroVideoUrl || !formValues.heroVideoUrl.trim()) {
      setHeroExtractError("Please provide a video URL or Vimeo ID first.");
      return;
    }
    setIsExtractingHeroFirstFrame(true);
    setHeroExtractError(null);
    try {
      const res = await extractVideoThumbnail(formValues.heroVideoUrl, "first");
      if (res?.dataUrl) {
        const firebaseUrl = await uploadExtractedFrameToFirebase(res.dataUrl, {
          folder: "homepage/hero",
          filename: `hero-poster-${Date.now()}.jpg`,
        });
        updateField("heroPoster", firebaseUrl);
        setHeroCapturedTimestamp(0);
      } else {
        setHeroExtractError("Could not extract first frame from this video source.");
      }
    } catch (err: any) {
      console.error("Error extracting first frame:", err);
      setHeroExtractError(err?.message || "Failed to extract first frame from video.");
    } finally {
      setIsExtractingHeroFirstFrame(false);
    }
  };

  const handleHeroPosterFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingHeroPoster(true);
    try {
      const result = await uploadFileToFirebase(file, {
        folder: "homepage/hero",
        autoCompress: true,
        compressionOptions: {
          maxSizeMB: 1.5,
          maxWidthOrHeight: 1920,
          fileType: "image/webp",
          initialQuality: 0.9,
        },
      });
      if (result.url) {
        updateField("heroPoster", result.url);
        setHeroCapturedTimestamp(null);
      }
    } catch (err) {
      console.error("Firebase upload error:", err);
      alert("Error uploading image. Please try again.");
    } finally {
      setIsUploadingHeroPoster(false);
      if (heroPosterFileInputRef.current) heroPosterFileInputRef.current.value = "";
    }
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

      const result = await saveHomepageContent(formData, mode);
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

  const currentFieldInfo = FIELD_META[activeFieldKey] || { section: "Homepage", label: "Content Field" };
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
          <h1 className="text-[20px] sm:text-2xl font-semibold text-zinc-900 tracking-tight">Homepage Content Editor</h1>
          <p className="text-[15px] sm:text-sm text-zinc-500 mt-1">Edit all text, links and media across the Homepage. Select text in any field to format it with the editor toolbar.</p>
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
          <div className={`flex flex-wrap items-center gap-1.5 transition-all duration-200 ${isUrlOrSlug ? "opacity-30 pointer-events-none select-none" : ""}`}>

            <ToolbarGroup>
              <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); executeCommand("undo"); }} title="Undo (Ctrl+Z)"><Undo size={14} /></ToolbarBtn>
              <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); executeCommand("redo"); }} title="Redo (Ctrl+Y)"><Redo size={14} /></ToolbarBtn>
            </ToolbarGroup>

            <ToolbarGroup>
              {(['h1','h2','h3','h4','h5','h6'] as const).map(tag => (
                <ToolbarBtn 
                  key={tag} 
                  isActive={isTagActive(tag)}
                  onMouseDown={(e) => { e.preventDefault(); selectTag(tag); }} 
                  title={`Heading ${tag.toUpperCase()}`} 
                  className="font-bold text-[11px] sm:text-[10px] w-7"
                >
                  {tag.toUpperCase()}
                </ToolbarBtn>
              ))}
            </ToolbarGroup>

            <ToolbarGroup>
              <ToolbarBtn 
                isActive={isTagActive("p")}
                onMouseDown={(e) => { e.preventDefault(); selectTag("p"); }} 
                title="Paragraph" 
                className="gap-0.5 font-semibold text-[13px] sm:text-xs px-2"
              >
                <Pilcrow size={13} className={isTagActive("p") ? "text-white" : "text-[#267298]"} /><span>p</span>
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
                {mainShowLinkDialog && (
                  <div className="absolute right-0 top-full mt-2 p-3 bg-white rounded-xl shadow-xl border border-zinc-100 z-50 w-72 animate-in fade-in zoom-in-95">
                    <p className="text-[13px] sm:text-xs font-semibold text-zinc-800 mb-2">Insert Link</p>
                    <input
                      type="text"
                      value={mainLinkInputUrl}
                      onChange={(e) => setMainLinkInputUrl(e.target.value)}
                      placeholder="https://... or /services/..."
                      className="w-full px-3 py-2 text-[13px] sm:text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#267298]/20 focus:border-[#267298] font-mono text-zinc-800 mb-2.5"
                      autoFocus
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button type="button" onClick={() => setMainShowLinkDialog(false)} className="h-8 px-3 text-[13px] sm:text-xs font-medium text-zinc-600 hover:bg-zinc-100 rounded-lg">Cancel</button>
                      <button type="button" onClick={() => applyMainCustomLink(mainLinkInputUrl)} className="h-8 px-3 text-[13px] sm:text-xs font-semibold bg-[#267298] text-white hover:bg-[#1a4f6a] rounded-lg">Apply</button>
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
            <DraftPublishButtons isPending={isPending} pendingMode={pendingMode} savedSuccess={savedSuccess} savedMode={savedMode} onDraft={() => handleFormSubmit("draft")} onPublish={() => handleFormSubmit("publish")} />
          </div>
        </div>
      </div>

      {/* ── FORM ────────────────────────────────────────────── */}
      <form ref={formRef} onSubmit={handleFormSubmit} className="space-y-8">

        {Object.entries(formValues).map(([k, v]) => (
          <input key={k} type="hidden" name={k} value={v || ""} />
        ))}

        {/* ── 1. HERO SECTION ─────────────────────────────── */}
        <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-6">
          <SectionHeader
            eyebrow="Section 1"
            title="Hero Section"
            description="Controls the primary headline prefix, rotating animated words, hero subtitle, background video, and kinetic scroll reveal sequence."
          />

          {/* Main Hero Viewport */}
          <div className="space-y-5">
            <p className="text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400">Main Hero Headline & Media</p>
            <FieldGrid cols={2}>
              <RichInputField 
                label="Title Prefix" 
                value={formValues.heroTitle} 
                isActive={activeFieldKey === "heroTitle"} 
                isUrlOrSlug={FIELD_META.heroTitle?.isUrlOrSlug} 
                onFocus={() => setActiveFieldKey("heroTitle")} 
                onChange={(val) => updateField("heroTitle", val)} 
                placeholder="e.g. We "
                helperText="Static prefix text placed before the animated cycling words (e.g. 'We ')"
              />
              <RichInputField 
                label="Rotating Animated Words" 
                value={formValues.heroAnimatingWords} 
                isActive={activeFieldKey === "heroAnimatingWords"} 
                isUrlOrSlug={FIELD_META.heroAnimatingWords?.isUrlOrSlug} 
                onFocus={() => setActiveFieldKey("heroAnimatingWords")} 
                onChange={(val) => updateField("heroAnimatingWords", val)} 
                placeholder="Capture, Create, Produce, Inspire"
                helperText="Comma-separated list of dynamic words that cycle with typewriter animation"
              />
            </FieldGrid>
            <FieldGrid cols={1}>
              <RichInputField 
                label="Hero Subtitle" 
                value={formValues.heroSubtitle} 
                isActive={activeFieldKey === "heroSubtitle"} 
                isUrlOrSlug={FIELD_META.heroSubtitle?.isUrlOrSlug} 
                onFocus={() => setActiveFieldKey("heroSubtitle")} 
                onChange={(val) => updateField("heroSubtitle", val)} 
                rows={2}
                placeholder="We create stunning visual experiences."
                helperText="Supporting headline subtitle displayed directly beneath the main animation"
              />
            </FieldGrid>
            <FieldGrid cols={1}>
              <VideoUrlInput 
                label="Background Video Direct Link" 
                value={formValues.heroVideoUrl} 
                isActive={activeFieldKey === "heroVideoUrl"} 
                onFocus={() => setActiveFieldKey("heroVideoUrl")} 
                onChange={(val) => updateField("heroVideoUrl", val)} 
                placeholder="https://player.vimeo.com/progressive_redirect/playback/.../1080p/file.mp4?..." 
                helperText="Paste the Vimeo direct video link (1080p MP4 file link)"
                onCaptureFrame={async (dataUrl, timestamp) => {
                  try {
                    const firebaseUrl = await uploadExtractedFrameToFirebase(dataUrl, {
                      folder: "homepage/hero",
                      filename: `hero-frame-${Date.now()}.jpg`,
                    });
                    updateField("heroPoster", firebaseUrl);
                    setHeroCapturedTimestamp(timestamp);
                  } catch (err: any) {
                    console.error("Failed to upload captured frame:", err);
                    setHeroExtractError(err?.message || "Failed to upload the captured frame. Please try again.");
                  }
                }}
              />
            </FieldGrid>

            {/* Video First Frame / Poster (Simple & Clean) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 min-h-[22px]">
                <label className="block text-[15px] sm:text-sm font-medium text-zinc-700">
                  Video First Frame / Poster
                </label>
                {formValues.heroPoster && (
                  <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] sm:text-[10px] font-semibold">
                    {heroCapturedTimestamp !== null
                      ? `Frame at ${heroCapturedTimestamp === 0 ? "0:00.0 (First Frame)" : `${heroCapturedTimestamp}s`}`
                      : "Frame Ready"}
                  </span>
                )}
              </div>

              {/* Hidden file input for custom image upload */}
              <input
                type="file"
                ref={heroPosterFileInputRef}
                onChange={handleHeroPosterFileUpload}
                accept="image/*"
                className="hidden"
              />

              <div className="p-3 sm:p-3.5 bg-zinc-50 hover:bg-white border border-zinc-200 hover:border-zinc-300 rounded-xl transition-all flex flex-col gap-3">
                {/* Top: Thumbnail Preview & Status */}
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="relative w-28 sm:w-32 aspect-video rounded-lg overflow-hidden bg-zinc-200 border border-zinc-300/80 shrink-0 flex items-center justify-center shadow-2xs">
                    {formValues.heroPoster ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={formValues.heroPoster}
                        alt="Hero First Frame"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center text-zinc-400 gap-1">
                        <Camera size={18} />
                        <span className="text-[10px] font-medium">No frame</span>
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] sm:text-xs font-semibold text-zinc-800">
                      {formValues.heroPoster ? "First Frame Active" : "No Frame Selected"}
                    </p>
                    <p className="text-[12px] sm:text-[11px] text-zinc-500 mt-0.5 leading-normal">
                      {formValues.heroPoster
                        ? "Renders at 0ms before video plays."
                        : "Extract first frame from video or scrub timeline."}
                    </p>
                  </div>
                </div>

                {/* Bottom: Actions */}
                <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-zinc-200/70">
                  <button
                    type="button"
                    onClick={handleExtractHeroFirstFrame}
                    disabled={isExtractingHeroFirstFrame || !formValues.heroVideoUrl}
                    className="inline-flex items-center gap-1.5 h-8 px-3 bg-[#267298] hover:bg-[#1a4f6a] text-white text-[13px] sm:text-xs font-semibold rounded-lg shadow-xs transition-all active:scale-95 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                    title="Automatically extract and set first frame"
                  >
                    {isExtractingHeroFirstFrame ? (
                      <>
                        <Loader2 size={13} className="animate-spin" />
                        <span>Extracting…</span>
                      </>
                    ) : (
                      <>
                        <Sparkles size={13} />
                        <span>{formValues.heroPoster ? "Re-Extract 0.0s" : "Select First Frame (0.0s)"}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsHeroFrameSelectorOpen(true)}
                    disabled={isExtractingHeroFirstFrame || !formValues.heroVideoUrl}
                    className="inline-flex items-center gap-1.5 h-8 px-2.5 bg-white hover:bg-zinc-100 text-zinc-700 text-[13px] sm:text-xs font-medium rounded-lg border border-zinc-200 transition-all active:scale-95 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                    title="Scrub video timeline"
                  >
                    <SlidersHorizontal size={12} className="text-[#267298]" />
                    <span>Scrub</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => heroPosterFileInputRef.current?.click()}
                    disabled={isUploadingHeroPoster}
                    className="inline-flex items-center gap-1.5 h-8 px-2.5 bg-white hover:bg-zinc-100 text-zinc-700 text-[13px] sm:text-xs font-medium rounded-lg border border-zinc-200 transition-all active:scale-95 cursor-pointer"
                    title="Upload image file"
                  >
                    {isUploadingHeroPoster ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
                    <span>Upload</span>
                  </button>

                  {formValues.heroPoster && (
                    <button
                      type="button"
                      onClick={() => {
                        updateField("heroPoster", "");
                        setHeroCapturedTimestamp(null);
                      }}
                      className="inline-flex items-center gap-1.5 h-8 px-2.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer sm:ml-auto"
                      title="Remove frame"
                    >
                      <Trash2 size={13} />
                      <span className="text-xs font-medium">Remove</span>
                    </button>
                  )}
                </div>
              </div>

              {heroExtractError && (
                <div className="flex items-center gap-2 p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[12px] sm:text-[11px] mt-1">
                  <AlertCircle size={13} className="shrink-0 text-amber-600" />
                  <span>{heroExtractError}</span>
                </div>
              )}

              <p className="text-[13px] sm:text-xs text-zinc-400 leading-normal">
                Captured frame is shown while video starts to prevent black screen or video cover flash.
              </p>

              <AltTextField
                className="pt-2"
                label="Hero Poster Alt Text"
                mediaType="video"
                value={formValues.heroPosterAlt || ""}
                onChange={(val) => updateField("heroPosterAlt", val)}
              />
            </div>

            {/* Hero Action Buttons (Primary & Secondary CTA) */}
            <div className="pt-5 border-t border-zinc-100/80 space-y-4">
              <div>
                <p className="text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400">Hero Action Buttons (Floating CTA Capsule)</p>
                <p className="text-[13px] sm:text-xs text-zinc-500 mt-0.5">Customizable button text and destination links rendered in the hero's floating glass capsule.</p>
              </div>
              <FieldGrid cols={2}>
                <RichInputField 
                  label="Primary Button Label (White Pill)" 
                  value={formValues.heroPrimaryBtnText} 
                  isActive={activeFieldKey === "heroPrimaryBtnText"} 
                  isUrlOrSlug={FIELD_META.heroPrimaryBtnText?.isUrlOrSlug} 
                  onFocus={() => setActiveFieldKey("heroPrimaryBtnText")} 
                  onChange={(val) => updateField("heroPrimaryBtnText", val)} 
                  placeholder="View Our Work"
                  helperText="Primary action pill button on the left (e.g. 'View Our Work')"
                />
                <RichInputField 
                  label="Primary Button Destination Link" 
                  value={formValues.heroPrimaryBtnLink} 
                  isActive={activeFieldKey === "heroPrimaryBtnLink"} 
                  isUrlOrSlug={FIELD_META.heroPrimaryBtnLink?.isUrlOrSlug} 
                  onFocus={() => setActiveFieldKey("heroPrimaryBtnLink")} 
                  onChange={(val) => updateField("heroPrimaryBtnLink", val)} 
                  placeholder="/portfolio"
                  helperText="Destination URL or route path (e.g. /portfolio)"
                />
              </FieldGrid>
              <FieldGrid cols={2}>
                <RichInputField 
                  label="Secondary Button Label (Translucent)" 
                  value={formValues.heroSecondaryBtnText} 
                  isActive={activeFieldKey === "heroSecondaryBtnText"} 
                  isUrlOrSlug={FIELD_META.heroSecondaryBtnText?.isUrlOrSlug} 
                  onFocus={() => setActiveFieldKey("heroSecondaryBtnText")} 
                  onChange={(val) => updateField("heroSecondaryBtnText", val)} 
                  placeholder="Start a Project"
                  helperText="Secondary action button on the right with arrow icon (e.g. 'Start a Project')"
                />
                <RichInputField 
                  label="Secondary Button Destination Link" 
                  value={formValues.heroSecondaryBtnLink} 
                  isActive={activeFieldKey === "heroSecondaryBtnLink"} 
                  isUrlOrSlug={FIELD_META.heroSecondaryBtnLink?.isUrlOrSlug} 
                  onFocus={() => setActiveFieldKey("heroSecondaryBtnLink")} 
                  onChange={(val) => updateField("heroSecondaryBtnLink", val)} 
                  placeholder="/contact"
                  helperText="Destination URL or route path (e.g. /contact)"
                />
              </FieldGrid>
            </div>
          </div>

          {/* Intro Sequence — Revealed on Scroll */}
          <div className="pt-6 border-t border-zinc-100 space-y-5">
            <div>
              <p className="text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400">Intro Sequence — Revealed on Scroll</p>
              <p className="text-[13px] sm:text-xs text-zinc-500 mt-0.5">3-line kinetic typography cascade, expandable center capsule media, and studio intro paragraph revealed during scroll.</p>
              <p className="text-[13px] sm:text-xs text-zinc-500 mt-2">
                Website title tag: <span className="font-semibold text-[#267298]">{formValues.introTitleTag.toUpperCase()}</span>. Lines 1–3 are one title. To change its tag, click in any of them, then pick H1–H6 or p in the toolbar. The design stays the same.
                {formValues.introTitleTag !== "h1" && (
                  <span className="block text-amber-600 mt-0.5">This title is the homepage&apos;s only H1. With another tag, the homepage has no H1.</span>
                )}
              </p>
            </div>
            
            <FieldGrid cols={3}>
              <RichInputField 
                label="Intro Cascade Line 1" 
                value={formValues.introText1} 
                isActive={activeFieldKey === "introText1"} 
                isUrlOrSlug={FIELD_META.introText1?.isUrlOrSlug} 
                onFocus={() => setActiveFieldKey("introText1")} 
                onChange={(val) => updateField("introText1", val)} 
                placeholder="Photography"
                helperText="First line of the kinetic cascade"
              />
              <RichInputField 
                label="Intro Cascade Line 2" 
                value={formValues.introText2} 
                isActive={activeFieldKey === "introText2"} 
                isUrlOrSlug={FIELD_META.introText2?.isUrlOrSlug} 
                onFocus={() => setActiveFieldKey("introText2")} 
                onChange={(val) => updateField("introText2", val)} 
                placeholder="& Video Production"
                helperText="Second line of the kinetic cascade"
              />
              <RichInputField 
                label="Intro Cascade Line 3" 
                value={formValues.introText3} 
                isActive={activeFieldKey === "introText3"} 
                isUrlOrSlug={FIELD_META.introText3?.isUrlOrSlug} 
                onFocus={() => setActiveFieldKey("introText3")} 
                onChange={(val) => updateField("introText3", val)} 
                placeholder="Company in Abu Dhabi, UAE"
                helperText="Third line of the kinetic cascade"
              />
            </FieldGrid>

            <FieldGrid cols={1}>
              <RichInputField 
                label="Intro Narrative Description" 
                value={formValues.introDesc} 
                isActive={activeFieldKey === "introDesc"} 
                isUrlOrSlug={FIELD_META.introDesc?.isUrlOrSlug} 
                onFocus={() => setActiveFieldKey("introDesc")} 
                onChange={(val) => updateField("introDesc", val)} 
                rows={3} 
                placeholder="Pixelogik is a creative media and video production company in Abu Dhabi..."
                helperText="Full studio narrative copy displayed beside the interactive scroll capsule"
              />
            </FieldGrid>

            <FieldGrid cols={1}>
              <ImageUploadField 
                label="Center Capsule Image" 
                value={formValues.introImg} 
                onFocus={() => setActiveFieldKey("introImg")} 
                onChange={(url) => updateField("introImg", url)} 
                folder="homepage/intro"
                helperText="High-resolution poster image loaded inside the expanding center scroll capsule. Uploading directly compresses and optimizes the image."
              />
            </FieldGrid>

            <AltTextField
              label="Center Capsule Image Alt Text"
              value={formValues.introImgAlt || ""}
              onChange={(val) => updateField("introImgAlt", val)}
            />
          </div>
        </div>

        {/* ── 2. STATISTICS SECTION ───────────────────────── */}
        <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-6">
          <SectionHeader
            eyebrow="Section 2 · Follows Hero Sequence"
            title="Statistics & Key Metrics"
            description="Headline introduction, call to action button, and 4 high-impact numerical metric counters."
          />

          <FieldGrid cols={1}>
            <RichInputField
              label="Headline Title"
              value={formValues.statsTitle}
              isActive={activeFieldKey === "statsTitle"}
              isUrlOrSlug={FIELD_META.statsTitle?.isUrlOrSlug}
              onFocus={() => setActiveFieldKey("statsTitle")}
              onChange={(val) => updateField("statsTitle", val)}
              rows={3}
              placeholder="Trusted by government entities,\nleading brands and major events"
              helperText="Full headline introducing the statistics and partnerships"
            />
          </FieldGrid>

          <FieldGrid cols={1}>
            <RichInputField 
              label="Description Narrative Text" 
              value={formValues.statsDescription} 
              isActive={activeFieldKey === "statsDescription"} 
              isUrlOrSlug={FIELD_META.statsDescription?.isUrlOrSlug} 
              onFocus={() => setActiveFieldKey("statsDescription")} 
              onChange={(val) => updateField("statsDescription", val)} 
              rows={2}
              placeholder="We partner with leading government entities, visionary brands..."
              helperText="Supporting narrative copy explaining client trust and track record"
            />
          </FieldGrid>

          <FieldGrid cols={2}>
            <RichInputField 
              label="CTA Button Label" 
              value={formValues.statsBtnText} 
              isActive={activeFieldKey === "statsBtnText"} 
              isUrlOrSlug={FIELD_META.statsBtnText?.isUrlOrSlug} 
              onFocus={() => setActiveFieldKey("statsBtnText")} 
              onChange={(val) => updateField("statsBtnText", val)} 
              placeholder="More About Us"
              helperText="Call to action button label"
            />
            <RichInputField 
              label="CTA Button Destination Link" 
              value={formValues.statsBtnLink} 
              isActive={activeFieldKey === "statsBtnLink"} 
              isUrlOrSlug={FIELD_META.statsBtnLink?.isUrlOrSlug} 
              onFocus={() => setActiveFieldKey("statsBtnLink")} 
              onChange={(val) => updateField("statsBtnLink", val)} 
              placeholder="/about"
              helperText="Target destination URL or page anchor"
            />
          </FieldGrid>

          {/* Stat Counters Grid */}
          <div className="pt-6 border-t border-zinc-100 space-y-4">
            <div>
              <p className="text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400">Stat Counters</p>
              <p className="text-[13px] sm:text-xs text-zinc-500 mt-0.5">Key numerical statistics and corresponding labels displayed in the homepage counters bar.</p>
            </div>

            <div className="space-y-4">
              <FieldGrid cols={2}>
                <RichInputField 
                  label="Stat 1 Value" 
                  value={formValues.stat1} 
                  isActive={activeFieldKey === "stat1"} 
                  isUrlOrSlug={false} 
                  onFocus={() => setActiveFieldKey("stat1")} 
                  onChange={(val) => updateField("stat1", val)} 
                  placeholder="300+"
                />
                <RichInputField 
                  label="Stat 1 Label" 
                  value={formValues.stat1Label} 
                  isActive={activeFieldKey === "stat1Label"} 
                  isUrlOrSlug={false} 
                  onFocus={() => setActiveFieldKey("stat1Label")} 
                  onChange={(val) => updateField("stat1Label", val)} 
                  placeholder="Clients Across Sectors"
                />
              </FieldGrid>

              <FieldGrid cols={2}>
                <RichInputField 
                  label="Stat 2 Value" 
                  value={formValues.stat2} 
                  isActive={activeFieldKey === "stat2"} 
                  isUrlOrSlug={false} 
                  onFocus={() => setActiveFieldKey("stat2")} 
                  onChange={(val) => updateField("stat2", val)} 
                  placeholder="2k+"
                />
                <RichInputField 
                  label="Stat 2 Label" 
                  value={formValues.stat2Label} 
                  isActive={activeFieldKey === "stat2Label"} 
                  isUrlOrSlug={false} 
                  onFocus={() => setActiveFieldKey("stat2Label")} 
                  onChange={(val) => updateField("stat2Label", val)} 
                  placeholder="Projects Delivered"
                />
              </FieldGrid>

              <FieldGrid cols={2}>
                <RichInputField 
                  label="Stat 3 Value" 
                  value={formValues.stat3} 
                  isActive={activeFieldKey === "stat3"} 
                  isUrlOrSlug={false} 
                  onFocus={() => setActiveFieldKey("stat3")} 
                  onChange={(val) => updateField("stat3", val)} 
                  placeholder="10+"
                />
                <RichInputField 
                  label="Stat 3 Label" 
                  value={formValues.stat3Label} 
                  isActive={activeFieldKey === "stat3Label"} 
                  isUrlOrSlug={false} 
                  onFocus={() => setActiveFieldKey("stat3Label")} 
                  onChange={(val) => updateField("stat3Label", val)} 
                  placeholder="Years of Expertise"
                />
              </FieldGrid>

              <FieldGrid cols={2}>
                <RichInputField 
                  label="Stat 4 Value" 
                  value={formValues.stat4} 
                  isActive={activeFieldKey === "stat4"} 
                  isUrlOrSlug={false} 
                  onFocus={() => setActiveFieldKey("stat4")} 
                  onChange={(val) => updateField("stat4", val)} 
                  placeholder="50+"
                />
                <RichInputField 
                  label="Stat 4 Label" 
                  value={formValues.stat4Label} 
                  isActive={activeFieldKey === "stat4Label"} 
                  isUrlOrSlug={false} 
                  onFocus={() => setActiveFieldKey("stat4Label")} 
                  onChange={(val) => updateField("stat4Label", val)} 
                  placeholder="Creative Professionals"
                />
              </FieldGrid>
            </div>
          </div>
        </div>

        {/* ── 3. MEDIA PRODUCTION SERVICES ────────────────── */}
        <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-6">
          <SectionHeader
            eyebrow="Section 3 · Follows Statistics"
            title="Media Production Services"
            description="Manage section headline, description narrative, and access the centralized Services CMS."
            action={
              <Link href="/admin/services" className={BTN_SECONDARY}>
                Manage Services in CMS
                <ArrowUpRight size={14} />
              </Link>
            }
          />
          <FieldGrid cols={1}>
            <RichInputField 
              label="Section Headline (Title)" 
              value={formValues.mediaTitle} 
              isActive={activeFieldKey === "mediaTitle"} 
              isUrlOrSlug={FIELD_META.mediaTitle?.isUrlOrSlug} 
              onFocus={() => setActiveFieldKey("mediaTitle")} 
              onChange={(val) => updateField("mediaTitle", val)} 
              placeholder="Media Production Services"
              helperText="Supports rich formatting, highlight spans, and accent colors"
            />
          </FieldGrid>
          <FieldGrid cols={1}>
            <RichInputField 
              label="Description Subtitle (Narrative)" 
              value={formValues.mediaSubtitle} 
              isActive={activeFieldKey === "mediaSubtitle"} 
              isUrlOrSlug={FIELD_META.mediaSubtitle?.isUrlOrSlug} 
              onFocus={() => setActiveFieldKey("mediaSubtitle")} 
              onChange={(val) => updateField("mediaSubtitle", val)} 
              rows={3} 
              placeholder="From concept to final delivery, Pixelogik brings creative, production, and post-production together..."
              helperText="Introductory paragraph explaining the full-service media production scope"
            />
          </FieldGrid>
        </div>

        {/* ── 4. SPECIALTY CALLOUT ─────────────────────────── */}
        <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-6">
          <SectionHeader
            eyebrow="Section 4 · Follows Media Production"
            title="Project Discussion & Specialty Callout"
            description="The callout banner placed directly after Media Production with ambient floating image tracks, custom heading, description, and CTA button."
          />
          <FieldGrid cols={1}>
            <RichInputField 
              label="Headline (Title)" 
              value={formValues.specialtyTitle} 
              isActive={activeFieldKey === "specialtyTitle"} 
              isUrlOrSlug={FIELD_META.specialtyTitle?.isUrlOrSlug} 
              onFocus={() => setActiveFieldKey("specialtyTitle")} 
              onChange={(val) => updateField("specialtyTitle", val)} 
              placeholder="Looking for something specific?"
              helperText="Main callout headline displayed prominently above the floating media track"
            />
          </FieldGrid>
          <FieldGrid cols={1}>
            <RichInputField 
              label="Description Subtitle (Narrative)" 
              value={formValues.specialtySubtitle} 
              isActive={activeFieldKey === "specialtySubtitle"} 
              isUrlOrSlug={FIELD_META.specialtySubtitle?.isUrlOrSlug} 
              onFocus={() => setActiveFieldKey("specialtySubtitle")} 
              onChange={(val) => updateField("specialtySubtitle", val)} 
              rows={2} 
              placeholder="Tell us what you're trying to create and we'll help you find the right production approach"
              helperText="Supporting guidance inviting clients to discuss tailored production requirements"
            />
          </FieldGrid>
          <FieldGrid cols={2}>
            <RichInputField 
              label="Button Label / Text" 
              value={formValues.specialtyBtn} 
              isActive={activeFieldKey === "specialtyBtn"} 
              isUrlOrSlug={FIELD_META.specialtyBtn?.isUrlOrSlug} 
              onFocus={() => setActiveFieldKey("specialtyBtn")} 
              onChange={(val) => updateField("specialtyBtn", val)} 
              placeholder="Discuss Your Project"
              helperText="Label text for the consultation trigger button"
            />
            <RichInputField 
              label="Button Target Link / URL" 
              value={formValues.specialtyBtnLink} 
              isActive={activeFieldKey === "specialtyBtnLink"} 
              isUrlOrSlug={FIELD_META.specialtyBtnLink?.isUrlOrSlug} 
              onFocus={() => setActiveFieldKey("specialtyBtnLink")} 
              onChange={(val) => updateField("specialtyBtnLink", val)} 
              placeholder="/contact or #contact"
              helperText="Destination URL or hash anchor link"
            />
          </FieldGrid>
        </div>

        {/* ── 5. OUR WORK SECTION ──────────────────────────── */}
        <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-6">
          <SectionHeader
            eyebrow="Section 5 · Follows Specialty Callout"
            title="Our Work & Portfolio Showcase"
            description="Main portfolio showcase headline, description narrative, and portfolio CTA button."
            action={
              <Link href="/admin/portfolio" className={BTN_SECONDARY}>
                Manage Portfolio Showcase
                <ArrowUpRight size={14} />
              </Link>
            }
          />
          <FieldGrid cols={1}>
            <RichInputField 
              label="Headline (Title)" 
              value={formValues.workTitle} 
              isActive={activeFieldKey === "workTitle"} 
              isUrlOrSlug={FIELD_META.workTitle?.isUrlOrSlug} 
              onFocus={() => setActiveFieldKey("workTitle")} 
              onChange={(val) => updateField("workTitle", val)} 
              placeholder="Our Work"
              helperText="Section title for the featured work gallery"
            />
          </FieldGrid>
          <FieldGrid cols={1}>
            <RichInputField 
              label="Description Subtitle (Text & Formatting)" 
              value={formValues.workSubtitle} 
              isActive={activeFieldKey === "workSubtitle"} 
              isUrlOrSlug={FIELD_META.workSubtitle?.isUrlOrSlug} 
              onFocus={() => setActiveFieldKey("workSubtitle")} 
              onChange={(val) => updateField("workSubtitle", val)} 
              rows={2} 
              placeholder="From government initiatives and corporate campaigns to exhibitions, conferences..."
              helperText="Paragraph narrative summarizing the diversity and reach of featured projects"
            />
          </FieldGrid>
          <FieldGrid cols={2}>
            <RichInputField 
              label="Portfolio Button Label" 
              value={formValues.workBtn} 
              isActive={activeFieldKey === "workBtn"} 
              isUrlOrSlug={FIELD_META.workBtn?.isUrlOrSlug} 
              onFocus={() => setActiveFieldKey("workBtn")} 
              onChange={(val) => updateField("workBtn", val)} 
              placeholder="View Our Portfolio"
              helperText="Call to action button text"
            />
            <RichInputField 
              label="Portfolio Destination Link / URL" 
              value={formValues.workBtnLink} 
              isActive={activeFieldKey === "workBtnLink"} 
              isUrlOrSlug={FIELD_META.workBtnLink?.isUrlOrSlug} 
              onFocus={() => setActiveFieldKey("workBtnLink")} 
              onChange={(val) => updateField("workBtnLink", val)} 
              placeholder="/portfolio"
              helperText="Destination link pointing to the full portfolio page"
            />
          </FieldGrid>
        </div>

        {/* ── 6. TRUSTED CLIENTS ───────────────────────────── */}
        <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-6">
          <SectionHeader
            eyebrow="Section 6 · Follows Our Work"
            title="Trusted Clients Section"
            description="Manage section headline, description narrative, and CTA button."
            action={
              <Link href="/admin/clients" className={BTN_SECONDARY}>
                Manage Client Logos Table
                <ArrowUpRight size={14} />
              </Link>
            }
          />
          <FieldGrid cols={1}>
            <RichInputField 
              label="Headline (Title)" 
              value={formValues.clientsTitle} 
              isActive={activeFieldKey === "clientsTitle"} 
              isUrlOrSlug={FIELD_META.clientsTitle?.isUrlOrSlug} 
              onFocus={() => setActiveFieldKey("clientsTitle")} 
              onChange={(val) => updateField("clientsTitle", val)} 
              placeholder="Trusted by 300+ Clients Across Sectors"
              helperText="Main credibility headline for the client logo showcase"
            />
          </FieldGrid>
          <FieldGrid cols={1}>
            <RichInputField 
              label="Description Subtitle (Narrative)" 
              value={formValues.clientsSubtitle} 
              isActive={activeFieldKey === "clientsSubtitle"} 
              isUrlOrSlug={FIELD_META.clientsSubtitle?.isUrlOrSlug} 
              onFocus={() => setActiveFieldKey("clientsSubtitle")} 
              onChange={(val) => updateField("clientsSubtitle", val)} 
              rows={2} 
              placeholder="We work with government entities, public-sector organizations, leading brands..."
              helperText="Supporting narrative describing client relationships across UAE and GCC"
            />
          </FieldGrid>
          <FieldGrid cols={2}>
            <RichInputField 
              label="CTA Button Label" 
              value={formValues.clientsBtn} 
              isActive={activeFieldKey === "clientsBtn"} 
              isUrlOrSlug={FIELD_META.clientsBtn?.isUrlOrSlug} 
              onFocus={() => setActiveFieldKey("clientsBtn")} 
              onChange={(val) => updateField("clientsBtn", val)} 
              placeholder="More About Pixelogik"
              helperText="Button label guiding users to credentials"
            />
            <RichInputField 
              label="CTA Button Destination Link / URL" 
              value={formValues.clientsBtnLink} 
              isActive={activeFieldKey === "clientsBtnLink"} 
              isUrlOrSlug={FIELD_META.clientsBtnLink?.isUrlOrSlug} 
              onFocus={() => setActiveFieldKey("clientsBtnLink")} 
              onChange={(val) => updateField("clientsBtnLink", val)} 
              placeholder="/about"
              helperText="Destination link pointing to About page or client list"
            />
          </FieldGrid>
        </div>

        {/* ── 7. STORIES & PROJECTS ────────────────────────── */}
        <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-6">
          <SectionHeader
            eyebrow="Section 7 · Follows Trusted Clients"
            title="Projects & Case Stories"
            description="Manage section headline, description subtitle narrative, and CTA button label & target URL."
            action={
              <Link href="/admin/projects" className={BTN_SECONDARY}>
                Manage Projects Database
                <ArrowUpRight size={14} />
              </Link>
            }
          />
          <FieldGrid cols={1}>
            <RichInputField 
              label="Headline (Title)" 
              value={formValues.storiesTitle} 
              isActive={activeFieldKey === "storiesTitle"} 
              isUrlOrSlug={FIELD_META.storiesTitle?.isUrlOrSlug} 
              onFocus={() => setActiveFieldKey("storiesTitle")} 
              onChange={(val) => updateField("storiesTitle", val)} 
              placeholder="Projects"
              helperText="Section title for the latest projects feed"
            />
          </FieldGrid>
          <FieldGrid cols={1}>
            <RichInputField 
              label="Description Subtitle (Detail Narrative)" 
              value={formValues.storiesSubtitle} 
              isActive={activeFieldKey === "storiesSubtitle"} 
              isUrlOrSlug={FIELD_META.storiesSubtitle?.isUrlOrSlug} 
              onFocus={() => setActiveFieldKey("storiesSubtitle")} 
              onChange={(val) => updateField("storiesSubtitle", val)} 
              rows={2} 
              placeholder="Explore our latest projects, productions and work"
              helperText="Supporting subtitle describing the featured project showcase"
            />
          </FieldGrid>
          <FieldGrid cols={2}>
            <RichInputField 
              label="Projects CTA Button Label" 
              value={formValues.storiesBtn} 
              isActive={activeFieldKey === "storiesBtn"} 
              isUrlOrSlug={FIELD_META.storiesBtn?.isUrlOrSlug} 
              onFocus={() => setActiveFieldKey("storiesBtn")} 
              onChange={(val) => updateField("storiesBtn", val)} 
              placeholder="Explore More"
              helperText="Button text for discovering more projects"
            />
            <RichInputField 
              label="Projects Destination Link / URL" 
              value={formValues.storiesBtnLink} 
              isActive={activeFieldKey === "storiesBtnLink"} 
              isUrlOrSlug={FIELD_META.storiesBtnLink?.isUrlOrSlug} 
              onFocus={() => setActiveFieldKey("storiesBtnLink")} 
              onChange={(val) => updateField("storiesBtnLink", val)} 
              placeholder="/projects"
              helperText="Destination link pointing to the Projects catalog"
            />
          </FieldGrid>
        </div>

        {/* ── 8. GLOBAL CALL TO ACTION BANNER NOTICE ─────────── */}
        <div className="bg-gradient-to-r from-blue-50/70 to-indigo-50/50 border border-[#267298]/20 rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-[#267298]/10 text-[#267298] flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
              <Megaphone size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-[15px] sm:text-base font-semibold text-zinc-900">Section 8 · Global Call to Action Banner</h3>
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

        {/* ── 9. SEO & SOCIAL SHARING ─────────── */}
        <SeoSection
          eyebrow="Section 9"
          values={formValues}
          onChange={updateField}
          pagePath="/"
          defaultTitle="Pixelogik | Creative Media & Video Production Abu Dhabi"
          defaultDescription="Pixelogik is a premier creative media and video production company in Abu Dhabi, UAE specializing in commercial video, brand stories, campaigns, and photography."
          uploadFolder="homepage/seo"
        />
      </form>

      {/* ── MODAL: EXACT FRAME SELECTOR / VIDEO SCRUBBER FOR HERO ── */}
      {isHeroFrameSelectorOpen && (
        <VideoFrameSelectorModal
          isOpen={isHeroFrameSelectorOpen}
          onClose={() => setIsHeroFrameSelectorOpen(false)}
          videoUrl={formValues.heroVideoUrl || ""}
          currentThumbnail={formValues.heroPoster}
          onSelectFrame={async (dataUrl, timestamp) => {
            // Compress to WebP and host on Firebase; never store the raw base64 frame
            setIsUploadingHeroPoster(true);
            setHeroExtractError(null);
            try {
              const firebaseUrl = await uploadExtractedFrameToFirebase(dataUrl, {
                folder: "homepage/hero",
                filename: `hero-frame-${Date.now()}.jpg`,
              });
              updateField("heroPoster", firebaseUrl);
              setHeroCapturedTimestamp(timestamp);
            } catch (err: any) {
              console.error("Failed to upload selected frame:", err);
              setHeroExtractError(err?.message || "Failed to upload the selected frame. Please try again.");
            } finally {
              setIsUploadingHeroPoster(false);
            }
          }}
        />
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
    RICH INPUT FIELD — APPLE-STYLE (helper text always below)
───────────────────────────────────────────────────────────── */
function RichInputField({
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
          suppressHydrationWarning
          onFocus={() => {
            try { document.execCommand("defaultParagraphSeparator", false, "div"); } catch (err) {}
            if (onFocus) onFocus();
          }}
          onInput={handleInput}
          onBlur={handleInput}
          onKeyDown={handleKeyDown}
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

/* ─────────────────────────────────────────────────────────────
    IMAGE UPLOAD FIELD — WITH FIREBASE COMPRESSION & PREVIEW
───────────────────────────────────────────────────────────── */
function ImageUploadField({
  label,
  value,
  onChange,
  onFocus,
  helperText,
  folder = "homepage/intro",
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  onFocus?: () => void;
  helperText?: string;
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
                alt="Center Capsule Image"
                className="w-full h-full object-cover"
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
              <div className="w-10 h-10 rounded-full bg-[#267298]/10 group-hover:bg-[#267298]/20 flex items-center justify-center text-[#267298] transition-colors">
                <UploadCloud size={20} />
              </div>
              <div className="text-center">
                <span className="text-xs font-semibold text-zinc-700 block">Click to upload Center Capsule Image</span>
                <span className="text-[11px] text-zinc-400 block mt-0.5">PNG, JPG, WebP automatically compressed & uploaded</span>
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
