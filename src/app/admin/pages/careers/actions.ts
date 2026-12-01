'use server'

import { createClient } from '@/lib/supabase/server'
import { inlineMediaError } from '@/lib/cms/inlineMedia'
import { DEFAULT_CAREERS_CONTENT } from '@/types/careers'
import { revalidatePath } from 'next/cache'
import { revalidatePublicSite } from '@/lib/cms/revalidatePublicSite'
import { persistPageContent, resolveDraft, type SaveMode } from '@/lib/cms/pageDraft'

export async function getCareersContent() {
  try {
    const supabase = createClient()
    const { data, error } = await supabase
      .from('page_content')
      .select('content')
      .eq('id', 'careers')
      .single()

    if (error || !data?.content) {
      return DEFAULT_CAREERS_CONTENT
    }

    const draftContent = resolveDraft(data.content)
    const heroContent = draftContent.hero || {}
    const resolvedHeroVideoUrl = heroContent.videoUrl || heroContent.heroVideoUrl || DEFAULT_CAREERS_CONTENT.hero.videoUrl

    return {
      ...DEFAULT_CAREERS_CONTENT,
      ...draftContent,
      hero: { 
        ...DEFAULT_CAREERS_CONTENT.hero, 
        ...heroContent,
        videoUrl: resolvedHeroVideoUrl,
        heroVideoUrl: resolvedHeroVideoUrl
      },
      rolesSection: { 
        ...DEFAULT_CAREERS_CONTENT.rolesSection, 
        ...(draftContent.rolesSection || {}),
        roles: draftContent.rolesSection?.roles || DEFAULT_CAREERS_CONTENT.rolesSection.roles
      },
      specialty: { ...DEFAULT_CAREERS_CONTENT.specialty, ...(draftContent.specialty || {}) },
      freelancerSection: { ...DEFAULT_CAREERS_CONTENT.freelancerSection, ...(draftContent.freelancerSection || {}) },
      storiesSection: {
        ...DEFAULT_CAREERS_CONTENT.storiesSection,
        ...(draftContent.storiesSection || {}),
        stories: draftContent.storiesSection?.stories || DEFAULT_CAREERS_CONTENT.storiesSection?.stories
      },
      talentPoolSection: { ...DEFAULT_CAREERS_CONTENT.talentPoolSection, ...(draftContent.talentPoolSection || {}) },
      seo: { ...DEFAULT_CAREERS_CONTENT.seo, ...(draftContent.seo || {}) }
    }
  } catch (err) {
    console.error('Error in getCareersContent:', err)
    return DEFAULT_CAREERS_CONTENT
  }
}

