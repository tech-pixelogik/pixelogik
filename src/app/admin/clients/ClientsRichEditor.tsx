"use client";

import AdminPagination from "@/components/admin/AdminPagination";
import { DraftPublishButtons, DraftBadge } from "@/components/admin/DraftPublishButtons";
import { useUnsavedGuard } from "@/components/admin/UnsavedChangesGuard";
import AltTextField from "@/components/admin/AltTextField";
import React, { useState, useRef, useTransition, useEffect } from "react";
import { 
  Bold, Italic, Underline, Strikethrough, 
  AlignLeft, AlignCenter, AlignRight, AlignJustify,
  List, ListOrdered, Link as LinkIcon, Unlink,
  Code, Quote, Pilcrow,
  Undo, Redo, Eraser, Palette, Highlighter, 
  ChevronDown, Save, Check,
  Plus, Pencil, Trash2, Image as ImageIcon, X,
  UploadCloud, Upload, CheckCircle2, Loader2, GripVertical
} from "lucide-react";
import { useDragReorder, arrayMove } from "@/hooks/useDragReorder";
import PageFlipZones from "@/components/admin/PageFlipZones";
import Link from "next/link";
import { saveClientsContent } from "./actions";
import { CLIENT_TYPES, type ClientLogoItem, type ClientType } from "@/components/home/TrustedClients";
import { uploadFileToFirebase } from "@/lib/upload/lazyUpload";
import { CustomSelect } from "@/components/ui/CustomSelect";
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

const CLIENTS_PER_PAGE = 20;

const BTN_PRIMARY ="inline-flex items-center gap-2 h-9 px-4 bg-[#267298] text-white text-[15px] sm:text-sm font-medium rounded-xl hover:bg-[#1a4f6a] transition-all active:scale-95 shrink-0 cursor-pointer";
const BTN_PRIMARY_SUCCESS = "inline-flex items-center gap-2 h-9 px-4 bg-emerald-600 text-white text-[15px] sm:text-sm font-medium rounded-xl hover:bg-emerald-700 transition-all active:scale-95 shrink-0";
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
      className={`h-7 px-1.5 rounded-md transition-all active:scale-95 flex items-center justify-center cursor-pointer font-medium ${
        isActive
          ? "bg-[#267298] text-white shadow-sm ring-1 ring-white font-semibold"
          : "text-zinc-600 hover:bg-white hover:text-zinc-900 hover:shadow-sm"
      } ${className}`}
    >
      {children}
    </button>
  );
}

export function ImageUploadButton({
  onUpload,
  className = "px-3 h-10",
  title = "Upload Logo",
  children,
}: {
  onUpload: (url: string) => void;
  className?: string;
  title?: string;
  children?: React.ReactNode;
}) {
  const [status, setStatus] = useState<"idle" | "compressing" | "uploading" | "completed">("idle");
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const result = await uploadFileToFirebase(file, {
        folder: "clients/logos",
        autoCompress: true,
        compressionOptions: {
          maxSizeMB: 1.0,
          maxWidthOrHeight: 1200,
          fileType: "image/webp",
          initialQuality: 0.9,
        },
        onStatusChange: (s) => setStatus(s === "error" ? "idle" : s),
        onProgress: (p) => setProgress(p),
      });

      if (result.url) {
        onUpload(result.url);
        setStatus("completed");
        setTimeout(() => setStatus("idle"), 2500);
      }
    } catch (err) {
      console.error("Firebase upload error:", err);
      alert("Error uploading client logo to Firebase Storage.");
      setStatus("idle");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const isBusy = status === "compressing" || status === "uploading";

  return (
    <>
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="image/*"
        className="hidden"
      />
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        disabled={isBusy}
        className={`shrink-0 flex items-center justify-center transition-all cursor-pointer ${className}`}
        title={title}
      >
        {isBusy ? (
          <>
            <Loader2 size={13} className="animate-spin text-[#267298]" />
            <span className="text-[12px] text-zinc-600 font-medium">{status === "compressing" ? "Optimizing..." : `${progress}%`}</span>
          </>
        ) : status === "completed" ? (
          <>
            <CheckCircle2 size={13} className="text-emerald-600" />
            <span className="text-[12px] text-emerald-600 font-medium">Uploaded</span>
          </>
        ) : (
          children || <ImageIcon size={14} />
        )}
      </button>
    </>
  );
}

function SectionHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-zinc-100">
      <div>
        {eyebrow && <p className="text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 mb-1">{eyebrow}</p>}
        <h2 className="text-[15px] sm:text-lg font-semibold text-zinc-900">{title}</h2>
        {description && <p className="text-[15px] sm:text-sm text-zinc-500 mt-1 max-w-2xl">{description}</p>}
      </div>
      {action && <div className="shrink-0 mt-1">{action}</div>}
    </div>
  );
}

export default function ClientsRichEditor({ initialContent }: { initialContent: any }) {
  const clients = initialContent || {};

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
  const [mounted, setMounted] = useState(false);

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
    setMounted(true);
  }, []);

  const initialClientLogos: ClientLogoItem[] = (clients.items && Array.isArray(clients.items) && clients.items.length > 0)
    ? clients.items
    : ((clients.logos && Array.isArray(clients.logos) && !Array.isArray(clients.logos[0]) && clients.logos.length > 0)
      ? (clients.logos as ClientLogoItem[])
      : []);

  // Admin shows oldest first (first added at top); stored/website order is the reverse, so flip on load and on save.
  const [clientLogos, setClientLogos] = useState<ClientLogoItem[]>(() => [...initialClientLogos].reverse());
  const logosSnapshot = JSON.stringify(clientLogos);
  const [initialSnapshot] = useState(logosSnapshot);
  const [savedSnapshot, setSavedSnapshot] = useState<string | null>(null);
  const hasUnsavedChanges = logosSnapshot !== (savedSnapshot ?? initialSnapshot);
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>("All");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const filteredLogos = clientLogos.filter(l => selectedTypeFilter === "All" || (l.type || "Govt & Public") === selectedTypeFilter);
  const totalPages = Math.max(1, Math.ceil(filteredLogos.length / CLIENTS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const pageStart = (safePage - 1) * CLIENTS_PER_PAGE;
  const paginatedLogos = filteredLogos.slice(pageStart, pageStart + CLIENTS_PER_PAGE);
  const { getRowProps, getFlipZoneProps, getFlipButtonClass, isDragging, flipHover } = useDragReorder(
    (from, to) => setClientLogos(prev => arrayMove(prev, from, to)),
    (dir) => setCurrentPage(p => (dir === "prev" ? Math.max(1, p - 1) : Math.min(totalPages, p + 1)))
  );
  const [editingLogo, setEditingLogo] = useState<ClientLogoItem | null>(null);
  const [isClientModalOpen, setIsClientModalOpen] = useState<boolean>(false);
  const [clientModalMode, setClientModalMode] = useState<"edit" | "add">("edit");
  const [clientModalActiveField, setClientModalActiveField] = useState<string>("name");
  const [clientModalShowColorPicker, setClientModalShowColorPicker] = useState<boolean>(false);
  const [clientModalShowHighlightPicker, setClientModalShowHighlightPicker] = useState<boolean>(false);
  const [clientModalShowLinkDialog, setClientModalShowLinkDialog] = useState<boolean>(false);
  const [clientModalLinkInputUrl, setClientModalLinkInputUrl] = useState<string>("https://");
  const [clientNameError, setClientNameError] = useState<string>("");
  const [clientTypeError, setClientTypeError] = useState<string>("");
  const modalSavedSelectionRef = useRef<Range | null>(null);
  const modalActiveEditableRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!clientModalShowColorPicker && !clientModalShowHighlightPicker) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest?.(".color-picker-dropdown") && !target.closest?.(".highlight-picker-dropdown") && !target.closest?.(".toolbar-color-btn") && !target.closest?.(".toolbar-highlight-btn")) {
        setClientModalShowColorPicker(false);
        setClientModalShowHighlightPicker(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [clientModalShowColorPicker, clientModalShowHighlightPicker]);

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
  const applyModalColor = (color: string) => {
    executeModalCommand("foreColor", color);
    setClientModalShowColorPicker(false);
  };
  const applyModalHighlight = (color: string) => {
    executeModalCommand("hiliteColor", color);
    setClientModalShowHighlightPicker(false);
  };

  const openClientModalLinkDialog = () => {
    saveModalSelection();
    setClientModalShowLinkDialog(true);
    setClientModalShowColorPicker(false);
    setClientModalShowHighlightPicker(false);
  };

  const applyClientModalCustomLink = (url: string) => {
    restoreModalSelection();
    if (url && url.trim()) {
      document.execCommand("createLink", false, url.trim());
      const activeEl = document.activeElement;
      if (activeEl && activeEl.getAttribute("contenteditable") === "true") {
        activeEl.dispatchEvent(new Event("input", { bubbles: true }));
      }
    }
    setClientModalShowLinkDialog(false);
  };

  const handleEditClientLogo = (logo: ClientLogoItem) => {
    setEditingLogo({
      ...logo,
      type: logo.type || "Govt & Public"
    });
    setClientModalMode("edit");
    setClientModalActiveField("name");
    setClientNameError("");
    setIsClientModalOpen(true);
  };

  const handleAddClientLogo = () => {
    setEditingLogo({
      id: `client-${Date.now()}`,
      name: "",
      src: "",
      alt: "",
      type: "",
      description: ""
    });
    setClientTypeError("");
    setClientModalMode("add");
    setClientModalActiveField("name");
    setClientNameError("");
    setIsClientModalOpen(true);
  };

  const handleSaveClientModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLogo) return;

    const rawName = editingLogo.name || "";
    const cleanTextName = rawName.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();
    if (!cleanTextName) {
      setClientNameError("Client / Brand Name is required.");
      setClientModalActiveField("name");
      return;
    }

    if (!editingLogo.type) {
      setClientTypeError("Select a sector.");
      return;
    }
    const clientToSave: ClientLogoItem = {
      ...editingLogo,
      type: editingLogo.type
    };
    if (clientModalMode === "add") {
      setClientLogos(prev => [...prev, clientToSave]);
    } else {
      setClientLogos(prev => prev.map(l => (l.id && l.id === clientToSave.id) || (l.src === clientToSave.src && l.name === clientToSave.name) ? clientToSave : l));
    }
    setIsClientModalOpen(false);
    setEditingLogo(null);
    setClientNameError("");
  };

  const handleDeleteClientLogo = (indexOrId: string | number) => {
    if (confirm("Are you sure you want to delete this client logo?")) {
      setClientLogos(prev => prev.filter((l, idx) => (l.id ? l.id !== indexOrId : idx !== indexOrId)));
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
      const cleanedLogos = [...clientLogos].reverse().map(logo => ({
        ...logo,
        type: logo.type || "Govt & Public",
        name: cleanRichHtml(logo.name || ""),
        description: cleanRichHtml(logo.description || "")
      }));
      formData.set("clientsLogosJson", JSON.stringify(cleanedLogos));
      const result = await saveClientsContent(formData, mode);
      if (result && !result.success) {
        alert("Failed to save changes: " + (result.error || "Unknown error"));
        return;
      }
      setSavedSnapshot(logosSnapshot);
      setSavedSuccess(true);
      markSaved(mode, result);
      setTimeout(() => setSavedSuccess(false), 3500);
    });
  };

  /* ── MODAL TOOLBAR ────────────────────────────────────────── */
  const ModalToolbar = () => {
    return (
      <div className="px-5 py-3 bg-zinc-50 border-b border-zinc-100">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#267298] animate-pulse" />
            <span className="text-[12px] sm:text-[11px] text-zinc-400">
              Active field: <span className="font-semibold text-zinc-700 capitalize">{clientModalActiveField}</span>
            </span>
          </div>
          <span className="text-[12px] sm:text-[11px] text-zinc-400 hidden sm:block">Select text to format</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <ToolbarGroup>
            <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); executeModalCommand("undo"); }} title="Undo"><Undo size={13} /></ToolbarBtn>
            <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); executeModalCommand("redo"); }} title="Redo"><Redo size={13} /></ToolbarBtn>
          </ToolbarGroup>
          <ToolbarGroup>
            {(['h1','h2','h3','h4','h5','h6'] as const).map(tag => (
              <ToolbarBtn key={tag} isActive={activeFormats[tag]} onMouseDown={(e) => { e.preventDefault(); applyModalHeading(`<${tag}>`); }} title={`Heading ${tag.toUpperCase()}`} className="font-bold text-[11px] sm:text-[10px] w-6">{tag.toUpperCase()}</ToolbarBtn>
            ))}
          </ToolbarGroup>
          <ToolbarGroup>
            <ToolbarBtn isActive={activeFormats.p} onMouseDown={(e) => { e.preventDefault(); applyModalParagraph(); }} title="Paragraph" className="gap-0.5 font-semibold text-[11px] sm:text-[10px]"><Pilcrow size={11} className={activeFormats.p ? "text-white" : "text-[#267298]"} />p</ToolbarBtn>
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
              <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); saveModalSelection(); setClientModalShowColorPicker(!clientModalShowColorPicker); setClientModalShowHighlightPicker(false); }} title="Text Color" className="gap-1 text-[11px] sm:text-[10px] font-medium px-2">
                <Palette size={12} className="text-[#267298]" /><span>Color</span><ChevronDown size={9} />
              </ToolbarBtn>
              {clientModalShowColorPicker && (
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
              <ToolbarBtn onMouseDown={(e) => { e.preventDefault(); saveModalSelection(); setClientModalShowHighlightPicker(!clientModalShowHighlightPicker); setClientModalShowColorPicker(false); }} title="Highlight" className="gap-1 text-[11px] sm:text-[10px] font-medium px-2">
                <Highlighter size={12} className="text-amber-500" /><span>Highlight</span><ChevronDown size={9} />
              </ToolbarBtn>
              {clientModalShowHighlightPicker && (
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
              <ToolbarBtn isActive={activeFormats.link} onMouseDown={(e) => { e.preventDefault(); openClientModalLinkDialog(); }} title="Insert Link"><LinkIcon size={13} /></ToolbarBtn>
              {clientModalShowLinkDialog && (
                <div className="absolute right-0 top-full mt-1.5 p-3 bg-white rounded-xl shadow-xl border border-zinc-100 z-50 w-72 animate-in fade-in zoom-in-95">
                  <p className="text-[13px] sm:text-xs font-semibold text-zinc-800 mb-2">Insert Link</p>
                  <input
                    type="text"
                    value={clientModalLinkInputUrl}
                    onChange={(e) => setClientModalLinkInputUrl(e.target.value)}
                    placeholder="https://... or /services/..."
                    className="w-full px-3 py-2 text-[13px] sm:text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#267298]/20 focus:border-[#267298] font-mono text-zinc-800 mb-2.5"
                    autoFocus
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button type="button" onClick={() => setClientModalShowLinkDialog(false)} className="h-8 px-3 text-[13px] sm:text-xs font-medium text-zinc-600 hover:bg-zinc-100 rounded-lg cursor-pointer">Cancel</button>
                    <button type="button" onClick={() => applyClientModalCustomLink(clientModalLinkInputUrl)} className="h-8 px-3 text-[13px] sm:text-xs font-semibold bg-[#267298] text-white hover:bg-[#1a4f6a] rounded-lg cursor-pointer">Apply</button>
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

  return (
    <div className="space-y-8 pb-16 animate-in fade-in duration-300">

      {/* ── PAGE HEADER ─────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 mb-1">Content Management</p>
          <h1 className="text-[20px] sm:text-2xl font-semibold text-zinc-900 tracking-tight">Trusted Clients CMS</h1>
          <p className="text-[15px] sm:text-sm text-zinc-500 mt-1">
            Manage client logos, brand names, and interactive hover tooltip narratives for the website.
          </p>
        </div>
      </div>

      {/* ── MAIN CONTENT CARD ───────────────────────────────── */}
      <form onSubmit={handleFormSubmit} className="space-y-6">
      {/* ── STICKY TOOLBAR ──────────────────────────────────── */}
      <div className="sticky top-3 z-40 bg-white border border-zinc-200 shadow-sm rounded-2xl flex items-center justify-between gap-4 px-4 py-2.5">
        <div className="flex items-center gap-2 text-[13px] sm:text-xs min-w-0">
          <span className="w-2 h-2 rounded-full shrink-0 bg-[#267298] animate-pulse" />
          <span className="text-zinc-400 shrink-0">Client logos:</span>
          <span className="font-semibold text-zinc-700 shrink-0">{clientLogos.length}</span>
          <DraftBadge show={hasDraft && !hasUnsavedChanges} savedAt={draftSavedAt} />
          {hasUnsavedChanges && (
            <span className="flex items-center gap-1.5 text-[12px] sm:text-[11px] font-medium text-amber-600 bg-amber-50 px-2.5 py-0.5 rounded-md border border-amber-200 shrink-0 animate-in fade-in zoom-in-95 duration-200">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
              Unsaved Changes
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <DraftPublishButtons isPending={isPending} pendingMode={pendingMode} savedSuccess={savedSuccess} savedMode={savedMode} draftDisabled={!hasUnsavedChanges} publishDisabled={!hasUnsavedChanges && !hasDraft} onDraft={() => handleFormSubmit("draft")} onPublish={() => handleFormSubmit("publish")} />
        </div>
      </div>

        <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-6">
          <SectionHeader
            eyebrow="CLIENT LOGOS & DIRECTORY"
            title="Trusted Clients & Brands"
            description="Manage client logos, organization sectors, brand names, and interactive hover tooltip narratives reusable across the website."
            action={
              <button
                type="button"
                onClick={handleAddClientLogo}
                className={BTN_PRIMARY}
              >
                <Plus size={15} strokeWidth={2.5} />
                <span>Add Client Logo</span>
              </button>
            }
          />

          {/* Client Logos Table */}
          <div className="space-y-4">
            
            {/* Sector / Category Filter Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[13px] sm:text-xs font-semibold text-zinc-400 mr-1 uppercase tracking-wider text-[12px] sm:text-[11px]">Filter Sector:</span>
                {["All", ...CLIENT_TYPES].map((filterTab) => {
                  const isActive = selectedTypeFilter === filterTab;
                  const count = filterTab === "All" 
                    ? clientLogos.length 
                    : clientLogos.filter(l => (l.type || "Govt & Public") === filterTab).length;
                  return (
                    <button
                      key={filterTab}
                      type="button"
                      onClick={() => { setSelectedTypeFilter(filterTab); setCurrentPage(1); }}
                      className={`h-7 px-3 rounded-lg text-[13px] sm:text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
                        isActive
                          ? "bg-[#267298] text-white shadow-sm font-semibold"
                          : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
                      }`}
                    >
                      <span>{filterTab}</span>
                      <span className={`px-1.5 py-0.5 rounded-full text-[11px] sm:text-[10px] leading-none ${
                        isActive ? "bg-white/20 text-white font-bold" : "bg-zinc-200/80 text-zinc-500"
                      }`}>
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
              <span className="text-[13px] sm:text-xs text-zinc-400 font-medium">
                Showing {filteredLogos.length === 0 ? 0 : pageStart + 1}–{pageStart + paginatedLogos.length} of {filteredLogos.length} clients
              </span>
            </div>

            <PageFlipZones
              isDragging={isDragging}
              flipHover={flipHover}
              getFlipZoneProps={getFlipZoneProps}
              page={safePage}
              totalPages={totalPages}
            />

            <div className="border border-zinc-100 rounded-xl overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-[13px] sm:text-xs border-collapse">
                <thead>
                  <tr className="border-b border-zinc-100 bg-zinc-50/70">
                    <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 text-center w-12">#</th>
                    <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 w-36">Logo Preview</th>
                    <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 w-40">Client Name</th>
                    <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 w-44">Organization Type</th>
                    <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400">Tooltip Description</th>
                    <th className="py-3 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 text-center w-32">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-50 bg-white">
                  {clientLogos.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-zinc-400 text-[13px] sm:text-xs">
                        No client logos added yet. Click "Add Client Logo" above to get started.
                      </td>
                    </tr>
                  ) : filteredLogos.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-zinc-400 text-[13px] sm:text-xs">
                        No clients found in "{selectedTypeFilter}".
                      </td>
                    </tr>
                  ) : (
                    paginatedLogos.map((logo, pageIndex) => {
                      const index = pageStart + pageIndex;
                      const actualIndex = clientLogos.indexOf(logo);
                      const rowDnd = getRowProps(actualIndex);
                      return (
                      <tr key={logo.id || `${logo.name}-${index}`} {...rowDnd} className={`group hover:bg-zinc-50/60 transition-colors ${rowDnd.className}`}>
                        <td className="py-4 px-4 text-center font-mono text-zinc-400 text-[13px] sm:text-xs">
                          <div className="flex items-center justify-center gap-1">
                            <GripVertical size={14} className="text-zinc-300 group-hover:text-zinc-500 shrink-0" aria-label="Drag to reorder" />
                            {String(index + 1).padStart(2, '0')}
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <div className="w-28 h-14 rounded-lg border border-zinc-100 p-2 flex items-center justify-center overflow-hidden bg-white">
                            {logo.src ? (
                              <img src={logo.src} alt={logo.name || "Client logo"} className="max-h-full max-w-full object-contain" onError={(e) => { (e.target as HTMLElement).style.display = "none"; }} />
                            ) : (
                              <ImageIcon className="text-zinc-300" size={18} />
                            )}
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <div className="font-semibold text-zinc-900 text-[13px] sm:text-xs" dangerouslySetInnerHTML={{ __html: logo.name || "Unnamed Client" }} />
                        </td>
                        <td className="py-4 px-4">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[12px] sm:text-[11px] font-semibold bg-[#267298]/10 text-[#267298] border border-[#267298]/20 whitespace-nowrap">
                            {logo.type || "Govt & Public"}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-zinc-500 leading-relaxed max-w-xs">
                          <div className="line-clamp-2 text-[13px] sm:text-xs" dangerouslySetInnerHTML={{ __html: logo.description || "—" }} />
                        </td>
                        <td className="py-4 px-4 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button type="button" onClick={() => handleEditClientLogo(logo)} className={BTN_GHOST_EDIT}><Pencil size={12} />Edit</button>
                            <button type="button" onClick={() => handleDeleteClientLogo(logo.id || index)} className={BTN_GHOST_DELETE}><Trash2 size={12} />Delete</button>
                          </div>
                        </td>
                      </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <AdminPagination
              currentPage={safePage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              prevProps={getFlipZoneProps("prev")}
              nextProps={getFlipZoneProps("next")}
              prevClassName={getFlipButtonClass("prev")}
              nextClassName={getFlipButtonClass("next")}
              className="flex items-center justify-between gap-3 pt-1"
            />
          </div>
        </div>
      </form>

      {/* ── MODAL: ADD / EDIT CLIENT LOGO ─────────────────── */}
      {isClientModalOpen && editingLogo && mounted && (
        <div className="fixed inset-0 z-[999999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl border border-zinc-100 max-w-2xl w-full overflow-hidden my-6 animate-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]" onClick={(e) => e.stopPropagation()}>

            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100">
              <div>
                <h3 className="text-[18px] sm:text-base font-semibold text-zinc-900">
                  {clientModalMode === "add" ? "Add New Client Logo" : "Edit Client Logo"}
                </h3>
                <p className="text-[13px] sm:text-xs text-zinc-400 mt-0.5">Upload logo image, set brand name, organization type, and hover tooltip description</p>
              </div>
              <button type="button" onClick={() => { setIsClientModalOpen(false); setEditingLogo(null); }} className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer">
                <X size={16} />
              </button>
            </div>

            {/* Modal Toolbar */}
            <ModalToolbar />

            {/* Modal Form */}
            <form onSubmit={handleSaveClientModal} className="p-6 space-y-5 overflow-y-auto flex-1">

              {/* Client Logo Upload & Preview */}
              <div className="space-y-2">
                <label className="block text-[15px] sm:text-sm font-medium text-zinc-700">
                  Client Logo Photo
                </label>
                {editingLogo.src ? (
                  <div className="p-4 bg-white rounded-xl border border-zinc-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-24 h-16 bg-zinc-50 rounded-lg border border-zinc-100 p-2 flex items-center justify-center shrink-0">
                        <img
                          src={editingLogo.src}
                          alt={editingLogo.name || "Client Logo"}
                          className="max-h-full max-w-full object-contain"
                          onError={(e) => { (e.target as HTMLElement).style.display = "none"; }}
                        />
                      </div>
                      <div className="min-w-0">
                        <span className="text-xs font-semibold text-emerald-600 flex items-center gap-1.5">
                          <CheckCircle2 size={14} /> Logo uploaded & ready
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <ImageUploadButton
                        onUpload={(url) => setEditingLogo(prev => prev ? ({ ...prev, src: url }) : null)}
                        className="h-8 px-3 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-semibold shadow-2xs gap-1.5"
                        title="Change Logo"
                      >
                        <Upload size={12} className="text-[#267298]" />
                        <span>Change Logo</span>
                      </ImageUploadButton>
                      <button
                        type="button"
                        onClick={() => setEditingLogo(prev => prev ? ({ ...prev, src: "" }) : null)}
                        className="w-8 h-8 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center transition-colors cursor-pointer"
                        title="Remove Logo"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <ImageUploadButton
                    onUpload={(url) => setEditingLogo(prev => prev ? ({ ...prev, src: url }) : null)}
                    className="w-full py-7 border-2 border-dashed border-[#267298]/40 hover:border-[#267298] bg-[#267298]/5 hover:bg-[#267298]/10 rounded-xl flex flex-col items-center justify-center gap-2 text-[#267298] transition-all cursor-pointer"
                    title="Upload Client Logo"
                  >
                    <UploadCloud size={24} />
                    <span className="text-xs font-semibold">Click to upload client logo</span>
                    <span className="text-[11px] text-zinc-400 font-normal">Auto compressed to WebP for high performance</span>
                  </ImageUploadButton>
                )}
                <AltTextField
                  className="pt-2"
                  label="Logo Alt Text"
                  placeholder="e.g. Emirates NBD company logo"
                  helperText="Describe the logo for screen readers. Leave blank to use the client name."
                  value={editingLogo.alt || ""}
                  onChange={(val) => setEditingLogo(prev => prev ? ({ ...prev, alt: val }) : null)}
                />
              </div>

              {/* Organization Type / Category Dropdown */}
              <div>
                <CustomSelect
                  label="Type of Organization / Sector"
                  value={editingLogo.type || ""}
                  placeholder="Select a sector"
                  error={clientTypeError}
                  onChange={(val) => {
                    setClientTypeError("");
                    setEditingLogo(prev => prev ? ({ ...prev, type: val }) : null);
                  }}
                  options={CLIENT_TYPES as unknown as string[]}
                  variant="modal"
                  size="md"
                  helperText="Categorize this client under one of the 4 primary sectors"
                />
              </div>

              <ModalRichInputField
                label="Client / Brand Name"
                helperText="e.g. 'DFM', 'TAMM', 'Acer', 'GITEX'"
                value={editingLogo.name || ""}
                isActive={clientModalActiveField === "name"}
                required={true}
                error={clientNameError}
                onFocus={() => { setClientModalActiveField("name"); saveModalSelection(); }}
                onChange={(val) => {
                  setEditingLogo(prev => prev ? ({ ...prev, name: val }) : null);
                  if (clientNameError && val.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim()) {
                    setClientNameError("");
                  }
                }}
                placeholder="e.g. DFM"
              />

              <ModalRichInputField
                label="Hover Tooltip Description / Narrative"
                helperText="Story displayed when visitors hover over the logo"
                value={editingLogo.description || ""}
                isActive={clientModalActiveField === "description"}
                onFocus={() => { setClientModalActiveField("description"); saveModalSelection(); }}
                onChange={(val) => setEditingLogo(prev => prev ? ({ ...prev, description: val }) : null)}
                placeholder="e.g. We produced full-scale event coverage and commercial photography across multiple venues."
                rows={3}
              />

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-100">
                <button type="button" onClick={() => { setIsClientModalOpen(false); setEditingLogo(null); }} className={BTN_SECONDARY}>Cancel</button>
                <button type="submit" className={BTN_PRIMARY}>{clientModalMode === "add" ? "Add Client" : "Save Changes"}</button>
              </div>
            </form>
          </div>
        </div>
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
    if (contentRef.current) { onChange(contentRef.current.innerHTML); }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label className={`block text-[15px] sm:text-sm font-medium transition-colors ${
          error ? "text-red-600 font-semibold" : isActive ? "text-[#267298]" : "text-zinc-700"
        }`}>
          {label} {required && <span className="text-red-500 font-bold">*</span>}
        </label>
        {required && (
          <span className="text-[11px] font-medium text-zinc-400">Required</span>
        )}
      </div>
      <div
        ref={contentRef}
        contentEditable
        onPaste={handlePlainTextPaste}
        onFocus={onFocus}
        onInput={handleInput}
        onBlur={handleInput}
        onKeyUp={() => { if (onFocus) onFocus(); }}
        onMouseUp={() => { if (onFocus) onFocus(); }}
        className={`w-full bg-zinc-50 hover:bg-white focus:bg-white border rounded-xl px-3.5 py-2.5 text-[15px] sm:text-sm text-zinc-900 leading-relaxed focus:outline-none transition-all prose prose-sm max-w-none empty:before:content-[attr(data-placeholder)] empty:before:text-zinc-400 ${
          error
            ? "border-red-400 ring-2 ring-red-400/20 bg-red-50/10 focus:border-red-500 focus:ring-red-500/20"
            : isActive
            ? "border-[#267298] ring-2 ring-[#267298]/15 bg-white"
            : "border-zinc-200 hover:border-zinc-300"
        } ${rows > 1 ? "min-h-[88px]" : "min-h-[42px]"}`}
        data-placeholder={placeholder || `Enter ${label.toLowerCase()}…`}
      />
      {error ? (
        <p className="text-[13px] sm:text-xs text-red-500 font-medium flex items-center gap-1 animate-in fade-in duration-150">
          {error}
        </p>
      ) : helperText ? (
        <p className="text-[13px] sm:text-xs text-zinc-400 leading-normal">{helperText}</p>
      ) : null}
    </div>
  );
}
