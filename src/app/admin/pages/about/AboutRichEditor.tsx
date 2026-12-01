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
  Globe, Tag, X, ExternalLink,
  Plus, Pencil, Trash2, ArrowUpRight, Megaphone,
  GripVertical, Sparkles, CheckCircle2, AlertCircle,
  Camera, SlidersHorizontal, Film, Loader2, Upload,
  Indent,
  Outdent,
} from "lucide-react";
import Link from "next/link";
import { saveAboutContent } from "./actions";
import { withoutPlaceholderMilestones } from "@/lib/timeline";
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

const DEFAULT_ABOUT_TIMELINE = [
  {
    year: "2026",
    subtitle: "And today, in 2026,",
    content: [
      "50+ team members\n2000+ projects delivered across industries\n300+ clients across government, corporate, and brands",
      "But the focus hasn’t changed.\nGetting the work right.\nEvery single time."
    ]
  },
  {
    year: "2016",
    subtitle: "Back in 2016,",
    content: [
      "This didn’t start as a company.\nIt started with a vision. A dream.",
      "No structure.\nJust one person trying to make things work.\nStarting out.",
      "Trying to understand how this industry actually works.\nTrying to build something\nin a system that didn’t have one."
    ]
  },
  {
    year: "2018",
    subtitle: "Moving 2017 & 18",
    content: [
      "Everything was still on the ground.\nProjects came in.\nWith a small freelance creative team,\nOpportunities taken, one by one.",
      "Across the UAE, the team grew.\nLearning. Adapting. Leveling up.",
      "From people → to a team.\nFrom a team → towards a production setup."
    ]
  },
  {
    year: "2019",
    subtitle: "By 2019,",
    content: [
      "Pixelogik was officially registered.\nAs specialized visual production studio\nFirst real step.",
      "Not just working, but building.",
      "Building a team.\nBuilding projects.\nBuilding direction."
    ]
  },
  {
    year: "2020",
    subtitle: "When 2020 hit,",
    content: [
      "Everything paused.",
      "The pandemic slowed things down\nbut the learning didn’t stop.",
      "Figuring new ways.\nAdjusting. Holding ground."
    ]
  },
  {
    year: "2021",
    subtitle: "Post-pandemic, in 2021,",
    content: [
      "Things started picking up again.\nThe market came back.",
      "Expectations were higher.\nBetter projects.\nBigger responsibility.",
      "This is where things started shifting\ntowards more serious production."
    ]
  },
  {
    year: "2022",
    subtitle: "Through 2022,",
    content: [
      "The team and the work both grew.\nMore responsibility.\nLess room for mistakes.",
      "Operations started expanding\nacross GCC and the Middle East.",
      "Handling more complex,\nhigh-volume productions."
    ]
  },
  {
    year: "2023",
    subtitle: "By 2023,",
    content: [
      "Everything started scaling.\nTrust built slowly -\nproject by project, day by day.",
      "More events.\nMore government projects.\nMultiple productions at once.",
      "This is where Pixelogik evolved\ninto a creative media and storytelling agency."
    ]
  },
  {
    year: "2024",
    subtitle: "Across 2024 & 2025,",
    content: [
      "Operations expanded further.\nAcross regions.\nAcross industries.",
      "Handling larger productions,\nwith tighter timelines and higher expectations.",
      "Strengthened capabilities to deliver end-to-end\nvisual communication solutions at scale."
    ]
  },
  {
    year: "2026",
    subtitle: "And today, in 2026,",
    content: [
      "50+ team members\n2000+ projects delivered across industries\n300+ clients across government, corporate, and brands",
      "But the focus hasn’t changed.\nGetting the work right.\nEvery single time."
    ]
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
  heroTitle: { section: "Hero Sequence", label: "Hero Headline" },
  heroScrollIndicator: { section: "Hero Sequence", label: "Scroll Indicator Label" },
  heroVideoUrl: { section: "Hero Sequence", label: "Background Video URL", isUrlOrSlug: true },
  heroPoster: { section: "Hero Sequence", label: "Hero First Frame / Video Poster", isUrlOrSlug: true },
  mainRevealText: { section: "Hero Sequence", label: "Story Reveal Narrative" },
  mainVideoUrl: { section: "Hero Sequence", label: "Side Masked Video URL", isUrlOrSlug: true },

  expTitlePrefix: { section: "Experience & Metrics", label: "Title Prefix" },
  expTitle: { section: "Experience & Metrics", label: "Headline Title" },
  expSubtitle: { section: "Experience & Metrics", label: "Intro Narrative Description" },
  stat1Value: { section: "Experience & Metrics", label: "Stat 1 Value" },
  stat1Label: { section: "Experience & Metrics", label: "Stat 1 Label" },
  stat2Value: { section: "Experience & Metrics", label: "Stat 2 Value" },
  stat2Label: { section: "Experience & Metrics", label: "Stat 2 Label" },
  stat3Value: { section: "Experience & Metrics", label: "Stat 3 Value" },
  stat3Label: { section: "Experience & Metrics", label: "Stat 3 Label" },
  stat4Value: { section: "Experience & Metrics", label: "Stat 4 Value" },
  stat4Label: { section: "Experience & Metrics", label: "Stat 4 Label" },

  teamTitlePrefix: { section: "Team Overview", label: "Title Prefix" },
  teamTitle: { section: "Team Overview", label: "Headline Title" },
  teamSubtitle: { section: "Team Overview", label: "Team Header Subtitle" },

  clientsTitlePrefix: { section: "Trusted Clients", label: "Title Prefix" },
  clientsTitle: { section: "Trusted Clients", label: "Headline Title" },
  clientsSubtitle: { section: "Trusted Clients", label: "Subtitle Description" },

  storyTitle: { section: "Story Timeline", label: "Timeline Section Title" },
  storySubtitle: { section: "Story Timeline", label: "Timeline Subtitle" },
};

/* ─────────────────────────────────────────────────────────────
    SHARED BUTTON CLASSES & TOOLBAR SUBCOMPONENTS
───────────────────────────────────────────────────────────── */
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
        <p className="text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 mb-1">{eyebrow}</p>
        <h2 className="text-[15px] sm:text-lg font-semibold text-zinc-900">{title}</h2>
        {description && <p className="text-[15px] sm:text-sm text-zinc-500 mt-1 max-w-2xl">{description}</p>}
      </div>
      {action && <div className="shrink-0 mt-1">{action}</div>}
    </div>
  );
}

