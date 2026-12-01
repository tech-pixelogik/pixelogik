'use server';

import { createClient, createPublicClient } from '@/lib/supabase/server';
import { inlineMediaError } from '@/lib/cms/inlineMedia';
import { getDefaultProjectDetailContent, ProjectDetailPageContent, ProjectQuestionItem, ProjectPhotoItem } from '@/data/project-detail-defaults';
import { DEFAULT_PROJECTS, ProjectItem } from '@/data/projects-page-defaults';
import { revalidatePath } from 'next/cache';
import { revalidatePublicSite } from '@/lib/cms/revalidatePublicSite';
import { persistPageContent, resolveDraft } from '@/lib/cms/pageDraft';
import { seoFromFormData } from '@/lib/seo/seo';
import { recordAuditLog } from '@/lib/cms/auditLogger';
import { type ClientLogoItem } from '@/components/home/TrustedClients';
import { resolveAllProjectLogos } from '@/lib/cms/clientResolver';

function normalizeSlug(slug: string): string {
  if (!slug) return '';
  const decoded = decodeURIComponent(slug);
  return decoded.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || decoded.toLowerCase().trim();
}

// includeDraft is only for the admin editor; the public site must never pass it
export async function getProjectDetailContent(rawSlug: string, includeDraft: boolean = false): Promise<ProjectDetailPageContent | null> {
  const slug = normalizeSlug(rawSlug);
  try {
    const supabase = createPublicClient();
    const primaryId = `project_${slug}`;
    const fallbackId = `story_${slug}`;

    let { data: detailRes } = await supabase.from('page_content').select('content').eq('id', primaryId).single();
    if (!detailRes?.content) {
      const fallback = await supabase.from('page_content').select('content').eq('id', fallbackId).single();
      detailRes = fallback.data;
    }

    const defaultContent = getDefaultProjectDetailContent(slug);
    const baseContent = (includeDraft ? resolveDraft(detailRes?.content) : detailRes?.content) || {};

    // The card in the projects list is the source for the basics (title, category,
    // date, image, intro) whenever the detail page has none of its own.
    let card: ProjectItem | undefined;
    for (const id of ['projects', 'stories', 'blog']) {
      const { data: listRes } = await supabase.from('page_content').select('content').eq('id', id).single();
      if (!listRes?.content) continue;
      const list: ProjectItem[] =
        listRes.content.projectsSection?.projects ||
        listRes.content.storiesSection?.stories ||
        listRes.content.stories?.items ||
        [];
      card = list.find((p) => p.slug === slug);
      break;
    }
    const firstFilled = (...values: (string | undefined)[]) =>
      values.find((v) => typeof v === 'string' && v.trim() !== '') || '';

    // Auto-resolve library logos and client names for any missing slots
    let adminClients: ClientLogoItem[] = [];
    try {
      adminClients = await getAdminClients();
    } catch {
      adminClients = [];
    }

    const rawLogos: string[] =
      Array.isArray(baseContent.project?.logos) && baseContent.project.logos.length > 0
        ? baseContent.project.logos
        : baseContent.project?.logoUrl
        ? [baseContent.project.logoUrl]
        : [];
    const rawLogoNames: string[] = Array.isArray(baseContent.project?.logoNames)
      ? baseContent.project.logoNames
      : [];

    const resolvedLogosInfo = resolveAllProjectLogos(rawLogos, rawLogoNames, adminClients || []);
    const effectiveClientName = firstFilled(baseContent.project?.clientName, resolvedLogosInfo.defaultClientName);

    return {
      ...defaultContent,
      ...baseContent,
      slug,
      overview: {
        ...defaultContent.overview,
        ...(baseContent.overview || {}),
        introduction: firstFilled(baseContent.overview?.introduction, card?.description),
        date: firstFilled(baseContent.overview?.date, card?.client),
        category: firstFilled(baseContent.overview?.category, card?.category),
      },
      hero: {
        ...defaultContent.hero,
        ...(baseContent.hero || {}),
        image: firstFilled(baseContent.hero?.image, card?.image),
        imageAlt: firstFilled(baseContent.hero?.imageAlt, card?.imageAlt),
      },
      project: {
        ...defaultContent.project,
        ...(baseContent.project || {}),
        title: firstFilled(baseContent.project?.title, card?.title),
        clientName: effectiveClientName,
        logos: resolvedLogosInfo.logos,
        logoNames: resolvedLogosInfo.logoNames,
        logoUrl: resolvedLogosInfo.logos[0] || baseContent.project?.logoUrl || '',
      },
      brief: { ...defaultContent.brief, ...(baseContent.brief || {}) },
      production: { ...defaultContent.production, ...(baseContent.production || {}) },
      galleries: { ...defaultContent.galleries, ...(baseContent.galleries || {}) },
      inquiry: { ...defaultContent.inquiry, ...(baseContent.inquiry || {}) },
      seo: { ...defaultContent.seo, ...(baseContent.seo || {}) },
    };
  } catch (err) {
    console.error(`Exception fetching project detail for ${slug}:`, err);
    return getDefaultProjectDetailContent(slug);
  }
}

