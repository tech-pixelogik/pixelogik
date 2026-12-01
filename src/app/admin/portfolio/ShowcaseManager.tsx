"use client";

import AdminPagination from "@/components/admin/AdminPagination";
import React, { useState, useRef, useTransition, useEffect } from "react";
import { useUnsavedGuard } from "@/components/admin/UnsavedChangesGuard";
import Link from "next/link";
import {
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
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  List,
  ListOrdered,
  Link as LinkIcon,
  Unlink,
  Eraser,
  Save,
  Check,
  ChevronDown,
  Pilcrow,
  Plus,
  Pencil,
  Trash2,
  X,
  ExternalLink,
  Layers,
  Sparkles,
  Camera,
  Video,
  Film,
  Tag,
  Settings2,
  FileText,
  Loader2,
  AlertCircle,
  ImageIcon,
  UploadCloud,
  CheckCircle2,
  Upload,
  Search,
  GripVertical,
} from "lucide-react";
import {
  PortfolioShowcaseItem,
  DEFAULT_SHOWCASE_ITEMS,
  DEFAULT_SUBCATEGORIES_BY_TYPE,
} from "@/data/portfolio-defaults";
import { saveShowcaseContent } from "./actions";
import { isVideoSource, isImageSource, resolveVideoSource } from "@/lib/media/video";
import { stripHtmlAndEntities } from "@/lib/text/richText";
import { uploadFileToFirebase } from "@/lib/upload/lazyUpload";
import VideoUrlInput from "@/components/admin/VideoUrlInput";
import VideoPosterField from "@/components/admin/VideoPosterField";
import AltTextField from "@/components/admin/AltTextField";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { itemSubcategories } from "@/lib/cms/subcategories";
import { handlePlainTextPaste } from "@/lib/text/plainPaste";
import { useDragReorder, arrayMove } from "@/hooks/useDragReorder";
import PageFlipZones from "@/components/admin/PageFlipZones";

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

interface ShowcaseTableThumbnailProps {
  item: PortfolioShowcaseItem;
}

function ShowcaseTableThumbnail({ item }: ShowcaseTableThumbnailProps) {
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
      (d) => String(d.id) === String(item.id) || d.title === item.title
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
      <div className="w-16 h-10 rounded-lg overflow-hidden bg-zinc-900 relative border border-zinc-200 flex items-center justify-center">
        <img
          src={resolvedImgUrl}
          alt={item.title ? item.title.replace(/<[^>]*>/g, "") : "Thumbnail"}
          className="w-full h-full object-cover"
          onError={() => setImgFailed(true)}
        />
        {rawVid && (
          <div className="absolute bottom-0.5 right-0.5 px-1 py-0.2 rounded bg-black/75 backdrop-blur-xs text-[9px] sm:text-[8px] font-bold text-white uppercase tracking-wider flex items-center gap-0.5">
            <Video size={7} />
          </div>
        )}
      </div>
    );
  }

  // 2. Video fallback (YouTube / Vimeo / MP4 stream)
  if (vInfo) {
    if (vInfo.thumbnailUrl) {
      return (
        <div className="w-16 h-10 rounded-lg overflow-hidden bg-zinc-900 relative border border-zinc-200 flex items-center justify-center">
          <img
            src={vInfo.thumbnailUrl}
            alt="Video Poster"
            className="w-full h-full object-cover"
          />
          <div className="absolute bottom-0.5 right-0.5 px-1 py-0.2 rounded bg-red-600 text-white text-[9px] sm:text-[8px] font-bold uppercase tracking-wider flex items-center gap-0.5">
            <Film size={7} />
          </div>
        </div>
      );
    }

    const videoSrc = vInfo.normalizedUrl.startsWith("http://") || vInfo.normalizedUrl.startsWith("https://")
      ? `/api/video-proxy?url=${encodeURIComponent(vInfo.normalizedUrl)}#t=0.5`
      : `${vInfo.normalizedUrl}#t=0.5`;

    return (
      <div className="w-16 h-10 rounded-lg overflow-hidden bg-zinc-900 relative border border-zinc-200 flex items-center justify-center">
        <video
          src={videoSrc}
          preload="metadata"
          muted
          playsInline
          className="w-full h-full object-cover pointer-events-none"
        />
        <div className="absolute bottom-0.5 right-0.5 px-1 py-0.2 rounded bg-[#267298] text-white text-[9px] sm:text-[8px] font-bold uppercase tracking-wider flex items-center gap-0.5">
          <Video size={7} />
        </div>
      </div>
    );
  }

  // 3. Fallback placeholder with Category Icon
  return (
    <div className="w-16 h-10 rounded-lg overflow-hidden bg-zinc-100 relative border border-zinc-200 flex items-center justify-center text-zinc-400">
      {item.category === "Photography" ? (
        <Camera size={15} className="text-[#267298]" />
      ) : item.category === "Videos" || item.category === "Productions" || item.category === "High-end productions" ? (
        <Video size={15} className="text-[#267298]" />
      ) : (
        <Sparkles size={15} className="text-[#267298]" />
      )}
    </div>
  );
}

export const SHOWCASE_CATEGORIES = ["Photography", "Videos", "Ai Creatives", "Productions"] as const;
export const SHOWCASE_FILTER_CATEGORIES = ["All", "Photography", "Videos", "Ai Creatives", "Productions"] as const;

export function isProductionCategory(cat?: string): boolean {
  const c = (cat || "").toLowerCase().trim();
  return c === "productions" || c === "high-end productions" || c === "high end productions";
}

interface ShowcaseManagerProps {
  initialItems?: PortfolioShowcaseItem[];
  initialSubcategories?: Record<string, string[]>;
}

