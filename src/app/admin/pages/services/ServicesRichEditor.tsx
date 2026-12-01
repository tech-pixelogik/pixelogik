"use client";
import { useDragReorder, arrayMove } from "@/hooks/useDragReorder";

import { DraftPublishButtons, DraftBadge } from "@/components/admin/DraftPublishButtons";
import { useUnsavedGuard } from "@/components/admin/UnsavedChangesGuard";
import React, { useState, useRef, useTransition, useEffect } from "react";
import { 
  Bold, Italic, Underline, Strikethrough, 
  AlignLeft, AlignCenter, AlignRight, AlignJustify,
  List, ListOrdered, Link as LinkIcon, Unlink,
  Code, Quote, Pilcrow,
  Undo, Redo, Eraser, Palette, Highlighter, 
  ChevronDown, Save, Check,
  ExternalLink, ImagePlus, Plus, Pencil, Trash2, ArrowUpRight, Layers, Workflow, GripVertical, Megaphone, X,
  Camera, SlidersHorizontal, Film, AlertCircle, Loader2, Upload, Sparkles,
  Indent,
  Outdent,
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { saveServicesContent } from "./actions";
import VideoUrlInput from "@/components/admin/VideoUrlInput";
import AltTextField from "@/components/admin/AltTextField";
import dynamic from "next/dynamic";
import { extractVideoThumbnail } from "@/lib/media/videoThumbnail";
import { uploadFileToFirebase, uploadExtractedFrameToFirebase } from "@/lib/upload/lazyUpload";
import SeoSection from "@/components/admin/SeoSection";
import { seoToFormValues } from "@/lib/seo/seo";

// Scrubber modal is only fetched when it is opened
const VideoFrameSelectorModal = dynamic(() => import("@/components/admin/VideoFrameSelectorModal"), {
  ssr: false,
});

const DEFAULT_PROCESS_STEPS = [
  {
    id: "01",
    title: "Creative Development",
    description: "Understanding the objective, audience, message and creative direction.",
    image: "https://images.unsplash.com/photo-1542744173-8e7e53415bb0?q=80&w=2070&auto=format&fit=crop",
  },
  {
    id: "02",
    title: "Pre-Production",
    description: "Planning, logistics, location scouting, and assembling the right crew.",
    image: "https://images.unsplash.com/photo-1533090161767-e6ffed986c88?q=80&w=2069&auto=format&fit=crop",
  },
  {
    id: "03",
    title: "Production",
    description: "Executing the vision with expert cinematography and direction.",
    image: "https://images.unsplash.com/photo-1598899134739-24c46f58b8c0?q=80&w=2056&auto=format&fit=crop",
  },
  {
    id: "04",
    title: "Post-Production",
    description: "Editing, color grading, sound design, VFX, and final delivery.",
    image: "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?q=80&w=2070&auto=format&fit=crop",
  },
  {
    id: "05",
    title: "Distribution",
    description: "Finalizing assets and delivering them across targeted platforms.",
    image: "https://images.unsplash.com/photo-1616423640778-28d1b53229bd?q=80&w=2070&auto=format&fit=crop",
  }
];

const DEFAULT_FAQS = [
  {
    question: "What media production services does Pixelogik provide in Abu Dhabi?",
    answer: "Pixelogik provides video production, photography, event and exhibition coverage, live streaming, post-production, podcast production, motion graphics and animation, social media content creation, and AI visual production services in Abu Dhabi and across the UAE."
  },
  {
    question: "Can Pixelogik manage a complete media production from concept to final delivery?",
    answer: "Yes, our team handles the entire production lifecycle. From creative conceptualization and pre-production planning to filming, post-production editing, and final asset delivery, we ensure a seamless and high-quality process."
  },
  {
    question: "What types of organisations does Pixelogik work with?",
    answer: "We partner with a diverse range of organizations, including government entities, corporate enterprises, creative agencies, and independent brands across various industries to deliver compelling visual narratives."
  },
  {
    question: "Does Pixelogik provide media production services across the UAE?",
    answer: "Absolutely. While our headquarters are in Abu Dhabi, our production teams are fully equipped and routinely mobilized to manage projects and events across all emirates in the UAE."
  },
  {
    question: "How can I start a media production project with Pixelogik?",
    answer: "You can reach out to our team via the contact form on our website or by calling us directly. We will schedule an initial consultation to discuss your specific requirements and develop a tailored production proposal."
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
  heroTitle: { section: "Hero Section", label: "Hero Headline" },
  heroVideoUrl: { section: "Hero Section", label: "Background / Masked Video URL", isUrlOrSlug: true },
  heroPoster: { section: "Hero Section", label: "Hero First Frame / Video Poster", isUrlOrSlug: true },
  heroScrollIndicator: { section: "Hero Section", label: "Scroll Indicator Label" },

  overviewDescription: { section: "Overview & Narrative", label: "Narrative Description" },
  overviewBtnText: { section: "Overview & Narrative", label: "CTA Button Text" },
  overviewBtnLink: { section: "Overview & Narrative", label: "CTA Button Link", isUrlOrSlug: true },

  servicesTitle: { section: "Media Production Services", label: "Section Headline (Title)" },

  processTitle: { section: "Production Process", label: "Process Headline" },
  processSubtitle: { section: "Production Process", label: "Process Subtitle" },

  faqEyebrow: { section: "FAQ Section", label: "Badge Eyebrow" },
  faqTitle: { section: "FAQ Section", label: "Section Headline" },
  helpCardTitle: { section: "FAQ Help Desk", label: "Help Card Title" },
  helpCardDescription: { section: "FAQ Help Desk", label: "Help Card Description" },
  helpCardBtnText: { section: "FAQ Help Desk", label: "Help Card Button Text" },
  helpCardBtnLink: { section: "FAQ Help Desk", label: "Help Card Button Link", isUrlOrSlug: true },
};

/* ─────────────────────────────────────────────────────────────
    SHARED BUTTON CLASSES & TOOLBAR SUBCOMPONENTS
───────────────────────────────────────────────────────────── */
const BTN_PRIMARY = "inline-flex items-center gap-2 h-9 px-4 bg-[#267298] text-white text-sm font-medium rounded-xl hover:bg-[#1a4f6a] transition-all active:scale-95 shrink-0 shadow-sm cursor-pointer";
const BTN_PRIMARY_SUCCESS = "inline-flex items-center gap-2 h-9 px-4 bg-emerald-600 text-white text-sm font-medium rounded-xl hover:bg-emerald-700 transition-all active:scale-95 shrink-0 shadow-sm cursor-pointer";
const BTN_SECONDARY = "inline-flex items-center gap-2 h-9 px-4 text-sm font-medium text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all active:scale-95 shrink-0 cursor-pointer";
const BTN_GHOST_EDIT = "inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium text-[#267298] border border-[#267298]/20 rounded-lg hover:bg-[#267298]/5 transition-all active:scale-95 cursor-pointer";
const BTN_GHOST_DELETE = "inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium text-red-600 border border-red-100 rounded-lg hover:bg-red-50 transition-all active:scale-95 cursor-pointer";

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
  eyebrow, title, description, action
}: {
  eyebrow: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 pb-6 border-b border-zinc-100">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-widest text-zinc-400 mb-1">{eyebrow}</p>
        <h2 className="text-lg font-semibold text-zinc-900">{title}</h2>
        {description && <p className="text-sm text-zinc-500 mt-1 max-w-xl">{description}</p>}
      </div>
      {action && <div className="shrink-0 mt-1">{action}</div>}
    </div>
  );
}

function FieldGrid({ children, cols = 2 }: { children: React.ReactNode; cols?: 1 | 2 | 3 | 4 }) {
  const colClass = { 1: "grid-cols-1", 2: "grid-cols-1 md:grid-cols-2", 3: "grid-cols-1 md:grid-cols-3", 4: "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4" }[cols];
  return <div className={`grid ${colClass} gap-5`}>{children}</div>;
}

