"use client";

import AdminPagination from "@/components/admin/AdminPagination";
import React, { useState, useTransition, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Layers,
  GripVertical,
  Video,
  ExternalLink,
  Sparkles,
  Search,
} from "lucide-react";
import { ServiceOfferingItem, DEFAULT_SERVICES } from "@/data/services-catalog";
import { saveServicesOfferings } from "./actions";
import { isVideoSource, resolveVideoSource } from "@/lib/media/video";
import { stripHtmlAndEntities } from "@/lib/text/richText";
import { useDragReorder, arrayMove } from "@/hooks/useDragReorder";
import PageFlipZones from "@/components/admin/PageFlipZones";

/* ─────────────────────────────────────────────────────────────
    THUMBNAIL RENDERER (SUPPORTS VIDEO & IMAGE)
───────────────────────────────────────────────────────────── */
function ServiceTableThumbnail({ service }: { service: ServiceOfferingItem }) {
  const [imgFailed, setImgFailed] = useState(false);

  const rawVideo = (service.video || "").trim();
  const rawImage = (service.image || "").trim();

  // 1. If video is present, render video preview / thumbnail (matching frontend behavior)
  if (rawVideo && isVideoSource(rawVideo)) {
    const vInfo = resolveVideoSource(rawVideo);

    if (vInfo.thumbnailUrl) {
      return (
        <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-zinc-900 shrink-0 border border-zinc-200/80 shadow-xs flex items-center justify-center group-hover:border-[#267298]/30 transition-all">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={vInfo.thumbnailUrl}
            alt={stripHtmlAndEntities(service.titlePrimary) || ""}
            className="w-full h-full object-cover"
            onError={() => setImgFailed(true)}
          />
          <span className="absolute bottom-1 right-1 p-0.5 rounded bg-black/70 text-white text-[9px] sm:text-[8px] pointer-events-none">
            <Video size={10} />
          </span>
        </div>
      );
    }

    if (vInfo.type === "project" || vInfo.type === "direct") {
      const videoSrc = vInfo.normalizedUrl.includes("#t=")
        ? vInfo.normalizedUrl
        : `${vInfo.normalizedUrl}#t=0.5`;

      return (
        <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-zinc-900 shrink-0 border border-zinc-200/80 shadow-xs flex items-center justify-center group-hover:border-[#267298]/30 transition-all">
          <video
            src={videoSrc}
            preload="metadata"
            muted
            playsInline
            className="w-full h-full object-cover pointer-events-none"
          />
          <span className="absolute bottom-1 right-1 p-0.5 rounded bg-black/70 text-white text-[9px] sm:text-[8px] pointer-events-none">
            <Video size={10} />
          </span>
        </div>
      );
    }
  }

  // 2. If image is available
  if (rawImage && !imgFailed) {
    return (
      <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-zinc-100 shrink-0 border border-zinc-200/80 shadow-xs flex items-center justify-center group-hover:border-[#267298]/30 transition-all">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={rawImage}
          alt={stripHtmlAndEntities(service.titlePrimary) || ""}
          className="w-full h-full object-cover"
          onError={() => setImgFailed(true)}
        />
      </div>
    );
  }

  // 3. Fallback placeholder icon
  return (
    <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-zinc-100 shrink-0 border border-zinc-200/80 shadow-xs flex items-center justify-center text-zinc-400 group-hover:border-[#267298]/30 transition-all">
      <Layers size={18} className="text-zinc-400" />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
    DESIGN TOKENS (PIXELOGIK ADMIN BLUEPRINT)
───────────────────────────────────────────────────────────── */
const BTN_PRIMARY =
  "inline-flex items-center gap-2 h-9 px-4 bg-[#267298] text-white text-[15px] sm:text-sm font-medium rounded-xl hover:bg-[#1a4f6a] transition-all active:scale-95 shrink-0 shadow-sm cursor-pointer disabled:opacity-50";
const BTN_SECONDARY =
  "inline-flex items-center gap-2 h-9 px-4 text-[15px] sm:text-sm font-medium text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all active:scale-95 shrink-0 cursor-pointer";
const BTN_GHOST_EDIT =
  "inline-flex items-center gap-1.5 h-8 px-3 text-[13px] sm:text-xs font-medium text-[#267298] border border-[#267298]/20 rounded-lg hover:bg-[#267298]/5 transition-all active:scale-95 cursor-pointer";
const BTN_GHOST_DELETE =
  "inline-flex items-center gap-1.5 h-8 px-3 text-[13px] sm:text-xs font-medium text-red-600 border border-red-100 rounded-lg hover:bg-red-50 transition-all active:scale-95 cursor-pointer";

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

interface ServicesManagerProps {
  initialServices?: ServiceOfferingItem[];
}

export default function ServicesManager({ initialServices = DEFAULT_SERVICES }: ServicesManagerProps) {
  const router = useRouter();
  const [services, setServices] = useState<ServiceOfferingItem[]>(
    initialServices && initialServices.length > 0 ? initialServices : DEFAULT_SERVICES
  );
  const [mounted, setMounted] = useState(false);
  const [isPending, startTransition] = useTransition();

  // Search & Pagination States
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Add Service Modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newShortTitle, setNewShortTitle] = useState("");
  const [newSecondary, setNewSecondary] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [isSlugManual, setIsSlugManual] = useState(false);
  const [addModalError, setAddModalError] = useState<string>("");

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleTitleChange = (val: string) => {
    setNewTitle(val);
    if (addModalError) setAddModalError("");
    if (!isSlugManual) {
      const generated = val
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-");
      setNewSlug(generated);
    }
  };

  const saveAndSync = (updatedList: ServiceOfferingItem[]) => {
    setServices(updatedList);
    startTransition(async () => {
      const cleanedServices = updatedList.map((item) => ({
        ...item,
        id: item.id.trim().toLowerCase().replace(/[^a-z0-9-_]/g, "-"),
        tags: Array.isArray(item.tags) ? item.tags : [],
        image: item.image || "",
      }));

      const res = await saveServicesOfferings(cleanedServices);
      if (!res.success) {
        alert("Failed to save services: " + (res.error || "Unknown error"));
      }
    });
  };

  const handleCreateNewService = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = newTitle.trim();
    if (!cleanTitle) {
      setAddModalError("Please provide a valid service name.");
      return;
    }

    const finalSlug = (newSlug.trim() || cleanTitle).toLowerCase().replace(/[^a-z0-9-_]/g, "-");
    if (!finalSlug) {
      setAddModalError("Please provide a valid service name or slug.");
      return;
    }

    // Check if slug already exists
    if (services.some((s) => s.id === finalSlug)) {
      setAddModalError(`A service with the slug "${finalSlug}" already exists. Please choose a different slug.`);
      return;
    }

    setAddModalError("");

    const newService: ServiceOfferingItem = {
      id: finalSlug,
      titlePrimary: cleanTitle,
      titleSecondary: newSecondary.trim(),
      shortTitle: newShortTitle.trim() || cleanTitle,
      tag: "",
      description: "",
      highlightPhrase: "",
      tags: [],
      image: "",
      video: "",
      cta: cleanTitle ? `Explore ${cleanTitle}` : "",
      ctaLink: `/services/${finalSlug}`,
    };

    const nextList = [newService, ...services];
    saveAndSync(nextList);
    setIsAddModalOpen(false);
    setNewTitle("");
    setNewShortTitle("");
    setNewSecondary("");
    setNewSlug("");
    setIsSlugManual(false);
    setAddModalError("");

    // Route immediately to dedicated edit page
    router.push(`/admin/services/${finalSlug}`);
  };

  const deleteService = (index: number) => {
    const item = services[index];
    const itemTitle = stripHtmlAndEntities(item?.titlePrimary) || "this service";
    if (confirm(`Are you sure you want to delete "${itemTitle}"?`)) {
      const nextList = services.filter((_, idx) => idx !== index);
      saveAndSync(nextList);
    }
  };

  const { getRowProps, getFlipZoneProps, getFlipButtonClass, isDragging, flipHover } = useDragReorder(
    (from, to) => {
      const updated = arrayMove(services, from, to);
      if (updated !== services) saveAndSync(updated);
    },
    (dir) => setCurrentPage((p) => (dir === "prev" ? Math.max(1, p - 1) : Math.min(totalPages, p + 1)))
  );

  // Filtered & Paginated items
  const filteredServices = services.filter((s) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      (s.titlePrimary && s.titlePrimary.toLowerCase().includes(q)) ||
      (s.titleSecondary && s.titleSecondary.toLowerCase().includes(q)) ||
      (s.id && s.id.toLowerCase().includes(q)) ||
      (s.tag && s.tag.toLowerCase().includes(q))
    );
  });

  const totalPages = Math.ceil(filteredServices.length / itemsPerPage) || 1;
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * itemsPerPage;
  const paginatedServices = filteredServices.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div className="space-y-8 pb-16 animate-in fade-in duration-300">
      {/* ── PAGE HEADER ─────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 mb-1">Content Management</p>
          <h1 className="text-[20px] sm:text-2xl font-semibold text-zinc-900 tracking-tight">Services CMS</h1>
          <p className="text-[15px] sm:text-sm text-zinc-500 mt-1">
            Manage media production service cards, deliverable tags, cover images, and slugs displayed across the website.
          </p>
        </div>
      </div>

      {/* ── SECTION 1: SERVICE OFFERINGS ─────────────────────── */}
      <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-6">
        <SectionHeader
          eyebrow="Section 1 • Service Offerings"
          title="Service Offerings & Deliverables"
          description="Click Edit on any service to customize its catalog card and all inner page contents (Hero, Intro, What We Do, Projects Grid, FAQs, and Inquiry Banner)."
          action={
            <button
              type="button"
              onClick={() => {
                setNewTitle("");
                setNewSecondary("");
                setNewSlug("");
                setIsSlugManual(false);
                setIsAddModalOpen(true);
              }}
              className={BTN_PRIMARY}
            >
              <Plus size={15} strokeWidth={2.5} />
              <span>Add Service Offering</span>
            </button>
          }
        />

        {/* Search & Filter Bar */}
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
              placeholder="Search services by title or slug…"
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
            Showing {filteredServices.length} {filteredServices.length === 1 ? "service" : "services"}
          </div>
        </div>

        <PageFlipZones
          isDragging={isDragging}
          flipHover={flipHover}
          getFlipZoneProps={getFlipZoneProps}
          page={safeCurrentPage}
          totalPages={totalPages}
        />

        {/* Services Table */}
        <div className="border border-zinc-100 rounded-xl overflow-x-auto shadow-xs">
          <table className="w-full min-w-[720px] text-left text-[13px] sm:text-xs border-collapse">
            <thead>
              <tr className="bg-zinc-50/50 border-b border-zinc-100">
                <th className="py-3.5 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 text-center w-14">
                  #
                </th>
                <th className="py-3.5 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
                  Service Offering
                </th>
                <th className="py-3.5 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 text-center w-40">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-50 bg-white">
              {paginatedServices.map((service, pageIdx) => {
                const actualIndex = services.findIndex((s) => s.id === service.id);
                const rowDnd = getRowProps(actualIndex);
                return (
                  <tr
                    key={service.id || pageIdx}
                    {...rowDnd}
                    className={`hover:bg-zinc-50/60 transition-colors group ${rowDnd.className}`}
                  >
                    {/* Index Number */}
                    <td className="py-4 px-4 text-center font-mono font-medium text-zinc-400 text-[13px] sm:text-xs">
                      <div className="flex items-center justify-center gap-1">
                        <GripVertical size={14} className="text-zinc-300 group-hover:text-zinc-500 shrink-0" aria-label="Drag to reorder" />
                        {String(actualIndex + 1).padStart(2, "0")}
                      </div>
                    </td>

                    {/* Service Info */}
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3.5">
                        <ServiceTableThumbnail service={service} />
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-semibold text-zinc-900 text-[13px] sm:text-xs">
                              {stripHtmlAndEntities(service.titlePrimary) || "Untitled Service"}
                            </span>
                            {service.titleSecondary && (
                              <span className="text-zinc-400 text-[12px] sm:text-[11px] font-normal">
                                {stripHtmlAndEntities(service.titleSecondary)}
                              </span>
                            )}
                          </div>
                          <div className="pt-0.5 flex items-center gap-2">
                            <span className="font-mono text-[11px] sm:text-[10px] text-zinc-400">
                              /services/{service.id}
                            </span>
                            {service.tag && (
                              <span className="px-1.5 py-0.2 rounded bg-zinc-100 text-zinc-500 text-[10px] sm:text-[9px] font-medium">
                                {service.tag}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Actions & Reorder */}
                    <td className="py-4 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <Link
                          href={`/admin/services/${service.id}`}
                          className={BTN_GHOST_EDIT}
                          title="Edit service catalog card & inner page"
                        >
                          <Pencil size={12} />
                          Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() => deleteService(actualIndex)}
                          className={BTN_GHOST_DELETE}
                          title="Delete service"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredServices.length === 0 && (
                <tr>
                  <td colSpan={3} className="py-16 text-center">
                    <Layers size={36} className="mx-auto text-zinc-300 mb-3" strokeWidth={1.5} />
                    <p className="text-[15px] sm:text-sm font-semibold text-zinc-900">
                      {searchQuery ? "No matching services found" : "No service offerings found"}
                    </p>
                    <p className="text-[13px] sm:text-xs text-zinc-500 mt-1">
                      {searchQuery ? "Try refining your search terms" : "Click 'Add Service Offering' to create one."}
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {/* Pagination Controls */}
          <AdminPagination
            currentPage={safeCurrentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            prevProps={getFlipZoneProps("prev")}
            nextProps={getFlipZoneProps("next")}
            prevClassName={getFlipButtonClass("prev")}
            nextClassName={getFlipButtonClass("next")}
          />
        </div>
      </div>

      {/* ── MODAL: ADD NEW SERVICE CATEGORY ──────────────────── */}
      {mounted && isAddModalOpen && (
        <div className="fixed inset-0 z-[999999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl border border-zinc-100 max-w-md w-full overflow-hidden animate-in zoom-in-95 duration-150 flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100 bg-white">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#267298]/10 text-[#267298] flex items-center justify-center">
                  <Sparkles size={15} />
                </div>
                <div>
                  <h3 className="text-[15px] sm:text-sm font-semibold text-zinc-900">Create Service Offering</h3>
                  <p className="text-[12px] sm:text-[11px] text-zinc-400">Set up a new service category and inner page</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="text-zinc-400 hover:text-zinc-700 p-1.5 rounded-lg hover:bg-zinc-100 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateNewService}>
              <div className="p-6 space-y-4 text-[13px] sm:text-xs">
                {addModalError && (
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium animate-in fade-in">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 shrink-0" />
                    <span>{addModalError}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="font-semibold text-zinc-700 block">
                    Service Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    placeholder="e.g. Drone Cinematography"
                    className={`w-full px-3.5 py-2.5 bg-zinc-50 border rounded-xl text-[13px] sm:text-xs focus:bg-white focus:outline-none ${
                      addModalError && !newTitle.trim()
                        ? "border-red-400 ring-2 ring-red-400/20"
                        : "border-zinc-200 focus:ring-2 focus:ring-[#267298]/15 focus:border-[#267298]"
                    }`}
                  />
                  <p className="text-[12px] sm:text-[11px] text-zinc-400">Primary headline title for the service</p>
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-zinc-700 block">Short Title (Card Thumbnail Label)</label>
                  <input
                    type="text"
                    value={newShortTitle}
                    onChange={(e) => setNewShortTitle(e.target.value)}
                    placeholder="e.g. Drone Video (optional, defaults to Service Name)"
                    className="w-full px-3.5 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-[13px] sm:text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#267298]/15 focus:border-[#267298]"
                  />
                  <p className="text-[12px] sm:text-[11px] text-zinc-400">Short title displayed below number on small service cards</p>
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-zinc-700 block">Secondary Title / Region</label>
                  <input
                    type="text"
                    value={newSecondary}
                    onChange={(e) => setNewSecondary(e.target.value)}
                    placeholder="e.g. in UAE or in Abu Dhabi"
                    className="w-full px-3.5 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-[13px] sm:text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#267298]/15 focus:border-[#267298]"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="font-semibold text-zinc-700 block">
                      URL Slug <span className="text-red-500">*</span>
                    </label>
                    {!isSlugManual && (
                      <button
                        type="button"
                        onClick={() => setIsSlugManual(true)}
                        className="text-[11px] sm:text-[10px] text-[#267298] hover:underline"
                      >
                        Customize Slug
                      </button>
                    )}
                  </div>
                  <div className="relative flex items-center">
                    <span className="absolute left-3 text-zinc-400 font-mono text-[12px] sm:text-[11px]">/services/</span>
                    <input
                      type="text"
                      required
                      value={newSlug}
                      onChange={(e) => {
                        setIsSlugManual(true);
                        setNewSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, "-"));
                      }}
                      placeholder="drone-cinematography"
                      className="w-full pl-[70px] pr-3.5 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-[13px] sm:text-xs font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#267298]/15 focus:border-[#267298]"
                    />
                  </div>
                </div>
              </div>

              <div className="px-6 py-4 bg-zinc-50 border-t border-zinc-100 flex items-center justify-end gap-3">
                <button type="button" onClick={() => setIsAddModalOpen(false)} className={BTN_SECONDARY}>
                  Cancel
                </button>
                <button type="submit" disabled={isPending} className={BTN_PRIMARY}>
                  <Plus size={14} />
                  <span>Create &amp; Edit Page</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