export async function saveProjectDetailContent(rawSlug: string, formData: FormData, mode: 'draft' | 'publish' = 'publish') {
  const slug = normalizeSlug(rawSlug);
  try {
    const supabase = createClient();
    const primaryId = `project_${slug}`;

    // 1. Fetch existing content. Readers always prefer 'project_<slug>' and
    //    'projects'; the legacy 'stories'/'blog' records are only read when
    //    'projects' doesn't exist yet.
    const [detailRes, projectsRes] = await Promise.all([
      supabase.from('page_content').select('content').eq('id', primaryId).single(),
      supabase.from('page_content').select('content').eq('id', 'projects').single(),
    ]);

    let parentRecord: any = projectsRes.data?.content;
    if (!parentRecord) {
      const [storiesRes, blogRes] = await Promise.all([
        supabase.from('page_content').select('content').eq('id', 'stories').single(),
        supabase.from('page_content').select('content').eq('id', 'blog').single(),
      ]);
      parentRecord = storiesRes.data?.content || blogRes.data?.content || {};
    }

    const existingData = detailRes.data;

    // Optional rename of the URL slug
    const requestedSlug = normalizeSlug((formData.get('newSlug') as string) || '');
    const newSlug = requestedSlug && requestedSlug !== slug ? requestedSlug : '';
    if (newSlug) {
      if (newSlug === 'new' || newSlug === 'create') return { success: false, error: `"${newSlug}" is a reserved URL.` };
      const { data: clash } = await supabase.from('page_content').select('id').eq('id', `project_${newSlug}`).maybeSingle();
      const listForClash: ProjectItem[] =
        parentRecord.projectsSection?.projects || parentRecord.storiesSection?.stories || parentRecord.stories?.items || DEFAULT_PROJECTS;
      if (clash || listForClash.some((p) => p.slug === newSlug)) {
        return { success: false, error: `The URL "/projects/${newSlug}" is already used by another project. Choose a different slug.` };
      }
    }
    const is_active = existingData?.content?.is_active ?? true;

    // 2. Parse form data
    const safeParseJSON = (jsonStr: string, fallback: any) => {
      try { return jsonStr ? JSON.parse(jsonStr) : fallback; } catch (e) { return fallback; }
    };

    const submittedLogos = safeParseJSON(formData.get('projectLogos') as string, []);
    const submittedLogoNames = safeParseJSON(formData.get('projectLogoNames') as string, []);
    let submittedClientName = (formData.get('projectClientName') as string) || '';

    let saveClients: ClientLogoItem[] = [];
    try {
      saveClients = await getAdminClients();
    } catch {
      saveClients = [];
    }
    const resolvedSaveLogos = resolveAllProjectLogos(submittedLogos, submittedLogoNames, saveClients);
    if (!submittedClientName.trim()) {
      submittedClientName = resolvedSaveLogos.defaultClientName;
    }

    const content: ProjectDetailPageContent = {
      is_active,
      slug,
      ...(newSlug && mode === 'draft' ? { pendingSlug: newSlug } : {}),
      overview: {
        introduction: (formData.get('overviewIntroduction') as string) || '',
        date: (formData.get('overviewDate') as string) || '',
        location: (formData.get('overviewLocation') as string) || '',
        category: (formData.get('overviewCategory') as string) || '',
        services: (formData.get('overviewServices') as string) || '',
      },
      hero: {
        image: (formData.get('heroImage') as string) || '',
        imageAlt: (formData.get('heroImageAlt') as string) || '',
      },
      project: {
        title: (formData.get('projectTitle') as string) || '',
        shortTitle: (formData.get('projectShortTitle') as string) || '',
        description: (formData.get('projectDescription') as string) || '',
        logoUrl: resolvedSaveLogos.logos[0] || (formData.get('projectLogoUrl') as string) || '',
        clientName: submittedClientName,
        logos: resolvedSaveLogos.logos,
        logoNames: resolvedSaveLogos.logoNames,
        introPhotos: safeParseJSON(formData.get('projectIntroPhotos') as string, []),
        introPhotosAlt: safeParseJSON(formData.get('projectIntroPhotosAlt') as string, []),
        questions: safeParseJSON(formData.get('projectQuestions') as string, []),
      },
      brief: {
        briefText: (formData.get('briefText') as string) || '',
        challengesList: safeParseJSON(formData.get('challengesList') as string, []),
      },
      production: {
        approachText: (formData.get('approachText') as string) || '',
        tags: safeParseJSON(formData.get('productionTags') as string, []),
      },
      galleries: {
        behindScenesTitle: (formData.get('behindScenesTitle') as string) || 'Behind the Scenes',
        behindScenes: safeParseJSON(formData.get('behindScenes') as string, []),
        finalWorkTitle: (formData.get('finalWorkTitle') as string) || 'The Final WORK',
        finalWork: safeParseJSON(formData.get('finalWork') as string, []),
        projectGalleryTitle: (formData.get('projectGalleryTitle') as string) || 'PROJECT GALLERY',
        projectGallery: safeParseJSON(formData.get('projectGallery') as string, []),
      },
      inquiry: {
        title: (formData.get('inquiryTitle') as string) || 'Have a Story to Tell?',
        subtitle: (formData.get('inquirySubtitle') as string) || "From a single production to a large-scale campaign or event, let's create visual content that connects.",
        btnText: (formData.get('inquiryBtnText') as string) || 'Contact Us',
        btnLink: (formData.get('inquiryBtnLink') as string) || '/contact',
        videoUrl: (formData.get('inquiryVideoUrl') as string) || 'https://vimeo.com/1192975907',
        email: (formData.get('inquiryEmail') as string) || 'hello@pixelogik.ae',
      },
      seo: seoFromFormData(formData, existingData?.content?.draft?.seo ?? existingData?.content?.seo) as ProjectDetailPageContent['seo'],
    };

    // Also update the matching item in the parent 'projects' list
    let updatedParentContent: any = null;
    const currentProjects: ProjectItem[] =
      parentRecord.projectsSection?.projects || parentRecord.storiesSection?.stories || parentRecord.stories?.items || DEFAULT_PROJECTS;

    // A card created without a slug is addressed by its title (the admin list links to the slugified
    // title), so adopt it instead of adding a duplicate card.
    let existingIndex = currentProjects.findIndex((s) => s.slug === slug);
    if (existingIndex < 0) {
      existingIndex = currentProjects.findIndex((s) => !s.slug && normalizeSlug(s.title || '') === slug);
    }
    const defaults = getDefaultProjectDetailContent(slug);
    const pick = (value: string | undefined, fallbackDefault: string, current: string) =>
      value && value.trim() && value !== fallbackDefault ? value : current;

    if (existingIndex >= 0) {
      // Only copy a detail value onto the card when the admin actually entered it.
      // An untouched detail form holds placeholder defaults (slug-derived title,
      // "17 June 2026", "Event / Production / Commercial", stock hero image) that
      // must not overwrite the card data set in the projects list.
      const card = currentProjects[existingIndex];
      currentProjects[existingIndex] = {
        ...card,
        slug,
        title: pick(content.project.title, defaults.project.title, card.title),
        category: pick(content.overview.category, defaults.overview.category, card.category),
        client: pick(content.overview.date, defaults.overview.date, card.client),
        image: pick(content.hero.image, defaults.hero.image, card.image),
        imageAlt: content.hero.imageAlt || card.imageAlt || '',
        description: pick(content.overview.introduction, defaults.overview.introduction, card.description),
      };
    } else if (existingData?.content) {
      // This address still has a saved page but no card in the list: it is an old address left over
      // from a rename. Saving here would add a second, duplicate project, so refuse instead.
      return {
        success: false,
        error: `"/projects/${slug}" is no longer an active project address (it was renamed or removed). Open the project from the Projects list and edit it there, so the existing page is updated instead of a new one being created.`,
      };
    } else {
      // Slug does not exist in master projects list yet: append a new card
      const newCard: ProjectItem = {
        id: `project-${Date.now()}`,
        title: pick(content.project.title, defaults.project.title, content.project.title || slug),
        category: pick(content.overview.category, defaults.overview.category, content.overview.category || 'Projects'),
        client: pick(content.overview.date, defaults.overview.date, content.overview.date || ''),
        image: pick(content.hero.image, defaults.hero.image, content.hero.image || '/images/blog/featured.jpg'),
        imageAlt: content.hero.imageAlt || '',
        slug: slug,
        description: pick(content.overview.introduction, defaults.overview.introduction, content.overview.introduction || ''),
        isFeatured: false,
        showOnHomepage: false,
      };
      currentProjects.push(newCard);
    }

    updatedParentContent = {
      ...parentRecord,
      projectsSection: {
        ...(parentRecord.projectsSection || {}),
        projects: currentProjects,
      },
      storiesSection: {
        ...(parentRecord.storiesSection || {}),
        stories: currentProjects,
      },
    };

    const inlineError = inlineMediaError(content);
    if (inlineError) return { success: false, error: inlineError };

    if (mode === 'draft') {
      // Live fields and the parent projects list stay untouched until Publish
      const { error: draftError, draftSavedAt } = await persistPageContent(supabase, primaryId, content, 'draft', existingData?.content);
      if (draftError) {
        console.error(`Error saving project draft for ${slug}:`, draftError.message);
        return { success: false, error: draftError.message };
      }
      return { success: true, draftSavedAt };
    }

    // Publishing a rename: the record, its card in the projects list and the URL all move to the new slug
    if (newSlug) {
      content.slug = newSlug;
      const targetIdx = existingIndex >= 0 ? existingIndex : currentProjects.findIndex((p) => p.slug === slug);
      if (updatedParentContent && targetIdx >= 0) {
        const renamed = currentProjects.map((p, i) => (i === targetIdx ? { ...p, slug: newSlug } : p));
        updatedParentContent = {
          ...updatedParentContent,
          // The featured/spotlight block keeps its own copy of the slug: keep it pointing at the renamed project
          ...(updatedParentContent.featured?.slug === slug
            ? { featured: { ...updatedParentContent.featured, slug: newSlug } }
            : {}),
          projectsSection: { ...(updatedParentContent.projectsSection || {}), projects: renamed },
          storiesSection: { ...(updatedParentContent.storiesSection || {}), stories: renamed },
        };
      }
    }
    const writeId = newSlug ? `project_${newSlug}` : primaryId;

    // Write the detail page and the parent list in the same round trip
    const [detailWrite, parentWrite] = await Promise.all([
      supabase.from('page_content').upsert({ id: writeId, content }, { onConflict: 'id' }),
      updatedParentContent
        ? supabase.from('page_content').upsert({ id: 'projects', content: updatedParentContent }, { onConflict: 'id' })
        : Promise.resolve({ error: null }),
    ]);

    if (detailWrite.error) {
      console.error(`Error saving project detail for ${slug}:`, detailWrite.error.message);
      return { success: false, error: detailWrite.error.message };
    }

    recordAuditLog(
      {
        pageId: writeId,
        page: `Project: ${content.project?.title || slug}`,
        path: `/admin/projects/${newSlug || slug}`,
        action: 'PUBLISH',
        summary: `Project '${content.project?.title || slug}': Published live detail page and card updates`,
        oldContent: existingData?.content || {},
        newContent: content,
        details: { mode: 'publish' },
      },
      supabase
    ).catch((e) => console.warn('Audit log error for saveProjectDetailContent:', e));
    if (parentWrite.error) {
      console.error('Error syncing project item with main projects list:', parentWrite.error.message);
    }

    if (newSlug) {
      // Drop the old record (and its draft) so the old URL no longer resolves
      const { error: delError } = await supabase.from('page_content').delete().in('id', [primaryId, `story_${slug}`]);
      if (delError) console.error(`Error removing old project record ${slug}:`, delError.message);
      // A delete blocked by database permissions removes nothing and reports no error, so check it
      const { data: stillThere } = await supabase.from('page_content').select('id').in('id', [primaryId, `story_${slug}`]);
      if (delError || (stillThere && stillThere.length > 0)) {
        revalidatePublicSite();
        return {
          success: true,
          slug: newSlug,
          warning: `Renamed to /projects/${newSlug}, but the old record "${slug}" could not be deleted (${delError?.message || 'blocked by database permissions'}). The old address may still open until it is removed in Supabase.`,
        };
      }
    }

    revalidatePublicSite();
    if (newSlug) {
      revalidatePath(`/projects/${slug}`);
      revalidatePath(`/projects/${newSlug}`);
      revalidatePath('/admin/projects');
    }
    return { success: true, slug: newSlug || slug };
  } catch (err: any) {
    console.error(`Exception saving project detail for ${slug}:`, err);
    return { success: false, error: err.message || 'Unknown error' };
  }
}