export default function ShowcaseManager({
  initialItems = DEFAULT_SHOWCASE_ITEMS,
  initialSubcategories = DEFAULT_SUBCATEGORIES_BY_TYPE,
}: ShowcaseManagerProps) {
  const [showcaseItems, setShowcaseItems] = useState<PortfolioShowcaseItem[]>(() =>
    initialItems.map((item) => ({
      ...item,
      category: item.category === "High-end productions" ? "Productions" : (item.category || "Photography"),
    }))
  );
  const [subcategoriesByType, setSubcategoriesByType] = useState<Record<string, string[]>>(() => {
    const initial = { ...initialSubcategories };
    if (!initial["Productions"] && initial["High-end productions"]) {
      initial["Productions"] = initial["High-end productions"];
    }
    return initial;
  });
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<string>("All");

  // Search & Pagination States
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [currentPage, setCurrentPage] = useState<number>(1);

  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);
  const [isPending, startTransition] = useTransition();
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);

  // Subcategory management panel state
  const [isManageSubcatOpen, setIsManageSubcatOpen] = useState<boolean>(false);
  const [manageSubcatType, setManageSubcatType] = useState<string>("Photography");
  const [newSubcatInput, setNewSubcatInput] = useState<string>("");
  const [editSubcatIndex, setEditSubcatIndex] = useState<number | null>(null);
  const [editSubcatValue, setEditSubcatValue] = useState<string>("");

  // Showcase Item Modal
  const [isShowcaseModalOpen, setIsShowcaseModalOpen] = useState<boolean>(false);
  const [showcaseModalMode, setShowcaseModalMode] = useState<"add" | "edit">("add");
  const [editingIndex, setEditingIndex] = useState<number>(-1);
  const [modalErrors, setModalErrors] = useState<{ title?: string; videoUrl?: string; category?: string }>({});
  const [modalData, setModalData] = useState<PortfolioShowcaseItem>({
    id: `item-${Date.now()}`,
    title: "",
    client: "",
    category: "Photography",
    subcategory: "Corporates & Brands",
    subcategories: ["Corporates & Brands"],
    image: "/img/photo-coastal-sunset-speedboat-aerial.jpg",
    videoUrl: "",
    cols: 1,
    addToHome: false,
  });

  // Modal Media Type State ("image" or "video")
  const [modalMediaType, setModalMediaType] = useState<"image" | "video">("image");
  const [isUploadingImage, setIsUploadingImage] = useState<boolean>(false);
  const [modalUploadStatus, setModalUploadStatus] = useState<"idle" | "compressing" | "uploading" | "completed" | "error">("idle");
  const [modalUploadProgress, setModalUploadProgress] = useState<number>(0);
  const [modalUploadStats, setModalUploadStats] = useState<{ originalSize: number; compressedSize: number } | null>(null);
  const [modalUploadError, setModalUploadError] = useState<string | null>(null);
  const modalImageFileInputRef = useRef<HTMLInputElement>(null);

  // Handle Photo/Image Upload with Compression & Firebase
  const handleModalImageUpload = async (file: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setModalUploadError("Please select a valid image file (JPG, PNG, WEBP).");
      return;
    }
    setIsUploadingImage(true);
    setModalUploadError(null);
    setModalUploadStats(null);
    setModalUploadProgress(0);

    try {
      const result = await uploadFileToFirebase(file, {
        folder: "portfolio/showcase",
        autoCompress: true,
        compressionOptions: {
          maxSizeMB: 1.5,
          maxWidthOrHeight: 2560,
          fileType: "image/webp",
          initialQuality: 0.85,
        },
        onStatusChange: (status) => setModalUploadStatus(status),
        onProgress: (p) => setModalUploadProgress(p),
      });

      setModalData((prev) => ({
        ...prev,
        image: result.url,
        videoUrl: "",
      }));
      setCapturedTimestamp(null);
      setModalUploadStats({
        originalSize: result.originalSize,
        compressedSize: result.compressedSize,
      });
      setModalUploadStatus("completed");
    } catch (e: any) {
      console.error("Portfolio showcase image upload error:", e);
      setModalUploadStatus("error");
      setModalUploadError(e?.message || "Error uploading image to Firebase");
    } finally {
      setIsUploadingImage(false);
      if (modalImageFileInputRef.current) {
        modalImageFileInputRef.current.value = "";
      }
    }
  };

  // Thumbnail Extraction State
  const [capturedTimestamp, setCapturedTimestamp] = useState<number | null>(null);

  // Rich text toolbar formatting states for modal
  const [modalActiveField, setModalActiveField] = useState<string>("title");
  const [modalShowColorPicker, setModalShowColorPicker] = useState<boolean>(false);
  const [modalShowHighlightPicker, setModalShowHighlightPicker] = useState<boolean>(false);
  const [modalShowLinkDialog, setModalShowLinkDialog] = useState<boolean>(false);
  const [modalLinkInputUrl, setModalLinkInputUrl] = useState<string>("https://");
  const modalSavedSelectionRef = useRef<Range | null>(null);
  const modalActiveEditableRef = useRef<HTMLElement | null>(null);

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
    return () => {
      document.removeEventListener("selectionchange", handleSelectionChange);
    };
  }, []);

  useEffect(() => {
    if (!modalShowColorPicker && !modalShowHighlightPicker) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest?.(".color-picker-dropdown") && !target.closest?.(".highlight-picker-dropdown") && !target.closest?.(".toolbar-color-btn") && !target.closest?.(".toolbar-highlight-btn")) {
        setModalShowColorPicker(false);
        setModalShowHighlightPicker(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [modalShowColorPicker, modalShowHighlightPicker]);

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
      codeEl.className = "bg-zinc-100 text-pink-600 px-1.5 py-0.5 rounded font-mono text-[13px] sm:text-xs border border-zinc-200";
      codeEl.textContent = selectedText;
      range.deleteContents();
      range.insertNode(codeEl);
      const activeEl = document.activeElement;
      if (activeEl && activeEl.getAttribute("contenteditable") === "true") {
        activeEl.dispatchEvent(new Event("input", { bubbles: true }));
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
      executeModalCommand("createLink", url.trim());
    }
    setModalShowLinkDialog(false);
  };

  // Filter items based on active category filter tab and search query
  const filteredShowcaseItems = showcaseItems.filter((item) => {
    const matchesCategory =
      activeCategoryFilter === "All" ||
      (activeCategoryFilter === "Productions"
        ? isProductionCategory(item.category)
        : item.category?.toLowerCase() === activeCategoryFilter.toLowerCase());

    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      (item.title && item.title.toLowerCase().includes(q)) ||
      (item.client && item.client.toLowerCase().includes(q)) ||
      itemSubcategories(item).some((sc) => sc.toLowerCase().includes(q));

    return matchesCategory && matchesSearch;
  });

  const showcaseItemsPerPage = 10;
  const totalShowcasePages = Math.ceil(filteredShowcaseItems.length / showcaseItemsPerPage) || 1;
  const safeShowcasePage = Math.min(currentPage, totalShowcasePages);
  const showcaseStartIndex = (safeShowcasePage - 1) * showcaseItemsPerPage;
  const paginatedShowcaseItems = filteredShowcaseItems.slice(
    showcaseStartIndex,
    showcaseStartIndex + showcaseItemsPerPage
  );

  // Modal Toolbar Component
  const ModalToolbar = () => {
    const fieldLabels: Record<string, string> = {
      title: "Project Title",
      client: "Client Name",
    };
    const currentLabel = fieldLabels[modalActiveField] || modalActiveField;

    return (
      <div className="px-5 py-2.5 bg-zinc-50 border-b border-zinc-100 shrink-0">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#267298] animate-pulse" />
            <span className="text-[12px] sm:text-[11px] text-zinc-400">
              Active formatting target: <span className="font-semibold text-zinc-700">{currentLabel}</span>
            </span>
          </div>
          <span className="text-[12px] sm:text-[11px] text-zinc-400 hidden sm:block">Select text in title or client to apply styles</span>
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
            <ToolbarBtn isActive={activeFormats.unorderedList} onMouseDown={(e) => { e.preventDefault(); executeModalCommand("insertUnorderedList"); }} title="Bullet List"><List size={13} /></ToolbarBtn>
            <ToolbarBtn isActive={activeFormats.orderedList} onMouseDown={(e) => { e.preventDefault(); executeModalCommand("insertOrderedList"); }} title="Numbered List"><ListOrdered size={13} /></ToolbarBtn>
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

  // Open Add Item Modal
  const handleOpenAddShowcaseModal = () => {
    // Nothing is pre-selected: the admin picks the category and topics themselves.
    setModalMediaType("image");
    setModalErrors({});
    setCapturedTimestamp(null);
    setModalData({
      id: `item-${Date.now()}`,
      title: "",
      client: "",
      category: "",
      subcategory: "",
      subcategories: [],
      image: "",
      alt: "",
      videoUrl: "",
      cols: 1,
      addToHome: false,
    });
    setEditingIndex(-1);
    setShowcaseModalMode("add");
    setModalActiveField("title");
    setModalShowColorPicker(false);
    setModalShowHighlightPicker(false);
    setModalShowLinkDialog(false);
    setIsShowcaseModalOpen(true);
  };

  // Open Edit Item Modal
  const handleOpenEditShowcaseModal = (globalIdx: number) => {
    const item = showcaseItems[globalIdx];
    if (!item) return;

    const isVideo = Boolean(item.videoUrl && item.videoUrl.trim());
    setModalMediaType(isVideo ? "video" : "image");

    setModalErrors({});
    setCapturedTimestamp(null);
    const itemCat = item.category === "High-end productions" ? "Productions" : (item.category || "Photography");
    const activeSubcatList =
      subcategoriesByType[itemCat] ||
      (itemCat === "Productions" ? subcategoriesByType["High-end productions"] : undefined) ||
      [];
    setModalData({
      id: item.id || `item-${globalIdx + 1}`,
      title: item.title || "",
      client: item.client || "",
      category: itemCat,
      subcategory: item.subcategory || activeSubcatList[0] || "",
      subcategories: itemSubcategories(item).length
        ? itemSubcategories(item)
        : [activeSubcatList[0]].filter(Boolean),
      image: item.image || "",
      alt: item.alt || "",
      videoUrl: item.videoUrl || "",
      cols: item.cols || 1,
      heightClass: item.heightClass || "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
      addToHome: item.addToHome || false,
    });
    setEditingIndex(globalIdx);
    setShowcaseModalMode("edit");
    setModalActiveField("title");
    setModalShowColorPicker(false);
    setModalShowHighlightPicker(false);
    setModalShowLinkDialog(false);
    setIsShowcaseModalOpen(true);
  };

  // Save Showcase Item Modal
  const handleSaveShowcaseModal = () => {
    const plainTitle = (modalData.title || "").replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();
    const rawVideoUrl = (modalData.videoUrl || "").trim();

    const errors: { title?: string; videoUrl?: string; category?: string } = {};
    if (!modalData.category) {
      errors.category = "Select a showcase category.";
    }
    if (!plainTitle) {
      errors.title = "Project title is required.";
    }
    if (modalMediaType === "video" && !rawVideoUrl) {
      errors.videoUrl = "Video URL is required in Video format mode.";
    }

    if (Object.keys(errors).length > 0) {
      setModalErrors(errors);
      if (errors.title) {
        setModalActiveField("title");
      } else if (errors.category) {
        setModalActiveField("category");
      } else if (errors.videoUrl) {
        setModalActiveField("videoUrl");
      }
      return;
    }

    setModalErrors({});
    setHasUnsavedChanges(true);

    const itemCategory = modalData.category === "High-end productions" ? "Productions" : modalData.category;
    const newItem: PortfolioShowcaseItem = {
      ...modalData,
      title: modalData.title.trim(),
      client: modalData.client || "",
      category: itemCategory,
      ...(() => {
        const subs = itemSubcategories(modalData);
        return { subcategory: subs[0] || "", subcategories: subs };
      })(),
      image: modalMediaType === "image" ? (modalData.image || "") : (modalData.image || ""),
      videoUrl: modalMediaType === "video" ? rawVideoUrl : "",
      cols: modalData.cols || 1,
      heightClass: modalData.cols === 2 ? "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]" : "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
    };

    if (showcaseModalMode === "add") {
      setShowcaseItems((prev) => [newItem, ...prev]);
    } else {
      setShowcaseItems((prev) =>
        prev.map((item, idx) => (idx === editingIndex ? newItem : item))
      );
    }

    setIsShowcaseModalOpen(false);
  };

  // Move Showcase Item Up / Down
  const { getRowProps, getFlipZoneProps, getFlipButtonClass, isDragging, flipHover } = useDragReorder(
    (from, to) => {
      if (from === to) return;
      setHasUnsavedChanges(true);
      setShowcaseItems((prev) => arrayMove(prev, from, to));
    },
    (dir) => setCurrentPage((p) => (dir === "prev" ? Math.max(1, p - 1) : Math.min(totalShowcasePages, p + 1)))
  );

  // Drag-and-drop for the sub-category list in "Manage sub-categories"
  const { getRowProps: getSubcatRowProps } = useDragReorder((from, to) => {
    if (from === to) return;
    setHasUnsavedChanges(true);
    setSubcategoriesByType((prev) => {
      const currentList = prev[manageSubcatType] || (manageSubcatType === "Productions" ? prev["High-end productions"] : undefined) || [];
      const list = arrayMove(currentList, from, to);
      const updated = { ...prev, [manageSubcatType]: list };
      if (manageSubcatType === "Productions") {
        updated["High-end productions"] = list;
      }
      return updated;
    });
    setEditSubcatIndex(null);
  });

  // Delete Showcase Item
  const handleDeleteShowcaseItem = (targetItem: PortfolioShowcaseItem) => {
    if (confirm(`Are you sure you want to delete "${stripHtmlAndEntities(targetItem.title || "Untitled")}"?`)) {
      setHasUnsavedChanges(true);
      setShowcaseItems((prev) => prev.filter((item) => item.id !== targetItem.id));
    }
  };

  // Clean Rich HTML for persistence
  const cleanRichHtml = (str: string) => {
    if (!str || typeof str !== "string") return str;
    return str
      .replace(/\s+data-pm-slice=(?:"[^"]*"|'[^']*')/gi, "")
      .replace(/<a\b[^>]*>\s*<\/a>/gi, " ")
      .replace(/<a(\s+[^>]*)>([\s\S]*?)(\s+)<\/a>/gi, "<a$1>$2</a>$3")
      .replace(/<a(\s+[^>]*)>(\s+)([\s\S]*?)<\/a>/gi, "$2<a$1>$3</a>");
  };

  // Save All Changes to Supabase
  useUnsavedGuard({ dirty: hasUnsavedChanges, isPending, onSave: () => handleSaveAll() });

  const handleSaveAll = () => {
    startTransition(async () => {
      const cleanedItems = showcaseItems.map((item) => ({
        ...item,
        title: cleanRichHtml(item.title || ""),
        client: cleanRichHtml(item.client || ""),
      }));

      const result = await saveShowcaseContent(cleanedItems, subcategoriesByType);
      if (result && !result.success) {
        alert("Failed to save showcase content: " + (result.error || "Unknown error"));
        return;
      }

      setHasUnsavedChanges(false);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3500);
    });
  };

  return (
    <div className="space-y-8 pb-16 animate-in fade-in duration-300">
      {/* ── PAGE HEADER ─────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 mb-1">Content Management</p>
          <h1 className="text-[20px] sm:text-2xl font-semibold text-zinc-900 tracking-tight">Portfolio Showcase CMS</h1>
          <p className="text-[15px] sm:text-sm text-zinc-500 mt-1">
            Manage all creative showcase items, media streams, column spans, and sub-category taxonomy across Photography, Videos, AI Creatives, and Productions.
          </p>
        </div>
      </div>

      {/* ── STICKY DUAL-ROW TOOLBAR ──────────────────────────── */}
      <div className="sticky top-3 z-40 bg-white border border-zinc-200 shadow-sm rounded-2xl">
        {/* Row 1: Status & Unsaved changes */}
        <div className="flex items-center justify-between gap-4 px-4 py-2.5 border-b border-zinc-100 bg-white rounded-t-2xl">
          <div className="flex items-center gap-2 text-[13px] sm:text-xs min-w-0">
            <span className="w-2 h-2 rounded-full shrink-0 bg-[#267298] animate-pulse" />
            <span className="text-zinc-400 shrink-0">Showcase Overview:</span>
            <span className="font-semibold text-zinc-700 shrink-0">
              {showcaseItems.length} Total Projects
            </span>
            <span className="text-zinc-300">›</span>
            <span className="font-semibold text-[#267298] truncate">
              {activeCategoryFilter === "All" ? "All Categories" : activeCategoryFilter} ({filteredShowcaseItems.length})
            </span>
          </div>
          {hasUnsavedChanges && (
            <div className="flex items-center gap-1.5 text-[12px] sm:text-[11px] font-medium text-amber-600 bg-amber-50 px-2.5 py-0.5 rounded-md border border-amber-200 shrink-0 animate-in fade-in zoom-in-95 duration-200">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
              Unsaved Changes
            </div>
          )}
        </div>

        {/* Row 2: Category Quick Switcher & Save All Changes */}
        <div className="flex items-center justify-between gap-3 px-4 py-2 bg-white rounded-b-2xl">
          <div className="flex flex-wrap items-center gap-1.5">
            {SHOWCASE_FILTER_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-xl text-[13px] sm:text-xs font-medium transition-all cursor-pointer ${
                  activeCategoryFilter === cat
                    ? "bg-[#267298] text-white shadow-xs"
                    : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="shrink-0 pl-2">
            <button
              type="button"
              onClick={handleSaveAll}
              disabled={isPending}
              className={savedSuccess ? BTN_PRIMARY_SUCCESS : BTN_PRIMARY}
            >
              {isPending ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Saving…</span>
                </>
              ) : savedSuccess ? (
                <>
                  <Check size={15} />
                  <span>Saved!</span>
                </>
              ) : (
                <>
                  <Save size={15} />
                  <span>Save All Changes</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* ── SECTION 1: SHOWCASE ITEMS & CATEGORIES ───────────── */}
      <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-6">
        <SectionHeader
          eyebrow="Section 1 • Portfolio Showcase"
          title="Showcase Items & Categories"
          description="Manage all creative media projects organized across Photography, Videos, AI Creatives, and Productions."
          action={
            <button
              type="button"
              onClick={handleOpenAddShowcaseModal}
              className={BTN_PRIMARY}
            >
              <Plus size={15} />
              <span>Add Showcase Item</span>
            </button>
          }
        />

        {/* Search & Filter Controls */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
          <div className="relative flex-1 max-w-md">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search showcase by title, client, or topic…"
              className="w-full pl-9 pr-4 py-2 bg-zinc-50 hover:bg-white focus:bg-white border border-zinc-200 focus:border-[#267298] rounded-xl text-[13px] sm:text-xs text-zinc-800 focus:outline-none focus:ring-2 focus:ring-[#267298]/15 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setCurrentPage(1);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 cursor-pointer"
              >
                <X size={13} />
              </button>
            )}
          </div>
          <div className="text-[12px] sm:text-[11px] text-zinc-400 font-medium">
            Showing {filteredShowcaseItems.length} {filteredShowcaseItems.length === 1 ? "item" : "items"}
          </div>
        </div>

        <PageFlipZones
          isDragging={isDragging}
          flipHover={flipHover}
          getFlipZoneProps={getFlipZoneProps}
          page={safeShowcasePage}
          totalPages={totalShowcasePages}
        />

        {/* Showcase Table */}
        <div className="border border-zinc-100 rounded-xl overflow-x-auto shadow-xs">
          <table className="w-full min-w-[720px] text-left border-collapse">
            <thead>
              <tr className="bg-zinc-50/70 border-b border-zinc-100">
                <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 w-12 text-center">#</th>
                <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 w-24">Preview</th>
                <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400">Title &amp; Client</th>
                <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400">Category &amp; Topic</th>
                <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-50 text-[15px] sm:text-sm">
              {filteredShowcaseItems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-[15px] sm:text-sm text-zinc-400">
                    {searchQuery
                      ? "No items match your search."
                      : `No items found in category "${activeCategoryFilter}". Click "Add Showcase Item" to create one.`}
                  </td>
                </tr>
              ) : (
                paginatedShowcaseItems.map((item, pageIdx) => {
                const actualIndex = showcaseItems.findIndex((s) => s.id === item.id);
                const itemNumber = showcaseStartIndex + pageIdx + 1;
                return (
                  <tr
                    key={item.id || pageIdx}
                    {...getRowProps(actualIndex)}
                    className={`hover:bg-zinc-50/60 transition-colors group ${getRowProps(actualIndex).className}`}
                  >
                    <td className="py-4 px-4 font-mono text-[13px] sm:text-xs text-zinc-400 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <GripVertical size={14} className="text-zinc-300 group-hover:text-zinc-500 shrink-0" aria-label="Drag to reorder" />
                        {String(itemNumber).padStart(2, "0")}
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <ShowcaseTableThumbnail item={item} />
                    </td>
                    <td className="py-4 px-4">
                        <div
                          className="font-semibold text-zinc-900 text-[15px] sm:text-sm line-clamp-1"
                          dangerouslySetInnerHTML={{ __html: item.title || "Untitled Project" }}
                        />
                        <div
                          className="text-[13px] sm:text-xs text-zinc-500 mt-0.5 line-clamp-1"
                          dangerouslySetInnerHTML={{ __html: item.client || "No Client Specified" }}
                        />
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex flex-col gap-1 items-start">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-100 text-zinc-700 text-[13px] sm:text-xs font-medium">
                            {item.category === "Photography" && <Camera size={12} className="text-[#267298]" />}
                            {item.category === "Videos" && <Video size={12} className="text-[#267298]" />}
                            {item.category === "Ai Creatives" && <Sparkles size={12} className="text-[#267298]" />}
                            {(item.category === "Productions" || item.category === "High-end productions") && <Film size={12} className="text-[#267298]" />}
                            {item.category === "High-end productions" ? "Productions" : (item.category || "General")}
                          </span>
                          {itemSubcategories(item).map((sc) => (
                            <span key={sc} className="px-2 py-0.5 rounded-md bg-[#267298]/10 text-[#267298] text-[12px] sm:text-[11px] font-medium">
                              {sc}
                            </span>
                          ))}
                          {item.addToHome && (
                            <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-700 text-[11px] sm:text-[10px] font-semibold mt-0.5">
                              Added to Homepage
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEditShowcaseModal(actualIndex)}
                            className={BTN_GHOST_EDIT}
                            title="Edit Item"
                          >
                            <Pencil size={12} />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteShowcaseItem(item)}
                            className={BTN_GHOST_DELETE}
                            title="Delete Item"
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

          {/* Pagination Controls */}
          <AdminPagination
            currentPage={safeShowcasePage}
            totalPages={totalShowcasePages}
            onPageChange={setCurrentPage}
            prevProps={getFlipZoneProps("prev")}
            nextProps={getFlipZoneProps("next")}
            prevClassName={getFlipButtonClass("prev")}
            nextClassName={getFlipButtonClass("next")}
          />
        </div>

        {/* ── SECTION 2: MANAGE SUB-CATEGORIES PANEL ─────────── */}
        <div className="border border-zinc-200 rounded-2xl overflow-hidden mt-6">
          <button
            type="button"
            onClick={() => setIsManageSubcatOpen((v) => !v)}
            className="w-full flex items-center justify-between px-6 py-4 bg-zinc-50/80 hover:bg-zinc-100/80 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <Settings2 size={16} className="text-[#267298]" />
              <span className="text-[15px] sm:text-sm font-semibold text-zinc-900">Manage Sub-Category Taxonomy</span>
              <span className="text-[13px] sm:text-xs text-zinc-500 font-normal">— add, rename or delete topics per main category</span>
            </div>
            <ChevronDown size={16} className={`text-zinc-400 transition-transform ${isManageSubcatOpen ? "rotate-180" : ""}`} />
          </button>

          {isManageSubcatOpen && (
            <div className="p-6 space-y-5 bg-white border-t border-zinc-100">
              {/* Category Tab Selector */}
              <div className="flex flex-wrap gap-2">
                {SHOWCASE_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setManageSubcatType(cat);
                      setNewSubcatInput("");
                      setEditSubcatIndex(null);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-[13px] sm:text-xs font-medium transition-all cursor-pointer ${
                      manageSubcatType === cat
                        ? "bg-[#267298] text-white shadow-xs"
                        : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Sub-category list for selected type */}
              <div className="space-y-2">
                {((subcategoriesByType[manageSubcatType] || (manageSubcatType === "Productions" ? subcategoriesByType["High-end productions"] : undefined)) || []).map((sub, idx) => (
                  <div key={idx} className="flex items-center gap-2 group">
                    {editSubcatIndex === idx ? (
                      <>
                        <input
                          type="text"
                          value={editSubcatValue}
                          onChange={(e) => setEditSubcatValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              const trimmed = editSubcatValue.trim();
                              if (!trimmed) return;
                              setHasUnsavedChanges(true);
                              setSubcategoriesByType((prev) => {
                                const currentList = prev[manageSubcatType] || (manageSubcatType === "Productions" ? prev["High-end productions"] : undefined) || [];
                                const list = [...currentList];
                                list[idx] = trimmed;
                                const updated = { ...prev, [manageSubcatType]: list };
                                if (manageSubcatType === "Productions") {
                                  updated["High-end productions"] = list;
                                }
                                return updated;
                              });
                              // Also update any showcase items that had the old name
                              setShowcaseItems((prev) =>
                                prev.map((item) =>
                                  (item.category === manageSubcatType || (manageSubcatType === "Productions" && item.category === "High-end productions")) && itemSubcategories(item).includes(sub)
                                    ? (() => {
                                        const subs = itemSubcategories(item).map((x) => (x === sub ? trimmed : x));
                                        return { ...item, subcategory: subs[0], subcategories: subs };
                                      })()
                                    : item
                                )
                              );
                              setEditSubcatIndex(null);
                            }
                            if (e.key === "Escape") setEditSubcatIndex(null);
                          }}
                          autoFocus
                          className="flex-1 bg-zinc-50 border border-[#267298] rounded-lg px-3 py-1.5 text-[15px] sm:text-sm focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const trimmed = editSubcatValue.trim();
                            if (!trimmed) return;
                            setHasUnsavedChanges(true);
                            setSubcategoriesByType((prev) => {
                              const currentList = prev[manageSubcatType] || (manageSubcatType === "Productions" ? prev["High-end productions"] : undefined) || [];
                              const list = [...currentList];
                              list[idx] = trimmed;
                              const updated = { ...prev, [manageSubcatType]: list };
                              if (manageSubcatType === "Productions") {
                                updated["High-end productions"] = list;
                              }
                              return updated;
                            });
                            setShowcaseItems((prev) =>
                              prev.map((item) =>
                                (item.category === manageSubcatType || (manageSubcatType === "Productions" && item.category === "High-end productions")) && itemSubcategories(item).includes(sub)
                                  ? (() => {
                                      const subs = itemSubcategories(item).map((x) => (x === sub ? trimmed : x));
                                      return { ...item, subcategory: subs[0], subcategories: subs };
                                    })()
                                  : item
                              )
                            );
                            setEditSubcatIndex(null);
                          }}
                          className="px-3 py-1.5 text-[13px] sm:text-xs font-medium bg-[#267298] text-white rounded-lg hover:bg-[#1a4f6a] transition-all cursor-pointer"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditSubcatIndex(null)}
                          className="p-1.5 text-zinc-400 hover:text-zinc-600 rounded-lg hover:bg-zinc-100 cursor-pointer"
                        >
                          <X size={14} />
                        </button>
                      </>
                    ) : (
                      <div
                        {...getSubcatRowProps(idx)}
                        className={`flex-1 flex items-center gap-1 pl-2 pr-2 py-1.5 rounded-xl bg-zinc-50 border border-zinc-100 min-w-0 ${getSubcatRowProps(idx).className}`}
                      >
                        <div className="flex-1 flex items-center gap-2 min-w-0">
                          <GripVertical size={14} className="text-zinc-300 group-hover:text-zinc-500 shrink-0" aria-label="Drag to reorder" />
                          <Tag size={12} className="text-[#267298] shrink-0" />
                          <span className="text-[15px] sm:text-sm font-medium text-zinc-800 truncate">{sub}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setEditSubcatIndex(idx);
                            setEditSubcatValue(sub);
                          }}
                          className="p-1.5 text-zinc-400 hover:text-[#267298] rounded-lg hover:bg-zinc-100 transition-all cursor-pointer"
                          title="Rename"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              !confirm(
                                `Remove "${sub}" from ${manageSubcatType}? Items assigned this sub-category will keep their current value.`
                              )
                            )
                              return;
                            setHasUnsavedChanges(true);
                            setSubcategoriesByType((prev) => {
                              const currentList = prev[manageSubcatType] || (manageSubcatType === "Productions" ? prev["High-end productions"] : undefined) || [];
                              const list = currentList.filter((_, i) => i !== idx);
                              const updated = { ...prev, [manageSubcatType]: list };
                              if (manageSubcatType === "Productions") {
                                updated["High-end productions"] = list;
                              }
                              return updated;
                            });
                          }}
                          className="p-1.5 text-zinc-400 hover:text-red-500 rounded-lg hover:bg-red-50 transition-all cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    )}
                  </div>
                ))}

                {/* Add new sub-category */}
                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="text"
                    value={newSubcatInput}
                    onChange={(e) => setNewSubcatInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        const trimmed = newSubcatInput.trim();
                        if (!trimmed) return;
                        setHasUnsavedChanges(true);
                        setSubcategoriesByType((prev) => {
                          const currentList = prev[manageSubcatType] || (manageSubcatType === "Productions" ? prev["High-end productions"] : undefined) || [];
                          const list = [...currentList, trimmed];
                          const updated = { ...prev, [manageSubcatType]: list };
                          if (manageSubcatType === "Productions") {
                            updated["High-end productions"] = list;
                          }
                          return updated;
                        });
                        setNewSubcatInput("");
                      }
                    }}
                    placeholder={`Add new sub-category to ${manageSubcatType}…`}
                    className="flex-1 bg-zinc-50 border border-zinc-200 rounded-xl px-3.5 py-2 text-[15px] sm:text-sm focus:bg-white focus:outline-none focus:border-[#267298] placeholder:text-zinc-400"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = newSubcatInput.trim();
                      if (!trimmed) return;
                      setHasUnsavedChanges(true);
                      setSubcategoriesByType((prev) => {
                        const currentList = prev[manageSubcatType] || (manageSubcatType === "Productions" ? prev["High-end productions"] : undefined) || [];
                        const list = [...currentList, trimmed];
                        const updated = { ...prev, [manageSubcatType]: list };
                        if (manageSubcatType === "Productions") {
                          updated["High-end productions"] = list;
                        }
                        return updated;
                      });
                      setNewSubcatInput("");
                    }}
                    className={BTN_PRIMARY}
                  >
                    <Plus size={14} />
                    <span>Add</span>
                  </button>
                </div>
                <p className="text-[12px] sm:text-[11px] text-zinc-400 mt-2">
                  Changes are saved to the database when you click <strong>Save All Changes</strong>. Renaming a topic automatically updates all showcase items using it.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── SHOWCASE ITEM MODAL (ADD / EDIT) ────────────────── */}
      {isShowcaseModalOpen && (
        <div className="fixed inset-0 z-[999999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl border border-zinc-100 max-w-2xl w-full overflow-hidden flex flex-col my-6 max-h-[90vh] animate-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100 bg-zinc-50/50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#267298]/10 text-[#267298] flex items-center justify-center font-bold text-[13px] sm:text-xs">
                  <Layers size={16} />
                </div>
                <div>
                  <h3 className="font-semibold text-zinc-900 text-[18px] sm:text-base">
                    {showcaseModalMode === "add"
                      ? "Add Showcase Item"
                      : `Edit Showcase Item (${stripHtmlAndEntities(modalData.title || "Untitled")})`}
                  </h3>
                  <p className="text-[13px] sm:text-xs text-zinc-500">Configure project headline, client, category taxonomy, and media stream.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsShowcaseModalOpen(false)}
                className="w-8 h-8 rounded-lg text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Rich Toolbar */}
            <ModalToolbar />

            {/* Modal Form */}
            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <ModalRichInputField
                  label="Project Title"
                  required
                  error={modalErrors.title}
                  helperText="Supports rich styling, color, and accents"
                  value={modalData.title || ""}
                  isActive={modalActiveField === "title"}
                  onFocus={() => {
                    setModalActiveField("title");
                    saveModalSelection();
                  }}
                  onChange={(val) => {
                    setModalData({ ...modalData, title: val });
                    if (modalErrors.title) {
                      setModalErrors((prev) => ({ ...prev, title: undefined }));
                    }
                  }}
                  placeholder="e.g. Zenith GT3 – Spirit of the Blade"
                />
                <ModalRichInputField
                  label="Client Name"
                  helperText="Brand or client name"
                  value={modalData.client || ""}
                  isActive={modalActiveField === "client"}
                  onFocus={() => {
                    setModalActiveField("client");
                    saveModalSelection();
                  }}
                  onChange={(val) => setModalData({ ...modalData, client: val })}
                  placeholder="e.g. Porsche Middle East"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <CustomSelect
                    label="Showcase Category"
                    value={modalData.category === "High-end productions" ? "Productions" : (modalData.category || "")}
                    placeholder="Select a category"
                    error={modalErrors.category}
                    onFocus={() => setModalActiveField("category")}
                    onChange={(val) => {
                      setModalErrors((prev) => ({ ...prev, category: undefined }));
                      setModalData({
                        ...modalData,
                        category: val,
                        subcategory: "",
                        subcategories: [],
                      });
                    }}
                    options={[...SHOWCASE_CATEGORIES]}
                    variant="modal"
                    size="md"
                  />
                </div>
                <div>
                  <CustomSelect
                    label="Sub-Category Topic"
                    multiple
                    helperText="Select one or more topics"
                    placeholder={modalData.category ? "Select topics" : "Select a category first"}
                    disabled={!modalData.category}
                    value={modalData.subcategory || ""}
                    values={itemSubcategories(modalData)}
                    onFocus={() => setModalActiveField("subcategory")}
                    onChange={() => {}}
                    onChangeMultiple={(vals) =>
                      setModalData({ ...modalData, subcategory: vals[0] || "", subcategories: vals })
                    }
                    options={
                      modalData.category
                        ? subcategoriesByType[modalData.category] ||
                          (modalData.category === "Productions" ? subcategoriesByType["High-end productions"] : undefined) ||
                          []
                        : []
                    }
                    variant="modal"
                    size="md"
                  />
                </div>
              </div>

              {/* ── MEDIA TYPE SELECTOR & CONFIGURATION ── */}
              <div className="space-y-3 pt-1">
                <div>
                  <label className="block text-[13px] sm:text-xs font-semibold uppercase tracking-wider text-zinc-700 mb-1.5">
                    Media Format
                  </label>
                  <div className="grid grid-cols-2 p-1 bg-zinc-100/90 rounded-xl max-w-xs border border-zinc-200/60">
                    <button
                      type="button"
                      onClick={() => {
                        setModalMediaType("image");
                        setModalData((prev) => ({ ...prev, videoUrl: "" }));
                        setCapturedTimestamp(null);
                      }}
                      className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-[13px] sm:text-xs font-medium transition-all cursor-pointer ${
                        modalMediaType === "image"
                          ? "bg-white text-[#267298] shadow-xs font-semibold"
                          : "text-zinc-600 hover:text-zinc-900"
                      }`}
                    >
                      <ImageIcon size={15} />
                      <span>Photo / Image</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setModalMediaType("video");
                      }}
                      className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-[13px] sm:text-xs font-medium transition-all cursor-pointer ${
                        modalMediaType === "video"
                          ? "bg-white text-[#267298] shadow-xs font-semibold"
                          : "text-zinc-600 hover:text-zinc-900"
                      }`}
                    >
                      <Video size={15} />
                      <span>Vimeo / Video</span>
                    </button>
                  </div>
                </div>

                {/* ── PHOTO / IMAGE MODE ── */}
                {modalMediaType === "image" && (
                  <div className="space-y-3">
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="block text-[13px] sm:text-xs font-semibold uppercase tracking-wider text-zinc-700">
                          Showcase Photo
                        </label>
                        <button
                          type="button"
                          onClick={() => modalImageFileInputRef.current?.click()}
                          disabled={isUploadingImage}
                          className="inline-flex items-center gap-1.5 h-7 px-2.5 bg-white hover:bg-zinc-100 text-zinc-700 text-xs font-semibold rounded-lg border border-zinc-200 shadow-2xs transition-all active:scale-95 disabled:opacity-40 cursor-pointer"
                        >
                          {modalUploadStatus === "compressing" ? (
                            <>
                              <Sparkles size={12} className="text-amber-500 animate-spin" />
                              <span className="text-amber-600">Compressing...</span>
                            </>
                          ) : isUploadingImage ? (
                            <>
                              <Loader2 size={12} className="text-[#267298] animate-spin" />
                              <span className="text-[#267298]">{modalUploadProgress}%</span>
                            </>
                          ) : (
                            <>
                              <Upload size={12} className="text-[#267298]" />
                              <span>{modalData.image ? "Change Photo" : "Upload Photo"}</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Error Banner */}
                      {modalUploadError && (
                        <div className="flex items-center gap-2 p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs mb-2">
                          <AlertCircle size={13} className="shrink-0 text-amber-600" />
                          <span className="flex-1">{modalUploadError}</span>
                        </div>
                      )}

                      {/* Compression Feedback */}
                      {modalUploadStatus === "compressing" && (
                        <div className="flex items-center gap-2 p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-700 text-xs font-medium animate-pulse mb-2">
                          <Sparkles size={13} className="animate-spin text-amber-500" />
                          <span>Optimizing & compressing photo to WebP...</span>
                        </div>
                      )}

                      {/* Upload Progress */}
                      {modalUploadStatus === "uploading" && (
                        <div className="space-y-1.5 p-2 rounded-lg bg-[#267298]/10 border border-[#267298]/20 mb-2">
                          <div className="flex items-center justify-between text-xs text-[#267298] font-medium">
                            <span className="flex items-center gap-1.5">
                              <Loader2 size={12} className="animate-spin" /> Uploading to Firebase Storage...
                            </span>
                            <span>{modalUploadProgress}%</span>
                          </div>
                          <div className="w-full bg-zinc-200 rounded-full h-1.5 overflow-hidden">
                            <div
                              className="bg-[#267298] h-full transition-all duration-200"
                              style={{ width: `${modalUploadProgress}%` }}
                            />
                          </div>
                        </div>
                      )}

                      {/* Success Feedback with Final Size */}
                      {modalUploadStatus === "completed" && (
                        <div className="flex items-center gap-1.5 p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium mb-2">
                          <CheckCircle2 size={13} className="text-emerald-600 shrink-0" />
                          <span>
                            Photo compressed & uploaded successfully
                            {modalUploadStats && modalUploadStats.compressedSize > 0 && (
                              <span className="ml-1 text-emerald-700 font-semibold">
                                (Final size: {modalUploadStats.compressedSize >= 1024 * 1024
                                  ? `${(modalUploadStats.compressedSize / (1024 * 1024)).toFixed(1)} MB`
                                  : `${Math.round(modalUploadStats.compressedSize / 1024)} KB`})
                              </span>
                            )}
                          </span>
                        </div>
                      )}

                      {modalData.image ? (
                        <div className="space-y-2">
                          <div className="relative aspect-video w-full max-h-52 rounded-xl overflow-hidden border border-zinc-200 bg-zinc-900 group shadow-sm flex items-center justify-center">
                            <img
                              src={modalData.image}
                              alt="Showcase Preview"
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute top-2 left-2 px-2.5 py-1 rounded-md bg-black/75 backdrop-blur-xs text-[11px] font-semibold text-white tracking-wider uppercase border border-white/10 flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                              <span>Photo Preview</span>
                            </div>
                            <div className="absolute bottom-2 right-2 flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => modalImageFileInputRef.current?.click()}
                                disabled={isUploadingImage}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/95 hover:bg-white text-zinc-900 text-xs font-medium rounded-lg shadow-md transition-all cursor-pointer backdrop-blur-xs"
                              >
                                {isUploadingImage ? (
                                  <Loader2 size={13} className="animate-spin text-[#267298]" />
                                ) : (
                                  <UploadCloud size={13} className="text-[#267298]" />
                                )}
                                <span>Change Photo</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setModalData((prev) => ({ ...prev, image: "" }));
                                  setModalUploadStats(null);
                                }}
                                className="w-8 h-8 rounded-lg bg-black/70 hover:bg-red-600 text-white flex items-center justify-center transition-colors shadow-md cursor-pointer"
                                title="Remove image"
                              >
                                <X size={14} />
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={(e) => {
                            e.preventDefault();
                            const file = e.dataTransfer.files?.[0];
                            if (file) handleModalImageUpload(file);
                          }}
                          onClick={() => modalImageFileInputRef.current?.click()}
                          className="border-2 border-dashed border-zinc-300 hover:border-[#267298] rounded-xl p-6 text-center bg-zinc-50/80 hover:bg-zinc-100/80 cursor-pointer transition-all duration-200 group flex flex-col items-center justify-center gap-2"
                        >
                          <div className="w-12 h-12 rounded-full bg-[#267298]/10 text-[#267298] flex items-center justify-center group-hover:scale-110 transition-transform">
                            {isUploadingImage ? (
                              <Loader2 size={24} className="animate-spin text-[#267298]" />
                            ) : (
                              <UploadCloud size={24} />
                            )}
                          </div>
                          <div>
                            <p className="font-semibold text-zinc-800 text-sm">
                              {isUploadingImage ? (
                                "Uploading photo..."
                              ) : (
                                <>
                                  <span className="text-[#267298] underline">Click to upload photo</span> or drag and drop
                                </>
                              )}
                            </p>
                            <p className="text-xs text-zinc-400 mt-0.5">
                              Supports High-res JPG, PNG, WebP (Auto-compressed to WebP)
                            </p>
                          </div>
                        </div>
                      )}

                      <input
                        type="file"
                        ref={modalImageFileInputRef}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleModalImageUpload(file);
                        }}
                        accept="image/jpeg,image/png,image/webp,image/jpg"
                        className="hidden"
                      />
                    </div>
                  </div>
                )}

                {/* ── VIMEO / VIDEO MODE ── */}
                {modalMediaType === "video" && (
                  <div className="space-y-3">
                    <VideoUrlInput
                      label="Vimeo / Video Stream URL"
                      helperText="Supports Vimeo, YouTube, or video streams & files. Automatically extracts the first frame."
                      value={modalData.videoUrl || ""}
                      isActive={modalActiveField === "videoUrl"}
                      required
                      error={modalErrors.videoUrl}
                      onFocus={() => setModalActiveField("videoUrl")}
                      onChange={(val) => {
                        setModalData((prev) => ({ ...prev, videoUrl: val }));
                        if (modalErrors.videoUrl) {
                          setModalErrors((prev) => ({ ...prev, videoUrl: undefined }));
                        }
                      }}
                      onCaptureFrame={(dataUrl, timestamp) => {
                        setModalData((prev) => ({ ...prev, image: dataUrl }));
                        setCapturedTimestamp(timestamp);
                      }}
                      placeholder="Paste Vimeo link (e.g. https://vimeo.com/...) or video stream URL"
                    />

                    <VideoPosterField
                      value={modalData.image || ""}
                      videoUrl={modalData.videoUrl || ""}
                      uploadFolder="portfolio/showcase"
                      capturedTimestamp={capturedTimestamp}
                      autoExtract
                      onChange={(val, timestamp) => {
                        setModalData((prev) => ({ ...prev, image: val }));
                        setCapturedTimestamp(timestamp);
                      }}
                    />
                  </div>
                )}

                {/* ── ALT TEXT (SEO) ── */}
                <AltTextField
                  mediaType={modalMediaType}
                  value={modalData.alt || ""}
                  onChange={(val) => setModalData((prev) => ({ ...prev, alt: val }))}
                />
              </div>

            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between gap-3 border-t border-zinc-100 px-6 py-4 bg-zinc-50/50">
              {/* Homepage Toggle – switch + label */}
              <button
                type="button"
                onClick={() => setModalData({ ...modalData, addToHome: !modalData.addToHome })}
                className="inline-flex items-center gap-3 cursor-pointer select-none group"
              >
                {/* Switch track */}
                <span
                  className={`relative inline-flex shrink-0 items-center rounded-full transition-colors duration-200 ${
                    modalData.addToHome ? "bg-[#267298]" : "bg-zinc-200 group-hover:bg-zinc-300"
                  }`}
                  style={{ width: 36, height: 20 }}
                >
                  <span
                    className={`absolute w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${
                      modalData.addToHome ? "translate-x-[18px]" : "translate-x-[2px]"
                    }`}
                  />
                </span>
                {/* Label */}
                <span className={`text-[15px] sm:text-sm font-medium transition-colors ${
                  modalData.addToHome ? "text-[#267298]" : "text-zinc-500 group-hover:text-zinc-700"
                }`}>
                  {modalData.addToHome ? "On Homepage" : "Add to Homepage"}
                </span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsShowcaseModalOpen(false)}
                  className={BTN_SECONDARY}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveShowcaseModal}
                  className={BTN_PRIMARY}
                >
                  {showcaseModalMode === "add" ? "Add Showcase Item" : "Save Changes"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
    MODAL RICH INPUT FIELD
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
  error = "",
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
    if (contentRef.current) {
      onChange(contentRef.current.innerHTML);
    }
  };

  return (
    <div className="space-y-1.5">
      <label
        className={`block text-[13px] sm:text-xs font-semibold uppercase tracking-wider transition-colors ${
          error ? "text-red-600" : isActive ? "text-[#267298]" : "text-zinc-700"
        }`}
      >
        {label}
        {required && <span className="text-red-500 ml-1 font-bold">*</span>}
      </label>
      <div
        ref={contentRef}
        contentEditable
        onPaste={handlePlainTextPaste}
        onFocus={onFocus}
        onInput={handleInput}
        onBlur={handleInput}
        onKeyUp={() => {
          if (onFocus) onFocus();
        }}
        onMouseUp={() => {
          if (onFocus) onFocus();
        }}
        className={`w-full bg-zinc-50 hover:bg-white focus:bg-white border rounded-xl px-3.5 py-2.5 text-[15px] sm:text-sm text-zinc-900 leading-relaxed focus:outline-none transition-all prose prose-sm max-w-none empty:before:content-[attr(data-placeholder)] empty:before:text-zinc-400 ${
          error
            ? "border-red-400 ring-2 ring-red-400/20 bg-white"
            : isActive
            ? "border-[#267298] ring-2 ring-[#267298]/15 bg-white"
            : "border-zinc-200 hover:border-zinc-300"
        } ${rows > 1 ? "min-h-[88px]" : "min-h-[42px]"}`}
        data-placeholder={placeholder || `Enter ${label.toLowerCase()}…`}
      />
      {error ? (
        <p className="text-[12px] sm:text-[11px] text-red-500 font-medium leading-normal">{error}</p>
      ) : (
        helperText && <p className="text-[12px] sm:text-[11px] text-zinc-400 leading-normal">{helperText}</p>
      )}
    </div>
  );
}
