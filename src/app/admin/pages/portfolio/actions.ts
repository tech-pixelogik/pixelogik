'use server'

import { createClient } from '@/lib/supabase/server'
import { inlineMediaError } from '@/lib/cms/inlineMedia'
import { revalidatePublicSite } from '@/lib/cms/revalidatePublicSite'
import { persistPageContent, resolveDraft, type SaveMode } from '@/lib/cms/pageDraft'
import { seoFromFormData } from '@/lib/seo/seo'

export async function getPortfolioContent() {
  try {
    const supabase = createClient()
    
    // The page editor only edits hero + intro; showcase items are managed in
    // /admin/portfolio, so skip that (large) section here.
    const { data, error } = await supabase
      .from('page_content')
      .select('hero:content->hero, intro:content->intro, seo:content->seo, draft:content->draft, draft_saved_at:content->draft_saved_at')
      .eq('id', 'portfolio')
      .single()

    if (error) {
      console.error('Error fetching portfolio content:', error)
      return null
    }

    const row = data as any
    if (row?.draft) {
      return { hero: row.draft.hero, intro: row.draft.intro, seo: row.draft.seo, hasDraft: true, draftSavedAt: row.draft_saved_at }
    }
    return { hero: row?.hero, intro: row?.intro, seo: row?.seo }
  } catch (err) {
    console.error('Exception fetching portfolio content:', err)
    return null
  }
}

export async function savePortfolioContent(formData: FormData, mode: SaveMode = 'publish') {
  try {
    const supabase = createClient()

    // Fetch existing content to preserve properties like is_active
    const { data: existingData } = await supabase
      .from('page_content')
      .select('content')
      .eq('id', 'portfolio')
      .single()

    const is_active = existingData?.content?.is_active ?? true

    // 1. Hero Projects
    const heroProjectsJson = formData.get('heroProjectsJson') as string
    let heroProjects = []
    if (heroProjectsJson) {
      try {
        heroProjects = JSON.parse(heroProjectsJson)
      } catch (e) {
        console.error('Error parsing heroProjectsJson:', e)
      }
    }

    // 2. Intro Section
    const introTitle = formData.get('introTitle') as string
    const introNarrative = formData.get('introNarrative') as string
    const introPrimaryBtnText = formData.get('introPrimaryBtnText') as string
    const introPrimaryBtnLink = formData.get('introPrimaryBtnLink') as string
    const introBtnText = formData.get('introBtnText') as string
    const introBtnLink = formData.get('introBtnLink') as string

    // 3. Showcase Section (Preserve existing showcase items & taxonomy managed in /admin/portfolio)
    const existingShowcase = existingData?.content?.showcase || {}
    const showcaseItemsJson = formData.get('showcaseItemsJson') as string
    let showcase = existingShowcase
    if (showcaseItemsJson) {
      try {
        const showcaseItems = JSON.parse(showcaseItemsJson)
        const subcategoriesByTypeJson = formData.get('subcategoriesByTypeJson') as string
        let subcategoriesByType = existingShowcase.subcategoriesByType
        if (subcategoriesByTypeJson) {
          subcategoriesByType = JSON.parse(subcategoriesByTypeJson)
        }
        showcase = {
          items: showcaseItems,
          ...(subcategoriesByType ? { subcategoriesByType } : {})
        }
      } catch (e) {
        console.error('Error parsing showcaseItemsJson:', e)
      }
    }

    // 4. Project Inquiry
    const inquiryTitle = formData.get('inquiryTitle') as string
    const inquirySubtitle = formData.get('inquirySubtitle') as string
    const inquiryBtnText = formData.get('inquiryBtnText') as string
    const inquiryBtnLink = formData.get('inquiryBtnLink') as string
    const inquiryVideoUrl = formData.get('inquiryVideoUrl') as string

    const content = {
      is_active,
      hero: {
        projects: heroProjects
      },
      intro: {
        title: introTitle || "Explore What We Create.",
        narrative: introNarrative,
        primaryBtnText: introPrimaryBtnText || "Explore Our Work",
        primaryBtnLink: introPrimaryBtnLink || "#portfolio-showcase",
        btnText: introBtnText || "Discuss Your Project",
        btnLink: introBtnLink || '/contact'
      },
      showcase,
      inquiry: {
        title: inquiryTitle || "Let's Create Something Meaningful",
        subtitle: inquirySubtitle || "Have a production, campaign, event or visual communication project in mind?",
        btnText: inquiryBtnText || "Contact Us",
        btnLink: inquiryBtnLink || "/contact",
        videoUrl: inquiryVideoUrl || "https://vimeo.com/1192975907"
      },
      seo: seoFromFormData(formData, existingData?.content?.draft?.seo ?? existingData?.content?.seo)
    }

    const inlineError = inlineMediaError(content)
    if (inlineError) return { success: false, error: inlineError }

    const { error, draftSavedAt } = await persistPageContent(supabase, 'portfolio', content, mode, existingData?.content)

    if (error) {
      console.error('Error updating portfolio page_content:', error.message)
      return { success: false, error: error.message }
    }

    if (mode === 'publish') revalidatePublicSite()
    return { success: true, draftSavedAt }
  } catch (err: any) {
    console.error('Exception in savePortfolioContent:', err)
    return { success: false, error: err?.message || 'Server error while saving portfolio content' }
  }
}