export async function getRelatedProjects(
  rawSlug: string,
  category: string = '',
  services: string = '',
  limit: number = 3
): Promise<ProjectItem[]> {
  const currentSlug = normalizeSlug(rawSlug);
  try {
    const supabase = createPublicClient();

    // Fetch projects list from 'projects', 'stories' or 'blog' record
    let { data } = await supabase
      .from('page_content')
      .select('content')
      .eq('id', 'projects')
      .single();

    if (!data?.content) {
      const fallbackStories = await supabase
        .from('page_content')
        .select('content')
        .eq('id', 'stories')
        .single();
      data = fallbackStories.data;
    }

    if (!data?.content) {
      const fallbackBlog = await supabase
        .from('page_content')
        .select('content')
        .eq('id', 'blog')
        .single();
      data = fallbackBlog.data;
    }

    const allProjects: ProjectItem[] =
      data?.content?.projectsSection?.projects ||
      data?.content?.storiesSection?.stories ||
      data?.content?.stories?.items ||
      DEFAULT_PROJECTS;

    // Filter out current active project
    const otherProjects = allProjects.filter((s) => s.slug && s.slug !== currentSlug);
    if (otherProjects.length === 0) {
      return DEFAULT_PROJECTS.filter((s) => s.slug !== currentSlug).slice(0, limit);
    }

    // Tokenize category & services for smart relevance matching
    const tokenize = (str: string) =>
      str
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length > 2);

    const targetTokens = new Set([...tokenize(category), ...tokenize(services)]);
    const targetCatLower = category.toLowerCase().trim();

    // Score candidate projects based on category & topic overlap
    const scored = otherProjects.map((project) => {
      let score = 0;
      const projectCat = (project.category || '').toLowerCase().trim();

      // Strong boost for matching or partially matching category
      if (projectCat && targetCatLower) {
        if (projectCat === targetCatLower) {
          score += 15;
        } else if (targetCatLower.includes(projectCat) || projectCat.includes(targetCatLower)) {
          score += 8;
        }
      }

      // Keyword token overlap across category, title, description
      const projectTokens = tokenize(`${project.category || ''} ${project.title || ''} ${project.description || ''}`);
      for (const token of projectTokens) {
        if (targetTokens.has(token)) {
          score += 2;
        }
      }

      return { project, score };
    });

    // Sort by relevance score descending
    scored.sort((a, b) => b.score - a.score);

    const related = scored.map((s) => s.project);

    // If not enough matches with score > 0, pad with remaining default projects
    // (only up to 3, so a larger `limit` for pagination doesn't fill the list with sample projects)
    if (related.length < Math.min(limit, 3)) {
      const remaining = DEFAULT_PROJECTS.filter(
        (s) => s.slug !== currentSlug && !related.some((r) => r.slug === s.slug)
      );
      related.push(...remaining.slice(0, Math.min(limit, 3) - related.length));
    }

    return related.slice(0, limit);
  } catch (err) {
    console.error('Error fetching related projects:', err);
    return DEFAULT_PROJECTS.filter((s) => s.slug !== currentSlug).slice(0, limit);
  }
}

// Aliases for backwards compatibility
export const getStoryDetailContent = getProjectDetailContent;
export const saveStoryDetailContent = saveProjectDetailContent;
export const getRelatedStories = getRelatedProjects;

export async function getAdminClients(): Promise<ClientLogoItem[]> {
  try {
    const supabase = createPublicClient();
    const { data } = await supabase
      .from('page_content')
      .select('clients:content->clients')
      .eq('id', 'homepage')
      .single();
    const clientsData = (data as any)?.clients;
    if (!clientsData) return [];
    const items =
      Array.isArray(clientsData.items) && clientsData.items.length > 0
        ? clientsData.items
        : Array.isArray(clientsData.logos) && !Array.isArray(clientsData.logos[0]) && clientsData.logos.length > 0
        ? clientsData.logos
        : [];
    return items;
  } catch (err) {
    console.error('Error fetching admin clients in projects:', err);
    return [];
  }
}
