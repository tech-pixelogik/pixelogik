"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { ChevronDown, ExternalLink, GripVertical, List, Plus, Trash2, Type } from "lucide-react";
import { DraftBadge, DraftPublishButtons } from "@/components/admin/DraftPublishButtons";
import { useUnsavedGuard } from "@/components/admin/UnsavedChangesGuard";
import SeoSection from "@/components/admin/SeoSection";
import { seoToFormValues } from "@/lib/seo/seo";
import type { LegalBlock, LegalPageData, LegalPageId, LegalSection } from "@/types/legal";
import { saveLegalContent } from "./actions";
import { useDragAutoScroll } from "@/hooks/useDragReorder";

const INPUT =
  "w-full px-3.5 py-2.5 text-[15px] sm:text-sm bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:bg-white focus:border-[#267298] focus:ring-2 focus:ring-[#267298]/15 transition-all";
const LABEL = "block text-[13px] sm:text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1";
const HINT = "text-[13px] sm:text-xs text-zinc-400 mt-1";
const CARD = "bg-white border border-zinc-200/80 rounded-2xl shadow-sm p-5 sm:p-6";
const EYEBROW = "text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-[#267298]";
const ICON_BTN =
  "inline-flex items-center justify-center w-8 h-8 rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 disabled:opacity-30 disabled:hover:bg-transparent transition-colors cursor-pointer";
const DANGER = "hover:!text-red-600 hover:!bg-red-50";
const ADD_BTN =
  "inline-flex items-center gap-1.5 h-8 px-3 text-[13px] sm:text-xs font-medium text-zinc-600 border border-dashed border-zinc-300 rounded-lg hover:bg-zinc-50 cursor-pointer";

// Editor-only shape: stable keys for React plus a single text box per block
// (bullet lists are edited one item per line).
type EditorBlock = { key: string; type: "p" | "ul"; text: string };
type EditorSection = { key: string; id: string; title: string; blocks: EditorBlock[] };

let keyCounter = 0;
const nextKey = () => `k${++keyCounter}`;

function toEditor(sections: LegalSection[]): EditorSection[] {
  return sections.map((s) => ({
    key: nextKey(),
    id: s.id,
    title: s.title.replace(/^\s*\d+\s*[.)]\s*/, ""),
    blocks: s.blocks.map((b) => ({
      key: nextKey(),
      type: b.type,
      text: b.type === "p" ? b.text : b.items.join("\n"),
    })),
  }));
}

function fromEditor(sections: EditorSection[]): LegalSection[] {
  return sections.map((s) => ({
    id: s.id,
    title: s.title.trim(),
    blocks: s.blocks
      .map((b): LegalBlock =>
        b.type === "p"
          ? { type: "p", text: b.text.trim() }
          : { type: "ul", items: b.text.split("\n").map((l) => l.trim()).filter(Boolean) }
      )
      .filter((b) => (b.type === "p" ? !!b.text : b.items.length > 0)),
  }));
}

function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const copy = [...list];
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item);
  return copy;
}

const today = () => new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

