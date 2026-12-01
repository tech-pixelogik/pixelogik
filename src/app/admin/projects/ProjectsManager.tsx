"use client";

import AdminPagination from "@/components/admin/AdminPagination";
import React, { useState, useRef, useTransition, useEffect, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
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
  BookOpen,
  Sun,
  Home,
  Layers,
  Sparkles,
  Loader2,
  Search,
  ImageIcon,
  Filter,
  UploadCloud,
  Upload,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  GripVertical,
} from "lucide-react";
import { ProjectItem } from "@/data/projects-page-defaults";
import { saveProjectsContent } from "./actions";
import ProjectOptionsManager from "./ProjectOptionsManager";
import type { ProjectOptions } from "./projectOptions";
import { uploadFileToFirebase } from "@/lib/upload/lazyUpload";
import { handlePlainTextPaste } from "@/lib/text/plainPaste";
import AltTextField from "@/components/admin/AltTextField";
import { useDragAutoScroll } from "@/hooks/useDragReorder";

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
      className={`h-7 px-1.5 rounded-md transition-all active:scale-95 flex items-center justify-center font-medium cursor-pointer ${
        isActive
          ? "bg-[#267298] text-white shadow-xs font-semibold"
          : "text-zinc-600 hover:text-zinc-900 hover:bg-white"
      } ${className}`}
    >
      {children}
    </button>
  );
}