export default function ServicesRichEditor({ initialContent }: { initialContent: any }) {
  const hero = initialContent?.hero || {};
  const overview = initialContent?.overview || {};
  const servicesData = initialContent?.services || {};
  const processData = initialContent?.process || {};
  const faqData = initialContent?.faq || {};
  const helpCard = faqData?.helpCard || {};

  const [formValues, setFormValues] = useState<Record<string, string>>({
    heroTitle: hero.title || "Media Production\nServices in UAE",
    heroVideoUrl: hero.videoUrl || overview.videoUrl || "https://vimeo.com/1192975907",
    heroPoster: hero.poster || hero.heroPoster || hero.heroImg || '',
    heroPosterAlt: hero.posterAlt || '',
    heroScrollIndicator: hero.scrollIndicator || "Scroll to Explore",

    overviewDescription: overview.description || [
      overview.paragraph1 || "Photography and Video Production Services in Abu Dhabi, UAE for government entities, businesses, brands, organisations and large-scale initiatives across the UAE and beyond.",
      overview.paragraph2 || "We create across video, photography, events, exhibitions, social media, podcasts, motion graphics, post-production and visual storytelling.",
      overview.paragraph3 || '<span style="color: #666666">From creative development and pre-production to filming, editing, and final delivery, our in-house team manages every stage of production. We combine creative direction, local expertise, and scalable execution to create content suited to your audience and platform.</span>'
    ].filter(Boolean).map(p => p.startsWith('<p') ? p : `<p>${p}</p>`).join(''),
    overviewBtnText: overview.btnText || "Discuss Your Project",
    overviewBtnLink: overview.btnLink || "/contact",

    servicesTitle: servicesData.title || "What We Do",

    processTitle: processData.title || "From Concept\nto Final Delivery",
    processSubtitle: processData.subtitle || "Our flexible production process is tailored to your project's needs, scaling seamlessly from single shoots to large campaigns.",

    faqEyebrow: faqData.eyebrow || "FAQ'S",
    faqTitle: faqData.title || "Frequently Asked Questions About Media Production Services in UAE",
    helpCardTitle: helpCard.title || "Have questions?\nLet's talk.",
    helpCardDescription: helpCard.description || "We are here to assist with any enquiries you have regarding our media production capabilities and services.",
    helpCardBtnText: helpCard.btnText || "Discuss Your Project",
    helpCardBtnLink: helpCard.btnLink || "/contact",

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
  const [mounted, setMounted] = useState(false);

  // Hero First Frame / Video Poster States
  const [isHeroFrameSelectorOpen, setIsHeroFrameSelectorOpen] = useState(false);
  const [isExtractingHeroFirstFrame, setIsExtractingHeroFirstFrame] = useState(false);
  const [heroExtractError, setHeroExtractError] = useState<string | null>(null);
  const [heroCapturedTimestamp, setHeroCapturedTimestamp] = useState<number | null>(null);
  const heroPosterFileInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingHeroPoster, setIsUploadingHeroPoster] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Process steps
  const initialProcess = (processData.steps && Array.isArray(processData.steps) && processData.steps.length > 0)
    ? processData.steps.map((s: any, idx: number) => ({
        ...s,
        id: String(idx + 1).padStart(2, '0')
      }))
    : DEFAULT_PROCESS_STEPS;
  const [processSteps, setProcessSteps] = useState<any[]>(initialProcess);
  const [editingProcess, setEditingProcess] = useState<any | null>(null);
  const [isProcessModalOpen, setIsProcessModalOpen] = useState<boolean>(false);
  const [processModalMode, setProcessModalMode] = useState<"edit" | "add">("edit");
  const [processErrors, setProcessErrors] = useState<{ title?: string }>({});

  // FAQs
  const initialFaqs = (faqData.items && Array.isArray(faqData.items) && faqData.items.length > 0)
    ? faqData.items
    : DEFAULT_FAQS;
  const [faqItems, setFaqItems] = useState<any[]>(initialFaqs);
  const [editingFaq, setEditingFaq] = useState<any | null>(null);
  const [isFaqModalOpen, setIsFaqModalOpen] = useState<boolean>(false);
  const [faqModalMode, setFaqModalMode] = useState<"edit" | "add">("edit");
  const [faqErrors, setFaqErrors] = useState<{ question?: string; answer?: string }>({});

  // Modal active formatting state
  const [modalActiveField, setModalActiveField] = useState<string>("title");
  const [modalShowColorPicker, setModalShowColorPicker] = useState<boolean>(false);
  const [modalShowHighlightPicker, setModalShowHighlightPicker] = useState<boolean>(false);
  const [modalShowLinkDialog, setModalShowLinkDialog] = useState<boolean>(false);
  const [modalLinkInputUrl, setModalLinkInputUrl] = useState<string>("https://");
  const modalSavedSelectionRef = useRef<Range | null>(null);
  const modalActiveEditableRef = useRef<HTMLElement | null>(null);
  const savedSelectionRef = useRef<Range | null>(null);
  const activeEditableRef = useRef<HTMLElement | null>(null);

  const [mainShowLinkDialog, setMainShowLinkDialog] = useState<boolean>(false);

  // Close color/highlight pickers when clicking anywhere outside them
  useEffect(() => {
    if (!showColorPicker && !showHighlightPicker && !modalShowColorPicker && !modalShowHighlightPicker) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest?.("[data-picker-root]")) return;
      setShowColorPicker(false);
      setShowHighlightPicker(false);
      setModalShowColorPicker(false);
      setModalShowHighlightPicker(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
    };
  }, [showColorPicker, showHighlightPicker, modalShowColorPicker, modalShowHighlightPicker]);
  const [mainLinkInputUrl, setMainLinkInputUrl] = useState<string>("https://");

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
        h1: formatBlock === "h1",
        h2: formatBlock === "h2",
        h3: formatBlock === "h3",
        h4: formatBlock === "h4",
        h5: formatBlock === "h5",
        h6: formatBlock === "h6",
        p: formatBlock === "p" || formatBlock === "div" || formatBlock === "",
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

  const saveCurrentSelection = () => {
    if (typeof window === "undefined") return;
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      savedSelectionRef.current = sel.getRangeAt(0).cloneRange();
      let node: Node | null = sel.anchorNode;
      while (node) {
        if (node.nodeType === 1 && (node as HTMLElement).getAttribute("contenteditable") === "true") {
          activeEditableRef.current = node as HTMLElement;
          break;
        }
        node = node.parentNode;
      }
    }
  };

  const restoreCurrentSelection = () => {
    if (typeof window === "undefined") return;
    const sel = window.getSelection();
    if (sel && savedSelectionRef.current) {
      sel.removeAllRanges();
      sel.addRange(savedSelectionRef.current);
      if (activeEditableRef.current) {
        activeEditableRef.current.focus();
      }
    }
  };

  const executeCommand = (command: string, value: string | undefined = undefined) => {
    restoreCurrentSelection();
    document.execCommand(command, false, value);
    const activeEl = document.activeElement;
    if (activeEl && activeEl.getAttribute("contenteditable") === "true") {
      activeEl.dispatchEvent(new Event("input", { bubbles: true }));
    }
    updateActiveFormats();
    setHasUnsavedChanges(true);
  };

  const executeIndent = () => {
    try {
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
    } catch (e) {
      executeCommand("indent");
    }
  };

  const applyHeading = (tag: string) => {
    restoreCurrentSelection();
    const current = (document.queryCommandValue("formatBlock") || "").toLowerCase().replace(/<|>/g, '');
    const targetTag = tag.replace(/<|>/g, '').toLowerCase();
    if (current === targetTag) {
      document.execCommand("formatBlock", false, "<p>");
    } else {
      document.execCommand("formatBlock", false, tag);
    }
    const activeEl = document.activeElement;
    if (activeEl && activeEl.getAttribute("contenteditable") === "true") {
      activeEl.dispatchEvent(new Event("input", { bubbles: true }));
    }
    updateActiveFormats();
    setHasUnsavedChanges(true);
  };

  const applyParagraph = () => {
    restoreCurrentSelection();
    document.execCommand("formatBlock", false, "<p>");
    const activeEl = document.activeElement;
    if (activeEl && activeEl.getAttribute("contenteditable") === "true") {
      activeEl.dispatchEvent(new Event("input", { bubbles: true }));
    }
    updateActiveFormats();
    setHasUnsavedChanges(true);
  };

  const applyCode = () => {
    restoreCurrentSelection();
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      const parentCode = (sel.anchorNode?.parentElement?.closest("code") || sel.focusNode?.parentElement?.closest("code"));
      if (parentCode) {
        const text = parentCode.innerText || parentCode.textContent || "";
        const textNode = document.createTextNode(text);
        parentCode.parentNode?.replaceChild(textNode, parentCode);
      } else if (!range.collapsed) {
        const codeEl = document.createElement("code");
        codeEl.className = "bg-zinc-100 text-zinc-800 px-1.5 py-0.5 rounded text-xs font-mono border border-zinc-200";
        try {
          range.surroundContents(codeEl);
        } catch {
          document.execCommand("insertHTML", false, `<code>${sel.toString()}</code>`);
        }
      }
      const activeEl = document.activeElement;
      if (activeEl && activeEl.getAttribute("contenteditable") === "true") {
        activeEl.dispatchEvent(new Event("input", { bubbles: true }));
      }
      updateActiveFormats();
      setHasUnsavedChanges(true);
    }
  };

  const applyQuote = () => {
    restoreCurrentSelection();
    const current = (document.queryCommandValue("formatBlock") || "").toLowerCase().replace(/<|>/g, '');
    if (current === "blockquote") {
      document.execCommand("formatBlock", false, "<p>");
    } else {
      document.execCommand("formatBlock", false, "<blockquote>");
    }
    const activeEl = document.activeElement;
    if (activeEl && activeEl.getAttribute("contenteditable") === "true") {
      activeEl.dispatchEvent(new Event("input", { bubbles: true }));
    }
    updateActiveFormats();
    setHasUnsavedChanges(true);
  };

  const applyColor = (color: string) => {
    restoreCurrentSelection();
    document.execCommand("foreColor", false, color);
    const activeEl = document.activeElement;
    if (activeEl && activeEl.getAttribute("contenteditable") === "true") {
      activeEl.dispatchEvent(new Event("input", { bubbles: true }));
    }
    setShowColorPicker(false);
    updateActiveFormats();
    setHasUnsavedChanges(true);
  };

  const applyHighlight = (color: string) => {
    restoreCurrentSelection();
    if (color === "transparent") {
      document.execCommand("removeFormat", false, undefined);
    } else {
      document.execCommand("hiliteColor", false, color);
    }
    const activeEl = document.activeElement;
    if (activeEl && activeEl.getAttribute("contenteditable") === "true") {
      activeEl.dispatchEvent(new Event("input", { bubbles: true }));
    }
    setShowHighlightPicker(false);
    updateActiveFormats();
    setHasUnsavedChanges(true);
  };

  const openMainLinkDialog = () => {
    saveCurrentSelection();
    const sel = window.getSelection();
    let currentHref = "https://";
    if (sel && sel.anchorNode) {
      const linkEl = sel.anchorNode.parentElement?.closest("a");
      if (linkEl) {
        currentHref = linkEl.getAttribute("href") || "https://";
      }
    }
    setMainLinkInputUrl(currentHref);
    setMainShowLinkDialog(true);
  };

  const applyMainCustomLink = (url: string) => {
    restoreCurrentSelection();
    if (url && url.trim()) {
      document.execCommand("createLink", false, url.trim());
      const activeEl = document.activeElement;
      if (activeEl && activeEl.getAttribute("contenteditable") === "true") {
        activeEl.dispatchEvent(new Event("input", { bubbles: true }));
      }
    }
    setMainShowLinkDialog(false);
    updateActiveFormats();
    setHasUnsavedChanges(true);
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
          folder: "services/hero",
          filename: `services-poster-${Date.now()}.jpg`,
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

  const [isUploadingProcessImage, setIsUploadingProcessImage] = useState(false);
  const processImageFileInputRef = useRef<HTMLInputElement>(null);

  const handleProcessImageFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingProcessImage(true);
    try {
      const result = await uploadFileToFirebase(file, {
        folder: "services/process",
        autoCompress: true,
        compressionOptions: {
          maxSizeMB: 1.5,
          maxWidthOrHeight: 1920,
          fileType: "image/webp",
          initialQuality: 0.9,
        },
      });
      if (result.url) {
        setEditingProcess((prev: any) => (prev ? { ...prev, image: result.url } : null));
      }
    } catch (err) {
      console.error("Firebase upload error:", err);
      alert("Error uploading image. Please try again.");
    } finally {
      setIsUploadingProcessImage(false);
      if (processImageFileInputRef.current) processImageFileInputRef.current.value = "";
    }
  };

  const handleHeroPosterFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingHeroPoster(true);
    try {
      const result = await uploadFileToFirebase(file, {
        folder: "services/hero",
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

  const formRef = useRef<HTMLFormElement>(null);

  useUnsavedGuard({ dirty: hasUnsavedChanges, isPending, onDraft: () => handleFormSubmit("draft"), onPublish: () => handleFormSubmit("publish") });

  const handleFormSubmit = (e?: React.FormEvent | "draft" | "publish") => {
    const mode: "draft" | "publish" = e === "draft" ? "draft" : "publish";
    if (e && typeof e !== "string") e.preventDefault();
    setPendingMode(mode);
    startTransition(async () => {
      const formData = new FormData(formRef.current || undefined);
      Object.entries(formValues).forEach(([k, v]) => {
        formData.set(k, v || "");
      });
      formData.set("processStepsJson", JSON.stringify(processSteps));
      formData.set("faqItemsJson", JSON.stringify(faqItems));

      const res = await saveServicesContent(formData, mode);
      if (res?.success) {
        setSavedSuccess(true);
      markSaved(mode, res);
        setHasUnsavedChanges(false);
        setTimeout(() => setSavedSuccess(false), 3000);
      } else {
        alert("Error saving services content. Please try again.");
      }
    });
  };

  // --- MODAL COMMAND HANDLERS ---
  const saveModalSelection = () => {
    if (typeof window === "undefined") return;
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      modalSavedSelectionRef.current = sel.getRangeAt(0).cloneRange();
      let node: Node | null = sel.anchorNode;
      while (node) {
        if (node.nodeType === 1 && (node as HTMLElement).getAttribute("contenteditable") === "true") {
          modalActiveEditableRef.current = node as HTMLElement;
          break;
        }
        node = node.parentNode;
      }
    }
  };

  const restoreModalSelection = () => {
    if (typeof window === "undefined") return;
    const sel = window.getSelection();
    if (sel && modalSavedSelectionRef.current) {
      sel.removeAllRanges();
      sel.addRange(modalSavedSelectionRef.current);
      if (modalActiveEditableRef.current) {
        modalActiveEditableRef.current.focus();
      }
    }
  };

  const executeModalCommand = (command: string, value: string | undefined = undefined) => {
    restoreModalSelection();
    document.execCommand(command, false, value);
    const activeEl = document.activeElement;
    if (activeEl && activeEl.getAttribute("contenteditable") === "true") {
      activeEl.dispatchEvent(new Event("input", { bubbles: true }));
    }
    updateActiveFormats();
  };

  const applyModalHeading = (tag: string) => {
    restoreModalSelection();
    const current = (document.queryCommandValue("formatBlock") || "").toLowerCase().replace(/<|>/g, '');
    const targetTag = tag.replace(/<|>/g, '').toLowerCase();
    if (current === targetTag) {
      document.execCommand("formatBlock", false, "<p>");
    } else {
      document.execCommand("formatBlock", false, tag);
    }
    const activeEl = document.activeElement;
    if (activeEl && activeEl.getAttribute("contenteditable") === "true") {
      activeEl.dispatchEvent(new Event("input", { bubbles: true }));
    }
    updateActiveFormats();
  };

  const applyModalParagraph = () => {
    restoreModalSelection();
    document.execCommand("formatBlock", false, "<p>");
    const activeEl = document.activeElement;
    if (activeEl && activeEl.getAttribute("contenteditable") === "true") {
      activeEl.dispatchEvent(new Event("input", { bubbles: true }));
    }
    updateActiveFormats();
  };

  const applyModalCode = () => {
    restoreModalSelection();
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      const parentCode = (sel.anchorNode?.parentElement?.closest("code") || sel.focusNode?.parentElement?.closest("code"));
      if (parentCode) {
        const text = parentCode.innerText || parentCode.textContent || "";
        const textNode = document.createTextNode(text);
        parentCode.parentNode?.replaceChild(textNode, parentCode);
      } else if (!range.collapsed) {
        const codeEl = document.createElement("code");
        codeEl.className = "bg-zinc-100 text-zinc-800 px-1.5 py-0.5 rounded text-xs font-mono border border-zinc-200";
        try {
          range.surroundContents(codeEl);
        } catch {
          document.execCommand("insertHTML", false, `<code>${sel.toString()}</code>`);
        }
      }
      const activeEl = document.activeElement;
      if (activeEl && activeEl.getAttribute("contenteditable") === "true") {
        activeEl.dispatchEvent(new Event("input", { bubbles: true }));
      }
      updateActiveFormats();
    }
  };

  const applyModalQuote = () => {
    restoreModalSelection();
    const current = (document.queryCommandValue("formatBlock") || "").toLowerCase().replace(/<|>/g, '');
    if (current === "blockquote") {
      document.execCommand("formatBlock", false, "<p>");
    } else {
      document.execCommand("formatBlock", false, "<blockquote>");
    }
    const activeEl = document.activeElement;
    if (activeEl && activeEl.getAttribute("contenteditable") === "true") {
      activeEl.dispatchEvent(new Event("input", { bubbles: true }));
    }
    updateActiveFormats();
  };

  const applyModalColor = (color: string) => {
    restoreModalSelection();
    document.execCommand("foreColor", false, color);
    const activeEl = document.activeElement;
    if (activeEl && activeEl.getAttribute("contenteditable") === "true") {
      activeEl.dispatchEvent(new Event("input", { bubbles: true }));
    }
    setModalShowColorPicker(false);
  };

  const applyModalHighlight = (color: string) => {
    restoreModalSelection();
    if (color === "transparent") {
      document.execCommand("removeFormat", false, undefined);
    } else {
      document.execCommand("hiliteColor", false, color);
    }
    const activeEl = document.activeElement;
    if (activeEl && activeEl.getAttribute("contenteditable") === "true") {
      activeEl.dispatchEvent(new Event("input", { bubbles: true }));
    }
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
      <div className="px-5 py-3 bg-zinc-50 border-b border-zinc-100 shrink-0">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#267298] animate-pulse" />
            <span className="text-xs text-zinc-400">
              Active field: <span className="font-semibold text-zinc-700 capitalize">{currentLabel}</span>
            </span>
          </div>
          <span className="text-xs text-zinc-400 hidden sm:block">Select text to format</span>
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
            <ToolbarBtn 
              isActive={activeFormats.bold}
              onMouseDown={(e) => { e.preventDefault(); executeModalCommand("bold"); }} 
              title="Bold"
            >
              <Bold size={13} />
            </ToolbarBtn>
            <ToolbarBtn 
              isActive={activeFormats.italic}
              onMouseDown={(e) => { e.preventDefault(); executeModalCommand("italic"); }} 
              title="Italic"
            >
              <Italic size={13} />
            </ToolbarBtn>
            <ToolbarBtn 
              isActive={activeFormats.underline}
              onMouseDown={(e) => { e.preventDefault(); executeModalCommand("underline"); }} 
              title="Underline"
            >
              <Underline size={13} />
            </ToolbarBtn>
            <ToolbarBtn 
              isActive={activeFormats.strikeThrough}
              onMouseDown={(e) => { e.preventDefault(); executeModalCommand("strikeThrough"); }} 
              title="Strikethrough"
            >
              <Strikethrough size={13} />
            </ToolbarBtn>
            <ToolbarBtn 
              isActive={activeFormats.code}
              onMouseDown={(e) => { e.preventDefault(); applyModalCode(); }} 
              title="Code"
            >
              <Code size={12} className={activeFormats.code ? "text-white" : "text-[#267298]"} />
            </ToolbarBtn>
            <ToolbarBtn 
              isActive={activeFormats.quote}
              onMouseDown={(e) => { e.preventDefault(); applyModalQuote(); }} 
              title="Blockquote"
            >
              <Quote size={13} />
            </ToolbarBtn>
          </ToolbarGroup>
          <ToolbarGroup>
            <div className="relative" data-picker-root>
              <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); saveModalSelection(); setModalShowColorPicker(!modalShowColorPicker); setModalShowHighlightPicker(false); }} title="Text Color" className="gap-1 text-[10px] font-medium px-2">
                <Palette size={12} className="text-[#267298]" /><span>Color</span><ChevronDown size={9} />
              </ToolbarBtn>
              {modalShowColorPicker && (
                <div className="absolute left-0 top-full mt-1.5 p-3 bg-white rounded-xl shadow-xl border border-zinc-100 z-50 w-52 animate-in fade-in zoom-in-95">
                  <p className="text-[10px] font-semibold text-zinc-400 uppercase tracking-widest mb-2">Colors</p>
                  <div className="grid grid-cols-3 gap-1.5 mb-3">
                    {PRESET_COLORS.map(c => (
                      <button key={c.value} type="button" onMouseDown={(e) => { e.preventDefault(); applyModalColor(c.value); }} className="flex items-center gap-1.5 p-1 rounded-lg hover:bg-zinc-50 text-xs">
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
            <div className="relative" data-picker-root>
              <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); saveModalSelection(); setModalShowHighlightPicker(!modalShowHighlightPicker); setModalShowColorPicker(false); }} title="Highlight" className="gap-1 text-[10px] font-medium px-2">
                <Highlighter size={12} className="text-amber-500" /><span>Highlight</span><ChevronDown size={9} />
              </ToolbarBtn>
              {modalShowHighlightPicker && (
                <div className="absolute left-0 top-full mt-1.5 p-2.5 bg-white rounded-xl shadow-xl border border-zinc-100 z-50 w-44 animate-in fade-in zoom-in-95">
                  <p className="text-[10px] font-semibold text-zinc-400 uppercase tracking-widest mb-2">Highlight</p>
                  <div className="grid grid-cols-2 gap-1">
                    {PRESET_HIGHLIGHTS.map(h => (
                      <button key={h.value} type="button" onMouseDown={(e) => { e.preventDefault(); applyModalHighlight(h.value); }} className="flex items-center gap-1.5 p-1 rounded-lg hover:bg-zinc-50 text-xs">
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
              onMouseDown={(e) => { e.preventDefault(); executeModalCommand("justifyLeft"); }} 
              title="Left"
            >
              <AlignLeft size={13} />
            </ToolbarBtn>
            <ToolbarBtn 
              isActive={activeFormats.alignCenter}
              onMouseDown={(e) => { e.preventDefault(); executeModalCommand("justifyCenter"); }} 
              title="Center"
            >
              <AlignCenter size={13} />
            </ToolbarBtn>
            <ToolbarBtn 
              isActive={activeFormats.alignRight}
              onMouseDown={(e) => { e.preventDefault(); executeModalCommand("justifyRight"); }} 
              title="Right"
            >
              <AlignRight size={13} />
            </ToolbarBtn>
            <ToolbarBtn 
              isActive={activeFormats.alignJustify}
              onMouseDown={(e) => { e.preventDefault(); executeModalCommand("justifyFull"); }} 
              title="Justify"
            >
              <AlignJustify size={13} />
            </ToolbarBtn>
          </ToolbarGroup>
          <ToolbarGroup>
            <ToolbarBtn 
              isActive={activeFormats.unorderedList}
              onMouseDown={(e) => { e.preventDefault(); executeModalCommand("insertUnorderedList"); }} 
              title="Bullet List / Pointer (•)"
            >
              <List size={13} />
            </ToolbarBtn>
            <ToolbarBtn 
              isActive={activeFormats.orderedList}
              onMouseDown={(e) => { e.preventDefault(); executeModalCommand("insertOrderedList"); }} 
              title="Numbered List"
            >
              <ListOrdered size={13} />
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
          </ToolbarGroup>
          <ToolbarGroup>
            <div className="relative">
              <ToolbarBtn 
                isActive={activeFormats.link}
                onMouseDown={(e) => { e.preventDefault(); saveModalSelection(); setModalShowLinkDialog(true); }} 
                title="Insert Link"
              >
                <LinkIcon size={13} />
              </ToolbarBtn>
              {modalShowLinkDialog && (
                <div className="absolute right-0 top-full mt-1.5 p-3 bg-white rounded-xl shadow-xl border border-zinc-100 z-50 w-72 animate-in fade-in zoom-in-95">
                  <p className="text-xs font-semibold text-zinc-800 mb-2">Insert Link</p>
                  <input
                    type="text"
                    value={modalLinkInputUrl}
                    onChange={(e) => setModalLinkInputUrl(e.target.value)}
                    placeholder="https://... or /services/..."
                    className="w-full px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#267298]/20 focus:border-[#267298] font-mono text-zinc-800 mb-2.5"
                    autoFocus
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button type="button" onClick={() => setModalShowLinkDialog(false)} className="h-8 px-3 text-xs font-medium text-zinc-600 hover:bg-zinc-100 rounded-lg cursor-pointer">Cancel</button>
                    <button type="button" onClick={() => applyModalCustomLink(modalLinkInputUrl)} className="h-8 px-3 text-xs font-semibold bg-[#267298] text-white hover:bg-[#1a4f6a] rounded-lg cursor-pointer">Apply</button>
                  </div>
                </div>
              )}
            </div>
            <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); executeModalCommand("unlink"); }} title="Remove Link"><Unlink size={13} /></ToolbarBtn>
            <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); executeModalCommand("removeFormat"); }} title="Clear Formatting" className="text-red-500 hover:text-red-700"><Eraser size={13} /></ToolbarBtn>
          </ToolbarGroup>
        </div>
      </div>
    );
  };

  // --- PROCESS MODAL HANDLERS ---
  const openAddProcess = () => {
    const nextId = String(processSteps.length + 1).padStart(2, '0');
    setEditingProcess({
      index: -1,
      id: nextId,
      title: "",
      description: "",
      image: "",
      imageAlt: ""
    });
    setProcessErrors({});
    setProcessModalMode("add");
    setModalActiveField("title");
    setIsProcessModalOpen(true);
  };

  const openEditProcess = (step: any, index: number) => {
    setEditingProcess({
      index,
      id: String(index + 1).padStart(2, '0'),
      title: step.title || "",
      description: step.description || "",
      image: step.image || "",
      imageAlt: step.imageAlt || ""
    });
    setProcessErrors({});
    setProcessModalMode("edit");
    setModalActiveField("title");
    setIsProcessModalOpen(true);
  };

  const saveProcessModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProcess) return;

    if (isHtmlEmpty(editingProcess.title)) {
      setProcessErrors({ title: "Process step title is required." });
      setModalActiveField("title");
      return;
    }

    setProcessErrors({});
    setHasUnsavedChanges(true);

    if (processModalMode === "add") {
      const newStep = {
        id: String(processSteps.length + 1).padStart(2, '0'),
        title: editingProcess.title,
        description: editingProcess.description,
        image: editingProcess.image,
        imageAlt: (editingProcess.imageAlt || "").trim()
      };
      setProcessSteps(prev => [...prev, newStep].map((s, idx) => ({ ...s, id: String(idx + 1).padStart(2, '0') })));
    } else {
      const updatedStep = {
        id: String(editingProcess.index + 1).padStart(2, '0'),
        title: editingProcess.title,
        description: editingProcess.description,
        image: editingProcess.image,
        imageAlt: (editingProcess.imageAlt || "").trim()
      };
      setProcessSteps(prev => prev.map((item, idx) => idx === editingProcess.index ? updatedStep : item).map((s, idx) => ({ ...s, id: String(idx + 1).padStart(2, '0') })));
    }
    setIsProcessModalOpen(false);
    setEditingProcess(null);
  };

  const deleteProcess = (index: number) => {
    if (confirm("Are you sure you want to remove this process step?")) {
      setHasUnsavedChanges(true);
      setProcessSteps(prev => {
        const filtered = prev.filter((_, idx) => idx !== index);
        return filtered.map((step, idx) => ({
          ...step,
          id: String(idx + 1).padStart(2, '0')
        }));
      });
    }
  };

  const { getRowProps: getProcessRowProps } = useDragReorder((from, to) => {
    if (from === to) return;
    setHasUnsavedChanges(true);
    setProcessSteps((prev) =>
      arrayMove(prev, from, to).map((step, idx) => ({
        ...step,
        id: String(idx + 1).padStart(2, '0')
      }))
    );
  });

  // --- FAQ MODAL HANDLERS ---
  const isHtmlEmpty = (html?: string) => {
    if (!html) return true;
    const stripped = html.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim();
    return stripped.length === 0;
  };

  const openAddFaq = () => {
    setEditingFaq({
      index: -1,
      question: "",
      answer: ""
    });
    setFaqErrors({});
    setFaqModalMode("add");
    setModalActiveField("question");
    setIsFaqModalOpen(true);
  };

  const openEditFaq = (faq: any, index: number) => {
    setEditingFaq({
      index,
      question: faq.question || "",
      answer: faq.answer || ""
    });
    setFaqErrors({});
    setFaqModalMode("edit");
    setModalActiveField("question");
    setIsFaqModalOpen(true);
  };

  const saveFaqModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFaq) return;

    const isQuestionEmpty = isHtmlEmpty(editingFaq.question);
    const isAnswerEmpty = isHtmlEmpty(editingFaq.answer);

    if (isQuestionEmpty || isAnswerEmpty) {
      setFaqErrors({
        question: isQuestionEmpty ? "Question is required." : undefined,
        answer: isAnswerEmpty ? "Answer is required." : undefined
      });
      return;
    }

    setHasUnsavedChanges(true);
    const updatedFaq = {
      question: editingFaq.question,
      answer: editingFaq.answer
    };

    if (faqModalMode === "add") {
      setFaqItems(prev => [updatedFaq, ...prev]);
    } else {
      setFaqItems(prev => prev.map((item, idx) => idx === editingFaq.index ? updatedFaq : item));
    }
    setIsFaqModalOpen(false);
    setEditingFaq(null);
    setFaqErrors({});
  };

  const deleteFaq = (index: number) => {
    if (confirm("Are you sure you want to remove this FAQ item?")) {
      setHasUnsavedChanges(true);
      setFaqItems(prev => prev.filter((_, idx) => idx !== index));
    }
  };

  const currentFieldInfo = FIELD_META[activeFieldKey] || { section: "Services Page", label: "Content Field" };
  const isUrlOrSlug = currentFieldInfo?.isUrlOrSlug === true;

  return (
    <div className="space-y-8 pb-16 font-dm-sans animate-in fade-in duration-300">

      {/* ── HEADER ──────────────────────────────────────────── */}
      <div>
        <Link 
          href="/admin/pages" 
          className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-zinc-600 mb-2.5 transition-colors group"
        >
          <svg className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Back to Pages
        </Link>
        <h1 className="text-2xl sm:text-[26px] font-bold text-zinc-900 tracking-tight leading-tight">
          Services Content Editor
        </h1>
        <p className="text-sm text-zinc-500 mt-1.5 leading-normal">
          Edit all text, links and media across the Services page. Select text in any field to format it with the editor toolbar.
        </p>
      </div>

      {/* ── STICKY TOOLBAR ──────────────────────────────────── */}
      <div className="sticky top-3 z-40 bg-white border border-zinc-200 shadow-sm rounded-2xl">

        {/* Row 1: Active Field Context (Left) & Unsaved Changes Indicator (Right) */}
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
            <div className="flex items-center gap-1.5 text-xs font-medium text-amber-600 bg-amber-50 px-2.5 py-0.5 rounded-md border border-amber-200 shrink-0 animate-in fade-in zoom-in-95 duration-200">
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
                className="gap-0.5 font-semibold text-xs"
              >
                <Pilcrow size={13} className={activeFormats.p ? "text-white" : "text-[#267298]"} />p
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
                title="Code"
              >
                <Code size={13} className={activeFormats.code ? "text-white" : "text-[#267298]"} />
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
              <div className="relative" data-picker-root>
                <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); saveCurrentSelection(); setShowColorPicker(!showColorPicker); setShowHighlightPicker(false); }} title="Text Color" className="gap-1 text-xs font-medium px-2">
                  <Palette size={13} className="text-[#267298]" /><span>Color</span><ChevronDown size={10} />
                </ToolbarBtn>
                {showColorPicker && (
                  <div className="absolute left-0 top-full mt-2 p-3 bg-white rounded-xl shadow-xl border border-zinc-100 z-50 w-52 animate-in fade-in zoom-in-95">
                    <p className="text-[10px] font-semibold text-zinc-400 uppercase tracking-widest mb-2">Colors</p>
                    <div className="grid grid-cols-3 gap-1.5 mb-3">
                      {PRESET_COLORS.map(c => (
                        <button key={c.value} type="button" onMouseDown={(e) => { e.preventDefault(); applyColor(c.value); }} className="flex items-center gap-1.5 p-1 rounded-lg hover:bg-zinc-50 text-xs">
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
              <div className="relative" data-picker-root>
                <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); saveCurrentSelection(); setShowHighlightPicker(!showHighlightPicker); setShowColorPicker(false); }} title="Highlight" className="gap-1 text-xs font-medium px-2">
                  <Highlighter size={13} className="text-amber-500" /><span>Highlight</span><ChevronDown size={10} />
                </ToolbarBtn>
                {showHighlightPicker && (
                  <div className="absolute left-0 top-full mt-2 p-2.5 bg-white rounded-xl shadow-xl border border-zinc-100 z-50 w-44 animate-in fade-in zoom-in-95">
                    <p className="text-[10px] font-semibold text-zinc-400 uppercase tracking-widest mb-2">Highlight</p>
                    <div className="grid grid-cols-2 gap-1">
                      {PRESET_HIGHLIGHTS.map(h => (
                        <button key={h.value} type="button" onMouseDown={(e) => { e.preventDefault(); applyHighlight(h.value); }} className="flex items-center gap-1.5 p-1 rounded-lg hover:bg-zinc-50 text-xs">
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
                      placeholder="https://... or /services/..."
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
        <input type="hidden" name="processStepsJson" value={JSON.stringify(processSteps)} />
        <input type="hidden" name="faqItemsJson" value={JSON.stringify(faqItems)} />

        {/* ── 1. HERO SECTION ─────────────────────────────── */}
        <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-6">
          <SectionHeader
            eyebrow="Section 1"
            title="Hero Section"
            description="Controls the full-bleed video hero headline, background video URL, and scroll indicator."
          />
          <FieldGrid cols={1}>
            <RichInputField
              label="Hero Headline"
              helperText="Main header displayed in large typography at the bottom left of the hero banner."
              value={formValues.heroTitle}
              isActive={activeFieldKey === "heroTitle"}
              onFocus={() => setActiveFieldKey("heroTitle")}
              onChange={(val) => updateField("heroTitle", val)}
              rows={2}
              placeholder="Media Production\nServices in UAE"
            />
          </FieldGrid>
          <FieldGrid cols={1}>
            <VideoUrlInput
              label="Background Video URL"
              helperText="Vimeo ID (e.g. 1192975907), Vimeo link, YouTube, or local /videos/... path (powers both hero background and scroll side-masked frame)"
              value={formValues.heroVideoUrl}
              isActive={activeFieldKey === "heroVideoUrl"}
              onFocus={() => setActiveFieldKey("heroVideoUrl")}
              onChange={(val) => updateField("heroVideoUrl", val)}
              placeholder="https://vimeo.com/1192975907"
              onCaptureFrame={async (dataUrl, timestamp) => {
                try {
                  const firebaseUrl = await uploadExtractedFrameToFirebase(dataUrl, {
                    folder: "services/hero",
                    filename: `services-frame-${Date.now()}.jpg`,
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

          <FieldGrid cols={1}>
            <RichInputField
              label="Scroll Indicator Label"
              helperText="Button label displayed on bottom right that anchors down to content"
              value={formValues.heroScrollIndicator}
              isActive={activeFieldKey === "heroScrollIndicator"}
              onFocus={() => setActiveFieldKey("heroScrollIndicator")}
              onChange={(val) => updateField("heroScrollIndicator", val)}
              placeholder="Scroll to Explore"
            />
          </FieldGrid>
        </div>

        {/* ── 2. MAIN OVERVIEW & SIDE VIDEO ────────────────── */}
        <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-6">
          <SectionHeader
            eyebrow="Section 2"
            title="Overview & Narrative Section"
            description="Branded introductory narrative copy flanked by the signature pixel grid-masked video player."
          />
          <FieldGrid cols={1}>
            <RichInputField
              label="Narrative Description"
              helperText="Main narrative copy highlighting capabilities, production formats, and end-to-end execution. Supports multiple paragraphs & rich text styling."
              value={formValues.overviewDescription}
              isActive={activeFieldKey === "overviewDescription"}
              onFocus={() => setActiveFieldKey("overviewDescription")}
              onChange={(val) => updateField("overviewDescription", val)}
              rows={4}
            />
          </FieldGrid>
          <FieldGrid cols={2}>
            <RichInputField
              label="CTA Button Label"
              helperText="Text displayed on the call-to-action button"
              value={formValues.overviewBtnText}
              isActive={activeFieldKey === "overviewBtnText"}
              onFocus={() => setActiveFieldKey("overviewBtnText")}
              onChange={(val) => updateField("overviewBtnText", val)}
              placeholder="Discuss Your Project"
            />
            <RichInputField
              label="CTA Destination Link"
              helperText="Destination link or route when clicking Discuss Your Project"
              value={formValues.overviewBtnLink}
              isActive={activeFieldKey === "overviewBtnLink"}
              isUrlOrSlug={FIELD_META.overviewBtnLink?.isUrlOrSlug}
              onFocus={() => setActiveFieldKey("overviewBtnLink")}
              onChange={(val) => updateField("overviewBtnLink", val)}
              placeholder="/contact"
            />
          </FieldGrid>
        </div>

        {/* ── 3. MEDIA PRODUCTION SERVICES ────────────────── */}
        <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-6">
          <SectionHeader
            eyebrow="Section 3"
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
              helperText="Main heading displayed above the interactive service cards (supports rich formatting & highlights)"
              value={formValues.servicesTitle}
              isActive={activeFieldKey === "servicesTitle"}
              onFocus={() => setActiveFieldKey("servicesTitle")}
              onChange={(val) => updateField("servicesTitle", val)}
              placeholder="What We Do"
            />
          </FieldGrid>
        </div>

        {/* ── 4. PRODUCTION PROCESS STEPS ──────────────────── */}
        <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-6">
          <SectionHeader
            eyebrow="Section 4"
            title="Production Process Steps"
            description="Manage the interactive methodology scrubber steps showcasing the full project lifecycle."
            action={
              <button type="button" onClick={openAddProcess} className={BTN_PRIMARY}>
                <Plus size={15} strokeWidth={2.5} />
                Add Process Step
              </button>
            }
          />
          <FieldGrid cols={2}>
            <RichInputField
              label="Process Headline"
              helperText="Headline with animated shimmer gradient text"
              value={formValues.processTitle}
              isActive={activeFieldKey === "processTitle"}
              onFocus={() => setActiveFieldKey("processTitle")}
              onChange={(val) => updateField("processTitle", val)}
              rows={2}
              placeholder="From Concept\nto Final Delivery"
            />
            <RichInputField
              label="Process Subtitle"
              helperText="Introductory description explaining tailored execution"
              value={formValues.processSubtitle}
              isActive={activeFieldKey === "processSubtitle"}
              onFocus={() => setActiveFieldKey("processSubtitle")}
              onChange={(val) => updateField("processSubtitle", val)}
              rows={2}
            />
          </FieldGrid>

          <div className="border border-zinc-100 rounded-xl overflow-hidden">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-zinc-100 bg-zinc-50/50">
                  <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-widest text-zinc-400 text-center w-14">Step</th>
                  <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-widest text-zinc-400">Phase Title & Description</th>
                  <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-widest text-zinc-400 hidden sm:table-cell w-24">Visual Image</th>
                  <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-widest text-zinc-400 text-center w-40">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-50 bg-white">
                {processSteps.map((step, index) => (
                  <tr
                    key={index}
                    {...getProcessRowProps(index)}
                    className={`hover:bg-zinc-50/60 transition-colors group ${getProcessRowProps(index).className}`}
                  >
                    <td className="py-4 px-4 font-mono text-zinc-400 text-xs text-center">
                      <div className="flex items-center justify-center gap-1">
                        <GripVertical size={14} className="text-zinc-300 group-hover:text-zinc-500 shrink-0" aria-label="Drag to reorder" />
                        {String(index + 1).padStart(2, '0')}
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div>
                        <div className="font-semibold text-zinc-900 text-xs" dangerouslySetInnerHTML={{ __html: step.title || "Untitled Step" }} />
                        <div className="text-xs text-zinc-500 mt-0.5 line-clamp-1 max-w-md" dangerouslySetInnerHTML={{ __html: step.description || "" }} />
                      </div>
                    </td>
                    <td className="py-4 px-4 hidden sm:table-cell">
                      <div className="relative w-16 h-10 rounded-md overflow-hidden bg-zinc-100 border border-zinc-200">
                        {step.image ? (
                          <Image src={step.image} alt={step.title || ""} fill className="object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-zinc-300">
                            <Workflow size={14} />
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button type="button" onClick={() => openEditProcess(step, index)} className={BTN_GHOST_EDIT}><Pencil size={12} />Edit</button>
                        <button type="button" onClick={() => deleteProcess(index)} className={BTN_GHOST_DELETE}><Trash2 size={12} />Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* ── 5. FAQ & DIRECT HELP CARD ────────────────────── */}
        <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-6">
          <SectionHeader
            eyebrow="Section 5"
            title="FAQ & Direct Help Desk"
            description="Frequently asked questions accordion and sticky contact inquiry card."
            action={
              <button type="button" onClick={openAddFaq} className={BTN_PRIMARY}>
                <Plus size={15} strokeWidth={2.5} />
                Add FAQ Item
              </button>
            }
          />
          <FieldGrid cols={2}>
            <RichInputField
              label="Badge Eyebrow"
              helperText="Small badge label at top of FAQ section (e.g. 'FAQ\'S')"
              value={formValues.faqEyebrow}
              isActive={activeFieldKey === "faqEyebrow"}
              onFocus={() => setActiveFieldKey("faqEyebrow")}
              onChange={(val) => updateField("faqEyebrow", val)}
              placeholder="FAQ'S"
            />
            <RichInputField
              label="Section Headline"
              helperText="Main headline for the FAQ section"
              value={formValues.faqTitle}
              isActive={activeFieldKey === "faqTitle"}
              onFocus={() => setActiveFieldKey("faqTitle")}
              onChange={(val) => updateField("faqTitle", val)}
              placeholder="Frequently Asked Questions About Media Production Services in UAE"
            />
          </FieldGrid>

          <div className="border border-zinc-100 rounded-xl overflow-hidden">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-zinc-100 bg-zinc-50/50">
                  <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-widest text-zinc-400 text-center w-12">#</th>
                  <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-widest text-zinc-400">Question & Answer Preview</th>
                  <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-widest text-zinc-400 text-center w-32">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-50 bg-white">
                {faqItems.map((faq, index) => (
                  <tr key={index} className="hover:bg-zinc-50/60 transition-colors">
                    <td className="py-4 px-4 font-mono text-zinc-400 text-xs text-center">{String(index + 1).padStart(2, '0')}</td>
                    <td className="py-4 px-4">
                      <div className="font-semibold text-zinc-900 text-xs">
                        <span dangerouslySetInnerHTML={{ __html: faq.question || "Untitled Question" }} />
                      </div>
                      <div className="text-xs text-zinc-500 mt-1 line-clamp-1 max-w-xl" dangerouslySetInnerHTML={{ __html: faq.answer || "" }} />
                    </td>
                    <td className="py-4 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button type="button" onClick={() => openEditFaq(faq, index)} className={BTN_GHOST_EDIT}><Pencil size={12} />Edit</button>
                        <button type="button" onClick={() => deleteFaq(index)} className={BTN_GHOST_DELETE}><Trash2 size={12} />Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pt-6 border-t border-zinc-100 space-y-5">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-widest text-zinc-400">Sticky Help Desk Card</span>
              <span className="text-xs text-zinc-400">— Side inquiry card shown next to the FAQ accordion</span>
            </div>
            <div className="p-5 bg-zinc-50/70 border border-zinc-200/80 rounded-xl space-y-5">
              <FieldGrid cols={2}>
                <RichInputField
                  label="Help Card Title"
                  helperText="Headline inside the sticky grey card (e.g. 'Have questions?\nLet\'s talk.')"
                  value={formValues.helpCardTitle}
                  isActive={activeFieldKey === "helpCardTitle"}
                  onFocus={() => setActiveFieldKey("helpCardTitle")}
                  onChange={(val) => updateField("helpCardTitle", val)}
                  rows={2}
                />
                <RichInputField
                  label="Help Card Description"
                  helperText="Brief summary inside the sticky card"
                  value={formValues.helpCardDescription}
                  isActive={activeFieldKey === "helpCardDescription"}
                  onFocus={() => setActiveFieldKey("helpCardDescription")}
                  onChange={(val) => updateField("helpCardDescription", val)}
                  rows={2}
                />
              </FieldGrid>
              <FieldGrid cols={2}>
                <RichInputField
                  label="Help Card Button Text"
                  helperText="CTA button label on the card"
                  value={formValues.helpCardBtnText}
                  isActive={activeFieldKey === "helpCardBtnText"}
                  onFocus={() => setActiveFieldKey("helpCardBtnText")}
                  onChange={(val) => updateField("helpCardBtnText", val)}
                  placeholder="Discuss Your Project"
                />
                <RichInputField
                  label="Help Card Button Link"
                  helperText="Destination link for the sticky card button"
                  value={formValues.helpCardBtnLink}
                  isActive={activeFieldKey === "helpCardBtnLink"}
                  isUrlOrSlug={FIELD_META.helpCardBtnLink?.isUrlOrSlug}
                  onFocus={() => setActiveFieldKey("helpCardBtnLink")}
                  onChange={(val) => updateField("helpCardBtnLink", val)}
                  placeholder="/contact"
                />
              </FieldGrid>
            </div>
          </div>
        </div>

        {/* ── 6. GLOBAL CALL TO ACTION BANNER NOTICE ─────────── */}
        <div className="bg-gradient-to-r from-blue-50/70 to-indigo-50/50 border border-[#267298]/20 rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-[#267298]/10 text-[#267298] flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
              <Megaphone size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-semibold text-zinc-900">Section 6 · Global Call to Action Banner</h3>
                <span className="px-2 py-0.5 rounded-full bg-[#267298]/10 text-[#267298] text-[10px] font-semibold">Centralized</span>
              </div>
              <p className="text-xs text-zinc-600 mt-1 max-w-xl leading-relaxed">
                The bottom inquiry banner, video background, and connected custom form are centrally managed across all pages from the dedicated Call to Action editor.
              </p>
            </div>
          </div>
          <Link
            href="/admin/call-to-action"
            className={BTN_PRIMARY}
          >
            <Megaphone size={14} />
            <span>Manage Call to Action</span>
          </Link>
        </div>



        {/* ── 7. SEO & SOCIAL SHARING ─────────── */}
        <SeoSection
          eyebrow="Section 7"
          values={formValues}
          onChange={updateField}
          pagePath="/services"
          defaultTitle="Services | Pixelogik"
          defaultDescription="Media Production Services in UAE"
          uploadFolder="services/seo"
        />
      </form>

      {/* ── MODAL: PROCESS STEP ──────────────────────────────── */}
      {mounted && isProcessModalOpen && editingProcess && (
        <div className="fixed inset-0 z-[999999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl border border-zinc-100 max-w-2xl w-full overflow-hidden my-6 animate-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100">
              <div>
                <div className="flex items-center gap-2.5">
                  <h3 className="text-base font-semibold text-zinc-900">
                    {processModalMode === "add" ? "Add Process Step" : "Edit Process Step"}
                  </h3>
                  <span className="px-2 py-0.5 text-xs font-mono font-bold rounded-md bg-[#267298]/10 text-[#267298] border border-[#267298]/20">
                    Step {processModalMode === "add" ? String(processSteps.length + 1).padStart(2, '0') : String((editingProcess?.index ?? 0) + 1).padStart(2, '0')}
                  </span>
                </div>
                <p className="text-xs text-zinc-400 mt-0.5">Configure phase title, description, and visual graphic</p>
              </div>
              <button type="button" onClick={() => { setIsProcessModalOpen(false); setEditingProcess(null); }} className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer">
                <X size={16} />
              </button>
            </div>

            <ModalToolbar currentLabel={modalActiveField} />

            <form onSubmit={saveProcessModal} className="p-6 space-y-5 overflow-y-auto flex-1">
              <ModalRichInputField
                label="Phase Title"
                helperText="Name of the production stage"
                value={editingProcess.title}
                isActive={modalActiveField === "title"}
                required
                error={processErrors.title}
                onFocus={() => { setModalActiveField("title"); saveModalSelection(); }}
                onChange={(val) => {
                  setEditingProcess((prev: any) => prev ? ({ ...prev, title: val }) : null);
                  if (processErrors.title && !isHtmlEmpty(val)) {
                    setProcessErrors({});
                  }
                }}
                placeholder="e.g. Creative Development"
              />

              <ModalRichInputField
                label="Phase Description"
                helperText="Summary of work executed during this phase"
                value={editingProcess.description}
                isActive={modalActiveField === "description"}
                onFocus={() => { setModalActiveField("description"); saveModalSelection(); }}
                onChange={(val) => setEditingProcess((prev: any) => prev ? ({ ...prev, description: val }) : null)}
                placeholder="Describe key responsibilities and outcomes for this phase"
                rows={3}
              />

              <div className="space-y-2">
                <label className="block text-sm font-medium text-zinc-700">Process Step Image</label>
                <div className="flex flex-col sm:flex-row gap-4 items-start">
                  <div className="w-full sm:w-52 aspect-[1.91/1] shrink-0 rounded-xl border border-zinc-200 bg-zinc-50 overflow-hidden flex items-center justify-center">
                    {editingProcess.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={editingProcess.image} alt="Process step preview" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-[12px] text-zinc-400">No image</span>
                    )}
                  </div>
                  <div className="flex-1 w-full space-y-2">
                    <input
                      type="text"
                      value={editingProcess.image || ""}
                      onChange={(e) => setEditingProcess((prev: any) => prev ? ({ ...prev, image: e.target.value }) : null)}
                      placeholder="https://… or /images/…"
                      className="w-full h-10 px-3.5 bg-zinc-50 border border-zinc-200 rounded-xl text-xs font-mono text-zinc-900 focus:outline-none focus:ring-2 focus:ring-[#267298]/20 focus:border-[#267298] hover:border-zinc-300 transition-all"
                    />
                    <div className="flex items-center gap-2">
                      <input
                        type="file"
                        ref={processImageFileInputRef}
                        onChange={handleProcessImageFileUpload}
                        accept="image/*"
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => processImageFileInputRef.current?.click()}
                        disabled={isUploadingProcessImage}
                        className="inline-flex items-center gap-2 h-9 px-4 text-[15px] sm:text-sm font-medium text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                      >
                        {isUploadingProcessImage ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} />}
                        <span>{isUploadingProcessImage ? "Uploading…" : "Upload image"}</span>
                      </button>
                      {editingProcess.image && (
                        <button
                          type="button"
                          onClick={() => setEditingProcess((prev: any) => prev ? ({ ...prev, image: "" }) : null)}
                          className="inline-flex items-center gap-1.5 h-9 px-3 text-[13px] sm:text-xs font-medium text-red-600 border border-red-100 rounded-xl hover:bg-red-50 transition-all active:scale-95 cursor-pointer"
                        >
                          <Trash2 size={13} />
                          Remove
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-zinc-400">Background image for the horizontal process scrubber. Paste a URL or upload a file.</p>
                  </div>
                </div>
              </div>

              <AltTextField
                label="Step Image Alt Text"
                value={editingProcess.imageAlt || ""}
                onChange={(val) => setEditingProcess((prev: any) => prev ? ({ ...prev, imageAlt: val }) : null)}
              />

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-100">
                <button type="button" onClick={() => { setIsProcessModalOpen(false); setEditingProcess(null); }} className={BTN_SECONDARY}>Cancel</button>
                <button type="submit" className={BTN_PRIMARY}>{processModalMode === "add" ? "Add Step" : "Save Changes"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL: FAQ ITEM ──────────────────────────────────── */}
      {mounted && isFaqModalOpen && editingFaq && (
        <div className="fixed inset-0 z-[999999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl border border-zinc-100 max-w-2xl w-full overflow-hidden my-6 animate-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100">
              <div>
                <h3 className="text-base font-semibold text-zinc-900">
                  {faqModalMode === "add" ? "Add FAQ Item" : "Edit FAQ Item"}
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">Configure question prompt and comprehensive answer</p>
              </div>
              <button type="button" onClick={() => { setIsFaqModalOpen(false); setEditingFaq(null); setFaqErrors({}); }} className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer">
                <X size={16} />
              </button>
            </div>

            <ModalToolbar currentLabel={modalActiveField} />

            <form onSubmit={saveFaqModal} className="p-6 space-y-5 overflow-y-auto flex-1">
              <ModalRichInputField
                label="Question"
                helperText="Prompt displayed in accordion trigger"
                value={editingFaq.question}
                isActive={modalActiveField === "question"}
                required
                error={faqErrors.question}
                onFocus={() => { setModalActiveField("question"); saveModalSelection(); }}
                onChange={(val) => {
                  setEditingFaq((prev: any) => prev ? ({ ...prev, question: val }) : null);
                  if (faqErrors.question && !isHtmlEmpty(val)) {
                    setFaqErrors(prev => ({ ...prev, question: undefined }));
                  }
                }}
                placeholder="e.g. What media production services do you offer?"
                rows={2}
              />

              <ModalRichInputField
                label="Answer"
                helperText="Detailed answer revealed on expansion"
                value={editingFaq.answer}
                isActive={modalActiveField === "answer"}
                required
                error={faqErrors.answer}
                onFocus={() => { setModalActiveField("answer"); saveModalSelection(); }}
                onChange={(val) => {
                  setEditingFaq((prev: any) => prev ? ({ ...prev, answer: val }) : null);
                  if (faqErrors.answer && !isHtmlEmpty(val)) {
                    setFaqErrors(prev => ({ ...prev, answer: undefined }));
                  }
                }}
                placeholder="Explain in full detail with complete description"
                rows={4}
              />

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-100">
                <button type="button" onClick={() => { setIsFaqModalOpen(false); setEditingFaq(null); setFaqErrors({}); }} className={BTN_SECONDARY}>Cancel</button>
                <button type="submit" className={BTN_PRIMARY}>{faqModalMode === "add" ? "Add Item" : "Save Changes"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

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
                folder: "services/hero",
                filename: `services-frame-${Date.now()}.jpg`,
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

  const baseInput = `w-full bg-zinc-50 hover:bg-white focus:bg-white border rounded-xl px-3.5 text-sm text-zinc-900 leading-relaxed focus:outline-none transition-all ${
    isActive
      ? (isUrlOrSlug
          ? "border-amber-400 ring-2 ring-amber-400/15 bg-white font-mono text-xs"
          : "border-[#267298] ring-2 ring-[#267298]/15 bg-white")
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
          placeholder={placeholder || `Enter URL…`}
          className={`${baseInput} h-10 font-mono text-xs`}
        />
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
          className={`${baseInput} py-2.5 prose prose-sm max-w-none empty:before:content-[attr(data-placeholder)] empty:before:text-zinc-400 ${rows > 1 ? "min-h-[88px]" : "min-h-[42px]"}`}
          data-placeholder={placeholder || `Enter ${label.toLowerCase()}…`}
        />
      )}
      {helperText && (
        <p className="text-xs text-zinc-400 leading-normal">{helperText}</p>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
    MODAL RICH TEXT INPUT FIELD (INSIDE PORTAL MODAL)
───────────────────────────────────────────────────────────── */
function ModalRichInputField({
  label,
  helperText,
  value,
  isActive = false,
  onChange,
  onFocus,
  rows = 1,
  placeholder = "",
  required = false,
  error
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
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (contentRef.current) {
      if (document.activeElement !== contentRef.current && contentRef.current.innerHTML !== (value || "")) {
        contentRef.current.innerHTML = value || "";
      }
    }
  }, [value]);

  const handleInput = () => {
    if (contentRef.current) { onChange(contentRef.current.innerHTML); }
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

  return (
    <div className="space-y-1.5">
      <label className={`block text-sm font-medium transition-colors ${error ? "text-rose-600" : isActive ? "text-[#267298]" : "text-zinc-700"}`}>
        {label}
        {required && <span className="text-rose-500 ml-1 font-semibold">*</span>}
      </label>
      <div
        ref={contentRef}
        contentEditable
        onFocus={onFocus}
        onInput={handleInput}
        onBlur={handleInput}
        onPaste={handlePaste}
        onKeyDown={(e) => { if (rows === 1 && e.key === "Enter") e.preventDefault(); }}
        onKeyUp={() => { if (onFocus) onFocus(); }}
        onMouseUp={() => { if (onFocus) onFocus(); }}
        className={`w-full bg-zinc-50 hover:bg-white focus:bg-white border rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 leading-relaxed focus:outline-none transition-all prose prose-sm max-w-none empty:before:content-[attr(data-placeholder)] empty:before:text-zinc-400 ${
          error
            ? "border-rose-400 ring-2 ring-rose-400/15 bg-white"
            : isActive
            ? "border-[#267298] ring-2 ring-[#267298]/15 bg-white"
            : "border-zinc-200 hover:border-zinc-300"
        } ${rows > 1 ? "min-h-[88px]" : "min-h-[42px]"}`}
        data-placeholder={placeholder || `Enter ${label.toLowerCase()}…`}
      />
      {error ? (
        <p className="text-xs text-rose-500 flex items-center gap-1.5 font-medium animate-in fade-in duration-150">
          <AlertCircle size={13} className="shrink-0" />
          <span>{error}</span>
        </p>
      ) : helperText ? (
        <p className="text-xs text-zinc-400 leading-normal">{helperText}</p>
      ) : null}
    </div>
  );
}
