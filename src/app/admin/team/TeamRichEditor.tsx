"use client";

import AdminPagination from "@/components/admin/AdminPagination";
import { DraftPublishButtons, DraftBadge } from "@/components/admin/DraftPublishButtons";
import { useUnsavedGuard } from "@/components/admin/UnsavedChangesGuard";
import React, { useState, useRef, useTransition, useEffect } from "react";
import { 
  ChevronDown, Save, Check,
  Plus, Pencil, Trash2, Image as ImageIcon, X,
  Users, GripVertical, MapPin, ExternalLink,
  Layers, Sparkles, Upload, UploadCloud, Loader2, CheckCircle2
} from "lucide-react";
import Image from "next/image";
import { saveTeamContent } from "./actions";
import { useDragReorder, arrayMove } from "@/hooks/useDragReorder";
import { uploadFileToFirebase } from "@/lib/upload/lazyUpload";
import { 
  DEFAULT_TEAM_SLIDES, 
  DEFAULT_TEAM_HEADER, 
  type TeamMember, 
  type TeamSlide,
  type TeamContent,
  BTN_PRIMARY,
  BTN_PRIMARY_SUCCESS,
  BTN_SECONDARY,
  BTN_GHOST_EDIT,
  BTN_GHOST_DELETE
} from "./constants";
import {
  SOCIAL_PLATFORMS,
  SocialIcon,
  SocialLineIcon,
  getMemberSocial,
  getSocialPlatformLabel,
  type SocialPlatform
} from "@/components/team/socialPlatforms";
import { CustomSelect } from "@/components/ui/CustomSelect";
import ImageCropModal from "@/components/admin/ImageCropModal";
import AltTextField from "@/components/admin/AltTextField";

const MEMBERS_PER_PAGE = 10;

const MEMBER_CROP = {
  aspect: 4 / 5,
  outputWidth: 800,
  title: "Crop Member Photo (4:5)",
  hint: "This is exactly how the photo appears in the member's pop-up card on the website. Drag to position and zoom to fit.",
};
const BANNER_CROP = {
  aspect: 3 / 2,
  outputWidth: 1800,
  title: "Crop Team Banner (3:2)",
  hint: "This is exactly how the group photo appears on the website. Keep everyone's head and feet inside the frame.",
};

