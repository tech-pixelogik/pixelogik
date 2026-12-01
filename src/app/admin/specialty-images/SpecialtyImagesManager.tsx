"use client";

import { useMemo, useState, useTransition } from "react";
import { useUnsavedGuard } from "@/components/admin/UnsavedChangesGuard";
import { Check, ImageOff, Save, X } from "lucide-react";
import AdminPagination from "@/components/admin/AdminPagination";
import { arrayMove, useDragReorder } from "@/hooks/useDragReorder";
import { saveSpecialtyImages } from "./actions";
import { PortfolioShowcaseItem } from "@/data/portfolio-defaults";
import { resolveItemMedia } from "@/lib/media/video";
import { stripHtmlAndEntities } from "@/lib/text/richText";
import { DEFAULT_SPECIALTY_IMAGES, SPECIALTY_IMAGE_SLOTS } from "@/types/specialtyImages";

const BTN_PRIMARY =
  "inline-flex items-center gap-2 h-9 px-4 bg-[#267298] text-white text-[15px] sm:text-sm font-medium rounded-xl hover:bg-[#1a4f6a] transition-all active:scale-95 shrink-0 shadow-sm disabled:opacity-50 cursor-pointer";
const BTN_PRIMARY_SUCCESS =
  "inline-flex items-center gap-2 h-9 px-4 bg-emerald-600 text-white text-[15px] sm:text-sm font-medium rounded-xl hover:bg-emerald-700 transition-all active:scale-95 shrink-0 shadow-sm cursor-pointer";
const BTN_SECONDARY =
  "inline-flex items-center gap-2 h-9 px-4 text-[15px] sm:text-sm font-medium text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all active:scale-95 shrink-0 cursor-pointer";

const CATEGORIES = ["All", "Photography", "Videos", "Ai Creatives", "Productions"];

function SectionHeader({ eyebrow, title, description }: { eyebrow: string; title: string; description?: string }) {
  return (
    <div className="pb-6 border-b border-zinc-100">
      <p className="text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 mb-1">{eyebrow}</p>
      <h2 className="text-[18px] sm:text-lg font-semibold text-zinc-900">{title}</h2>
      {description && <p className="text-[14px] sm:text-sm text-zinc-500 mt-1 max-w-2xl">{description}</p>}
    </div>
  );
}

interface PickableImage {
  src: string;
  title: string;
  category: string;
}

interface SpecialtyImagesManagerProps {
  initialImages: string[];
  portfolioItems: PortfolioShowcaseItem[];
}

const PICKER_PAGE_SIZE = 15;

