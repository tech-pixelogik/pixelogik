"use server";

import { createClient } from "@/lib/supabase/server";
import { inlineMediaError } from "@/lib/cms/inlineMedia";
import { DEFAULT_PROJECTS, ProjectItem } from "@/data/projects-page-defaults";
import { revalidatePublicSite } from "@/lib/cms/revalidatePublicSite";
import { cleanOptionList, type ProjectOptions } from "./projectOptions";
import { recordAuditLog } from "@/lib/cms/auditLogger";

export async function getProjectsContent(): Promise<ProjectItem[]> {
  try {
    const supabase = createClient();
    
    // Try 'projects' first, then 'stories', then 'blog'
    let { data, error } = await supabase
      .from("page_content")
      .select("content")
      .eq("id", "projects")
      .single();

    if (error || !data?.content) {
      const fallbackStories = await supabase
        .from("page_content")
        .select("content")
        .eq("id", "stories")
        .single();
      data = fallbackStories.data;
    }

    if (!data?.content) {
      const fallbackBlog = await supabase
        .from("page_content")
        .select("content")
        .eq("id", "blog")
        .single();
      data = fallbackBlog.data;
    }

    if (!data?.content) {
      return DEFAULT_PROJECTS;
    }

    const rawProjects = data.content.projectsSection?.projects || data.content.storiesSection?.stories || data.content.stories?.items;
    if (rawProjects && Array.isArray(rawProjects) && rawProjects.length > 0) {
      return rawProjects.map((p: any) => ({
        id: p.id || "",
        title: p.title || "",
        client: p.client || "",
        category: p.category || "",
        image: p.image || "",
        imageAlt: p.imageAlt || "",
        slug: p.slug || "",
        description: p.description || "",
        isFeatured: !!p.isFeatured,
        showOnHomepage: !!p.showOnHomepage,
        badge: p.badge || undefined,
      }));
    }

    return DEFAULT_PROJECTS;
  } catch (err) {
    console.error("Exception fetching projects content:", err);
    return DEFAULT_PROJECTS;
  }
}

export async function saveProjectsContent(projects: ProjectItem[]) {
  try {
    const supabase = createClient();

    // 1. Fetch existing content from 'projects' (legacy 'stories'/'blog' only
    //    if 'projects' doesn't exist yet)
    const projectsRes = await supabase.from("page_content").select("content").eq("id", "projects").single();
    let existingContent = projectsRes.data?.content;
    if (!existingContent) {
      const [storiesRes, blogRes] = await Promise.all([
        supabase.from("page_content").select("content").eq("id", "stories").single(),
        supabase.from("page_content").select("content").eq("id", "blog").single(),
      ]);
      existingContent = storiesRes.data?.content || blogRes.data?.content || {};
    }
    const is_active = existingContent.is_active ?? true;

    // Two cards sharing a slug would open the same page (and create duplicates)
    const seenSlugs = new Set<string>();
    for (const p of projects) {
      if (!p.slug) continue;
      if (seenSlugs.has(p.slug)) {
        return { success: false, error: `The URL "/projects/${p.slug}" is used by more than one project. Give each project a unique slug.` };
      }
      seenSlugs.add(p.slug);
    }

    // 2. Derive featured / spotlight project
    const featuredProject: Partial<ProjectItem> = projects.find((p) => p.isFeatured) || projects[0] || {};
    const featured = {
      badge: featuredProject.badge || "",
      category: featuredProject.category || "",
      title: featuredProject.title || "",
      client: featuredProject.client || "",
      image: featuredProject.image || "",
      imageAlt: featuredProject.imageAlt || "",
      slug: featuredProject.slug || "",
    };

    // 3. Construct updated content object
    const updatedContent = {
      ...existingContent,
      is_active,
      featured,
      projectsSection: {
        ...(existingContent.projectsSection || {}),
        title: existingContent.projectsSection?.title || existingContent.storiesSection?.title || "Latest Projects",
        description:
          existingContent.projectsSection?.description ||
          existingContent.storiesSection?.description ||
          "A visual collection of Pixelogik's latest projects, productions, events and behind-the-scenes work.",
        projects,
      },
      storiesSection: {
        ...(existingContent.storiesSection || {}),
        title: existingContent.projectsSection?.title || existingContent.storiesSection?.title || "Latest Projects",
        description:
          existingContent.projectsSection?.description ||
          existingContent.storiesSection?.description ||
          "A visual collection of Pixelogik's latest projects, productions, events and behind-the-scenes work.",
        stories: projects,
      },
    };

    // 4. Clean up standalone records for any projects that were removed
    const previousSlugs: string[] = (
      existingContent.projectsSection?.projects ||
      existingContent.storiesSection?.stories ||
      []
    ).map((p: any) => p.slug).filter(Boolean);

    const newSlugs = new Set(projects.map((p) => p.slug).filter(Boolean));
    const removedSlugs = previousSlugs.filter((s: string) => !newSlugs.has(s));

    // A card whose slug was edited here keeps its detail page: move project_<old> to project_<new>
    // before the old record is cleaned up below.
    const previousList: any[] =
      existingContent.projectsSection?.projects || existingContent.storiesSection?.stories || [];
    const previousById = new Map<string, any>(previousList.filter((p) => p?.id).map((p) => [p.id, p]));
    for (const p of projects) {
      const prev = previousById.get(p.id);
      if (!prev?.slug || !p.slug || prev.slug === p.slug) continue;
      try {
        const [oldRes, newRes] = await Promise.all([
          supabase.from("page_content").select("content").eq("id", `project_${prev.slug}`).maybeSingle(),
          supabase.from("page_content").select("id").eq("id", `project_${p.slug}`).maybeSingle(),
        ]);
        if (oldRes.data?.content && !newRes.data) {
          const moved = {
            ...oldRes.data.content,
            slug: p.slug,
            ...(oldRes.data.content.seo?.canonicalUrl
              ? {
                  seo: {
                    ...oldRes.data.content.seo,
                    canonicalUrl: String(oldRes.data.content.seo.canonicalUrl).replace(
                      `/projects/${prev.slug}`,
                      `/projects/${p.slug}`
                    ),
                  },
                }
              : {}),
          };
          await supabase.from("page_content").upsert({ id: `project_${p.slug}`, content: moved }, { onConflict: "id" });
        }
      } catch (moveErr) {
        console.warn(`Could not move detail page from ${prev.slug} to ${p.slug}:`, moveErr);
      }
    }

    let cleanupWarning: string | undefined;
    if (removedSlugs.length > 0) {
      const idsToDelete = removedSlugs.flatMap((s: string) => [`project_${s}`, `story_${s}`]);
      try {
        await supabase.from("page_content").delete().in("id", idsToDelete);
        // A delete blocked by database permissions removes nothing and reports no error, so check it
        const { data: stillThere } = await supabase.from("page_content").select("id").in("id", idsToDelete);
        if (stillThere && stillThere.length > 0) {
          cleanupWarning = `Saved, but the old record(s) ${stillThere
            .map((r: any) => r.id)
            .join(", ")} could not be deleted (blocked by database permissions). Run supabase/fix_page_content_delete_policy.sql in Supabase.`;
        }
      } catch (delErr) {
        console.warn("Could not delete standalone records for removed projects:", delErr);
      }
    }

    // 5. Save to 'projects' (every reader prefers it over 'stories'/'blog')
    const inlineError = inlineMediaError(updatedContent);
    if (inlineError) return { success: false, error: inlineError };

    const { error } = await supabase
      .from("page_content")
      .upsert({ id: "projects", content: updatedContent }, { onConflict: "id" });

    if (error) {
      console.error("Error saving projects to page_content:", error.message);
      return { success: false, error: error.message };
    }

    recordAuditLog(
      {
        pageId: "projects",
        page: "Projects",
        path: "/admin/projects",
        action: "UPDATE",
        summary: "Projects: Updated projects list",
        oldContent: existingContent?.projectsSection || {},
        newContent: updatedContent.projectsSection,
        details: { mode: "publish" },
      },
      supabase
    ).catch((e) => console.warn("Audit logging failed in saveProjectsContent:", e));

    revalidatePublicSite();
    return { success: true, warning: cleanupWarning };
  } catch (err: any) {
    console.error("Exception saving projects:", err);
    return { success: false, error: err?.message || "Failed to save projects" };
  }
}

