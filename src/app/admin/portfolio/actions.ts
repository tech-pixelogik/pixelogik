"use server";

import { createClient } from "@/lib/supabase/server";
import { inlineMediaError } from "@/lib/cms/inlineMedia";
import {
  PortfolioShowcaseItem,
  DEFAULT_SHOWCASE_ITEMS,
  DEFAULT_SUBCATEGORIES_BY_TYPE,
} from "@/data/portfolio-defaults";
import { resolveItemMedia } from "@/lib/media/video";
import { itemSubcategories } from "@/lib/cms/subcategories";
import { revalidatePublicSite } from "@/lib/cms/revalidatePublicSite";
import { recordAuditLog } from "@/lib/cms/auditLogger";

export async function getShowcaseContent(): Promise<{
  items: PortfolioShowcaseItem[];
  subcategoriesByType: Record<string, string[]>;
}> {
  try {
    const supabase = createClient();
    // Only the showcase section is needed; skip the rest of the portfolio page
    const { data, error } = await supabase
      .from("page_content")
      .select("showcase:content->showcase")
      .eq("id", "portfolio")
      .single();

    if (error || !data) {
      return {
        items: DEFAULT_SHOWCASE_ITEMS,
        subcategoriesByType: DEFAULT_SUBCATEGORIES_BY_TYPE,
      };
    }

    const showcase = (data as any).showcase || {};

    const rawItems =
      showcase.items &&
      Array.isArray(showcase.items) &&
      showcase.items.length >= 10
        ? showcase.items
        : DEFAULT_SHOWCASE_ITEMS;

    const items: PortfolioShowcaseItem[] = rawItems.map((item: any) => {
      let category = item.category || "Photography";
      if (category === "High-end productions") {
        category = "Productions";
      }
      return {
        id: item.id || "",
        title: item.title || "",
        client: item.client || "",
        category,
        subcategory: item.subcategory || "",
        subcategories: itemSubcategories(item),
        cols: item.cols || 1,
        rows: item.rows || 1,
        image: item.image || "",
        alt: item.alt || "",
        videoUrl: item.videoUrl || "",
        addToHome: !!item.addToHome,
      };
    });

    const rawSubcategoriesByType =
      showcase.subcategoriesByType && typeof showcase.subcategoriesByType === "object"
        ? showcase.subcategoriesByType
        : DEFAULT_SUBCATEGORIES_BY_TYPE;

    const subcategoriesByType: Record<string, string[]> = {
      ...DEFAULT_SUBCATEGORIES_BY_TYPE,
      ...rawSubcategoriesByType,
      Productions:
        rawSubcategoriesByType["Productions"] ||
        rawSubcategoriesByType["High-end productions"] ||
        DEFAULT_SUBCATEGORIES_BY_TYPE["Productions"] ||
        [],
      "High-end productions":
        rawSubcategoriesByType["Productions"] ||
        rawSubcategoriesByType["High-end productions"] ||
        DEFAULT_SUBCATEGORIES_BY_TYPE["Productions"] ||
        [],
    };

    return {
      items,
      subcategoriesByType,
    };
  } catch (err) {
    console.error("Exception fetching showcase content:", err);
    return {
      items: DEFAULT_SHOWCASE_ITEMS,
      subcategoriesByType: DEFAULT_SUBCATEGORIES_BY_TYPE,
    };
  }
}

export async function saveShowcaseContent(
  items: PortfolioShowcaseItem[],
  subcategoriesByType: Record<string, string[]>
) {
  try {
    const supabase = createClient();

    // 1. Fetch existing portfolio page content
    const { data: existingData } = await supabase
      .from("page_content")
      .select("content")
      .eq("id", "portfolio")
      .single();

    const existingContent = existingData?.content || {};
    const is_active = existingContent.is_active ?? true;

    const sanitizedItems = items.map((item) => {
      const { isVideo, videoUrl, imageUrl } = resolveItemMedia(item);
      const subs = itemSubcategories(item);
      let category = item.category || "Photography";
      if (category === "High-end productions") {
        category = "Productions";
      }
      return {
        ...item,
        category,
        subcategory: subs[0] || "",
        subcategories: subs,
        image: imageUrl || item.image || "",
        videoUrl: isVideo ? videoUrl : "",
      };
    });

    const syncedSubcategories: Record<string, string[]> = {
      ...subcategoriesByType,
      Productions:
        subcategoriesByType["Productions"] ||
        subcategoriesByType["High-end productions"] ||
        DEFAULT_SUBCATEGORIES_BY_TYPE["Productions"] ||
        [],
      "High-end productions":
        subcategoriesByType["Productions"] ||
        subcategoriesByType["High-end productions"] ||
        DEFAULT_SUBCATEGORIES_BY_TYPE["Productions"] ||
        [],
    };

    // 2. Construct updated content object
    const updatedContent = {
      ...existingContent,
      is_active,
      showcase: {
        items: sanitizedItems,
        subcategoriesByType: syncedSubcategories,
      },
    };

    // 3. Save to Supabase
    const inlineError = inlineMediaError(updatedContent);
    if (inlineError) return { success: false, error: inlineError };

    const { error } = await supabase
      .from("page_content")
      .upsert({ id: "portfolio", content: updatedContent }, { onConflict: "id" });

    if (error) {
      console.error("Error saving showcase to page_content:", error.message);
      return { success: false, error: error.message };
    }

    recordAuditLog(
      {
        pageId: "portfolio",
        page: "Portfolio Showcase",
        path: "/admin/portfolio",
        action: "UPDATE",
        summary: "Portfolio Showcase: Updated showcase items & subcategories",
        oldContent: existingContent.showcase || {},
        newContent: updatedContent.showcase,
        details: { mode: "publish" },
      },
      supabase
    ).catch((e) => console.warn("Audit logging failed in saveShowcaseContent:", e));

    revalidatePublicSite();
    return { success: true };
  } catch (err: any) {
    console.error("Exception saving showcase content:", err);
    return { success: false, error: err?.message || "Failed to save showcase" };
  }
}