export function ImageUploadButton({
  onUpload,
  className = "px-3 h-9",
  title = "Upload Photo",
  folder = "team",
  crop,
  children,
}: {
  onUpload: (url: string) => void;
  className?: string;
  title?: string;
  folder?: string;
  crop?: { aspect: number; outputWidth: number; title: string; hint?: string };
  children?: React.ReactNode;
}) {
  const [status, setStatus] = useState<"idle" | "compressing" | "uploading" | "completed">("idle");
  const [progress, setProgress] = useState(0);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (fileInputRef.current) fileInputRef.current.value = "";

    if (crop) {
      setPendingFile(file);
      return;
    }
    await uploadFile(file);
  };

  const uploadFile = async (file: File) => {
    try {
      const result = await uploadFileToFirebase(file, {
        folder: folder,
        autoCompress: true,
        compressionOptions: {
          maxSizeMB: 1.5,
          maxWidthOrHeight: 1920,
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
      alert("Error uploading image to Firebase Storage.");
      setStatus("idle");
    }
  };

  const isBusy = status === "compressing" || status === "uploading";

  return (
    <>
      {crop && pendingFile && (
        <ImageCropModal
          file={pendingFile}
          aspect={crop.aspect}
          outputWidth={crop.outputWidth}
          title={crop.title}
          hint={crop.hint}
          onCancel={() => setPendingFile(null)}
          onConfirm={(cropped) => {
            setPendingFile(null);
            uploadFile(cropped);
          }}
        />
      )}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="image/*"
        className="hidden"
      />
      <button
        type="button"
        disabled={isBusy}
        onClick={() => fileInputRef.current?.click()}
        className={`inline-flex items-center justify-center transition-all cursor-pointer select-none active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
        title={title}
      >
        {isBusy ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#267298]">
            <Loader2 size={13} className="animate-spin" />
            <span>{status === "compressing" ? "Optimizing…" : `Uploading ${progress}%`}</span>
          </span>
        ) : status === "completed" ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
            <Check size={13} strokeWidth={2.5} />
            <span>Uploaded</span>
          </span>
        ) : children ? (
          children
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium">
            <Upload size={13} />
            <span>{title}</span>
          </span>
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

export default function TeamRichEditor({ initialContent }: { initialContent: TeamContent }) {
  const team = initialContent || {};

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
  const [savedSnapshot, setSavedSnapshot] = useState<string | null>(null);

  // Slides state
  const initialSlides: TeamSlide[] = (team.slides && Array.isArray(team.slides) && team.slides.length > 0)
    ? team.slides
    : DEFAULT_TEAM_SLIDES;

  const [slides, setSlides] = useState<TeamSlide[]>(initialSlides);
  const slidesSnapshot = JSON.stringify(slides);
  const [initialSnapshot] = useState(slidesSnapshot);
  const hasUnsavedChanges = slidesSnapshot !== (savedSnapshot ?? initialSnapshot);
  const [activeSlideIndex, setActiveSlideIndex] = useState<number>(0);
  const [memberPages, setMemberPages] = useState<Record<string | number, number>>({});
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);

  // Expanded state for table rows (default first slide open)
  const [expandedSlideIds, setExpandedSlideIds] = useState<Record<string | number, boolean>>(() => {
    const defaultOpen: Record<string | number, boolean> = {};
    if (initialSlides.length > 0) {
      defaultOpen[initialSlides[0].id] = true;
    }
    return defaultOpen;
  });

  const toggleExpandSlide = (slideId: string | number, slideIdx?: number) => {
    if (slideIdx !== undefined) {
      setActiveSlideIndex(slideIdx);
    }
    setExpandedSlideIds(prev => ({
      ...prev,
      [slideId]: !prev[slideId]
    }));
  };

  // Modals state
  const [isMemberModalOpen, setIsMemberModalOpen] = useState<boolean>(false);
  const [memberModalMode, setMemberModalMode] = useState<"edit" | "add">("add");
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
  const [memberModalErrors, setMemberModalErrors] = useState<{ name?: string; role?: string; social?: string }>({});
  const [modalTargetSlideIndex, setModalTargetSlideIndex] = useState<number>(0);

  const [isSlideModalOpen, setIsSlideModalOpen] = useState<boolean>(false);
  const [slideModalMode, setSlideModalMode] = useState<"edit" | "add">("add");
  const [editingSlide, setEditingSlide] = useState<TeamSlide | null>(null);
  const [slideModalErrors, setSlideModalErrors] = useState<{ tag?: string }>({});

  useEffect(() => {
    setMounted(true);
  }, []);

  // Helper for image click pin placement within a specific slide
  const handleCanvasClickForSlide = (e: React.MouseEvent<HTMLDivElement>, slideIdx: number) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    const xPercent = Math.max(0, Math.min(100, (clickX / rect.width) * 100)).toFixed(1) + "%";
    const yPercent = Math.max(0, Math.min(100, (clickY / rect.height) * 100)).toFixed(1) + "%";

    setActiveSlideIndex(slideIdx);

    if (selectedMemberId) {
      // Update position of currently selected member
      setSlides(prevSlides => prevSlides.map((slide, sIdx) => {
        if (sIdx !== slideIdx) return slide;
        return {
          ...slide,
          members: slide.members.map(m => m.id === selectedMemberId ? { ...m, x: xPercent, y: yPercent } : m)
        };
      }));
    } else {
      // Open add member modal with empty initial fields
      setModalTargetSlideIndex(slideIdx);
      setEditingMember({
        id: `m_${Date.now()}`,
        name: "",
        role: "",
        x: xPercent,
        y: yPercent,
        photo: "",
        photoAlt: "",
        socialPlatform: "",
        socialUrl: ""
      });
      setMemberModalMode("add");
      setMemberModalErrors({});
      setIsMemberModalOpen(true);
    }
  };

  // Member CRUD
  const handleOpenAddMemberForSlide = (slideIdx: number) => {
    setModalTargetSlideIndex(slideIdx);
    setActiveSlideIndex(slideIdx);
    setEditingMember({
      id: `m_${Date.now()}`,
      name: "",
      role: "",
      x: "50%",
      y: "50%",
      photo: "",
      photoAlt: "",
      socialPlatform: "",
      socialUrl: ""
    });
    setMemberModalMode("add");
    setMemberModalErrors({});
    setIsMemberModalOpen(true);
  };

  const handleOpenEditMember = (member: TeamMember, slideIdx: number) => {
    setModalTargetSlideIndex(slideIdx);
    setActiveSlideIndex(slideIdx);
    // Migrate the legacy `linkedin` field into socialPlatform + socialUrl
    const { platform, url } = getMemberSocial(member);
    setEditingMember({ ...member, socialPlatform: platform, socialUrl: url, linkedin: undefined });
    setMemberModalMode("edit");
    setMemberModalErrors({});
    setIsMemberModalOpen(true);
  };

  const handleSaveMemberModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;

    const errors: { name?: string; role?: string; social?: string } = {};
    if (!editingMember.name.trim()) {
      errors.name = "Full name is required.";
    }
    if (!editingMember.role.trim()) {
      errors.role = "Role / Position is required.";
    }

    if ((editingMember.socialUrl || "").trim() && !editingMember.socialPlatform) {
      errors.social = "Select the social platform for this link.";
    }

    if (Object.keys(errors).length > 0) {
      setMemberModalErrors(errors);
      return;
    }

    setMemberModalErrors({});

    if (memberModalMode === "add") {
      setSlides(prev => prev.map((slide, idx) => {
        if (idx !== modalTargetSlideIndex) return slide;
        return {
          ...slide,
          members: [editingMember, ...slide.members]
        };
      }));
      setSelectedMemberId(editingMember.id);
    } else {
      setSlides(prev => prev.map((slide, idx) => {
        if (idx !== modalTargetSlideIndex) return slide;
        return {
          ...slide,
          members: slide.members.map(m => m.id === editingMember.id ? editingMember : m)
        };
      }));
    }
    setIsMemberModalOpen(false);
    setEditingMember(null);
  };

  const handleDeleteMember = (memberId: string, slideIdx: number) => {
    if (!confirm("Are you sure you want to remove this team member from this category?")) return;
    setSlides(prev => prev.map((slide, idx) => {
      if (idx !== slideIdx) return slide;
      return {
        ...slide,
        members: slide.members.filter(m => m.id !== memberId)
      };
    }));
    if (selectedMemberId === memberId) {
      setSelectedMemberId(null);
    }
  };

  // Member rows encode their position as slideIdx * MEMBER_DND_STRIDE + memberIndex so one hook serves every slide;
  // dropping a member onto a row of a different slide is ignored.
  const MEMBER_DND_STRIDE = 10000;
  const { getRowProps: getMemberRowProps } = useDragReorder((from, to) => {
    const slideIdx = Math.floor(from / MEMBER_DND_STRIDE);
    if (slideIdx !== Math.floor(to / MEMBER_DND_STRIDE)) return;
    const fromIdx = from % MEMBER_DND_STRIDE;
    const toIdx = to % MEMBER_DND_STRIDE;
    if (fromIdx === toIdx) return;
    setSlides(prev => prev.map((slide, idx) =>
      idx === slideIdx ? { ...slide, members: arrayMove(slide.members, fromIdx, toIdx) } : slide
    ));
  });

  // Slide CRUD
  const handleOpenAddSlide = () => {
    const newSlideId = Date.now();
    setEditingSlide({
      id: newSlideId,
      tag: "",
      image: "",
      members: []
    });
    setSlideModalMode("add");
    setSlideModalErrors({});
    setIsSlideModalOpen(true);
  };

  const handleOpenEditSlide = (slide: TeamSlide) => {
    setEditingSlide({ ...slide });
    setSlideModalMode("edit");
    setSlideModalErrors({});
    setIsSlideModalOpen(true);
  };

  const handleSaveSlideModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSlide) return;

    if (!editingSlide.tag.trim()) {
      setSlideModalErrors({ tag: "Category tag / slide title is required." });
      return;
    }

    setSlideModalErrors({});

    if (slideModalMode === "add") {
      setSlides(prev => [...prev, editingSlide]);
      setExpandedSlideIds(prev => ({ ...prev, [editingSlide.id]: true }));
      setActiveSlideIndex(slides.length);
    } else {
      setSlides(prev => prev.map(s => s.id === editingSlide.id ? { ...s, tag: editingSlide.tag, image: editingSlide.image, imageAlt: editingSlide.imageAlt } : s));
    }
    setIsSlideModalOpen(false);
    setEditingSlide(null);
  };

  const handleDeleteSlide = (slideIndex: number) => {
    if (slides.length <= 1) {
      alert("You must keep at least one category slide.");
      return;
    }
    if (!confirm("Are you sure you want to delete this category and all its hotspot pins?")) return;
    const slideToDelete = slides[slideIndex];
    const newSlides = slides.filter((_, idx) => idx !== slideIndex);
    setSlides(newSlides);
    setExpandedSlideIds(prev => {
      const copy = { ...prev };
      delete copy[slideToDelete.id];
      return copy;
    });
    setActiveSlideIndex(Math.max(0, Math.min(newSlides.length - 1, activeSlideIndex - 1)));
  };

  const { getRowProps: getSlideRowProps } = useDragReorder((from, to) => {
    if (from === to) return;
    setSlides(prev => arrayMove(prev, from, to));
    setActiveSlideIndex(to);
  });

  const handleUpdateSlideField = (slideIdx: number, field: "tag" | "image", value: string) => {
    setSlides(prev => prev.map((s, idx) => idx === slideIdx ? { ...s, [field]: value } : s));
  };

  // Save all
  useUnsavedGuard({ dirty: hasUnsavedChanges, isPending, onDraft: () => handleSubmit("draft"), onPublish: () => handleSubmit("publish") });

  const handleSubmit = (e?: React.FormEvent | "draft" | "publish") => {
    const mode: "draft" | "publish" = e === "draft" ? "draft" : "publish";
    if (e && typeof e !== "string") e.preventDefault();
    setPendingMode(mode);
    startTransition(async () => {
      const formData = new FormData();
      formData.append("titlePrefix", team.titlePrefix !== undefined ? team.titlePrefix : DEFAULT_TEAM_HEADER.titlePrefix);
      formData.append("title", team.title || DEFAULT_TEAM_HEADER.title);
      formData.append("subtitle", team.subtitle || DEFAULT_TEAM_HEADER.subtitle);
      formData.append("imageUrl", team.imageUrl || DEFAULT_TEAM_HEADER.imageUrl);
      formData.append("slidesJson", JSON.stringify(slides));

      const res = await saveTeamContent(formData, mode);
      if (res.success) {
        setSavedSnapshot(slidesSnapshot);
        setSavedSuccess(true);
        markSaved(mode, res);
        setTimeout(() => setSavedSuccess(false), 3000);
      } else {
        alert("Failed to save team content: " + (res.error || "Unknown error"));
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8 pb-20 font-dm-sans">
      
      {/* ── 1. PAGE HEADER ───────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 mb-1">Content Management</p>
          <h1 className="text-[20px] sm:text-2xl font-semibold text-zinc-900 tracking-tight">Team Management</h1>
          <p className="text-[15px] sm:text-sm text-zinc-500 mt-1">
            Manage team members, roles, categories, and interactive hotspot coordinates for the website.
          </p>
        </div>
      </div>

      {/* ── STICKY TOOLBAR ──────────────────────────────────── */}
      <div className="sticky top-3 z-40 bg-white border border-zinc-200 shadow-sm rounded-2xl flex items-center justify-between gap-4 px-4 py-2.5">
        <div className="flex items-center gap-2 text-[13px] sm:text-xs min-w-0">
          <span className="w-2 h-2 rounded-full shrink-0 bg-[#267298] animate-pulse" />
          <span className="text-zinc-400 shrink-0">Categories:</span>
          <span className="font-semibold text-zinc-700 shrink-0">{slides.length}</span>
          <DraftBadge show={hasDraft && !hasUnsavedChanges} savedAt={draftSavedAt} />
          {hasUnsavedChanges && (
            <span className="flex items-center gap-1.5 text-[12px] sm:text-[11px] font-medium text-amber-600 bg-amber-50 px-2.5 py-0.5 rounded-md border border-amber-200 shrink-0 animate-in fade-in zoom-in-95 duration-200">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
              Unsaved Changes
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <DraftPublishButtons isPending={isPending} pendingMode={pendingMode} savedSuccess={savedSuccess} savedMode={savedMode} draftDisabled={!hasUnsavedChanges} publishDisabled={!hasUnsavedChanges && !hasDraft} onDraft={() => handleSubmit("draft")} onPublish={() => handleSubmit("publish")} />
        </div>
      </div>

      {/* ── 2. EXPANDABLE CATEGORIES & HOTSPOTS TABLE ─────────── */}
      <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-6 sm:p-8 space-y-6">
        <SectionHeader
          eyebrow="SLIDE CATEGORIES & HOTSPOTS"
          title="Team Categories & Interactive Hotspot Manager"
          description="Manage each category slide in a structured table. Extend any row to configure its group photo banner, interactive visual hotspot pin coordinates, and team members directory."
          action={
            <button
              type="button"
              onClick={handleOpenAddSlide}
              className={BTN_PRIMARY}
            >
              <Plus size={15} />
              Add New Slide
            </button>
          }
        />

        {/* Master Categories Table */}
        <div className="border border-zinc-200/90 rounded-2xl overflow-x-auto shadow-xs bg-white">
          <table className="w-full min-w-[720px] text-left border-collapse">
            <thead>
              <tr className="bg-zinc-50/80 border-b border-zinc-200/80 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                <th className="py-3 px-3 w-14 text-center">#</th>
                <th className="py-3 px-4">Category Name</th>
                <th className="py-3 px-4 hidden md:table-cell">Banner Image</th>
                <th className="py-3 px-4 text-center">Members / Pins</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200/70 text-sm">
              {slides.map((slide, slideIdx) => {
                const isExpanded = !!expandedSlideIds[slide.id];
                const memberCount = slide.members?.length || 0;
                const memberTotalPages = Math.max(1, Math.ceil(memberCount / MEMBERS_PER_PAGE));
                const memberPage = Math.min(memberPages[slide.id] || 1, memberTotalPages);
                const memberPageStart = (memberPage - 1) * MEMBERS_PER_PAGE;

                return (
                  <React.Fragment key={slide.id}>
                    {/* Main Category Row */}
                    <tr
                      onClick={() => toggleExpandSlide(slide.id, slideIdx)}
                      {...getSlideRowProps(slideIdx)}
                      className={`group transition-colors select-none ${
                        isExpanded
                          ? "bg-[#267298]/5 hover:bg-[#267298]/8"
                          : "hover:bg-zinc-50/80"
                      } ${getSlideRowProps(slideIdx).className}`}
                    >
                      {/* Numbering */}
                      <td className="py-3.5 px-3 font-mono text-zinc-400 text-xs text-center font-medium">
                        <div className="flex items-center justify-center gap-1">
                          <GripVertical size={14} className="text-zinc-300 group-hover:text-zinc-500 shrink-0" aria-label="Drag to reorder" />
                          {String(slideIdx + 1).padStart(2, "0")}
                        </div>
                      </td>

                      {/* Category Tag & Quick Info */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <span className="font-semibold text-zinc-900 group-hover:text-[#267298] transition-colors">
                            {slide.tag || `Slide ${slideIdx + 1}`}
                          </span>
                          {isExpanded && (
                            <span className="px-2 py-0.5 rounded-md bg-[#267298]/10 text-[#267298] text-[10px] font-semibold tracking-wide">
                              Active Canvas
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Image Thumbnail (Desktop) */}
                      <td className="py-3.5 px-4 hidden md:table-cell">
                        <div className="flex items-center gap-3">
                          <div className="w-14 h-9 rounded-lg bg-zinc-100 border border-zinc-200 overflow-hidden relative shrink-0 shadow-xs">
                            <Image
                              src={slide.image || "/images/team.png"}
                              alt={slide.tag}
                              fill
                              className="object-cover"
                              unoptimized
                            />
                          </div>
                          <span className="text-xs font-semibold text-emerald-600 flex items-center gap-1">
                            <CheckCircle2 size={13} /> Banner ready
                          </span>
                        </div>
                      </td>

                      {/* Members / Pins Count Badge */}
                      <td className="py-3.5 px-4 text-center">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                          memberCount > 0 
                            ? "bg-zinc-100 text-zinc-700 border border-zinc-200/80" 
                            : "bg-amber-50 text-amber-700 border border-amber-200"
                        }`}>
                          <Users size={12} className={memberCount > 0 ? "text-[#267298]" : "text-amber-500"} />
                          <span>{memberCount} {memberCount === 1 ? 'Pin' : 'Pins'}</span>
                        </span>
                      </td>

                      {/* Row Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                          {/* Quick Edit Tag/Image Modal */}
                          <button
                            type="button"
                            onClick={() => handleOpenEditSlide(slide)}
                            className={BTN_GHOST_EDIT}
                            title="Edit Category Details"
                          >
                            <Pencil size={12} />
                            <span className="hidden sm:inline">Edit</span>
                          </button>

                          {/* Delete Slide */}
                          {slides.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleDeleteSlide(slideIdx)}
                              className={BTN_GHOST_DELETE}
                              title="Delete Slide"
                            >
                              <Trash2 size={12} />
                            </button>
                          )}

                          {/* Extend / Collapse Toggle Button */}
                          <button
                            type="button"
                            onClick={() => toggleExpandSlide(slide.id, slideIdx)}
                            className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-xs font-medium transition-all ml-1 cursor-pointer ${
                              isExpanded
                                ? "bg-zinc-200/80 text-zinc-800 hover:bg-zinc-300/80"
                                : "bg-[#267298]/10 text-[#267298] hover:bg-[#267298]/20"
                            }`}
                          >
                            <span>{isExpanded ? "Collapse" : "Extend"}</span>
                            <ChevronDown size={13} className={`transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                          </button>
                        </div>
                      </td>
                    </tr>

                    {/* ── DROPDOWN EXTENDED SECTION (Hotspot Canvas + Image + Members Table) ── */}
                    {isExpanded && (
                      <tr className="bg-zinc-50/50">
                        <td colSpan={5} className="p-0 border-b border-zinc-200">
                          <div className="p-5 sm:p-7 space-y-6 bg-gradient-to-b from-zinc-50/90 to-white m-3 sm:m-4 rounded-2xl border border-zinc-200 shadow-sm animate-in fade-in slide-in-from-top-2 duration-200">
                            
                            {/* 1. Category Image Configuration & Quick Actions Bar */}
                            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 bg-white border border-zinc-200/90 rounded-xl shadow-xs">
                              <div className="flex flex-col sm:flex-row sm:items-center gap-4 flex-1">
                                <div className="space-y-1 sm:w-72">
                                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                                    Category Tag Name
                                  </label>
                                  <input
                                    type="text"
                                    value={slide.tag}
                                    onChange={(e) => handleUpdateSlideField(slideIdx, "tag", e.target.value)}
                                    placeholder="e.g. Core Leadership & Direction"
                                    className="w-full text-sm font-semibold px-3.5 py-2 border border-zinc-200 rounded-lg bg-zinc-50 focus:bg-white focus:outline-none focus:border-[#267298]"
                                  />
                                </div>

                                <div className="space-y-1 flex-1">
                                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                                    Slide Banner Photo
                                  </label>
                                  <div className="flex items-center justify-between gap-3 px-3 py-1.5 bg-zinc-50 rounded-lg border border-zinc-200">
                                    <div className="flex items-center gap-3 min-w-0">
                                      <div className="w-12 h-8 rounded-md bg-zinc-200 overflow-hidden relative shrink-0 border border-zinc-200 shadow-2xs">
                                        <Image
                                          src={slide.image || "/images/team.png"}
                                          alt={slide.tag || "Slide banner"}
                                          fill
                                          className="object-cover"
                                          unoptimized
                                        />
                                      </div>
                                      <span className="text-xs font-semibold text-emerald-600 flex items-center gap-1">
                                        <CheckCircle2 size={13} /> {slide.image ? "Banner photo ready" : "No banner selected"}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                      <ImageUploadButton
                                        onUpload={(url) => handleUpdateSlideField(slideIdx, "image", url)}
                                        folder="team/slides"
                                        crop={BANNER_CROP}
                                        className="h-8 px-3 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-semibold shadow-2xs gap-1.5"
                                        title="Change Banner Photo"
                                      >
                                        <Upload size={12} className="text-[#267298]" />
                                        <span>Change Banner Photo</span>
                                      </ImageUploadButton>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* 2. Visual Hotspot Pin Placement Canvas */}
                            <div className="space-y-3">
                              <div className="flex items-center justify-between">
                                <div>
                                  <h4 className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
                                    <Sparkles size={16} className="text-[#267298]" />
                                    <span>Interactive Hotspot Canvas ({slide.tag})</span>
                                  </h4>
                                  <p className="text-xs text-zinc-500 mt-0.5">
                                    Click anywhere on the team photo below to place or adjust hotspot pin coordinates (X% and Y%) for each member.
                                  </p>
                                </div>
                              </div>

                              {/* Helper notice if member is being repositioned */}
                              {selectedMemberId && slide.members.some(m => m.id === selectedMemberId) && (
                                <div className="p-3 bg-[#267298]/10 border border-[#267298]/20 rounded-xl flex items-center justify-between text-xs text-[#267298] animate-in fade-in">
                                  <div className="flex items-center gap-2">
                                    <MapPin size={15} />
                                    <span>
                                      <strong>Repositioning Mode:</strong> Click anywhere on the image to update position for{" "}
                                      <strong>{slide.members.find(m => m.id === selectedMemberId)?.name}</strong>.
                                    </span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => setSelectedMemberId(null)}
                                    className="font-semibold underline hover:text-[#1a4f6a] cursor-pointer"
                                  >
                                    Done / Deselect
                                  </button>
                                </div>
                              )}

                              {/* Photo Canvas */}
                              <div className="relative border border-zinc-200 rounded-2xl overflow-hidden bg-zinc-900/5 shadow-inner select-none">
                                <div className="w-full flex items-center justify-center py-4">
                                <div
                                  onClick={(e) => handleCanvasClickForSlide(e, slideIdx)}
                                  className="relative inline-block max-w-full cursor-crosshair group/canvas"
                                >
                                  {/* Canvas wraps the photo exactly so pin percentages match the public site */}
                                  <Image
                                    src={slide.image || "/images/team.png"}
                                    alt={slide.tag || "Team Photo"}
                                    width={1200}
                                    height={800}
                                    style={{ width: "auto", height: "auto", maxHeight: 500, maxWidth: "100%" }}
                                    className="block pointer-events-none"
                                    priority
                                  />

                                  {/* Hotspot Pins Rendered on Top */}
                                  {slide.members.map((member, mIdx) => {
                                    const isSelected = selectedMemberId === member.id;
                                    return (
                                      <div
                                        key={member.id}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setSelectedMemberId(isSelected ? null : member.id);
                                        }}
                                        className={`absolute z-20 -translate-x-1/2 -translate-y-1/2 cursor-pointer transition-transform ${
                                          isSelected ? "scale-125 z-30 ring-4 ring-[#267298]/40 rounded-full" : "hover:scale-110"
                                        }`}
                                        style={{ left: member.x, top: member.y }}
                                        title={`${member.name} (${member.role}) - Click to select/reposition`}
                                      >
                                        <div className={`relative flex items-center justify-center w-6 h-6 sm:w-7 sm:h-7 rounded-full shadow-lg border-2 ${
                                          isSelected ? "bg-[#267298] border-white text-white animate-bounce" : "bg-white/95 border-[#267298] text-[#267298]"
                                        }`}>
                                          <Plus size={14} strokeWidth={3} />
                                        </div>

                                        {/* Pin label badge */}
                                        <div className={`absolute top-full left-1/2 -translate-x-1/2 mt-1 px-2 py-0.5 rounded-md text-[10px] font-semibold whitespace-nowrap shadow-md pointer-events-none ${
                                          isSelected ? "bg-[#267298] text-white" : "bg-zinc-900/90 text-white"
                                        }`}>
                                          {member.name || `Member ${mIdx + 1}`}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                                </div>

                                {/* Canvas Footer Status */}
                                <div className="bg-zinc-50 border-t border-zinc-200 px-4 py-2.5 flex flex-wrap items-center justify-between text-xs text-zinc-500 gap-2">
                                  <div className="flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                                    <span>{slide.members.length} Hotspots Active on this slide</span>
                                  </div>
                                  {selectedMemberId && slide.members.some(m => m.id === selectedMemberId) ? (
                                    <div className="flex items-center gap-2">
                                      <span className="text-[#267298] font-medium">Selected: {slide.members.find(m => m.id === selectedMemberId)?.name}</span>
                                      <button
                                        type="button"
                                        onClick={() => setSelectedMemberId(null)}
                                        className="text-xs text-zinc-500 underline hover:text-zinc-800 ml-2 cursor-pointer"
                                      >
                                        Deselect
                                      </button>
                                    </div>
                                  ) : (
                                    <span className="text-zinc-400">Click a pin to select & move, or click image to add new member</span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* 3. Members List Sub-Table for this Slide */}
                            <div className="space-y-3 pt-2">
                              <div className="flex items-center justify-between">
                                <h4 className="text-sm font-semibold text-zinc-900">
                                  Members Directory for {slide.tag} ({slide.members.length})
                                </h4>
                                <button
                                  type="button"
                                  onClick={() => handleOpenAddMemberForSlide(slideIdx)}
                                  className={BTN_GHOST_EDIT}
                                >
                                  <Plus size={13} />
                                  Add Member
                                </button>
                              </div>

                              <div className="border border-zinc-200 rounded-xl overflow-x-auto shadow-xs bg-white">
                                <table className="w-full min-w-[720px] text-left border-collapse">
                                  <thead>
                                    <tr className="bg-zinc-50 border-b border-zinc-200 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                                      <th className="py-2.5 px-3 w-10 text-center">#</th>
                                      <th className="py-2.5 px-3">Member Info</th>
                                      <th className="py-2.5 px-3">Designation</th>
                                      <th className="py-2.5 px-3">Social</th>
                                      <th className="py-2.5 px-3 text-right">Actions</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-zinc-100 text-sm">
                                    {slide.members.slice(memberPageStart, memberPageStart + MEMBERS_PER_PAGE).map((member, pageIdx) => {
                                      const mIdx = memberPageStart + pageIdx;
                                      const isSelected = selectedMemberId === member.id;
                                      return (
                                        <tr
                                          key={member.id}
                                          {...getMemberRowProps(slideIdx * MEMBER_DND_STRIDE + mIdx)}
                                          className={`group hover:bg-zinc-50/70 transition-colors ${isSelected ? 'bg-[#267298]/5' : ''} ${getMemberRowProps(slideIdx * MEMBER_DND_STRIDE + mIdx).className}`}
                                        >
                                          <td className="py-3 px-3 font-mono text-zinc-400 text-xs text-center">
                                            <div className="flex items-center justify-center gap-1">
                                              <GripVertical size={14} className="text-zinc-300 group-hover:text-zinc-500 shrink-0" aria-label="Drag to reorder" />
                                              {String(mIdx + 1).padStart(2, "0")}
                                            </div>
                                          </td>

                                          {/* Photo & Name */}
                                          <td className="py-3 px-3">
                                            <div className="flex items-center gap-2.5">
                                              <div className="w-8 h-8 rounded-lg bg-zinc-100 border border-zinc-200 overflow-hidden relative shrink-0">
                                                <Image
                                                  src={member.photo || "/images/mhd.png"}
                                                  alt={member.name}
                                                  fill
                                                  className="object-cover"
                                                  unoptimized
                                                />
                                              </div>
                                              <div>
                                                <div className="font-semibold text-zinc-900 text-sm">{member.name || "Unnamed"}</div>
                                              </div>
                                            </div>
                                          </td>

                                          {/* Role */}
                                          <td className="py-3 px-3">
                                            <span className="text-xs font-medium text-[#205e78] bg-[#205e78]/8 px-2 py-0.5 rounded-md">
                                              {member.role || "No Role"}
                                            </span>
                                          </td>

                                          {/* Social */}
                                          <td className="py-3 px-3">
                                            {getMemberSocial(member).url ? (
                                              <a
                                                href={getMemberSocial(member).url}
                                                target="_blank"
                                                rel="noreferrer"
                                                title={getSocialPlatformLabel(getMemberSocial(member).platform)}
                                                className="inline-flex items-center gap-1.5 text-xs text-[#1D5172] hover:underline"
                                              >
                                                <SocialIcon platform={getMemberSocial(member).platform} className="w-4 h-4" />
                                                <span>Profile</span>
                                                <ExternalLink size={11} />
                                              </a>
                                            ) : (
                                              <span className="text-xs text-zinc-400">None</span>
                                            )}
                                          </td>

                                          {/* Actions */}
                                          <td className="py-3 px-3 text-right">
                                            <div className="flex items-center justify-end gap-1">
                                              <button
                                                type="button"
                                                onClick={() => handleOpenEditMember(member, slideIdx)}
                                                className={BTN_GHOST_EDIT}
                                              >
                                                <Pencil size={11} />
                                                Edit
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => handleDeleteMember(member.id, slideIdx)}
                                                className={BTN_GHOST_DELETE}
                                              >
                                                <Trash2 size={11} />
                                              </button>
                                            </div>
                                          </td>
                                        </tr>
                                      );
                                    })}

                                    {slide.members.length === 0 && (
                                      <tr>
                                        <td colSpan={5} className="py-8 text-center text-zinc-400">
                                          <Users size={24} className="mx-auto text-zinc-300 mb-2" />
                                          <p className="text-xs font-medium text-zinc-700">No members in this category yet</p>
                                          <p className="text-[11px] text-zinc-400 mt-0.5">Click directly on the photo above or use "Add Member" to pin someone.</p>
                                        </td>
                                      </tr>
                                    )}
                                  </tbody>
                                </table>
                              </div>

                              <AdminPagination
                                currentPage={memberPage}
                                totalPages={memberTotalPages}
                                onPageChange={(p) => setMemberPages(prev => ({ ...prev, [slide.id]: p }))}
                                className="flex items-center justify-between gap-3 pt-1"
                              />
                            </div>

                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}

              {slides.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-zinc-400">
                    <Layers size={32} className="mx-auto text-zinc-300 mb-2" />
                    <p className="text-sm font-medium text-zinc-700">No categories created yet</p>
                    <button
                      type="button"
                      onClick={handleOpenAddSlide}
                      className={`mt-3 ${BTN_PRIMARY}`}
                    >
                      <Plus size={14} />
                      Add First Category
                    </button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── MODAL: ADD / EDIT TEAM MEMBER ────────────────── */}
      {isMemberModalOpen && editingMember && (
        <div className="fixed inset-0 z-[99999] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-zinc-100 max-w-xl w-full overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="p-6 border-b border-zinc-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-zinc-900">
                  {memberModalMode === "add" ? "Add Team Member" : "Edit Team Member"}
                </h3>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Category: <span className="font-semibold text-[#267298]">{slides[modalTargetSlideIndex]?.tag || "Selected Slide"}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => { setIsMemberModalOpen(false); setEditingMember(null); }}
                className="p-1 rounded-lg text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Form Content */}
            <div className="p-6 overflow-y-auto space-y-5 flex-1">
              {/* Member Photo Upload & Preview */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600">
                  Member Photo
                </label>
                {editingMember.photo ? (
                  <div className="p-3 bg-zinc-50 rounded-xl border border-zinc-200 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-14 h-14 rounded-xl bg-white border border-zinc-200 overflow-hidden relative shrink-0 shadow-xs">
                        <Image
                          src={editingMember.photo}
                          alt={editingMember.name || "Preview"}
                          fill
                          className="object-cover"
                          unoptimized
                        />
                      </div>
                      <span className="text-xs font-semibold text-emerald-600 flex items-center gap-1.5">
                        <CheckCircle2 size={13} /> Photo ready
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <ImageUploadButton
                        onUpload={(url) => setEditingMember({ ...editingMember, photo: url })}
                        folder="team/members"
                        crop={MEMBER_CROP}
                        className="h-8 px-3 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-semibold shadow-2xs gap-1.5"
                        title="Change Photo"
                      >
                        <Upload size={12} className="text-[#267298]" />
                        <span>Change Photo</span>
                      </ImageUploadButton>
                      <button
                        type="button"
                        onClick={() => setEditingMember({ ...editingMember, photo: "" })}
                        className="w-8 h-8 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center transition-colors cursor-pointer"
                        title="Remove Photo"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <ImageUploadButton
                    onUpload={(url) => setEditingMember({ ...editingMember, photo: url })}
                    folder="team/members"
                    crop={MEMBER_CROP}
                    className="w-full h-24 rounded-xl border-2 border-dashed border-zinc-200 hover:border-[#267298] bg-zinc-50 hover:bg-[#267298]/5 flex flex-col items-center justify-center gap-1 text-zinc-600 transition-all cursor-pointer"
                    title="Upload Member Photo"
                  >
                    <UploadCloud size={20} className="text-[#267298]" />
                    <span className="text-xs font-semibold text-zinc-700">Click to upload avatar / member photo</span>
                    <span className="text-[11px] text-zinc-400">WebP, PNG, JPEG automatically compressed</span>
                  </ImageUploadButton>
                )}
                <AltTextField
                  className="pt-2"
                  label="Member Photo Alt Text"
                  placeholder="e.g. Portrait of Sara Al Nuaimi, Head of Production"
                  value={editingMember.photoAlt || ""}
                  onChange={(val) => setEditingMember({ ...editingMember, photoAlt: val })}
                />
              </div>

              {/* Name & Role */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600">
                    Full Name <span className="text-red-500 font-bold">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editingMember.name}
                    onChange={(e) => {
                      if (memberModalErrors.name) setMemberModalErrors((prev) => ({ ...prev, name: undefined }));
                      setEditingMember({ ...editingMember, name: e.target.value });
                    }}
                    placeholder="e.g. Mohammed Ibrahim"
                    className={`w-full text-sm px-3.5 py-2.5 border rounded-xl focus:outline-none bg-zinc-50 focus:bg-white transition-all ${
                      memberModalErrors.name
                        ? "border-red-400 ring-2 ring-red-400/20"
                        : "border-zinc-200 focus:border-[#267298] focus:ring-2 focus:ring-[#267298]/15"
                    }`}
                  />
                  {memberModalErrors.name && (
                    <p className="text-xs text-red-500 font-medium">{memberModalErrors.name}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600">
                    Role / Position <span className="text-red-500 font-bold">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editingMember.role}
                    onChange={(e) => {
                      if (memberModalErrors.role) setMemberModalErrors((prev) => ({ ...prev, role: undefined }));
                      setEditingMember({ ...editingMember, role: e.target.value });
                    }}
                    placeholder="e.g. Creative Director"
                    className={`w-full text-sm px-3.5 py-2.5 border rounded-xl focus:outline-none bg-zinc-50 focus:bg-white transition-all ${
                      memberModalErrors.role
                        ? "border-red-400 ring-2 ring-red-400/20"
                        : "border-zinc-200 focus:border-[#267298] focus:ring-2 focus:ring-[#267298]/15"
                    }`}
                  />
                  {memberModalErrors.role && (
                    <p className="text-xs text-red-500 font-medium">{memberModalErrors.role}</p>
                  )}
                </div>
              </div>

              {/* Social Media Profile */}
              <CustomSelect
                label="Social Media"
                value={editingMember.socialPlatform || ""}
                placeholder="Select a platform"
                error={memberModalErrors.social}
                onChange={(val) => {
                  setMemberModalErrors((prev) => ({ ...prev, social: undefined }));
                  setEditingMember({ ...editingMember, socialPlatform: val as SocialPlatform });
                }}
                options={SOCIAL_PLATFORMS.map((p) => ({
                  value: p.value,
                  label: p.label,
                  description: p.description,
                  icon: <SocialLineIcon platform={p.value} size={18} />,
                }))}
                variant="modal"
                size="md"
                // Open upward: the modal body scrolls, so a downward menu would be clipped by the footer
                menuClassName="!top-auto bottom-full !mt-0 mb-1.5"
              />

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600">
                  {getSocialPlatformLabel(getMemberSocial(editingMember).platform)} Profile URL
                </label>
                <input
                  type="text"
                  value={editingMember.socialUrl ?? editingMember.linkedin ?? ""}
                  onChange={(e) => setEditingMember({ ...editingMember, socialUrl: e.target.value, linkedin: undefined })}
                  placeholder={SOCIAL_PLATFORMS.find((p) => p.value === getMemberSocial(editingMember).platform)?.placeholder}
                  className="w-full text-xs font-mono px-3.5 py-2.5 border border-zinc-200 rounded-xl focus:outline-none focus:border-[#267298] bg-zinc-50 focus:bg-white"
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-5 border-t border-zinc-100 bg-zinc-50 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => { setIsMemberModalOpen(false); setEditingMember(null); }}
                className={BTN_SECONDARY}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveMemberModal}
                className={BTN_PRIMARY}
              >
                {memberModalMode === "add" ? "Add to Category" : "Update Member"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: ADD / EDIT SLIDE ──────────────────────── */}
      {isSlideModalOpen && editingSlide && (
        <div className="fixed inset-0 z-[99999] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-zinc-100 max-w-lg w-full overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="p-6 border-b border-zinc-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-zinc-900">
                  {slideModalMode === "add" ? "Add New Category Slide" : "Edit Category Slide"}
                </h3>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Configure tag label and high-resolution team banner image.
                </p>
              </div>
              <button
                type="button"
                onClick={() => { setIsSlideModalOpen(false); setEditingSlide(null); }}
                className="p-1 rounded-lg text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Form */}
            <div className="p-6 overflow-y-auto space-y-5 flex-1">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600">
                  Category Tag / Slide Title <span className="text-red-500 font-bold">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editingSlide.tag}
                  onChange={(e) => {
                    if (slideModalErrors.tag) setSlideModalErrors({});
                    setEditingSlide({ ...editingSlide, tag: e.target.value });
                  }}
                  placeholder="e.g. Core Leadership & Direction"
                  className={`w-full text-sm px-3.5 py-2.5 border rounded-xl focus:outline-none bg-zinc-50 focus:bg-white transition-all ${
                    slideModalErrors.tag
                      ? "border-red-400 ring-2 ring-red-400/20"
                      : "border-zinc-200 focus:border-[#267298] focus:ring-2 focus:ring-[#267298]/15"
                  }`}
                />
                {slideModalErrors.tag && (
                  <p className="text-xs text-red-500 font-medium">{slideModalErrors.tag}</p>
                )}
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600">
                  Group Team Photo *
                </label>
                {editingSlide.image ? (
                  <div className="space-y-2">
                    <div className="w-full aspect-[2.2/1] rounded-xl bg-zinc-100 border border-zinc-200 overflow-hidden relative shadow-xs">
                      <Image
                        src={editingSlide.image}
                        alt={editingSlide.tag || "Slide preview"}
                        fill
                        className="object-cover"
                        unoptimized
                      />
                    </div>
                    <div className="p-3 bg-zinc-50 rounded-xl border border-zinc-200 flex items-center justify-between">
                      <span className="text-xs font-semibold text-emerald-600 flex items-center gap-1.5">
                        <CheckCircle2 size={13} /> Photo ready
                      </span>
                      <div className="flex items-center gap-2">
                        <ImageUploadButton
                          onUpload={(url) => setEditingSlide({ ...editingSlide, image: url })}
                          folder="team/slides"
                          crop={BANNER_CROP}
                          className="h-8 px-3 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-semibold shadow-2xs gap-1.5"
                          title="Change Photo"
                        >
                          <Upload size={12} className="text-[#267298]" />
                          <span>Change Photo</span>
                        </ImageUploadButton>
                        <button
                          type="button"
                          onClick={() => setEditingSlide({ ...editingSlide, image: "" })}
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
                    onUpload={(url) => setEditingSlide({ ...editingSlide, image: url })}
                    folder="team/slides"
                    crop={BANNER_CROP}
                    className="w-full h-32 rounded-xl border-2 border-dashed border-zinc-200 hover:border-[#267298] bg-zinc-50 hover:bg-[#267298]/5 flex flex-col items-center justify-center gap-2 text-zinc-600 transition-all cursor-pointer"
                    title="Upload Banner Photo"
                  >
                    <UploadCloud size={24} className="text-[#267298]" />
                    <span className="text-xs font-semibold text-zinc-700">Click to upload group team banner photo</span>
                    <span className="text-[11px] text-zinc-400">WebP, PNG, JPEG automatically compressed</span>
                  </ImageUploadButton>
                )}
                <AltTextField
                  className="mt-3"
                  label="Group Photo Alt Text"
                  value={editingSlide.imageAlt || ""}
                  onChange={(val) => setEditingSlide({ ...editingSlide, imageAlt: val })}
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-5 border-t border-zinc-100 bg-zinc-50 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => { setIsSlideModalOpen(false); setEditingSlide(null); }}
                className={BTN_SECONDARY}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveSlideModal}
                className={BTN_PRIMARY}
              >
                {slideModalMode === "add" ? "Create Slide" : "Save Slide"}
              </button>
            </div>
          </div>
        </div>
      )}

    </form>
  );
}