// Aliases for backwards compatibility
export const getStoriesContent = getProjectsContent;
export const saveStoriesContent = saveProjectsContent;

// Saved dropdown choices for a project's Category / Services (null = none saved yet)
export async function getProjectOptions(): Promise<ProjectOptions | null> {
  try {
    const supabase = createClient();
    const { data } = await supabase.from("page_content").select("content").eq("id", "projects").single();
    const saved = data?.content?.projectOptions;
    if (!saved) return null;
    return {
      categories: cleanOptionList(saved.categories),
      services: cleanOptionList(saved.services),
    };
  } catch (err) {
    console.error("Exception fetching project options:", err);
    return null;
  }
}

export async function saveProjectOptions(options: ProjectOptions) {
  try {
    const supabase = createClient();
    const projectsRes = await supabase.from("page_content").select("content").eq("id", "projects").single();
    let existingContent = projectsRes.data?.content;
    if (!existingContent) {
      const [storiesRes, blogRes] = await Promise.all([
        supabase.from("page_content").select("content").eq("id", "stories").single(),
        supabase.from("page_content").select("content").eq("id", "blog").single(),
      ]);
      existingContent = storiesRes.data?.content || blogRes.data?.content || {};
    }

    const projectOptions = {
      categories: cleanOptionList(options.categories),
      services: cleanOptionList(options.services),
    };

    const { error } = await supabase
      .from("page_content")
      .upsert({ id: "projects", content: { ...existingContent, projectOptions } }, { onConflict: "id" });
    if (error) return { success: false, error: error.message };

    recordAuditLog(
      {
        pageId: "projects",
        page: "Projects › Options",
        path: "/admin/projects",
        action: "UPDATE",
        summary: "Projects: Updated project category and services dropdown options",
        oldContent: existingContent?.projectOptions || {},
        newContent: projectOptions,
        details: { mode: "publish" },
      },
      supabase
    ).catch((e) => console.warn("Audit logging failed in saveProjectOptions:", e));

    return { success: true, options: projectOptions };
  } catch (err: any) {
    console.error("Exception saving project options:", err);
    return { success: false, error: err?.message || "Failed to save options" };
  }
}
