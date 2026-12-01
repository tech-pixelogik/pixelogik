import type { SeoContent } from "@/lib/seo/seo";

export type LegalBlock = { type: "p"; text: string } | { type: "ul"; items: string[] };
export type LegalSection = { id: string; title: string; blocks: LegalBlock[] };

export const p = (text: string): LegalBlock => ({ type: "p", text });
export const ul = (...items: string[]): LegalBlock => ({ type: "ul", items });

export type LegalPageId = "privacy" | "terms";

export interface LegalPageData {
  is_active: boolean;
  hero: { titlePrefix: string; title: string; subtitle: string };
  /** Free text shown as "Last updated", e.g. "5 November 2026". */
  updated: string;
  sections: LegalSection[];
  seo: SeoContent;
  hasDraft?: boolean;
  draftSavedAt?: string;
}