export async function saveCareersContent(formData: FormData, mode: SaveMode = 'publish') {
  try {
    const supabase = createClient()

    // 1. Fetch existing content to preserve is_active and other states
    const { data: existing } = await supabase
      .from('page_content')
      .select('content')
      .eq('id', 'careers')
      .single()

    const is_active = existing?.content?.is_active ?? true

    // 2. Parse form data
    const heroTitlePrefix = formData.get('heroTitlePrefix')?.toString() || "Build"
    const heroTitle = formData.get('heroTitle')?.toString() || "Your Career with Pixelogik"
    const heroSubtitle = formData.get('heroSubtitle')?.toString() || ""
    const heroVideoUrl = formData.get('heroVideoUrl')?.toString() || formData.get('videoUrl')?.toString() || DEFAULT_CAREERS_CONTENT.hero.videoUrl
    const heroImage = formData.get('heroImage')?.toString() || "/images/careers/hero-crew.jpg"
    const heroImageAlt = formData.get('heroImageAlt')?.toString() || ""
    const heroBadgeTag = formData.get('heroBadgeTag')?.toString() || "Join Our Team"
    const heroBadgeText = formData.get('heroBadgeText')?.toString() || ""

    const rolesTitlePrefix = formData.get('rolesTitlePrefix')?.toString() || "Open"
    const rolesTitle = formData.get('rolesTitle')?.toString() || "Roles"
    const rolesJson = formData.get('rolesJson')?.toString()
    let roles = DEFAULT_CAREERS_CONTENT.rolesSection.roles
    if (rolesJson) {
      try {
        roles = JSON.parse(rolesJson)
      } catch (e) {
        console.error("Error parsing rolesJson:", e)
      }
    }

    const specialtyTitle = formData.get('specialtyTitle')?.toString() || "Join our Creative Freelancer Community"
    const specialtySubtitle = formData.get('specialtySubtitle')?.toString() || "Are you a freelancer? Share your details with us and explore opportunities to collaborate on exciting projects."
    const specialtyBtn = formData.get('specialtyBtn')?.toString() || "Join Crew"
    const specialtyBtnLink = formData.get('specialtyBtnLink')?.toString() || "#freelancer"
    const specialtyGoogleFormUrl = formData.get('specialtyGoogleFormUrl')?.toString() || existing?.content?.specialty?.googleFormUrl || ""
    const specialtyFormId = formData.get('specialtyFormId')?.toString() || existing?.content?.specialty?.formId || existing?.content?.freelancerSection?.formId || "freelancers-circle"

    const freelancerTitle = formData.get('freelancerTitle')?.toString() || specialtyTitle || existing?.content?.freelancerSection?.title || DEFAULT_CAREERS_CONTENT.freelancerSection.title
    const freelancerSubtitle = formData.get('freelancerSubtitle')?.toString() || specialtySubtitle || existing?.content?.freelancerSection?.subtitle || DEFAULT_CAREERS_CONTENT.freelancerSection.subtitle
    const freelancerBtnText = formData.get('freelancerBtnText')?.toString() || specialtyBtn || existing?.content?.freelancerSection?.btnText || DEFAULT_CAREERS_CONTENT.freelancerSection.btnText

    const storiesTitle = formData.get('storiesTitle')?.toString() || "Stories From Pixelogik"
    const storiesSubtitle = formData.get('storiesSubtitle')?.toString() || "A glimpse into the people, projects, and moments behind Pixelogik.<br />See what’s happening beyond the final frame."
    const storiesBtnText = formData.get('storiesBtnText')?.toString() || "Inside Pixelogik"
    const storiesBtnLink = formData.get('storiesBtnLink')?.toString() || "/projects"
    const storiesJson = formData.get('storiesJson')?.toString()
    let stories = DEFAULT_CAREERS_CONTENT.storiesSection?.stories || []
    if (storiesJson) {
      try {
        stories = JSON.parse(storiesJson)
      } catch (e) {
        console.error("Error parsing storiesJson:", e)
      }
    }

    const talentTitlePrefix = formData.get('talentTitlePrefix')?.toString() || "Don't See"
    const talentTitle = formData.get('talentTitle')?.toString() || "the Right Role?"
    const talentSubtitle = formData.get('talentSubtitle')?.toString() || ""
    const talentEmail = formData.get('talentEmail')?.toString() || "careers@pixelogik.ae"

    const metaTitle = formData.get('seoMetaTitle')?.toString() || formData.get('metaTitle')?.toString() || existing?.content?.seo?.metaTitle || DEFAULT_CAREERS_CONTENT.seo.metaTitle
    const metaDescription = formData.get('seoMetaDescription')?.toString() || formData.get('metaDescription')?.toString() || existing?.content?.seo?.metaDescription || DEFAULT_CAREERS_CONTENT.seo.metaDescription
    const keywords = formData.get('seoKeywords')?.toString() || formData.get('keywords')?.toString() || existing?.content?.seo?.keywords || DEFAULT_CAREERS_CONTENT.seo.keywords
    const canonicalUrl = formData.get('seoCanonicalUrl')?.toString() || formData.get('canonicalUrl')?.toString() || existing?.content?.seo?.canonicalUrl || DEFAULT_CAREERS_CONTENT.seo.canonicalUrl
    const ogImage = formData.get('seoOgImage')?.toString() || formData.get('ogImage')?.toString() || existing?.content?.seo?.ogImage || DEFAULT_CAREERS_CONTENT.seo.ogImage
    const robots = formData.get('seoRobots')?.toString() || formData.get('robots')?.toString() || existing?.content?.seo?.robots || DEFAULT_CAREERS_CONTENT.seo.robots
    const ogTitle = formData.get('seoOgTitle')?.toString() || existing?.content?.seo?.ogTitle
    const ogDescription = formData.get('seoOgDescription')?.toString() || existing?.content?.seo?.ogDescription
    const twitterCard = formData.get('seoTwitterCard')?.toString() || existing?.content?.seo?.twitterCard

    const content = {
      is_active,
      hero: {
        titlePrefix: heroTitlePrefix,
        title: heroTitle,
        subtitle: heroSubtitle,
        videoUrl: heroVideoUrl,
        heroVideoUrl,
        heroImage,
        heroImageAlt,
        badgeTag: heroBadgeTag,
        badgeText: heroBadgeText
      },
      rolesSection: {
        titlePrefix: rolesTitlePrefix,
        title: rolesTitle,
        roles
      },
      specialty: {
        title: specialtyTitle,
        subtitle: specialtySubtitle,
        btn: specialtyBtn,
        btn_link: specialtyBtnLink,
        btnLink: specialtyBtnLink,
        googleFormUrl: specialtyGoogleFormUrl,
        formId: specialtyFormId,
      },
      freelancerSection: {
        title: freelancerTitle,
        subtitle: freelancerSubtitle,
        btnText: freelancerBtnText,
        formId: specialtyFormId,
      },
      storiesSection: {
        title: storiesTitle,
        subtitle: storiesSubtitle,
        btnText: storiesBtnText,
        btnLink: storiesBtnLink,
        stories
      },
      talentPoolSection: {
        titlePrefix: talentTitlePrefix,
        title: talentTitle,
        subtitle: talentSubtitle,
        email: talentEmail
      },
      seo: {
        metaTitle,
        metaDescription,
        keywords,
        canonicalUrl,
        ogImage,
        robots,
        ...(ogTitle ? { ogTitle } : {}),
        ...(ogDescription ? { ogDescription } : {}),
        ...(twitterCard ? { twitterCard } : {}),
      }
    }

    const inlineError = inlineMediaError(content)
    if (inlineError) return { success: false, error: inlineError }

    const { error, draftSavedAt } = await persistPageContent(supabase, 'careers', content, mode, existing?.content)

    if (error) {
      console.error('Error upserting careers content:', error)
      return { success: false, error: error.message }
    }

    revalidatePath('/careers')
    revalidatePath('/admin/pages/careers')

    if (mode === 'publish') revalidatePublicSite()
    return { success: true, draftSavedAt }
  } catch (err: any) {
    console.error('Failed to save careers content:', err)
    return { success: false, error: err?.message || 'Server error' }
  }
}