export default function SpecialtyImagesManager({ initialImages, portfolioItems }: SpecialtyImagesManagerProps) {
  const [selected, setSelected] = useState<string[]>(initialImages);
  const [activeCategory, setActiveCategory] = useState("All");
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [isPending, startTransition] = useTransition();

  // One tile per distinct image; video items contribute their poster image
  const pickable = useMemo(() => {
    const seen = new Set<string>();
    const list: PickableImage[] = [];
    portfolioItems.forEach((item) => {
      const src = resolveItemMedia(item).imageUrl;
      if (!src || seen.has(src)) return;
      seen.add(src);
      list.push({
        src,
        title: stripHtmlAndEntities(item.title || "") || "Untitled",
        category: item.category,
      });
    });
    return list;
  }, [portfolioItems]);

  const titleBySrc = useMemo(
    () => new Map(pickable.map((p) => [p.src, p.title])),
    [pickable]
  );

  const visible = activeCategory === "All"
    ? pickable
    : pickable.filter((p) => {
        if (activeCategory === "Productions") {
          return p.category === "Productions" || p.category === "High-end productions";
        }
        return p.category === activeCategory;
      });

  const [pickerPage, setPickerPage] = useState(1);
  const totalPickerPages = Math.max(1, Math.ceil(visible.length / PICKER_PAGE_SIZE));
  const safePickerPage = Math.min(pickerPage, totalPickerPages);
  const pagedVisible = visible.slice((safePickerPage - 1) * PICKER_PAGE_SIZE, safePickerPage * PICKER_PAGE_SIZE);

  const updateSelection = (next: string[]) => {
    setSelected(next);
    setHasUnsavedChanges(true);
    setSavedSuccess(false);
  };

  const toggle = (src: string) => {
    updateSelection(selected.includes(src) ? selected.filter((s) => s !== src) : [...selected, src]);
  };

  const { getRowProps } = useDragReorder((from, to) => updateSelection(arrayMove(selected, from, to)));

  useUnsavedGuard({ dirty: hasUnsavedChanges, isPending, onSave: () => handleSave() });

  const handleSave = () => {
    startTransition(async () => {
      const result = await saveSpecialtyImages(selected);
      if (result && !result.success) {
        alert("Failed to save images: " + (result.error || "Unknown error"));
        return;
      }
      setHasUnsavedChanges(false);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3500);
    });
  };

  const usingDefaults = selected.length === 0;
  const previewImages = usingDefaults ? DEFAULT_SPECIALTY_IMAGES : selected;

  return (
    <div className="space-y-8 pb-16 animate-in fade-in duration-300">
      {/* ── PAGE HEADER ─────────────────────────────────────── */}
      <div>
        <p className="text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 mb-1">Content Management</p>
        <h1 className="text-[20px] sm:text-2xl font-semibold text-zinc-900 tracking-tight">Specialty Section Images</h1>
        <p className="text-[15px] sm:text-sm text-zinc-500 mt-1 max-w-3xl">
          Pick the floating images shown around the &ldquo;Looking for something specific?&rdquo; section on the Homepage and Careers page. Images come from your Portfolio.
        </p>
      </div>

      {/* ── STICKY TOOLBAR ──────────────────────────────────── */}
      <div className="sticky top-3 z-40 bg-white border border-zinc-200 shadow-sm rounded-2xl flex items-center justify-between gap-4 px-4 py-2.5">
        <div className="flex items-center gap-2 text-[13px] sm:text-xs min-w-0">
          <span className="w-2 h-2 rounded-full shrink-0 bg-[#267298] animate-pulse" />
          <span className="text-zinc-400 shrink-0">Selected:</span>
          <span className="font-semibold text-zinc-700 shrink-0">
            {selected.length} {selected.length === 1 ? "image" : "images"}
          </span>
          {hasUnsavedChanges && (
            <span className="flex items-center gap-1.5 text-[12px] sm:text-[11px] font-medium text-amber-600 bg-amber-50 px-2.5 py-0.5 rounded-md border border-amber-200 shrink-0 animate-in fade-in zoom-in-95 duration-200">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
              Unsaved Changes
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {!usingDefaults && (
            <button type="button" onClick={() => updateSelection([])} className={BTN_SECONDARY}>
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={handleSave}
            disabled={isPending || !hasUnsavedChanges}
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
                <span>Save Changes</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* ── SECTION 1: CURRENT SELECTION ────────────────────── */}
      <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-6 sm:p-8 space-y-6">
        <SectionHeader
          eyebrow="Section 1"
          title="Images in the Section"
          description={
            usingDefaults
              ? "Nothing selected yet, so the section shows these default placeholder images. Select images from the portfolio below to replace them."
              : `Shown in this order. Drag an image to reorder.${selected.length < SPECIALTY_IMAGE_SLOTS ? ` With fewer than ${SPECIALTY_IMAGE_SLOTS} images, some will repeat.` : ""}`
          }
        />

        <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-3">
          {previewImages.map((src, i) => {
            const dnd = usingDefaults ? null : getRowProps(i);
            return (
            <div
              key={`${src}-${i}`}
              {...(dnd ?? {})}
              className={dnd ? `group relative cursor-grab active:cursor-grabbing ${dnd.className.includes("opacity-40") ? "opacity-40" : ""}` : "group relative opacity-50"}
            >
              <div className="relative aspect-square rounded-xl overflow-hidden bg-zinc-100 border border-zinc-200">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={titleBySrc.get(src) || "Selected image"} loading="lazy" draggable={false} className="w-full h-full object-cover" />
                {dnd && <div className={`absolute inset-0 rounded-xl pointer-events-none z-10 ${dnd.className.match(/shadow-\[[^\]]+\]/)?.[0] ?? ""}`} />}
                {!usingDefaults && (
                  <>
                    <span className="absolute top-1 left-1 w-5 h-5 rounded-full bg-[#267298] text-white text-[11px] font-bold flex items-center justify-center">
                      {i + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggle(src)}
                      title="Remove"
                      className="absolute top-1 right-1 w-6 h-6 rounded-full bg-white/90 text-zinc-700 hover:text-red-600 flex items-center justify-center shadow-sm cursor-pointer"
                    >
                      <X size={13} />
                    </button>
                  </>
                )}
              </div>
            </div>
            );
          })}
        </div>
      </div>

      {/* ── SECTION 2: PORTFOLIO PICKER ─────────────────────── */}
      <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-6 sm:p-8 space-y-6">
        <SectionHeader
          eyebrow="Section 2"
          title="Select from Portfolio"
          description="Click an image to add it to the section; click again to remove it. Video items use their poster image."
        />

        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => { setActiveCategory(cat); setPickerPage(1); }}
              className={`px-3 py-1.5 rounded-xl text-[13px] sm:text-xs font-medium transition-all cursor-pointer ${
                activeCategory === cat
                  ? "bg-[#267298] text-white shadow-xs"
                  : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-16 text-zinc-400 text-[15px] sm:text-sm">
            <ImageOff size={28} />
            <span>No portfolio images in this category.</span>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {pagedVisible.map((img) => {
              const order = selected.indexOf(img.src);
              const isSelected = order !== -1;
              return (
                <button
                  key={img.src}
                  type="button"
                  onClick={() => toggle(img.src)}
                  className={`group text-left rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                    isSelected ? "border-[#267298] shadow-md" : "border-transparent hover:border-zinc-300"
                  }`}
                >
                  <div className="relative aspect-[4/3] bg-zinc-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.src} alt={img.title} loading="lazy" className="w-full h-full object-cover" />
                    {isSelected && (
                      <div className="absolute inset-0 bg-[#267298]/20 flex items-start justify-end p-2">
                        <span className="w-7 h-7 rounded-full bg-[#267298] text-white text-[13px] font-bold flex items-center justify-center shadow">
                          {order + 1}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="px-2.5 py-2 bg-white">
                    <p className="text-[13px] sm:text-xs font-medium text-zinc-800 truncate">{img.title}</p>
                    <p className="text-[12px] sm:text-[11px] text-zinc-400 truncate">{img.category}</p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
        <AdminPagination
          currentPage={safePickerPage}
          totalPages={totalPickerPages}
          onPageChange={setPickerPage}
          className="flex items-center justify-between gap-3 pt-4 border-t border-zinc-100"
        />
      </div>
    </div>
  );
}
