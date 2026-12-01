"use server";

import { createClient, createPublicClient } from "@/lib/supabase/server";
import { inlineMediaError } from "@/lib/cms/inlineMedia";
import { ServiceOfferingItem, DEFAULT_SERVICES } from "@/data/services-catalog";
import { revalidatePublicSite } from "@/lib/cms/revalidatePublicSite";
import { recordAuditLog } from "@/lib/cms/auditLogger";

export async function getServicesOfferings(): Promise<ServiceOfferingItem[]> {
  try {
    const supabase = createPublicClient();
    // Only the offerings list is needed; skip the rest of the services page
    const { data, error } = await supabase
      .from("page_content")
      .select("items:content->services->items")
      .eq("id", "services")
      .single();

    if (error || !data) {
      return DEFAULT_SERVICES;
    }

    const items = (data as any).items;
    if (items && Array.isArray(items) && items.length > 0) {
      // Map and filter only required summary fields for optimal admin listing performance
      return items.map((item: any) => ({
        id: item.id || "",
        titlePrimary: item.titlePrimary || "Untitled Service",
        titleSecondary: item.titleSecondary || "",
        shortTitle: item.shortTitle || item.titlePrimary || "",
        tag: item.tag || "",
        tags: Array.isArray(item.tags) ? item.tags : [],
        image: item.image || "",
        video: item.video || "",
        cta: item.cta || "",
        ctaLink: item.ctaLink || `/services/${item.id}`,
        description: item.description || "",
        highlightPhrase: item.highlightPhrase || "",
      }));
    }

    return DEFAULT_SERVICES;
  } catch (err) {
    console.error("Exception fetching service offerings:", err);
    return DEFAULT_SERVICES;
  }
}

export async function saveServicesOfferings(items: ServiceOfferingItem[]) {
  try {
    const supabase = createClient();

    // 1. Fetch existing services page content to preserve other sections
    const { data: existingData } = await supabase
      .from("page_content")
      .select("content")
      .eq("id", "services")
      .single();

    const existingContent = existingData?.content || {};
    const is_active = existingContent.is_active ?? true;

    // 2. Construct updated content object
    const updatedContent = {
      ...existingContent,
      is_active,
      services: {
        ...(existingContent.services || {}),
        title: existingContent.services?.title || "What We Do",
        items,
      },
    };

    // 3. Upsert to Supabase
    const inlineError = inlineMediaError(updatedContent);
    if (inlineError) return { success: false, error: inlineError };

    const { error } = await supabase
      .from("page_content")
      .upsert({ id: "services", content: updatedContent }, { onConflict: "id" });

    if (error) {
      console.error("Error saving service offerings to page_content:", error.message);
      return { success: false, error: error.message };
    }

    recordAuditLog(
      {
        pageId: "services",
        page: "Services Catalog",
        path: "/admin/services",
        action: "UPDATE",
        summary: "Services Catalog: Updated capabilities & offerings",
        oldContent: existingContent?.services || {},
        newContent: updatedContent.services,
        details: { mode: "publish" },
      },
      supabase
    ).catch((e) => console.warn("Audit logging failed in saveServicesOfferings:", e));

    revalidatePublicSite();
    return { success: true };
  } catch (err: any) {
    console.error("Exception saving service offerings:", err);
    return { success: false, error: err?.message || "Failed to save service offerings" };
  }
}
