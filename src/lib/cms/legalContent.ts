import { cache } from "react";
import { createPublicClient } from "@/lib/supabase/server";
import { LEGAL_DEFAULTS } from "@/lib/cms/legalDefaults";
import { stripDraft } from "@/lib/cms/pageDraft";
import type { LegalBlock, LegalPageData, LegalPageId, LegalSection } from "@/types/legal";

/** Drops a leading "1. " so numbering is always applied automatically from the section order. */
export function stripSectionNumber(title: string): string {
  return (title || "").replace(/^\s*\d+\s*[.)]\s*/, "").trim();
}

function cleanBlocks(blocks: unknown): LegalBlock[] {
  if (!Array.isArray(blocks)) return [];
  const out: LegalBlock[] = [];
  for (const b of blocks as any[]) {
    if (b?.type === "ul") {
      const items = (Array.isArray(b.items) ? b.items : []).map((i: unknown) => String(i ?? "").trim()).filter(Boolean);
      if (items.length) out.push({ type: "ul", items });
    } else if (b?.type === "p") {
      const text = String(b.text ?? "").trim();
      if (text) out.push({ type: "p", text });
    }
  }
  return out;
}

function cleanSections(sections: unknown, fallback: LegalSection[]): LegalSection[] {
  if (!Array.isArray(sections)) return fallback;
  const seen = new Set<string>();
  return (sections as any[]).map((s, i) => {
    let id = String(s?.id || "").trim() || `section-${i + 1}`;
    while (seen.has(id)) id = `${id}-${i + 1}`;
    seen.add(id);
    return { id, title: stripSectionNumber(String(s?.title ?? "")), blocks: cleanBlocks(s?.blocks) };
  });
}

/** Merge stored content over the built-in defaults so a missing/partial record still renders. */
export function normalizeLegalContent(id: LegalPageId, stored: any): LegalPageData {
  const d = LEGAL_DEFAULTS[id];
  const c = stored && typeof stored === "object" ? stored : {};
  return {
    is_active: c.is_active ?? true,
    hero: { ...d.hero, ...(c.hero || {}) },
    updated: typeof c.updated === "string" && c.updated.trim() ? c.updated : d.updated,
    sections: cleanSections(c.sections, d.sections.map((s) => ({ ...s, title: stripSectionNumber(s.title) }))),
    seo: { ...d.seo, ...(c.seo || {}) },
  };
}

/** Published content for the public Privacy / Terms pages (never the unpublished draft). */
export const getPublicLegalContent = cache(async (id: LegalPageId): Promise<LegalPageData> => {
  try {
    const supabase = createPublicClient();
    const timeout = new Promise<{ data: null }>((resolve) => setTimeout(() => resolve({ data: null }), 2500));
    const res: any = await Promise.race([
      supabase.from("page_content").select("content").eq("id", id).single(),
      timeout,
    ]);
    return normalizeLegalContent(id, res?.data?.content ? stripDraft(res.data.content) : null);
  } catch {
    return normalizeLegalContent(id, null);
  }
});
