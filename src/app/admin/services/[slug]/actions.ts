'use server';

import { createClient } from '@/lib/supabase/server';
import { inlineMediaError } from '@/lib/cms/inlineMedia';
import { getDefaultServiceDetailContent, LEGACY_SERVICE_SLUGS, ServiceDetailPageContent } from '@/data/service-page-defaults';
import { DEFAULT_SERVICES, ServiceOfferingItem } from '@/data/services-catalog';
import { revalidatePublicSite } from '@/lib/cms/revalidatePublicSite';
import { seoFromFormData } from '@/lib/seo/seo';
import { recordAuditLog } from '@/lib/cms/auditLogger';

export async function getServiceDetailContent(slug: string): Promise<ServiceDetailPageContent | null> {
  try {
    const supabase = createClient();
    const pageId = `service_${slug}`;

    const legacySlug = LEGACY_SERVICE_SLUGS[slug];
    let [detailRes, servicesRes] = await Promise.all([
      supabase.from('page_content').select('content').eq('id', pageId).single(),
      // Only the offerings list is needed to find the matching catalog entry
      supabase.from('page_content').select('items:content->services->items').eq('id', 'services').single(),
    ]);

    if (!detailRes.data?.content && legacySlug) {
      detailRes = await supabase.from('page_content').select('content').eq('id', `service_${legacySlug}`).single();
    }

    const defaultContent = getDefaultServiceDetailContent(slug);

    // Look for matching catalog entry from services list
    const servicesItems: ServiceOfferingItem[] = (servicesRes.data as any)?.items || DEFAULT_SERVICES;
    const matchedService = servicesItems.find((s) => s.id === slug || (legacySlug !== undefined && s.id === legacySlug));

    const savedContent = detailRes.data?.content || {};
    // An unpublished draft takes priority in the editor; the public site only reads the published fields
    const draft = savedContent.draft as ServiceDetailPageContent | undefined;
    const baseContent = draft || savedContent;

    const catalogData = {
      ...(defaultContent.catalog || {
        titlePrimary: slug.replace(/-/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
        titleSecondary: 'in UAE',
        shortTitle: slug.replace(/-/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
        tag: 'Visual · Dynamic',
        description: '',
        highlightPhrase: '',
        tags: ['CONCEPT DEVELOPMENT', 'PRE-PRODUCTION', 'FILMING & DIRECTION', 'EDITING & FINAL DELIVERY'],
        image: '/img/photo-coastal-sunset-speedboat-aerial.jpg',
        video: 'https://pixelogik.ae/wp-content/uploads/2025/01/ADBW-WRAPUP-WEBSITE-FILE.mp4',
        cta: `Explore ${slug.replace(/-/g, ' ')}`,
        ctaLink: `/services/${slug}`,
      }),
      ...(baseContent.catalog || {}),
      ...(matchedService && !draft
        ? {
            titlePrimary: matchedService.titlePrimary || baseContent.catalog?.titlePrimary || defaultContent.catalog?.titlePrimary,
            titleSecondary: matchedService.titleSecondary !== undefined ? matchedService.titleSecondary : (baseContent.catalog?.titleSecondary ?? defaultContent.catalog?.titleSecondary),
            shortTitle: matchedService.shortTitle || baseContent.catalog?.shortTitle || defaultContent.catalog?.shortTitle,
            tag: matchedService.tag || baseContent.catalog?.tag || defaultContent.catalog?.tag,
            description: matchedService.description || baseContent.catalog?.description || defaultContent.catalog?.description,
            highlightPhrase: matchedService.highlightPhrase !== undefined ? matchedService.highlightPhrase : (baseContent.catalog?.highlightPhrase ?? defaultContent.catalog?.highlightPhrase),
            tags: matchedService.tags && matchedService.tags.length > 0 ? matchedService.tags : (baseContent.catalog?.tags || defaultContent.catalog?.tags),
            image: matchedService.image || baseContent.catalog?.image || defaultContent.catalog?.image,
            video: matchedService.video || baseContent.catalog?.video || defaultContent.catalog?.video,
            cta: matchedService.cta || baseContent.catalog?.cta || defaultContent.catalog?.cta,
            ctaLink: matchedService.ctaLink || baseContent.catalog?.ctaLink || defaultContent.catalog?.ctaLink,
          }
        : {}),
    };

    return {
      ...defaultContent,
      ...baseContent,
      slug,
      catalog: catalogData,
      hasDraft: !!draft,
      draftSavedAt: draft ? savedContent.draft_saved_at : undefined,
    };
  } catch (err) {
    console.error(`Exception fetching service detail for ${slug}:`, err);
    return getDefaultServiceDetailContent(slug);
  }
}

export async function saveServiceDetailContent(
  slug: string,
  formData: FormData,
  mode: 'draft' | 'publish' = 'publish'
) {
  try {
    const supabase = createClient();
    const pageId = `service_${slug}`;

    // 1. Fetch existing content to preserve properties like is_active
    let [detailRes, servicesRes] = await Promise.all([
      supabase.from('page_content').select('content').eq('id', pageId).single(),
      supabase.from('page_content').select('content').eq('id', 'services').single(),
    ]);

    const legacySlug = LEGACY_SERVICE_SLUGS[slug];
    if (!detailRes.data?.content && legacySlug) {
      detailRes = await supabase.from('page_content').select('content').eq('id', `service_${legacySlug}`).single();
    }

    const existingData = detailRes.data;

    // Optional rename of the URL slug
    const requestedSlug = ((formData.get('newSlug') as string) || '')
      .toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const newSlug = requestedSlug && requestedSlug !== slug ? requestedSlug : '';
    if (newSlug) {
      if (newSlug === 'new') return { success: false, error: `"${newSlug}" is a reserved URL.` };
      const { data: clash } = await supabase.from('page_content').select('id').eq('id', `service_${newSlug}`).maybeSingle();
      const offeringsForClash: ServiceOfferingItem[] = servicesRes.data?.content?.services?.items || DEFAULT_SERVICES;
      if (clash || offeringsForClash.some((o) => o.id === newSlug)) {
        return { success: false, error: `The URL "/services/${newSlug}" is already used by another service. Choose a different slug.` };
      }
    }
    const finalSlug = mode === 'publish' && newSlug ? newSlug : slug;
    const is_active = existingData?.content?.is_active ?? true;

    // 2. Catalog / Overview Card Fields
    const catalogTitlePrimary = (formData.get('catalogTitlePrimary') as string) || '';
    const catalogTitleSecondary = (formData.get('catalogTitleSecondary') as string) || '';
    const catalogShortTitle = (formData.get('catalogShortTitle') as string) || '';
    const catalogTag = (formData.get('catalogTag') as string) || '';
    const catalogDescription = (formData.get('catalogDescription') as string) || '';
    const catalogHighlightPhrase = (formData.get('catalogHighlightPhrase') as string) || '';
    const catalogImage = (formData.get('catalogImage') as string) || '';
    const catalogImageAlt = (formData.get('catalogImageAlt') as string) || '';
    const catalogVideo = (formData.get('catalogVideo') as string) || '';
    const catalogCta = (formData.get('catalogCta') as string) || '';
    // The CTA always points at this service's own page, so it follows the slug
    const catalogCtaLink = `/services/${finalSlug}`;

    let catalogTags: string[] = [];
    const catalogTagsJson = formData.get('catalogTagsJson') as string;
    try {
      if (catalogTagsJson) catalogTags = JSON.parse(catalogTagsJson);
    } catch (e) {
      console.error('Error parsing catalogTagsJson:', e);
    }

    // 3. Hero Section
    const heroTitle = (formData.get('heroTitle') as string) || '';
    const heroVideoUrl = (formData.get('heroVideoUrl') as string) || '';
    const heroPoster = (formData.get('heroPoster') as string) || '';
    const heroScrollIndicator = (formData.get('heroScrollIndicator') as string) || '';

    // 4. Intro Section
    const introHeading = (formData.get('introHeading') as string) || '';
    const introProjectLinkText = (formData.get('introProjectLinkText') as string) || '';
    const introProjectLinkHref = (formData.get('introProjectLinkHref') as string) || '';
    const introDescription = (formData.get('introDescription') as string) || '';
    const introParagraph1 = (formData.get('introParagraph1') as string) || introDescription;
    const introParagraph2 = (formData.get('introParagraph2') as string) || '';
    const introParagraph3 = (formData.get('introParagraph3') as string) || '';

    // 5. What We Do (Sub-offerings)
    const whatWeDoHeadingTitle = (formData.get('whatWeDoHeadingTitle') as string) || '';
    const whatWeDoSectionTitle = (formData.get('whatWeDoSectionTitle') as string) || '';
    const whatWeDoHeadingDescription = (formData.get('whatWeDoHeadingDescription') as string) || '';
    const whatWeDoItemsJson = formData.get('whatWeDoItemsJson') as string;
    let whatWeDoItems = [];
    try {
      if (whatWeDoItemsJson) whatWeDoItems = JSON.parse(whatWeDoItemsJson);
    } catch (e) {
      console.error('Error parsing whatWeDoItemsJson:', e);
    }

    // 6. Featured Projects Showcase
    const featuredHeadingTitle = (formData.get('featuredHeadingTitle') as string) || '';
    const featuredHeadingDescription = (formData.get('featuredHeadingDescription') as string) || '';
    const featuredProjectsJson = formData.get('featuredProjectsJson') as string;
    const featuredCtaText = (formData.get('featuredCtaText') as string) || '';
    const featuredCtaLink = (formData.get('featuredCtaLink') as string) || '';
    let featuredProjects = [];
    try {
      if (featuredProjectsJson) featuredProjects = JSON.parse(featuredProjectsJson);
    } catch (e) {
      console.error('Error parsing featuredProjectsJson:', e);
    }

    // Explore Other Services header
    const remainingTitle = (formData.get('remainingTitle') as string) || '';
    const remainingSubtitle = (formData.get('remainingSubtitle') as string) || '';

    // 7. FAQs
    const faqEyebrow = (formData.get('faqEyebrow') as string) || '';
    const faqTitle = (formData.get('faqTitle') as string) || '';
    const faqItemsJson = formData.get('faqItemsJson') as string;
    let faqItems = [];
    try {
      if (faqItemsJson) faqItems = JSON.parse(faqItemsJson);
    } catch (e) {
      console.error('Error parsing faqItemsJson:', e);
    }

    // 8. Story / Inquiry Section
    const storyTitle = (formData.get('storyTitle') as string) || '';
    const storySubtitle = (formData.get('storySubtitle') as string) || '';
    const storyBtnText = (formData.get('storyBtnText') as string) || '';
    const storyBtnLink = (formData.get('storyBtnLink') as string) || '';
    const storyVideoUrl = (formData.get('storyVideoUrl') as string) || '';

    // 9. SEO Metadata
    const existingSeo = existingData?.content?.draft?.seo || existingData?.content?.seo || {
      metaTitle: `${slug} in UAE | Pixelogik`,
      metaDescription: 'Media Production Services in UAE',
      keywords: `${slug.replace(/-/g, ', ')}, video production, media services, abu dhabi, uae, pixelogik`,
      canonicalUrl: `https://pixelogik.ae/services/${slug}`,
      ogImage: catalogImage || 'https://images.unsplash.com/photo-1485846234645-a62644f84728?q=80&w=800&auto=format&fit=crop',
      robots: 'index, follow',
    };

    const content: ServiceDetailPageContent = {
      is_active,
      slug: finalSlug,
      ...(newSlug && mode === 'draft' ? { pendingSlug: newSlug } : {}),
      catalog: {
        titlePrimary: catalogTitlePrimary,
        titleSecondary: catalogTitleSecondary,
        shortTitle: catalogShortTitle,
        tag: catalogTag,
        description: catalogDescription,
        highlightPhrase: catalogHighlightPhrase,
        tags: catalogTags,
        image: catalogImage,
        imageAlt: catalogImageAlt,
        video: catalogVideo,
        cta: catalogCta,
        ctaLink: catalogCtaLink,
      },
      hero: {
        title: heroTitle,
        videoUrl: heroVideoUrl,
        poster: heroPoster,
        posterAlt: ((formData.get('heroPosterAlt') as string) || '').trim(),
        scrollIndicator: heroScrollIndicator,
      },
      intro: {
        heading: introHeading,
        projectLinkText: introProjectLinkText,
        projectLinkHref: introProjectLinkHref,
        description: introDescription || introParagraph1,
        paragraph1: introParagraph1 || introDescription,
        paragraph2: introParagraph2,
        paragraph3: introParagraph3,
      },
      whatWeDo: {
        headingTitle: whatWeDoHeadingTitle,
        sectionTitle: whatWeDoSectionTitle,
        headingDescription: whatWeDoHeadingDescription,
        items: whatWeDoItems,
      },
      featured: {
        headingTitle: featuredHeadingTitle,
        headingDescription: featuredHeadingDescription,
        projects: featuredProjects,
        ctaText: featuredCtaText,
        ctaLink: featuredCtaLink,
      },
      remaining: {
        title: remainingTitle,
        subtitle: remainingSubtitle,
      },
      faq: {
        eyebrow: faqEyebrow,
        title: faqTitle,
        items: faqItems,
      },
      story: {
        title: storyTitle,
        subtitle: storySubtitle,
        btnText: storyBtnText || 'Contact Us',
        btnLink: storyBtnLink || '/contact',
        videoUrl: storyVideoUrl || '/videos/hero-bg.mp4',
      },
      seo: (() => {
        const seo = seoFromFormData(formData, existingSeo);
        return {
          ...existingSeo,
          ...seo,
          canonicalUrl: (seo.canonicalUrl || '').replace(`/services/${slug}`, `/services/${finalSlug}`),
        };
      })() as ServiceDetailPageContent['seo'],
    };

    if (mode === 'draft') {
      const inlineDraftError = inlineMediaError(content);
      if (inlineDraftError) return { success: false, error: inlineDraftError };

      // Keep the live (published) fields untouched; stash the edits under `draft`
      const draftSavedAt = new Date().toISOString();
      const { error: draftError } = await supabase.from('page_content').upsert(
        {
          id: pageId,
          content: { ...(existingData?.content || { is_active }), draft: content, draft_saved_at: draftSavedAt },
        },
        { onConflict: 'id' }
      );
      if (draftError) {
        console.error(`Error saving service draft for ${slug}:`, draftError.message);
        return { success: false, error: draftError.message };
      }

      recordAuditLog(
        {
          pageId,
          page: `Service: ${catalogTitlePrimary || slug}`,
          path: `/admin/services/${slug}`,
          action: 'DRAFT_SAVE',
          summary: `Service '${catalogTitlePrimary || slug}': Saved unpublished draft`,
          oldContent: existingData?.content?.draft || existingData?.content || {},
          newContent: content,
          details: { mode: 'draft' },
        },
        supabase
      ).catch((e) => console.warn('Audit log error for service draft:', e));

      return { success: true, draftSavedAt };
    }

    // Also update the matching item in the parent 'services' offerings list
    const existingServicesContent = servicesRes.data?.content || {};
    let currentOfferings: ServiceOfferingItem[] =
      existingServicesContent.services?.items || DEFAULT_SERVICES;

    const updatedOffering: ServiceOfferingItem = {
      id: finalSlug,
      titlePrimary: catalogTitlePrimary || finalSlug,
      titleSecondary: catalogTitleSecondary,
      shortTitle: catalogShortTitle,
      tag: catalogTag,
      description: catalogDescription,
      highlightPhrase: catalogHighlightPhrase,
      tags: catalogTags,
      image: catalogImage,
      imageAlt: catalogImageAlt,
      video: catalogVideo,
      cta: catalogCta,
      ctaLink: catalogCtaLink,
    };

    const existingIndex = currentOfferings.findIndex((s) => s.id === slug || (legacySlug !== undefined && s.id === legacySlug));
    if (existingIndex >= 0) {
      currentOfferings[existingIndex] = {
        ...currentOfferings[existingIndex],
        ...updatedOffering,
      };
    } else {
      currentOfferings.push(updatedOffering);
    }

    const inlineError = inlineMediaError(content);
    if (inlineError) return { success: false, error: inlineError };

    // Save the service detail and the offerings list in the same round trip
    const [{ error }, servicesWrite] = await Promise.all([
      supabase
        .from('page_content')
        .upsert({ id: `service_${finalSlug}`, content }, { onConflict: 'id' }),
      supabase.from('page_content').upsert(
        {
          id: 'services',
          content: {
            ...existingServicesContent,
            services: {
              ...(existingServicesContent.services || {}),
              title: existingServicesContent.services?.title || 'What We Do',
              items: currentOfferings,
            },
          },
        },
        { onConflict: 'id' }
      ),
    ]);

    if (error) {
      console.error(`Error saving service detail content for ${slug}:`, error.message);
      return { success: false, error: error.message };
    }
    if (servicesWrite.error) {
      console.error('Error syncing catalog offering item with main services list:', servicesWrite.error.message);
    }

    recordAuditLog(
      {
        pageId: `service_${finalSlug}`,
        page: `Service: ${catalogTitlePrimary || finalSlug}`,
        path: `/admin/services/${finalSlug}`,
        action: 'PUBLISH',
        summary: `Service '${catalogTitlePrimary || finalSlug}': Published live detail page and catalog updates`,
        oldContent: existingData?.content || {},
        newContent: content,
        details: { mode: 'publish' },
      },
      supabase
    ).catch((e) => console.warn('Audit log error for service publish:', e));

    if (finalSlug !== slug) {
      // Drop the old record (and its draft) so the old URL no longer resolves
      const oldIds = [pageId, ...(legacySlug ? [`service_${legacySlug}`] : [])];
      const { error: delError } = await supabase.from('page_content').delete().in('id', oldIds);
      if (delError) console.error(`Error removing old service record ${slug}:`, delError.message);
      // A delete blocked by database permissions removes nothing and reports no error, so check it
      const { data: stillThere } = await supabase.from('page_content').select('id').in('id', oldIds);
      if (delError || (stillThere && stillThere.length > 0)) {
        revalidatePublicSite();
        return {
          success: true,
          slug: finalSlug,
          warning: `Renamed to /services/${finalSlug}, but the old record "${slug}" could not be deleted (${delError?.message || 'blocked by database permissions'}). The old address may still open until it is removed in Supabase.`,
        };
      }
    }

    revalidatePublicSite();
    return { success: true, slug: finalSlug };
  } catch (err: any) {
    console.error(`Exception saving service detail for ${slug}:`, err);
    return { success: false, error: err.message || 'Unknown error' };
  }
}