export default function LegalEditor({
  pageId,
  pageName,
  pagePath,
  initialContent,
}: {
  pageId: LegalPageId;
  pageName: string;
  pagePath: string;
  initialContent: LegalPageData;
}) {
  const [hero, setHero] = useState(initialContent.hero);
  const [updated, setUpdated] = useState(initialContent.updated);
  const [sections, setSections] = useState<EditorSection[]>(() => toEditor(initialContent.sections));
  const [seo, setSeo] = useState<Record<string, string>>(() => seoToFormValues(initialContent.seo));

  // Sections start collapsed; this holds the keys of the expanded ones.
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [overKey, setOverKey] = useState<string | null>(null);
  const [blockDrag, setBlockDrag] = useState<{ section: string; key: string } | null>(null);
  useDragAutoScroll(dragKey !== null || blockDrag !== null);
  const [blockOver, setBlockOver] = useState<string | null>(null);
  const toggleExpanded = (key: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const [dirty, setDirty] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [pendingMode, setPendingMode] = useState<"draft" | "publish">("publish");
  const [savedMode, setSavedMode] = useState<"draft" | "publish">("publish");
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [hasDraft, setHasDraft] = useState(!!initialContent.hasDraft);
  const [draftSavedAt, setDraftSavedAt] = useState(initialContent.draftSavedAt);
  const [error, setError] = useState<string | null>(null);

  const touch = () => {
    setDirty(true);
    setSavedSuccess(false);
    setError(null);
  };

  const updateSections = (fn: (prev: EditorSection[]) => EditorSection[]) => {
    setSections(fn);
    touch();
  };
  const updateSection = (key: string, patch: Partial<EditorSection>) =>
    updateSections((prev) => prev.map((s) => (s.key === key ? { ...s, ...patch } : s)));
  const updateBlocks = (key: string, fn: (blocks: EditorBlock[]) => EditorBlock[]) =>
    updateSections((prev) => prev.map((s) => (s.key === key ? { ...s, blocks: fn(s.blocks) } : s)));

  const addSection = () =>
    updateSections((prev) => {
      const taken = new Set(prev.map((s) => s.id));
      let id = `section-${prev.length + 1}`;
      while (taken.has(id)) id += "-x";
      const key = nextKey();
      setExpanded((e) => new Set(e).add(key));
      return [...prev, { key, id, title: "", blocks: [{ key: nextKey(), type: "p", text: "" }] }];
    });

  const dropOn = (targetKey: string) => {
    if (!dragKey || dragKey === targetKey) return;
    updateSections((prev) => {
      const from = prev.findIndex((s) => s.key === dragKey);
      const to = prev.findIndex((s) => s.key === targetKey);
      return from < 0 || to < 0 ? prev : move(prev, from, to);
    });
  };

  const handleSave = (mode: "draft" | "publish") => {
    setPendingMode(mode);
    setError(null);
    startTransition(async () => {
      const formData = new FormData();
      formData.set("heroTitlePrefix", hero.titlePrefix);
      formData.set("heroTitle", hero.title);
      formData.set("heroSubtitle", hero.subtitle);
      formData.set("updated", updated);
      formData.set("sectionsJson", JSON.stringify(fromEditor(sections)));
      Object.entries(seo).forEach(([k, v]) => formData.set(k, v ?? ""));

      const res = await saveLegalContent(pageId, formData, mode);
      if (res.success) {
        setSavedMode(mode);
        setSavedSuccess(true);
        setDirty(false);
        setHasDraft(mode === "draft");
        setDraftSavedAt(mode === "draft" ? res.draftSavedAt : undefined);
        setTimeout(() => setSavedSuccess(false), 3000);
      } else {
        setError(res.error || "Failed to save changes.");
      }
    });
  };

  useUnsavedGuard({
    dirty,
    isPending,
    onDraft: () => handleSave("draft"),
    onPublish: () => handleSave("publish"),
  });

  return (
    <div className="space-y-6 pb-16 animate-in fade-in duration-300">
      {/* Header */}
      <div>
        <Link
          href="/admin/pages"
          className="inline-flex items-center gap-1.5 text-[15px] sm:text-sm text-zinc-400 hover:text-zinc-700 mb-3 transition-colors"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Back to Pages
        </Link>
        <h1 className="text-[20px] sm:text-2xl font-semibold text-zinc-900 tracking-tight">{pageName} Editor</h1>
        <p className="text-[15px] sm:text-sm text-zinc-500 mt-1">
          Edit the heading, every section and the search listing of this page. Sections are numbered automatically
          from their order.
        </p>
      </div>

      {/* Sticky toolbar */}
      <div className="sticky top-3 z-40 bg-white border border-zinc-200 shadow-sm rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          {dirty && (
            <div className="flex items-center gap-1.5 text-[12px] sm:text-[11px] font-medium text-amber-600 bg-amber-50 px-2.5 py-0.5 rounded-md border border-amber-200 shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
              Unsaved Changes
            </div>
          )}
          <DraftBadge show={hasDraft && !dirty} savedAt={draftSavedAt} />
          <Link
            href={pagePath}
            target="_blank"
            className="inline-flex items-center gap-1 text-[13px] sm:text-xs text-zinc-500 hover:text-[#267298] transition-colors"
          >
            <ExternalLink size={12} /> View live page
          </Link>
        </div>
        <DraftPublishButtons
          isPending={isPending}
          pendingMode={pendingMode}
          savedSuccess={savedSuccess}
          savedMode={savedMode}
          onDraft={() => handleSave("draft")}
          onPublish={() => handleSave("publish")}
        />
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 text-red-700 text-[15px] sm:text-sm px-4 py-3">
          {error}
        </div>
      )}

      {/* 1. Heading */}
      <section className={CARD}>
        <p className={`${EYEBROW} mb-4`}>Section 1 · Page heading</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={LABEL}>Title prefix</label>
            <input
              className={INPUT}
              value={hero.titlePrefix}
              onChange={(e) => { setHero({ ...hero, titlePrefix: e.target.value }); touch(); }}
              placeholder="Our"
            />
          </div>
          <div>
            <label className={LABEL}>Title</label>
            <input
              className={INPUT}
              value={hero.title}
              onChange={(e) => { setHero({ ...hero, title: e.target.value }); touch(); }}
              placeholder="Privacy Policy"
            />
          </div>
          <div className="sm:col-span-2">
            <label className={LABEL}>Subtitle</label>
            <textarea
              className={`${INPUT} min-h-[84px]`}
              value={hero.subtitle}
              onChange={(e) => { setHero({ ...hero, subtitle: e.target.value }); touch(); }}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={LABEL}>Last updated</label>
            <div className="flex gap-2">
              <input
                className={INPUT}
                value={updated}
                onChange={(e) => { setUpdated(e.target.value); touch(); }}
                placeholder="5 November 2026"
              />
              <button
                type="button"
                onClick={() => { setUpdated(today()); touch(); }}
                className="shrink-0 px-3.5 text-[15px] sm:text-sm font-medium text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all cursor-pointer"
              >
                Use today
              </button>
            </div>
            <p className={HINT}>Shown under the title as the "Last updated" date. It is not changed automatically.</p>
          </div>
        </div>
      </section>

      {/* 2. Sections */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className={EYEBROW}>Section 2 · Content ({sections.length} sections)</p>
          <div className="flex gap-2">
            <button type="button" className={ADD_BTN} onClick={() => setExpanded(new Set(sections.map((s) => s.key)))}>
              Expand all
            </button>
            <button type="button" className={ADD_BTN} onClick={() => setExpanded(new Set())}>
              Collapse all
            </button>
          </div>
        </div>
        <p className={HINT}>Drag the grip handle to change the order of sections and of the blocks inside them.</p>

        {sections.map((section, si) => {
          const open = expanded.has(section.key);
          return (
          <div
            key={section.key}
            className={`${CARD} ${overKey === section.key && dragKey !== section.key ? "ring-2 ring-[#267298]/40" : ""} ${dragKey === section.key ? "opacity-50" : ""}`}
            onDragOver={(e) => { if (dragKey) { e.preventDefault(); setOverKey(section.key); } }}
            onDrop={(e) => { e.preventDefault(); dropOn(section.key); setDragKey(null); setOverKey(null); }}
          >
            <div className="flex items-start gap-3">
              <span
                draggable
                onDragStart={(e) => { setDragKey(section.key); e.dataTransfer.effectAllowed = "move"; }}
                onDragEnd={() => { setDragKey(null); setOverKey(null); }}
                title="Drag to reorder"
                className="mt-[26px] shrink-0 w-6 h-8 flex items-center justify-center text-zinc-400 hover:text-zinc-700 cursor-grab active:cursor-grabbing"
              >
                <GripVertical size={16} />
              </span>
              <span className="mt-[26px] shrink-0 w-8 h-8 rounded-lg bg-[#267298]/10 text-[#267298] text-sm font-semibold flex items-center justify-center">
                {si + 1}
              </span>
              <div className="flex-1 min-w-0">
                <label className={LABEL}>Section title</label>
                <input
                  className={INPUT}
                  value={section.title}
                  onChange={(e) => updateSection(section.key, { title: e.target.value })}
                  placeholder="e.g. Who we are"
                />
              </div>
              <div className="flex items-center gap-0.5 mt-[22px] shrink-0">
                <button type="button" className={ICON_BTN} title={open ? "Collapse section" : "Expand section"}
                  aria-expanded={open} onClick={() => toggleExpanded(section.key)}>
                  <ChevronDown size={16} className={`transition-transform ${open ? "rotate-180" : ""}`} />
                </button>
                <button type="button" className={`${ICON_BTN} ${DANGER}`} title="Delete section"
                  onClick={() => {
                    if (window.confirm(`Delete the section "${section.title || si + 1}"?`))
                      updateSections((prev) => prev.filter((s) => s.key !== section.key));
                  }}><Trash2 size={15} /></button>
              </div>
            </div>

            {open && section.id === "contact" && (
              <p className="mt-3 text-[13px] sm:text-xs text-[#267298] bg-[#267298]/5 border border-[#267298]/15 rounded-lg px-3 py-2">
                This section also shows the company address, email and phone card on the public page. Those details
                come from the global Call to Action settings.
              </p>
            )}

            {open && (
            <div className="mt-4 space-y-3 sm:pl-11">
              {section.blocks.map((block, bi) => (
                <div
                  key={block.key}
                  className={`rounded-xl border bg-zinc-50/60 p-3 ${blockOver === block.key && blockDrag?.key !== block.key ? "border-[#267298] ring-2 ring-[#267298]/30" : "border-zinc-200"} ${blockDrag?.key === block.key ? "opacity-50" : ""}`}
                  onDragOver={(e) => { if (blockDrag?.section === section.key) { e.preventDefault(); e.stopPropagation(); setBlockOver(block.key); } }}
                  onDrop={(e) => {
                    if (blockDrag?.section !== section.key) return;
                    e.preventDefault(); e.stopPropagation();
                    const from = section.blocks.findIndex((x) => x.key === blockDrag.key);
                    if (from >= 0 && from !== bi) updateBlocks(section.key, (b) => move(b, from, bi));
                    setBlockDrag(null); setBlockOver(null);
                  }}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span
                      draggable
                      onDragStart={(e) => { e.stopPropagation(); setBlockDrag({ section: section.key, key: block.key }); e.dataTransfer.effectAllowed = "move"; }}
                      onDragEnd={() => { setBlockDrag(null); setBlockOver(null); }}
                      title="Drag to reorder"
                      className="inline-flex items-center gap-1.5 cursor-grab active:cursor-grabbing text-[12px] sm:text-[11px] font-semibold uppercase tracking-wider text-zinc-500"
                    >
                      <GripVertical size={13} className="text-zinc-400" />
                    </span>
                    <span className="mr-auto ml-1 inline-flex items-center gap-1.5 text-[12px] sm:text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                      {block.type === "p" ? <Type size={12} /> : <List size={12} />}
                      {block.type === "p" ? "Paragraph" : "Bullet list"}
                    </span>
                    <div className="flex items-center gap-0.5">
                      <button type="button" className={`${ICON_BTN} ${DANGER}`} title="Delete block"
                        onClick={() => updateBlocks(section.key, (b) => b.filter((x) => x.key !== block.key))}><Trash2 size={14} /></button>
                    </div>
                  </div>
                  <textarea
                    className={`${INPUT} bg-white ${block.type === "p" ? "min-h-[110px]" : "min-h-[140px]"}`}
                    value={block.text}
                    onChange={(e) =>
                      updateBlocks(section.key, (b) => b.map((x) => (x.key === block.key ? { ...x, text: e.target.value } : x)))
                    }
                    placeholder={block.type === "p" ? "Write the paragraph..." : "One bullet point per line"}
                  />
                  {block.type === "ul" && <p className={HINT}>Each line becomes one bullet point.</p>}
                </div>
              ))}

              <div className="flex flex-wrap gap-2">
                <button type="button" className={ADD_BTN}
                  onClick={() => updateBlocks(section.key, (b) => [...b, { key: nextKey(), type: "p", text: "" }])}>
                  <Plus size={13} /> Paragraph
                </button>
                <button type="button" className={ADD_BTN}
                  onClick={() => updateBlocks(section.key, (b) => [...b, { key: nextKey(), type: "ul", text: "" }])}>
                  <Plus size={13} /> Bullet list
                </button>
              </div>
            </div>
            )}
          </div>
          );
        })}

        <button
          type="button"
          onClick={addSection}
          className="w-full inline-flex items-center justify-center gap-2 h-11 text-[15px] sm:text-sm font-medium text-[#267298] border border-dashed border-[#267298]/40 rounded-2xl hover:bg-[#267298]/5 transition-all cursor-pointer"
        >
          <Plus size={16} /> Add section
        </button>
      </section>

      {/* 3. SEO */}
      <SeoSection
        eyebrow="Section 3"
        values={seo}
        onChange={(key, value) => { setSeo((prev) => ({ ...prev, [key]: value })); touch(); }}
        pagePath={pagePath}
        defaultTitle={`${hero.titlePrefix} ${hero.title} | Pixelogik Media & Advertising`.replace(/\s+/g, " ").trim()}
        defaultDescription={hero.subtitle}
        uploadFolder={`${pageId}/seo`}
      />
    </div>
  );
}