function FieldGrid({ children, cols = 2 }: { children: React.ReactNode; cols?: 1 | 2 | 3 | 4 }) {
  const colClass = { 1: "grid-cols-1", 2: "grid-cols-1 md:grid-cols-2", 3: "grid-cols-1 md:grid-cols-3", 4: "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4" }[cols];
  return <div className={`grid ${colClass} gap-5`}>{children}</div>;
}

export default function AboutRichEditor({ initialContent }: { initialContent: any }) {
  const hero = initialContent?.hero || {};
  const mainContent = initialContent?.mainContent || {};
  const exp = initialContent?.experience || {};
  const team = initialContent?.team || {};
  const clients = initialContent?.clients || {};
  const storyTimeline = initialContent?.storyTimeline || {};

  const [formValues, setFormValues] = useState<Record<string, string>>({
    heroTitle: hero.title || "Creative Media\nAgency in UAE",
    heroVideoUrl: hero.videoUrl || mainContent.videoUrl || "/videos/hero-bg.mp4",
    heroPoster: hero.poster || hero.heroPoster || hero.heroImg || '',
    heroPosterAlt: hero.posterAlt || '',
    heroScrollIndicator: hero.scrollIndicator || "Scroll to Explore",

    mainRevealText: mainContent.revealText || (mainContent.paragraph1 ? `${mainContent.paragraph1}\n\n${mainContent.paragraph2 || ''}`.trim() : `Pixelogik Media & Advertising is a creative media and brand storytelling agency based in Abu Dhabi, with more than 10 years of UAE-based production experience. Founded in Abu Dhabi in 2016, we work with government entities, businesses, brands and large-scale initiatives to create visual content that communicates clearly, builds credibility and connects with audiences. Our approach brings together creative direction, production and in-house expertise across video, photography, events, exhibitions and digital content. From individual productions to large-scale projects, we manage the process from planning and production through to final delivery.\n\nWith a local team, production infrastructure and experience working across the UAE and the wider region, we understand the demands of producing content in the Middle East while maintaining consistent international production standards.`),
    mainVideoUrl: hero.videoUrl || mainContent.videoUrl || "/videos/hero-bg.mp4",

    expTitlePrefix: exp.titlePrefix !== undefined ? exp.titlePrefix : "Our",
    expTitle: exp.title || "Experience",
    expSubtitle: exp.subtitle || "Since 2016, Pixelogik Media And Advertising has evolved from a small freelance creative team into an established creative media and brand storytelling agency supporting government, corporate and large-scale projects across the region.",
    stat1Value: exp.stat1Value || "300+",
    stat1Label: exp.stat1Label || "Clients Across Sectors",
    stat2Value: exp.stat2Value || "2k+",
    stat2Label: exp.stat2Label || "Projects Delivered",
    stat3Value: exp.stat3Value || "10+",
    stat3Label: exp.stat3Label || "Years of Expertise",
    stat4Value: exp.stat4Value || "50+",
    stat4Label: exp.stat4Label || "Creative Professionals",

    teamTitlePrefix: team.titlePrefix !== undefined ? team.titlePrefix : "The People",
    teamTitle: team.title || "Behind Pixelogik",
    teamSubtitle: team.subtitle || "Great productions are built by people with different skills working together.\nOur teams bring together creative thinking, production expertise, technical knowledge and project coordination to take ideas from concept to final delivery",

    clientsTitlePrefix: clients.titlePrefix !== undefined ? clients.titlePrefix : "Trusted",
    clientsTitle: clients.title || "by Government, Brands & Global Events",
    clientsSubtitle: (clients.subtitle || "We work with government entities, public-sector organizations, leading\nbrands and large-scale events across the UAE and beyond.").replace("major events", "large-scale events"),

    storyTitle: storyTimeline.title || "Our Story",
    storySubtitle: (storyTimeline.subtitle || "We work with government entities, public-sector organizations, leading brands and large-scale events across the UAE and beyond.").replace("major events", "large-scale events"),

    ...seoToFormValues(initialContent?.seo),
  });

  const [activeFieldKey, setActiveFieldKey] = useState<string>("heroTitle");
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

  // Hero First Frame / Video Poster States
  const [isHeroFrameSelectorOpen, setIsHeroFrameSelectorOpen] = useState(false);
  const [isExtractingHeroFirstFrame, setIsExtractingHeroFirstFrame] = useState(false);
  const [heroExtractError, setHeroExtractError] = useState<string | null>(null);
  const [heroCapturedTimestamp, setHeroCapturedTimestamp] = useState<number | null>(null);
  const heroPosterFileInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingHeroPoster, setIsUploadingHeroPoster] = useState(false);

  // Timeline Milestones
  const initialTimeline = (storyTimeline.milestones && Array.isArray(storyTimeline.milestones) && storyTimeline.milestones.length > 0)
    ? withoutPlaceholderMilestones(storyTimeline.milestones)
    : DEFAULT_ABOUT_TIMELINE;
  const [timelineItems, setTimelineItems] = useState<any[]>(initialTimeline);

  // Milestone Modal for adding/editing milestone
  const [editingMilestone, setEditingMilestone] = useState<{ index: number; year: string; subtitle: string; content: string } | null>(null);
  const [isMilestoneModalOpen, setIsMilestoneModalOpen] = useState(false);
  const [milestoneMode, setMilestoneMode] = useState<"add" | "edit">("edit");
  const [milestoneErrors, setMilestoneErrors] = useState<{ year?: string; subtitle?: string; content?: string }>({});
  const [modalActiveField, setModalActiveField] = useState<string>("year");
  const [modalShowColorPicker, setModalShowColorPicker] = useState<boolean>(false);
  const [modalShowHighlightPicker, setModalShowHighlightPicker] = useState<boolean>(false);
  const [modalShowLinkDialog, setModalShowLinkDialog] = useState<boolean>(false);
  const [modalLinkInputUrl, setModalLinkInputUrl] = useState<string>("https://");
  const modalSavedSelectionRef = useRef<Range | null>(null);
  const modalActiveEditableRef = useRef<HTMLElement | null>(null);
  const savedSelectionRef = useRef<Range | null>(null);
  const activeEditableRef = useRef<HTMLElement | null>(null);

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
    try {
      const isQuote = document.queryCommandState("formatBlock") && document.queryCommandValue("formatBlock") === "blockquote";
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
          folder: "about/hero",
          filename: `about-poster-${Date.now()}.jpg`,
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
        folder: "about/hero",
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
      .replace(/style="[^"]*color:\s*(rgb\(\s*(?:31|17|0)\s*,\s*(?:31|17|0)\s*,\s*(?:31|17|0)\s*\)|#111111|#000000|black)[^"]*"/gi, "")
      .replace(/font-family:[^;"]+;?/gi, "")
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

      const cleanedTimeline = timelineItems.map((item: any) => {
        let contentArr: string[] = [];
        if (Array.isArray(item.content)) {
          contentArr = item.content.map((p: string) => cleanRichHtml(p));
        } else if (typeof item.content === "string") {
          contentArr = item.content.includes("\n\n")
            ? item.content.split(/\n\n+/).map((p: string) => cleanRichHtml(p.trim())).filter(Boolean)
            : [cleanRichHtml(item.content.trim())];
        }
        return {
          ...item,
          subtitle: cleanRichHtml(item.subtitle || ""),
          content: contentArr,
        };
      });

      formData.set("timelineMilestonesJson", JSON.stringify(cleanedTimeline));

      const result = await saveAboutContent(formData, mode);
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

  // Milestone Modal Selection Helpers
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

  const ModalToolbar = () => {
    const fieldLabels: Record<string, string> = {
      year: "Milestone Year",
      subtitle: "Subtitle Header",
      content: "Story Content",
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
          <span className="text-[12px] sm:text-[11px] text-zinc-400 hidden sm:block">Select text in subtitle or story paragraph to format</span>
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
                      <button key={c.value} type="button" onMouseDown={(e) => { e.preventDefault(); applyModalColor(c.value); }} className="flex items-center gap-1.5 p-1 rounded-lg hover:bg-zinc-50 text-[12px] sm:text-[11px]">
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
                      <button key={h.value} type="button" onMouseDown={(e) => { e.preventDefault(); applyModalHighlight(h.value); }} className="flex items-center gap-1.5 p-1 rounded-lg hover:bg-zinc-50 text-[12px] sm:text-[11px]">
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
                    <button type="button" onClick={() => setModalShowLinkDialog(false)} className="h-8 px-3 text-[13px] sm:text-xs font-medium text-zinc-600 hover:bg-zinc-100 rounded-lg">Cancel</button>
                    <button type="button" onClick={() => applyModalCustomLink(modalLinkInputUrl)} className="h-8 px-3 text-[13px] sm:text-xs font-semibold bg-[#267298] text-white hover:bg-[#1a4f6a] rounded-lg">Apply</button>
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

  // Milestone actions
  const openAddMilestone = () => {
    setEditingMilestone({ index: -1, year: "", subtitle: "", content: "" });
    setMilestoneMode("add");
    setMilestoneErrors({});
    setModalActiveField("year");
    setModalShowColorPicker(false);
    setModalShowHighlightPicker(false);
    setModalShowLinkDialog(false);
    setIsMilestoneModalOpen(true);
  };

  const openEditMilestone = (item: any, idx: number) => {
    // Stored text separates lines with "\n" (and paragraphs with a blank line). The editor is HTML, where a
    // plain "\n" collapses into a space, so show them as real line breaks to match what the page displays.
    const rawContent = (Array.isArray(item.content)
      ? item.content.join("\n\n")
      : (item.content || "")
    ).replace(/\n/g, "<br>");
    setEditingMilestone({
      index: idx,
      year: item.year || "",
      subtitle: item.subtitle || "",
      content: rawContent,
    });
    setMilestoneMode("edit");
    setMilestoneErrors({});
    setModalActiveField("year");
    setModalShowColorPicker(false);
    setModalShowHighlightPicker(false);
    setModalShowLinkDialog(false);
    setIsMilestoneModalOpen(true);
  };

  const saveMilestone = () => {
    if (!editingMilestone) return;
    const errors: { year?: string; subtitle?: string; content?: string } = {};
    const plainYear = (editingMilestone.year || "").trim();
    const plainSubtitle = (editingMilestone.subtitle || "").replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();
    const plainContent = (editingMilestone.content || "").replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();

    if (!plainYear) {
      errors.year = "Year is required.";
    }
    if (!plainSubtitle) {
      errors.subtitle = "Subtitle header is required.";
    }
    if (!plainContent) {
      errors.content = "Story content is required.";
    }

    if (Object.keys(errors).length > 0) {
      setMilestoneErrors(errors);
      return;
    }
    setMilestoneErrors({});
    setHasUnsavedChanges(true);

    const contentArray = editingMilestone.content
      ? (editingMilestone.content.includes("\n\n")
          ? editingMilestone.content.split(/\n\n+/).map((p: string) => p.trim()).filter(Boolean)
          : [editingMilestone.content.trim()])
      : [];

    if (milestoneMode === "add") {
      setTimelineItems((prev: any[]) => [...prev, {
        year: editingMilestone.year.trim(),
        subtitle: editingMilestone.subtitle,
        content: contentArray,
      }]);
    } else {
      setTimelineItems((prev: any[]) => prev.map((item: any, idx: number) => {
        if (idx === editingMilestone.index) {
          return {
            year: editingMilestone.year.trim(),
            subtitle: editingMilestone.subtitle,
            content: contentArray,
          };
        }
        return item;
      }));
    }
    setIsMilestoneModalOpen(false);
    setEditingMilestone(null);
  };

  const deleteMilestone = (idx: number) => {
    if (confirm("Are you sure you want to remove this milestone from the timeline?")) {
      setHasUnsavedChanges(true);
      setTimelineItems((prev: any[]) => prev.filter((_: any, i: number) => i !== idx));
    }
  };

  const { getRowProps: getMilestoneRowProps } = useDragReorder((from, to) => {
    if (from === to) return;
    setHasUnsavedChanges(true);
    setTimelineItems((prev: any[]) => arrayMove(prev, from, to));
  });

  const currentFieldInfo = FIELD_META[activeFieldKey] || { section: "About Page", label: "Content Field" };
  const isUrlOrSlug = currentFieldInfo?.isUrlOrSlug === true;

  return (
    <div className="space-y-8 pb-16 animate-in fade-in duration-300">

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
          About Content Editor
        </h1>
        <p className="text-sm text-zinc-500 mt-1.5 leading-normal">
          Edit all text, links and media across the About page. Select text in any field to format it with the editor toolbar.
        </p>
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
        <input type="hidden" name="timelineMilestonesJson" value={JSON.stringify(timelineItems)} />

        {/* ── 1. HERO & KINETIC STORY SEQUENCE ─────────────── */}
        <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-6">
          <SectionHeader
            eyebrow="Section 1"
            title="Hero & Kinetic Story Sequence"
            description="Controls the main viewport headline, background video stream, scroll indicator CTA, and kinetic story narrative revealed during scroll."
          />

          {/* Sub-group A: Hero Viewport */}
          <div className="space-y-5">
            <p className="text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400">Hero Headline & Viewport Media</p>
            
            <FieldGrid cols={1}>
              <RichInputField 
                label="Hero Headline" 
                helperText="Main title displayed on top of the hero video (supports line breaks)" 
                value={formValues.heroTitle} 
                isActive={activeFieldKey === "heroTitle"} 
                isUrlOrSlug={FIELD_META.heroTitle?.isUrlOrSlug} 
                onFocus={() => setActiveFieldKey("heroTitle")} 
                onChange={(val) => updateField("heroTitle", val)} 
                rows={2}
                placeholder="Creative Media\nAgency in UAE"
              />
            </FieldGrid>

            <FieldGrid cols={1}>
              <VideoUrlInput 
                label="Background Video URL / Vimeo Stream" 
                helperText="YouTube link, Vimeo link, or project /videos/... path. Serves as the main background video and seamlessly transitions into the side masked frame on scroll." 
                value={formValues.heroVideoUrl} 
                isActive={activeFieldKey === "heroVideoUrl"} 
                onFocus={() => setActiveFieldKey("heroVideoUrl")} 
                onChange={(val) => {
                  updateField("heroVideoUrl", val);
                  updateField("mainVideoUrl", val);
                }} 
                placeholder="/videos/hero-bg.mp4" 
                onCaptureFrame={async (dataUrl, timestamp) => {
                  try {
                    const firebaseUrl = await uploadExtractedFrameToFirebase(dataUrl, {
                      folder: "about/hero",
                      filename: `about-frame-${Date.now()}.jpg`,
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
                helperText="Floating CTA button text displayed at the bottom of the hero viewport (e.g. 'Scroll to Explore')" 
                value={formValues.heroScrollIndicator} 
                isActive={activeFieldKey === "heroScrollIndicator"} 
                isUrlOrSlug={FIELD_META.heroScrollIndicator?.isUrlOrSlug} 
                onFocus={() => setActiveFieldKey("heroScrollIndicator")} 
                onChange={(val) => updateField("heroScrollIndicator", val)} 
                placeholder="Scroll to Explore"
              />
            </FieldGrid>
          </div>

          {/* Sub-group B: Kinetic Story Narrative */}
          <div className="pt-6 border-t border-zinc-100 space-y-5">
            <div>
              <p className="text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400">Kinetic Story Narrative (Revealed on Scroll)</p>
              <p className="text-[13px] sm:text-xs text-zinc-500 mt-0.5">The narrative text revealed beside the masked video during the interactive scroll sequence.</p>
            </div>

            <FieldGrid cols={1}>
              <RichInputField 
                label="Story Reveal Narrative" 
                helperText="Full narrative text. Separate distinct paragraphs with blank lines (first paragraph highlights progressively on scroll, subsequent paragraphs appear in body text)." 
                value={formValues.mainRevealText} 
                isActive={activeFieldKey === "mainRevealText"} 
                isUrlOrSlug={FIELD_META.mainRevealText?.isUrlOrSlug} 
                onFocus={() => setActiveFieldKey("mainRevealText")} 
                onChange={(val) => updateField("mainRevealText", val)} 
                rows={6}
                placeholder="Pixelogik Media & Advertising is a creative media and brand storytelling agency based in Abu Dhabi..."
              />
            </FieldGrid>


          </div>
        </div>

        {/* ── 2. EXPERIENCE & KEY METRICS ─────────────────── */}
        <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-6">
          <SectionHeader
            eyebrow="Section 2"
            title="Experience & Key Metrics"
            description="Company track-record narrative and 4 prominent statistical milestone counters highlighting proven expertise."
          />

          <div className="space-y-5">
            <p className="text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400">Headline & Narrative Summary</p>
            <FieldGrid cols={2}>
              <RichInputField 
                label="Title Prefix (Brand Highlight)" 
                helperText="Prefix highlighted in brand teal (e.g. 'Our')" 
                value={formValues.expTitlePrefix} 
                isActive={activeFieldKey === "expTitlePrefix"} 
                isUrlOrSlug={FIELD_META.expTitlePrefix?.isUrlOrSlug} 
                onFocus={() => setActiveFieldKey("expTitlePrefix")} 
                onChange={(val) => updateField("expTitlePrefix", val)} 
                placeholder="Our"
              />
              <RichInputField 
                label="Headline Title" 
                helperText="Main headline text (e.g. 'Experience')" 
                value={formValues.expTitle} 
                isActive={activeFieldKey === "expTitle"} 
                isUrlOrSlug={FIELD_META.expTitle?.isUrlOrSlug} 
                onFocus={() => setActiveFieldKey("expTitle")} 
                onChange={(val) => updateField("expTitle", val)} 
                placeholder="Experience"
              />
            </FieldGrid>

            <FieldGrid cols={1}>
              <RichInputField 
                label="Intro Narrative Description" 
                helperText="Paragraph summary explaining the company journey and evolution since 2016" 
                value={formValues.expSubtitle} 
                isActive={activeFieldKey === "expSubtitle"} 
                isUrlOrSlug={FIELD_META.expSubtitle?.isUrlOrSlug} 
                onFocus={() => setActiveFieldKey("expSubtitle")} 
                onChange={(val) => updateField("expSubtitle", val)} 
                rows={3}
                placeholder="Since 2016, Pixelogik Media And Advertising has evolved..."
              />
            </FieldGrid>
          </div>

          {/* Stat Counters Grid */}
          <div className="pt-6 border-t border-zinc-100 space-y-4">
            <div>
              <p className="text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400">Stat Counters</p>
              <p className="text-[13px] sm:text-xs text-zinc-500 mt-0.5">Key numerical statistics and corresponding labels displayed in the experience counters section.</p>
            </div>

            <div className="space-y-4">
              <FieldGrid cols={2}>
                <RichInputField 
                  label="Stat 1 Value" 
                  value={formValues.stat1Value} 
                  isActive={activeFieldKey === "stat1Value"} 
                  isUrlOrSlug={false} 
                  onFocus={() => setActiveFieldKey("stat1Value")} 
                  onChange={(val) => updateField("stat1Value", val)} 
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
                  value={formValues.stat2Value} 
                  isActive={activeFieldKey === "stat2Value"} 
                  isUrlOrSlug={false} 
                  onFocus={() => setActiveFieldKey("stat2Value")} 
                  onChange={(val) => updateField("stat2Value", val)} 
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
                  value={formValues.stat3Value} 
                  isActive={activeFieldKey === "stat3Value"} 
                  isUrlOrSlug={false} 
                  onFocus={() => setActiveFieldKey("stat3Value")} 
                  onChange={(val) => updateField("stat3Value", val)} 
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
                  value={formValues.stat4Value} 
                  isActive={activeFieldKey === "stat4Value"} 
                  isUrlOrSlug={false} 
                  onFocus={() => setActiveFieldKey("stat4Value")} 
                  onChange={(val) => updateField("stat4Value", val)} 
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

        {/* ── 3. THE PEOPLE BEHIND PIXELOGIK (TEAM) ────────── */}
        <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-6">
          <SectionHeader
            eyebrow="Section 3"
            title="The People Behind Pixelogik (Team)"
            description="The headline and introductory text shown above the interactive team carousel."
            action={
              <Link href="/admin/team" className={BTN_SECONDARY}>
                <span>Manage Team Slides & Hotspots</span>
                <ArrowUpRight size={14} />
              </Link>
            }
          />
          <FieldGrid cols={2}>
            <RichInputField 
              label="Title Prefix (Cyan Highlight)" 
              helperText="Prefix styled in brand cyan (e.g. 'The People')" 
              value={formValues.teamTitlePrefix} 
              isActive={activeFieldKey === "teamTitlePrefix"} 
              isUrlOrSlug={FIELD_META.teamTitlePrefix?.isUrlOrSlug} 
              onFocus={() => setActiveFieldKey("teamTitlePrefix")} 
              onChange={(val) => updateField("teamTitlePrefix", val)} 
              placeholder="The People"
            />
            <RichInputField 
              label="Headline Title (Dark Text)" 
              helperText="Main title text (e.g. 'Behind Pixelogik')" 
              value={formValues.teamTitle} 
              isActive={activeFieldKey === "teamTitle"} 
              isUrlOrSlug={FIELD_META.teamTitle?.isUrlOrSlug} 
              onFocus={() => setActiveFieldKey("teamTitle")} 
              onChange={(val) => updateField("teamTitle", val)} 
              placeholder="Behind Pixelogik"
            />
          </FieldGrid>
          <FieldGrid cols={1}>
            <RichInputField 
              label="Team Header Subtitle" 
              helperText="Introductory narrative displayed beneath the section title" 
              value={formValues.teamSubtitle} 
              isActive={activeFieldKey === "teamSubtitle"} 
              isUrlOrSlug={FIELD_META.teamSubtitle?.isUrlOrSlug} 
              onFocus={() => setActiveFieldKey("teamSubtitle")} 
              onChange={(val) => updateField("teamSubtitle", val)} 
              rows={2}
              placeholder="Great productions are built by people with different skills working together..."
            />
          </FieldGrid>
        </div>

        {/* ── 4. TRUSTED CLIENTS HEADER ───────────────────── */}
        <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-6">
          <SectionHeader
            eyebrow="Section 4"
            title="Trusted Clients Header"
            description="The header and introductory text for the trusted clients grid on the About page."
            action={
              <Link href="/admin/clients" className={BTN_SECONDARY}>
                <span>Manage Client Logos Table</span>
                <ArrowUpRight size={14} />
              </Link>
            }
          />
          <FieldGrid cols={2}>
            <RichInputField 
              label="Title Prefix" 
              helperText="e.g. 'Trusted'" 
              value={formValues.clientsTitlePrefix} 
              isActive={activeFieldKey === "clientsTitlePrefix"} 
              isUrlOrSlug={FIELD_META.clientsTitlePrefix?.isUrlOrSlug} 
              onFocus={() => setActiveFieldKey("clientsTitlePrefix")} 
              onChange={(val) => updateField("clientsTitlePrefix", val)} 
              placeholder="Trusted"
            />
            <RichInputField 
              label="Headline Title" 
              helperText="e.g. 'by Government, Brands & Global Events'" 
              value={formValues.clientsTitle} 
              isActive={activeFieldKey === "clientsTitle"} 
              isUrlOrSlug={FIELD_META.clientsTitle?.isUrlOrSlug} 
              onFocus={() => setActiveFieldKey("clientsTitle")} 
              onChange={(val) => updateField("clientsTitle", val)} 
              placeholder="by Government, Brands & Global Events"
            />
          </FieldGrid>
          <FieldGrid cols={1}>
            <RichInputField 
              label="Subtitle Description" 
              helperText="Paragraph description beneath the client headline" 
              value={formValues.clientsSubtitle} 
              isActive={activeFieldKey === "clientsSubtitle"} 
              isUrlOrSlug={FIELD_META.clientsSubtitle?.isUrlOrSlug} 
              onFocus={() => setActiveFieldKey("clientsSubtitle")} 
              onChange={(val) => updateField("clientsSubtitle", val)} 
              rows={2}
              placeholder="We work with government entities, public-sector organizations..."
            />
          </FieldGrid>
        </div>

        {/* ── 5. OUR STORY (INTERACTIVE TIMELINE) ─────────── */}
        <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-6">
          <SectionHeader
            eyebrow="Section 5"
            title="Our Story (Interactive Timeline)"
            description={`Manage milestone years, subtitle headers, and story narrative highlights tracked along the horizontal timeline (${timelineItems.length} milestone years).`}
            action={
              <button type="button" onClick={openAddMilestone} className={BTN_PRIMARY}>
                <Plus size={15} strokeWidth={2.5} />
                <span>Add Milestone Year</span>
              </button>
            }
          />

          <div className="space-y-5">
            <p className="text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400">Timeline Section Heading</p>
            <FieldGrid cols={1}>
              <RichInputField 
                label="Timeline Section Title" 
                helperText="Main heading introducing the timeline (e.g. 'Our Story')" 
                value={formValues.storyTitle} 
                isActive={activeFieldKey === "storyTitle"} 
                isUrlOrSlug={FIELD_META.storyTitle?.isUrlOrSlug} 
                onFocus={() => setActiveFieldKey("storyTitle")} 
                onChange={(val) => updateField("storyTitle", val)} 
                placeholder="Our Story"
              />
            </FieldGrid>
            <FieldGrid cols={1}>
              <RichInputField 
                label="Timeline Subtitle" 
                helperText="Introductory subtitle narrative displayed beneath the section title" 
                value={formValues.storySubtitle} 
                isActive={activeFieldKey === "storySubtitle"} 
                isUrlOrSlug={FIELD_META.storySubtitle?.isUrlOrSlug} 
                onFocus={() => setActiveFieldKey("storySubtitle")} 
                onChange={(val) => updateField("storySubtitle", val)} 
                placeholder="We work with government entities, public-sector organizations..."
                rows={2}
              />
            </FieldGrid>
          </div>

          {/* Timeline Table Card */}
          <div className="pt-2">
            <div className="border border-zinc-100 rounded-xl overflow-hidden shadow-xs">
              <table className="w-full text-left text-[13px] sm:text-xs border-collapse">
                <thead>
                  <tr className="border-b border-zinc-100 bg-zinc-50/75">
                    <th className="py-3.5 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 text-center w-12">#</th>
                    <th className="py-3.5 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 w-28">Year</th>
                    <th className="py-3.5 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 w-48">Subtitle Header</th>
                    <th className="py-3.5 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400">Story Highlights</th>
                    <th className="py-3.5 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 text-center w-40">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-50 bg-white">
                  {timelineItems.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-zinc-400 text-[13px] sm:text-xs">
                        No milestone years added yet. Click &ldquo;Add Milestone Year&rdquo; to begin.
                      </td>
                    </tr>
                  ) : (
                    timelineItems.map((item: any, index: number) => (
                      <tr
                        key={index}
                        {...getMilestoneRowProps(index)}
                        className={`hover:bg-zinc-50/60 transition-colors group ${getMilestoneRowProps(index).className}`}
                      >
                        <td className="py-4 px-4 text-center font-mono text-zinc-400 text-[13px] sm:text-xs">
                          <div className="flex items-center justify-center gap-1">
                            <GripVertical size={14} className="text-zinc-300 group-hover:text-zinc-500 shrink-0" aria-label="Drag to reorder" />
                            {String(index + 1).padStart(2, '0')}
                          </div>
                        </td>
                        <td className="py-4 px-4 font-mono font-semibold text-zinc-900 text-[14px] sm:text-xs">
                          {item.year}
                        </td>
                        <td className="py-4 px-4 font-medium text-zinc-800 text-[13px] sm:text-xs">
                          <span dangerouslySetInnerHTML={{ __html: item.subtitle || "—" }} />
                        </td>
                        <td className="py-4 px-4">
                          <div className="space-y-1 text-zinc-600 text-[13px] sm:text-xs leading-relaxed max-w-xl">
                            {Array.isArray(item.content) ? (
                              item.content.map((paragraph: string, pIdx: number) => (
                                <div key={pIdx} className="line-clamp-2" dangerouslySetInnerHTML={{ __html: paragraph }} />
                              ))
                            ) : (
                              <div className="line-clamp-2" dangerouslySetInnerHTML={{ __html: item.content || "" }} />
                            )}
                          </div>
                        </td>
                        <td className="py-4 px-4 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button type="button" onClick={() => openEditMilestone(item, index)} className={BTN_GHOST_EDIT}><Pencil size={12} />Edit</button>
                            <button type="button" onClick={() => deleteMilestone(index)} className={BTN_GHOST_DELETE}><Trash2 size={12} />Delete</button>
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

        {/* ── 6. GLOBAL CALL TO ACTION BANNER NOTICE ─────────── */}
        <div className="bg-gradient-to-r from-blue-50/70 to-indigo-50/50 border border-[#267298]/20 rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-[#267298]/10 text-[#267298] flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
              <Megaphone size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-[15px] sm:text-base font-semibold text-zinc-900">Section 6 · Global Call to Action Banner</h3>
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
            <span>Manage Call to Action</span>
          </Link>
        </div>





        {/* ── 7. SEO & SOCIAL SHARING ─────────── */}
        <SeoSection
          eyebrow="Section 7"
          values={formValues}
          onChange={updateField}
          pagePath="/about"
          defaultTitle="About Us | Pixelogik"
          defaultDescription="Creative Media Agency in UAE"
          uploadFolder="about/seo"
        />
      </form>

      {/* ── MODAL: EDIT / ADD MILESTONE YEAR ───────────────── */}
      {isMilestoneModalOpen && editingMilestone && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-zinc-100 max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100">
              <div>
                <h3 className="text-[18px] sm:text-base font-bold text-zinc-900">
                  {milestoneMode === "add" ? "Add Milestone Year" : `Edit Milestone · ${editingMilestone.year}`}
                </h3>
                <p className="text-[13px] sm:text-xs text-zinc-400 mt-0.5">Configure year milestone story headlines, subtitles, and story highlights</p>
              </div>
              <button
                type="button"
                onClick={() => setIsMilestoneModalOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Rich Toolbar on Top */}
            <ModalToolbar />

            <div className="p-6 space-y-5 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[13px] sm:text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                    Year (e.g. 2026) <span className="text-red-500 font-bold">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editingMilestone.year}
                    onFocus={() => setModalActiveField("year")}
                    onChange={(e) => {
                      if (milestoneErrors.year) setMilestoneErrors((prev) => ({ ...prev, year: undefined }));
                      setEditingMilestone({ ...editingMilestone, year: e.target.value });
                    }}
                    placeholder="2026"
                    className={`w-full px-3.5 py-2.5 text-[15px] sm:text-sm bg-zinc-50 border rounded-xl font-bold font-mono focus:outline-none focus:bg-white transition-all ${
                      milestoneErrors.year
                        ? "border-red-400 ring-2 ring-red-400/20"
                        : "border-zinc-200 focus:border-[#267298] focus:ring-2 focus:ring-[#267298]/15"
                    }`}
                  />
                  {milestoneErrors.year && (
                    <p className="text-xs text-red-500 font-medium mt-1">{milestoneErrors.year}</p>
                  )}
                </div>
                <ModalRichInputField
                  label="Subtitle Header"
                  required
                  error={milestoneErrors.subtitle}
                  helperText="Supports formatting & accent colors"
                  value={editingMilestone.subtitle}
                  isActive={modalActiveField === "subtitle"}
                  onFocus={() => { setModalActiveField("subtitle"); saveModalSelection(); }}
                  onChange={(val) => {
                    if (milestoneErrors.subtitle) setMilestoneErrors((prev) => ({ ...prev, subtitle: undefined }));
                    setEditingMilestone({ ...editingMilestone, subtitle: val });
                  }}
                  placeholder="And today, in 2026,"
                />
              </div>

              <ModalRichInputField
                label="Story Content"
                required
                error={milestoneErrors.content}
                helperText="Supports line breaks, paragraphs, colors, bolding, italics, links & highlights"
                value={editingMilestone.content}
                isActive={modalActiveField === "content"}
                onFocus={() => { setModalActiveField("content"); saveModalSelection(); }}
                onChange={(val) => {
                  if (milestoneErrors.content) setMilestoneErrors((prev) => ({ ...prev, content: undefined }));
                  setEditingMilestone({ ...editingMilestone, content: val });
                }}
                placeholder="Enter milestone story text..."
                rows={6}
                reflowPaste
              />
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-zinc-100 px-6 py-4 bg-zinc-50/50">
              <button
                type="button"
                onClick={() => setIsMilestoneModalOpen(false)}
                className={BTN_SECONDARY}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveMilestone}
                className={BTN_PRIMARY}
              >
                <Check size={14} />
                <span>Save Milestone</span>
              </button>
            </div>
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
                folder: "about/hero",
                filename: `about-frame-${Date.now()}.jpg`,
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
    RICH INPUT FIELD — APPLE-STYLE (MATCHING HOMEPAGE EDITOR)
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
      if (document.activeElement !== contentRef.current && contentRef.current.innerHTML !== value) {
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
          onKeyUp={() => { if (onFocus) onFocus(); }}
          onMouseUp={() => { if (onFocus) onFocus(); }}
          className={`${baseInput} py-2.5 prose prose-sm max-w-none empty:before:content-[attr(data-placeholder)] empty:before:text-zinc-400 ${rows > 1 ? (rows >= 6 ? "min-h-[160px]" : "min-h-[88px]") : "min-h-[42px]"}`}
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
    MODAL RICH INPUT FIELD — APPLE-STYLE
───────────────────────────────────────────────────────────── */
/**
 * Text copied from PDFs, emails, chats or documents often carries a hard line break at the end of every
 * visual line. Pasted as-is, each one becomes its own line, so a pasted paragraph shows up as separate
 * points on the site. This joins those lines back into a paragraph. Blank lines still separate paragraphs,
 * and lines that start with a bullet or number stay on their own line. Lines you type with Enter are untouched.
 */
function reflowPastedText(raw: string): string {
  const text = raw.replace(/\r\n?/g, "\n").replace(/ /g, " ");
  return text
    .split(/\n[ \t]*\n+/)
    .map((block) => {
      const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
      return lines.reduce((acc, line, i) => {
        if (i === 0) return line;
        const startsList = /^([-*•–]\s|\d+[.)]\s)/.test(line);
        return acc + (startsList ? "\n" : " ") + line;
      }, "");
    })
    .filter(Boolean)
    .join("\n\n");
}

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
  reflowPaste = false,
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
  /** Pasted text keeps blank-line paragraph breaks but joins hard-wrapped lines into one flowing paragraph. */
  reflowPaste?: boolean;
}) {
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (contentRef.current) {
      if (document.activeElement !== contentRef.current && contentRef.current.innerHTML !== value) {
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
      <label className={`block text-[13px] sm:text-xs font-semibold uppercase tracking-wider transition-colors ${isActive ? "text-[#267298]" : "text-zinc-500"}`}>
        {label} {required && <span className="text-red-500 font-bold">*</span>}
      </label>
      <div
        ref={contentRef}
        contentEditable
        suppressHydrationWarning
        onFocus={onFocus}
        onInput={handleInput}
        onBlur={handleInput}
        onPaste={(e) => {
          e.preventDefault();
          const raw = e.clipboardData.getData("text/plain");
          document.execCommand("insertText", false, reflowPaste ? reflowPastedText(raw) : raw);
        }}
        onKeyUp={() => { if (onFocus) onFocus(); }}
        onMouseUp={() => { if (onFocus) onFocus(); }}
        className={`w-full bg-zinc-50 hover:bg-white focus:bg-white border rounded-xl px-3.5 py-2.5 text-[15px] sm:text-sm text-zinc-900 leading-relaxed focus:outline-none transition-all prose prose-sm max-w-none empty:before:content-[attr(data-placeholder)] empty:before:text-zinc-400 ${
          error
            ? "border-red-400 ring-2 ring-red-400/20"
            : isActive
              ? "border-[#267298] ring-2 ring-[#267298]/15 bg-white"
              : "border-zinc-200 hover:border-zinc-300"
        } ${rows > 1 ? (rows >= 6 ? "min-h-[160px]" : "min-h-[88px]") : "min-h-[42px]"}`}
        data-placeholder={placeholder || `Enter ${label.toLowerCase()}…`}
      />
      {error ? (
        <p className="text-xs text-red-500 font-medium">{error}</p>
      ) : helperText ? (
        <p className="text-[12px] sm:text-[11px] text-zinc-400 leading-normal">{helperText}</p>
      ) : null}
    </div>
  );
}