/* ─────────────────────────────────────────────────────────────
    IMAGE UPLOAD BUTTON COMPONENT
───────────────────────────────────────────────────────────── */
export function ImageUploadButton({
  onUpload,
  className = "px-3 h-10",
  title = "Upload Image",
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
        folder: "projects/thumbnails",
        autoCompress: true,
        compressionOptions: {
          maxSizeMB: 1.0,
          maxWidthOrHeight: 1920,
          fileType: "image/webp",
          initialQuality: 0.85,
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
      alert("Error uploading image to Firebase Storage.");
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
      <label className={`block text-[13px] sm:text-xs font-semibold uppercase tracking-wider transition-colors ${
        error ? "text-red-600" : isActive ? "text-[#267298]" : "text-zinc-500"
      }`}>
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
        onKeyUp={() => { if (onFocus) onFocus(); }}
        onMouseUp={() => { if (onFocus) onFocus(); }}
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
        helperText && (
          <p className="text-[12px] sm:text-[11px] text-zinc-400 leading-normal">{helperText}</p>
        )
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
    MAIN PROJECTS MANAGER COMPONENT
───────────────────────────────────────────────────────────── */
export default function ProjectsManager({
  initialProjects = [],
  initialOptions,
}: {
  initialProjects: ProjectItem[];
  initialOptions?: ProjectOptions;
}) {
  const [projects, setProjects] = useState<ProjectItem[]>(initialProjects);
  const [isPending, startTransition] = useTransition();
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"add" | "edit">("add");
  const [modalTitleError, setModalTitleError] = useState<string>("");
  const [editingProject, setEditingProject] = useState<{
    id: string;
    index: number;
    title: string;
    category: string;
    client: string;
    image: string;
    imageAlt: string;
    slug: string;
    description: string;
    isFeatured: boolean;
    showOnHomepage: boolean;
    badge: string;
  } | null>(null);

  // Modal Rich Editor State
  const [modalActiveField, setModalActiveField] = useState<string>("title");
  const [modalShowColorPicker, setModalShowColorPicker] = useState<boolean>(false);
  const [modalShowHighlightPicker, setModalShowHighlightPicker] = useState<boolean>(false);
  const [modalShowLinkDialog, setModalShowLinkDialog] = useState<boolean>(false);
  const [modalLinkInputUrl, setModalLinkInputUrl] = useState<string>("https://");
  const modalSavedSelectionRef = useRef<Range | null>(null);
  const modalActiveEditableRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!modalShowColorPicker && !modalShowHighlightPicker) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (
        !target.closest?.(".color-picker-dropdown") &&
        !target.closest?.(".highlight-picker-dropdown") &&
        !target.closest?.(".toolbar-color-btn") &&
        !target.closest?.(".toolbar-highlight-btn")
      ) {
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

  // Open Modal to Add
  const openAddProject = () => {
    setModalTitleError("");
    setEditingProject({
      id: `project-${Date.now()}`,
      index: -1,
      title: "",
      category: "Projects",
      client: "",
      image: "",
      imageAlt: "",
      slug: "",
      description: "",
      isFeatured: false,
      showOnHomepage: false,
      badge: "",
    });
    setModalMode("add");
    setIsModalOpen(true);
  };

  // Open Modal to Quick Edit
  const openQuickEditProject = (project: ProjectItem, index: number) => {
    setModalTitleError("");
    setEditingProject({
      id: project.id || `project-${index}`,
      index,
      title: project.title || "",
      category: project.category || "Projects",
      client: project.client || "",
      image: project.image || "/images/blog/featured.jpg",
      imageAlt: project.imageAlt || "",
      slug: project.slug || "",
      description: project.description || "",
      isFeatured: project.isFeatured || false,
      showOnHomepage: project.showOnHomepage ?? false,
      badge: project.badge || "Latest Projects",
    });
    setModalMode("edit");
    setIsModalOpen(true);
  };

  const sanitizeSlug = (val: string) => {
    return (val || "")
      .toLowerCase()
      .replace(/<[^>]*>/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
  };

  // Save Modal Changes
  const handleSaveModal = () => {
    if (!editingProject) return;

    const plainTitle = (editingProject.title || "")
      .replace(/<[^>]*>/g, "")
      .replace(/&nbsp;/g, " ")
      .trim();

    if (!plainTitle) {
      setModalTitleError("Project title is required.");
      setModalActiveField("title");
      return;
    }

    setModalTitleError("");

    let updatedList: ProjectItem[] = [];
    const cleanSlug = sanitizeSlug(editingProject.slug) || sanitizeSlug(editingProject.title) || `project-${Date.now()}`;

    const newProjectItem: ProjectItem = {
      id: editingProject.id || `project-${Date.now()}`,
      title: editingProject.title.trim(),
      category: editingProject.category || "Projects",
      client: editingProject.client || "",
      image: editingProject.image || "/images/blog/featured.jpg",
      imageAlt: (editingProject.imageAlt || "").trim(),
      slug: cleanSlug,
      description: editingProject.description || "",
      isFeatured: editingProject.isFeatured || false,
      showOnHomepage: editingProject.showOnHomepage ?? false,
      badge: editingProject.isFeatured ? editingProject.badge || "Latest Projects" : undefined,
    };

    if (modalMode === "add") {
      if (newProjectItem.isFeatured) {
        updatedList = [newProjectItem, ...projects.map((p) => ({ ...p, isFeatured: false }))];
      } else {
        updatedList = [newProjectItem, ...projects];
      }
    } else {
      updatedList = projects.map((item, idx) => {
        if (idx === editingProject.index) {
          return newProjectItem;
        }
        if (editingProject.isFeatured) {
          return { ...item, isFeatured: false };
        }
        return item;
      });
    }

    setProjects(updatedList);
    setIsModalOpen(false);
    setEditingProject(null);

    // Persist immediately
    persistProjects(updatedList);
  };

  // Drag & drop reordering: the dragged row takes the position of the row it is dropped on
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  useDragAutoScroll(dragIndex !== null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);

  const moveProjectTo = (from: number, to: number) => {
    if (from === to || from < 0 || to < 0 || from >= projects.length || to >= projects.length) return;
    const updated = [...projects];
    const [moved] = updated.splice(from, 1);
    updated.splice(to, 0, moved);
    setProjects(updated);
    persistProjects(updated);
  };

  const endDrag = () => {
    setDragIndex(null);
    setDropIndex(null);
    clearFlipTimer();
  };

  // Auto page-flip: hovering a dragged row over a "previous/next page" zone for a moment
  // switches the page, so a row can be dropped onto any page.
  const flipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [flipHover, setFlipHover] = useState<"prev" | "next" | null>(null);

  const clearFlipTimer = () => {
    if (flipTimerRef.current) {
      clearTimeout(flipTimerRef.current);
      flipTimerRef.current = null;
    }
    setFlipHover(null);
  };

  const flipZoneProps = (dir: "prev" | "next") => ({
    onDragEnter: (e: React.DragEvent) => {
      if (dragIndex === null) return;
      e.preventDefault();
      setFlipHover(dir);
    },
    onDragOver: (e: React.DragEvent) => {
      if (dragIndex === null) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      if (flipTimerRef.current) return;
      flipTimerRef.current = setTimeout(() => {
        flipTimerRef.current = null;
        setCurrentPage((p) => (dir === "prev" ? Math.max(1, p - 1) : p + 1));
      }, 700);
    },
    onDragLeave: (e: React.DragEvent) => {
      const next = e.relatedTarget as Node | null;
      if (next && (e.currentTarget as Node).contains(next)) return;
      clearFlipTimer();
    },
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      endDrag();
    },
  });

  const getFlipButtonClass = (dir: "prev" | "next") =>
    dragIndex === null
      ? ""
      : flipHover === dir
        ? "!bg-[#267298] !text-white !border-[#267298] scale-110 shadow-md ring-4 ring-[#267298]/25"
        : "!border-[#267298] !text-[#267298] ring-2 ring-[#267298]/20 animate-pulse";

  // The dragged row may unmount when the page flips, so its dragend never reaches React.
  // Native drags emit no mouse moves, so the first one after the drag ends resets the state.
  useEffect(() => {
    if (dragIndex === null) return;
    const reset = () => {
      setDragIndex(null);
      setDropIndex(null);
      clearFlipTimer();
    };
    window.addEventListener("mousemove", reset, { once: true });
    window.addEventListener("keydown", reset, { once: true });
    return () => {
      window.removeEventListener("mousemove", reset);
      window.removeEventListener("keydown", reset);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragIndex]);

  useEffect(() => () => {
    if (flipTimerRef.current) clearTimeout(flipTimerRef.current);
  }, []);

  // Delete Project
  const handleDeleteProject = (index: number) => {
    if (confirm("Are you sure you want to delete this project?")) {
      const updatedList = projects.filter((_, i) => i !== index);
      setProjects(updatedList);
      persistProjects(updatedList);
    }
  };

  // Set Spotlight
  const setSpotlight = (index: number) => {
    const updatedList = projects.map((p, i) => {
      if (i === index) {
        return { ...p, isFeatured: true, badge: p.badge || "Latest Projects" };
      }
      return { ...p, isFeatured: false };
    });
    setProjects(updatedList);
    persistProjects(updatedList);
  };

  // Toggle Homepage
  const toggleHomepage = (index: number) => {
    const updatedList = projects.map((p, i) => {
      if (i === index) {
        return { ...p, showOnHomepage: !p.showOnHomepage };
      }
      return p;
    });
    setProjects(updatedList);
    persistProjects(updatedList);
  };

  // Persist to Supabase
  const persistProjects = (listToSave: ProjectItem[]) => {
    startTransition(async () => {
      setErrorMessage(null);
      const res = await saveProjectsContent(listToSave);
      if (res && !res.success) {
        setErrorMessage(res.error || "Failed to save projects");
      } else {
        if ((res as any)?.warning) setErrorMessage((res as any).warning);
        setSavedSuccess(true);
        setTimeout(() => setSavedSuccess(false), 3000);
      }
    });
  };

  // Extract unique categories for filter pills
  const categories = useMemo(() => {
    const cats = new Set<string>();
    projects.forEach((p) => {
      if (p.category) {
        const clean = p.category.replace(/<[^>]*>/g, "").trim();
        if (clean) cats.add(clean);
      }
    });
    return ["All", ...Array.from(cats)];
  }, [projects]);

  // Filtered projects based on search and category
  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      const matchesCategory =
        selectedCategory === "All" ||
        (p.category && p.category.toLowerCase().includes(selectedCategory.toLowerCase()));

      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        (p.title && p.title.toLowerCase().includes(q)) ||
        (p.client && p.client.toLowerCase().includes(q)) ||
        (p.category && p.category.toLowerCase().includes(q)) ||
        (p.slug && p.slug.toLowerCase().includes(q));

      return matchesCategory && matchesSearch;
    });
  }, [projects, searchQuery, selectedCategory]);

  const projectsPerPage = 10;
  const totalProjectsPages = Math.ceil(filteredProjects.length / projectsPerPage) || 1;
  const safeProjectsPage = Math.min(currentPage, totalProjectsPages);
  const projectsStartIndex = (safeProjectsPage - 1) * projectsPerPage;
  const paginatedProjects = filteredProjects.slice(
    projectsStartIndex,
    projectsStartIndex + projectsPerPage
  );

  return (
    <div className="space-y-8 font-dm-sans animate-in fade-in duration-300">
      {/* ── PAGE HEADER ─────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 mb-1">Content Management</p>
          <h1 className="text-[20px] sm:text-2xl font-semibold text-zinc-900 tracking-tight">Projects CMS</h1>
          <p className="text-[15px] sm:text-sm text-zinc-500 mt-1">
            Manage your latest projects, case studies, media covers, and spotlight highlights for the website.
          </p>
        </div>
      </div>

      {/* ── STATUS TOAST / FEEDBACK ─────────────────────────── */}
      {savedSuccess && (
        <div className="flex items-center gap-2 p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-[13px] sm:text-xs font-semibold rounded-xl animate-in fade-in zoom-in-95">
          <Check size={16} className="text-emerald-600" />
          <span>Projects successfully updated and published to the live website!</span>
        </div>
      )}
      {errorMessage && (
        <div className="flex items-center gap-2 p-3.5 bg-red-50 border border-red-200 text-red-800 text-[13px] sm:text-xs font-semibold rounded-xl animate-in fade-in zoom-in-95">
          <X size={16} className="text-red-600" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* ── PROJECTS TABLE CARD ─────────────────────────────── */}
      <div className="bg-white border border-zinc-100 shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-6 rounded-2xl">
        <SectionHeader
          eyebrow="ALL PROJECTS"
          title="Published Projects"
          description="A complete list of projects displayed in the grid on the Projects page. Click 'Edit Page' to customize all rich text, galleries, Q&A, and case study details."
          action={
            <div className="flex items-center gap-3">
              {isPending && (
                <div className="flex items-center gap-1.5 text-[13px] sm:text-xs text-[#267298] font-medium bg-[#267298]/10 px-3 py-1.5 rounded-lg animate-pulse">
                  <Loader2 size={13} className="animate-spin" />
                  <span>Syncing…</span>
                </div>
              )}
              <button
                type="button"
                onClick={openAddProject}
                className={BTN_PRIMARY}
              >
                <Plus size={15} />
                <span>Add Project</span>
              </button>
            </div>
          }
        />

        {/* Search & Filter Controls */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
          {/* Search Bar */}
          <div className="relative flex-1 max-w-md">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search projects by title, client, or slug…"
              className="w-full pl-9 pr-4 py-2 bg-zinc-50 hover:bg-white focus:bg-white border border-zinc-200 focus:border-[#267298] rounded-xl text-[13px] sm:text-xs text-zinc-800 focus:outline-none focus:ring-2 focus:ring-[#267298]/15 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setCurrentPage(1);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
              >
                <X size={13} />
              </button>
            )}
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat);
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-[13px] sm:text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                  selectedCategory === cat
                    ? "bg-[#267298] text-white shadow-xs"
                    : "bg-zinc-100 hover:bg-zinc-200/70 text-zinc-600"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Page-flip drop zones (visible only while dragging a row) */}
        {dragIndex !== null && totalProjectsPages > 1 && (
          <div className="grid grid-cols-2 gap-3">
            {(["prev", "next"] as const).map((dir) => {
              const disabled = dir === "prev" ? safeProjectsPage === 1 : safeProjectsPage === totalProjectsPages;
              return (
                <div
                  key={dir}
                  {...(disabled ? {} : flipZoneProps(dir))}
                  className={`flex items-center justify-center gap-2 py-3 rounded-xl border-2 border-dashed text-[12px] font-semibold transition-colors ${
                    disabled
                      ? "border-zinc-100 text-zinc-300"
                      : flipHover === dir
                        ? "border-[#267298] bg-[#267298]/10 text-[#267298]"
                        : "border-zinc-300 text-zinc-500"
                  }`}
                >
                  {dir === "prev" && <ChevronLeft size={14} />}
                  {dir === "prev" ? "Hold here for previous page" : "Hold here for next page"}
                  {dir === "next" && <ChevronRight size={14} />}
                </div>
              );
            })}
          </div>
        )}

        {/* Projects Table */}
        <div className="border border-zinc-100 rounded-xl overflow-x-auto shadow-xs">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="bg-zinc-50/80 border-b border-zinc-100">
                <th className="py-3.5 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 w-12 text-center">#</th>
                <th className="py-3.5 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400">Project</th>
                <th className="py-3.5 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400">Category</th>
                <th className="py-3.5 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 text-[15px] sm:text-sm">
              {filteredProjects.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-14 text-center text-zinc-400 text-[13px] sm:text-xs">
                    {searchQuery || selectedCategory !== "All"
                      ? "No projects match the active filters."
                      : "No projects found. Click 'Add Project' to create your first project."}
                  </td>
                </tr>
              ) : (
                paginatedProjects.map((item, pageIdx) => {
                  const originalIndex = projects.findIndex((p) => p === item);
                  const itemNumber = projectsStartIndex + pageIdx + 1;
                  return (
                    <tr
                      key={item.id || item.slug || pageIdx}
                      draggable
                      onDragStart={(e) => {
                        setDragIndex(originalIndex);
                        e.dataTransfer.effectAllowed = "move";
                        e.dataTransfer.setData("text/plain", String(originalIndex));
                      }}
                      onDragOver={(e) => {
                        if (dragIndex === null) return;
                        e.preventDefault();
                        e.dataTransfer.dropEffect = "move";
                        if (dropIndex !== originalIndex) setDropIndex(originalIndex);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (dragIndex !== null) moveProjectTo(dragIndex, originalIndex);
                        endDrag();
                      }}
                      onDragEnd={endDrag}
                      className={`transition-colors group cursor-grab active:cursor-grabbing ${
                        dragIndex === originalIndex ? "opacity-40" : "hover:bg-zinc-50/60"
                      } ${
                        dragIndex !== null && dropIndex === originalIndex && dragIndex !== originalIndex
                          ? dragIndex < originalIndex
                            ? "shadow-[inset_0_-2px_0_0_#267298]"
                            : "shadow-[inset_0_2px_0_0_#267298]"
                          : ""
                      }`}
                    >
                      <td className="py-4 px-4 text-center font-mono text-zinc-400 text-[13px] sm:text-xs">
                        <div className="flex items-center justify-center gap-1">
                          <GripVertical size={14} className="text-zinc-300 group-hover:text-zinc-500 shrink-0" aria-label="Drag to reorder" />
                          {String(itemNumber).padStart(2, "0")}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3.5 py-0.5">
                          <div className="w-12 h-12 rounded-xl overflow-hidden relative bg-neutral-900 border border-zinc-200 shrink-0 shadow-2xs">
                            {item.image ? (
                              <Image
                                src={item.image}
                                alt={item.title?.replace(/<[^>]*>/g, "") || "Project"}
                                fill
                                className="object-cover group-hover:scale-105 transition-transform duration-300"
                                unoptimized
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[11px] sm:text-[10px] text-zinc-400">
                                No image
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-2 flex-wrap min-w-0">
                            <span
                              className="font-semibold text-zinc-900 text-[15px] sm:text-sm line-clamp-1"
                              dangerouslySetInnerHTML={{ __html: item.title || "Untitled Project" }}
                            />
                            {item.isFeatured && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] sm:text-[10px] font-semibold uppercase tracking-wider bg-[#267298]/10 text-[#267298] border border-[#267298]/20 rounded-md">
                                <Sun size={11} className="fill-[#267298]" />
                                Spotlight
                              </span>
                            )}
                            {item.showOnHomepage && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] sm:text-[10px] font-semibold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200/70 rounded-md">
                                <Home size={10} className="stroke-[2.5]" />
                                Homepage
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <span className="inline-block font-medium text-zinc-600 bg-zinc-100 px-2 py-1 rounded-md text-[12px] sm:text-[11px] uppercase tracking-wider">
                          {item.category || "Projects"}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5 flex-nowrap">
                          <button
                            type="button"
                            onClick={() => setSpotlight(originalIndex)}
                            className={`p-1.5 rounded-lg border transition-colors cursor-pointer shrink-0 ${
                              item.isFeatured
                                ? "bg-[#267298]/10 text-[#267298] border-[#267298]/20"
                                : "text-zinc-400 border-zinc-200 hover:bg-zinc-100 hover:text-zinc-700"
                            }`}
                            title={item.isFeatured ? "Active Spotlight" : "Set as Spotlight"}
                          >
                            <Sun size={14} className={item.isFeatured ? "fill-[#267298]" : ""} />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleHomepage(originalIndex)}
                            className={`p-1.5 rounded-lg border transition-colors cursor-pointer shrink-0 ${
                              item.showOnHomepage
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200 shadow-xs"
                                : "text-zinc-400 border-zinc-200 hover:bg-zinc-100 hover:text-zinc-700"
                            }`}
                            title={item.showOnHomepage ? "Showing on Homepage (Click to hide)" : "Show on Homepage"}
                          >
                            <Home size={14} className={item.showOnHomepage ? "text-emerald-600 fill-emerald-100 stroke-[2.2]" : ""} />
                          </button>
                          <Link
                            href={`/admin/projects/${encodeURIComponent(sanitizeSlug(item.slug || item.title))}`}
                            className="inline-flex items-center justify-center gap-1.5 h-8 px-3 text-[13px] sm:text-xs font-semibold text-white bg-[#267298] rounded-lg hover:bg-[#1a4f6a] transition-all shadow-xs cursor-pointer whitespace-nowrap shrink-0"
                            title="Edit Full Page Content"
                          >
                            <BookOpen size={12} className="shrink-0" />
                            <span className="whitespace-nowrap">Edit Page</span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDeleteProject(originalIndex)}
                            className={BTN_GHOST_DELETE}
                            title="Delete Project"
                          >
                            <Trash2 size={12} className="shrink-0" />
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
            currentPage={safeProjectsPage}
            totalPages={totalProjectsPages}
            onPageChange={setCurrentPage}
            prevProps={flipZoneProps("prev")}
            nextProps={flipZoneProps("next")}
            prevClassName={getFlipButtonClass("prev")}
            nextClassName={getFlipButtonClass("next")}
          />
        </div>
      </div>

      {initialOptions && <ProjectOptionsManager initialOptions={initialOptions} />}

      {/* ── PROJECT MODAL ───────────────────────────────────── */}
      {isModalOpen && editingProject && (
        <div className="fixed inset-0 z-[999999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl border border-zinc-100 max-w-2xl w-full overflow-hidden flex flex-col my-6 max-h-[90vh] animate-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100 bg-zinc-50/50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#267298]/10 text-[#267298] flex items-center justify-center font-bold text-[13px] sm:text-xs">
                  <BookOpen size={16} />
                </div>
                <div>
                  <h3 className="font-semibold text-zinc-900 text-[18px] sm:text-base">
                    {modalMode === "add" ? "Add New Project" : "Quick Edit Project"}
                  </h3>
                  <p className="text-[13px] sm:text-xs text-zinc-500">Configure project headline, tags, date/client, excerpt narrative, and cover media.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-lg text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Rich Toolbar */}
            <div className="flex items-center justify-between gap-1.5 px-4 py-2 border-b border-zinc-200 bg-white sticky top-0 z-20 shadow-xs flex-wrap">
              <div className="flex flex-wrap items-center gap-1.5">
                <ToolbarGroup>
                  <ToolbarBtn
                    onMouseDown={(e) => { e.preventDefault(); executeModalCommand("undo"); }}
                    title="Undo (Ctrl+Z)"
                  >
                    <Undo size={13} />
                  </ToolbarBtn>
                  <ToolbarBtn
                    onMouseDown={(e) => { e.preventDefault(); executeModalCommand("redo"); }}
                    title="Redo (Ctrl+Y)"
                  >
                    <Redo size={13} />
                  </ToolbarBtn>
                </ToolbarGroup>

                <ToolbarGroup>
                  {(["h1", "h2", "h3"] as const).map((tag) => (
                    <ToolbarBtn
                      key={tag}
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
                    onMouseDown={(e) => { e.preventDefault(); applyModalParagraph(); }}
                    title="Paragraph"
                    className="font-semibold text-[13px] sm:text-xs px-1.5"
                  >
                    <Pilcrow size={12} className="text-[#267298]" />
                  </ToolbarBtn>
                  <div className="w-px h-3.5 bg-zinc-200 mx-0.5" />
                  <ToolbarBtn
                    onMouseDown={(e) => { e.preventDefault(); executeModalCommand("bold"); }}
                    title="Bold (Ctrl+B)"
                    className="font-bold text-[13px] sm:text-xs"
                  >
                    <Bold size={13} />
                  </ToolbarBtn>
                  <ToolbarBtn
                    onMouseDown={(e) => { e.preventDefault(); executeModalCommand("italic"); }}
                    title="Italic (Ctrl+I)"
                    className="italic text-[13px] sm:text-xs"
                  >
                    <Italic size={13} />
                  </ToolbarBtn>
                  <ToolbarBtn
                    onMouseDown={(e) => { e.preventDefault(); executeModalCommand("underline"); }}
                    title="Underline (Ctrl+U)"
                    className="underline text-[13px] sm:text-xs"
                  >
                    <Underline size={13} />
                  </ToolbarBtn>
                  <ToolbarBtn
                    onMouseDown={(e) => { e.preventDefault(); executeModalCommand("strikeThrough"); }}
                    title="Strikethrough"
                    className="line-through text-[13px] sm:text-xs"
                  >
                    <Strikethrough size={13} />
                  </ToolbarBtn>
                  <ToolbarBtn
                    onMouseDown={(e) => { e.preventDefault(); applyModalCode(); }}
                    title="Code snippet"
                  >
                    <Code size={13} />
                  </ToolbarBtn>
                  <ToolbarBtn
                    onMouseDown={(e) => { e.preventDefault(); applyModalQuote(); }}
                    title="Blockquote"
                  >
                    <Quote size={13} />
                  </ToolbarBtn>
                </ToolbarGroup>

                <ToolbarGroup>
                  <div className="relative">
                    <ToolbarBtn
                      onMouseDown={(e) => {
                        e.preventDefault();
                        saveModalSelection();
                        setModalShowColorPicker(!modalShowColorPicker);
                        setModalShowHighlightPicker(false);
                      }}
                      title="Text Color"
                      className="gap-1 text-[13px] sm:text-xs px-1.5 toolbar-color-btn"
                    >
                      <Palette size={12} className="text-[#267298]" />
                      <ChevronDown size={9} />
                    </ToolbarBtn>
                    {modalShowColorPicker && (
                      <div className="absolute left-0 top-full mt-1.5 p-2 bg-white rounded-xl shadow-xl border border-zinc-100 z-50 w-48 animate-in fade-in zoom-in-95 color-picker-dropdown">
                        <div className="grid grid-cols-3 gap-1">
                          {PRESET_COLORS.map((c) => (
                            <button
                              key={c.value}
                              type="button"
                              onMouseDown={(e) => { e.preventDefault(); applyModalColor(c.value); }}
                              className="flex items-center gap-1 p-1 rounded hover:bg-zinc-50 text-[11px] sm:text-[10px] cursor-pointer"
                            >
                              <span className={`w-2.5 h-2.5 rounded-full ${c.class} shrink-0`} />
                              <span className="truncate text-zinc-600">{c.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="relative">
                    <ToolbarBtn
                      onMouseDown={(e) => {
                        e.preventDefault();
                        saveModalSelection();
                        setModalShowHighlightPicker(!modalShowHighlightPicker);
                        setModalShowColorPicker(false);
                      }}
                      title="Highlight"
                      className="gap-1 text-[13px] sm:text-xs px-1.5 toolbar-highlight-btn"
                    >
                      <Highlighter size={12} className="text-amber-500" />
                      <ChevronDown size={9} />
                    </ToolbarBtn>
                    {modalShowHighlightPicker && (
                      <div className="absolute left-0 top-full mt-1.5 p-2 bg-white rounded-xl shadow-xl border border-zinc-100 z-50 w-40 animate-in fade-in zoom-in-95 highlight-picker-dropdown">
                        <div className="grid grid-cols-2 gap-1">
                          {PRESET_HIGHLIGHTS.map((h) => (
                            <button
                              key={h.value}
                              type="button"
                              onMouseDown={(e) => { e.preventDefault(); applyModalHighlight(h.value); }}
                              className="flex items-center gap-1 p-1 rounded hover:bg-zinc-50 text-[11px] sm:text-[10px] cursor-pointer"
                            >
                              <span className={`w-2.5 h-2.5 rounded-full ${h.class} shrink-0`} />
                              <span className="truncate text-zinc-600">{h.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </ToolbarGroup>

                <ToolbarGroup>
                  <div className="relative">
                    <ToolbarBtn
                      onMouseDown={(e) => { e.preventDefault(); openModalLinkDialog(); }}
                      title="Insert Link"
                    >
                      <LinkIcon size={13} />
                    </ToolbarBtn>
                    {modalShowLinkDialog && (
                      <div className="absolute right-0 top-full mt-1.5 p-2.5 bg-white rounded-xl shadow-xl border border-zinc-100 z-50 w-64 animate-in fade-in zoom-in-95">
                        <input
                          type="text"
                          value={modalLinkInputUrl}
                          onChange={(e) => setModalLinkInputUrl(e.target.value)}
                          placeholder="https://... or /projects/..."
                          className="w-full px-2.5 py-1.5 text-[13px] sm:text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#267298] font-mono text-zinc-800 mb-2"
                          autoFocus
                        />
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setModalShowLinkDialog(false)}
                            className="h-7 px-2.5 text-[13px] sm:text-xs font-medium text-zinc-500 hover:bg-zinc-100 rounded-md cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => applyModalCustomLink(modalLinkInputUrl)}
                            className="h-7 px-2.5 text-[13px] sm:text-xs font-semibold bg-[#267298] text-white hover:bg-[#1a4f6a] rounded-md cursor-pointer"
                          >
                            Apply
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                  <ToolbarBtn
                    onMouseDown={(e) => { e.preventDefault(); executeModalCommand("unlink"); }}
                    title="Remove Link"
                  >
                    <Unlink size={13} />
                  </ToolbarBtn>
                  <ToolbarBtn
                    onMouseDown={(e) => { e.preventDefault(); executeModalCommand("removeFormat"); }}
                    title="Clear Formatting"
                    className="text-red-500 hover:text-red-700 hover:bg-red-50"
                  >
                    <Eraser size={13} />
                  </ToolbarBtn>
                </ToolbarGroup>
              </div>
            </div>

            {/* Modal Form */}
            <div className="p-6 space-y-5 overflow-y-auto flex-1">

              <ModalRichInputField
                label="Project Title"
                required
                error={modalTitleError}
                helperText="Supports formatting, custom accents, bolding and links"
                value={editingProject.title || ""}
                isActive={modalActiveField === "title"}
                onFocus={() => { setModalActiveField("title"); saveModalSelection(); }}
                onChange={(val) => {
                  if (modalTitleError) setModalTitleError("");
                  const autoSlug = modalMode === "add" && !editingProject.slug
                    ? val.toLowerCase().replace(/<[^>]*>/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")
                    : editingProject.slug;
                  setEditingProject({ ...editingProject, title: val, slug: autoSlug });
                }}
                placeholder="e.g. Formula One Abu Dhabi Grand Prix"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <ModalRichInputField
                  label="Category Tag"
                  helperText="e.g. Projects, Productions, Events, Exhibitions"
                  value={editingProject.category || ""}
                  isActive={modalActiveField === "category"}
                  onFocus={() => { setModalActiveField("category"); saveModalSelection(); }}
                  onChange={(val) => setEditingProject({ ...editingProject, category: val })}
                  placeholder="e.g. Projects, Productions, Events"
                />
                <ModalRichInputField
                  label="Client / Date"
                  helperText="e.g. 12 June 2026 or ADNEC"
                  value={editingProject.client || ""}
                  isActive={modalActiveField === "client"}
                  onFocus={() => { setModalActiveField("client"); saveModalSelection(); }}
                  onChange={(val) => setEditingProject({ ...editingProject, client: val })}
                  placeholder="e.g. 12 June 2026 or ADNEC"
                />
              </div>

              {/* Cover Image with Upload Button & Preview */}
              <div className="space-y-1.5">
                <label className="block text-[13px] sm:text-xs font-semibold text-zinc-700 uppercase tracking-wider">
                  Cover Photo
                </label>
                {editingProject.image ? (
                  <div className="relative rounded-xl overflow-hidden border border-zinc-200 bg-neutral-900 group">
                    <div className="relative w-full h-40">
                      <Image
                        src={editingProject.image}
                        alt="Cover Preview"
                        fill
                        className="object-cover"
                        unoptimized
                      />
                    </div>
                    <div className="p-3 bg-white border-t border-zinc-100 flex items-center justify-between">
                      <span className="text-xs font-semibold text-emerald-600 flex items-center gap-1.5">
                        <CheckCircle2 size={13} /> Cover photo ready
                      </span>
                      <div className="flex items-center gap-2">
                        <ImageUploadButton
                          onUpload={(url) => setEditingProject({ ...editingProject, image: url })}
                          className="h-8 px-3 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-semibold shadow-2xs gap-1.5"
                          title="Change Photo"
                        >
                          <Upload size={12} className="text-[#267298]" />
                          <span>Change Photo</span>
                        </ImageUploadButton>
                        <button
                          type="button"
                          onClick={() => setEditingProject({ ...editingProject, image: "" })}
                          className="w-8 h-8 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center transition-colors cursor-pointer"
                          title="Remove Photo"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <ImageUploadButton
                    onUpload={(url) => setEditingProject({ ...editingProject, image: url })}
                    className="w-full py-8 border-2 border-dashed border-[#267298]/40 hover:border-[#267298] bg-[#267298]/5 hover:bg-[#267298]/10 rounded-xl flex flex-col items-center justify-center gap-2 text-[#267298] transition-all cursor-pointer"
                    title="Upload Cover Photo"
                  >
                    <UploadCloud size={24} />
                    <span className="text-xs font-semibold">Click to upload cover photo</span>
                    <span className="text-[11px] text-zinc-400 font-normal">WebP compressed automatically</span>
                  </ImageUploadButton>
                )}
                <AltTextField
                  className="mt-3"
                  label="Cover Photo Alt Text"
                  value={editingProject.imageAlt || ""}
                  onChange={(val) => setEditingProject({ ...editingProject, imageAlt: val })}
                />
              </div>

              <div>
                <label className="block text-[13px] sm:text-xs font-semibold text-zinc-700 uppercase tracking-wider mb-1.5">
                  Project Slug / URL
                </label>
                <input
                  type="text"
                  value={editingProject.slug || ""}
                  onFocus={() => setModalActiveField("slug")}
                  onChange={(e) => setEditingProject({ ...editingProject, slug: e.target.value })}
                  placeholder="formula-one-abu-dhabi or creating-event-experiences"
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3.5 py-2.5 text-[15px] sm:text-sm text-zinc-900 font-mono text-[13px] sm:text-xs focus:outline-none focus:border-[#267298] focus:bg-white"
                />
                <p className="text-[12px] sm:text-[11px] text-zinc-400 mt-1">This forms the public URL at /projects/{editingProject.slug || "your-slug"}</p>
              </div>

              <ModalRichInputField
                label="Short Excerpt / Description"
                helperText="Supports multi-line narrative, color highlighting, and bolding"
                value={editingProject.description || ""}
                isActive={modalActiveField === "description"}
                onFocus={() => { setModalActiveField("description"); saveModalSelection(); }}
                onChange={(val) => setEditingProject({ ...editingProject, description: val })}
                placeholder="Brief summary of the creative approach, production highlights, and narrative impact"
                rows={3}
              />

              {/* Spotlight Badge field – only when spotlight is on */}
              {editingProject.isFeatured && (
                <ModalRichInputField
                  label="Spotlight Badge Text"
                  helperText="Badge shown on the top spotlight card (e.g. 'Latest Projects')"
                  value={editingProject.badge || ""}
                  isActive={modalActiveField === "badge"}
                  onFocus={() => { setModalActiveField("badge"); saveModalSelection(); }}
                  onChange={(val) => setEditingProject({ ...editingProject, badge: val })}
                  placeholder="Latest Projects"
                />
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between gap-4 px-6 py-4 border-t border-zinc-100 bg-zinc-50/50 flex-wrap">
              <div className="flex items-center gap-4 flex-wrap">
                {/* Spotlight Toggle – label + switch */}
                <button
                  type="button"
                  onClick={() => setEditingProject({ ...editingProject, isFeatured: !editingProject.isFeatured })}
                  className="inline-flex items-center gap-2.5 cursor-pointer select-none group"
                >
                  {/* Switch track */}
                  <span
                    className={`relative inline-flex shrink-0 items-center rounded-full transition-colors duration-200 ${
                      editingProject.isFeatured ? "bg-[#267298]" : "bg-zinc-200 group-hover:bg-zinc-300"
                    }`}
                    style={{ width: 36, height: 20 }}
                  >
                    <span
                      className={`absolute w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${
                        editingProject.isFeatured ? "translate-x-[18px]" : "translate-x-[2px]"
                      }`}
                    />
                  </span>
                  {/* Label */}
                  <span className={`text-[13px] sm:text-sm font-medium transition-colors ${
                    editingProject.isFeatured ? "text-[#267298] font-semibold" : "text-zinc-500 group-hover:text-zinc-700"
                  }`}>
                    {editingProject.isFeatured ? "Spotlight: Active" : "Set as Spotlight"}
                  </span>
                </button>

                <div className="w-px h-4 bg-zinc-200 hidden sm:block" />

                {/* Homepage Toggle – label + switch */}
                <button
                  type="button"
                  onClick={() => setEditingProject({ ...editingProject, showOnHomepage: !editingProject.showOnHomepage })}
                  className="inline-flex items-center gap-2.5 cursor-pointer select-none group"
                >
                  {/* Switch track */}
                  <span
                    className={`relative inline-flex shrink-0 items-center rounded-full transition-colors duration-200 ${
                      editingProject.showOnHomepage ? "bg-emerald-600" : "bg-zinc-200 group-hover:bg-zinc-300"
                    }`}
                    style={{ width: 36, height: 20 }}
                  >
                    <span
                      className={`absolute w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${
                        editingProject.showOnHomepage ? "translate-x-[18px]" : "translate-x-[2px]"
                      }`}
                    />
                  </span>
                  {/* Label */}
                  <span className={`text-[13px] sm:text-sm font-medium transition-colors ${
                    editingProject.showOnHomepage ? "text-emerald-700 font-semibold" : "text-zinc-500 group-hover:text-zinc-700"
                  }`}>
                    {editingProject.showOnHomepage ? "Homepage: Visible" : "Show on Homepage"}
                  </span>
                </button>
              </div>

              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className={BTN_SECONDARY}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveModal}
                  className={BTN_PRIMARY}
                >
                  {modalMode === "add" ? "Add Project" : "Save Changes"}
                </button>
              </div>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
