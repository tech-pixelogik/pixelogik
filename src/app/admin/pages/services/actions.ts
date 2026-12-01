'use server'

import { createClient } from '@/lib/supabase/server'
import { inlineMediaError } from '@/lib/cms/inlineMedia'
import { revalidatePublicSite } from '@/lib/cms/revalidatePublicSite'
import { persistPageContent, resolveDraft, type SaveMode } from '@/lib/cms/pageDraft'
import { seoFromFormData } from '@/lib/seo/seo'

export async function getServicesContent() {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('page_content')
      .select('content')
      .eq('id', 'services')
      .single()
      
    if (error) {
      console.error('Error fetching services content:', error)
      return null
    }
    
    return resolveDraft(data?.content)
  } catch (err) {
    console.error('Exception fetching services content:', err)
    return null
  }
}

export async function saveServicesContent(formData: FormData, mode: SaveMode = 'publish') {
  const supabase = createClient()

  // 1. Fetch existing content to preserve properties like is_active
  const { data: existingData } = await supabase
    .from('page_content')
    .select('content')
    .eq('id', 'services')
    .single()

  const is_active = existingData?.content?.is_active ?? true

  // 2. Hero Section
  const heroTitle = formData.get('heroTitle') as string
  const heroVideoUrl = formData.get('heroVideoUrl') as string
  const heroPoster = formData.get('heroPoster') as string
  const heroScrollIndicator = formData.get('heroScrollIndicator') as string

  // 3. Overview / Main Content
  const overviewDescription = formData.get('overviewDescription') as string
  const overviewBtnText = formData.get('overviewBtnText') as string
  const overviewBtnLink = formData.get('overviewBtnLink') as string
  const overviewVideoUrl = (formData.get('overviewVideoUrl') as string) || heroVideoUrl

  // 4. Services Section (Preserve existing offerings items)
  const existingServices = existingData?.content?.services || {}
  const servicesTitle = (formData.get('servicesTitle') as string) || existingServices.title || 'What We Do'
  const servicesListJson = formData.get('servicesListJson') as string
  let servicesList = existingServices.items || []
  if (servicesListJson) {
    try {
      servicesList = JSON.parse(servicesListJson)
    } catch (e) {
      console.error('Error parsing servicesListJson:', e)
    }
  }

  // 5. Production Process
  const processTitle = formData.get('processTitle') as string
  const processSubtitle = formData.get('processSubtitle') as string
  const processStepsJson = formData.get('processStepsJson') as string
  let processSteps = []
  try {
    if (processStepsJson) processSteps = JSON.parse(processStepsJson)
  } catch (e) {
    console.error('Error parsing processStepsJson:', e)
  }

  // 6. FAQs & Help Desk
  const faqEyebrow = formData.get('faqEyebrow') as string
  const faqTitle = formData.get('faqTitle') as string
  const faqItemsJson = formData.get('faqItemsJson') as string
  let faqItems = []
  try {
    if (faqItemsJson) faqItems = JSON.parse(faqItemsJson)
  } catch (e) {
    console.error('Error parsing faqItemsJson:', e)
  }

  const helpCardTitle = formData.get('helpCardTitle') as string
  const helpCardDescription = formData.get('helpCardDescription') as string
  const helpCardBtnText = formData.get('helpCardBtnText') as string
  const helpCardBtnLink = formData.get('helpCardBtnLink') as string

  // 7. Project Inquiry / Story Section
  const storyTitle = formData.get('storyTitle') as string
  const storySubtitle = formData.get('storySubtitle') as string
  const storyBtnText = formData.get('storyBtnText') as string
  const storyBtnLink = formData.get('storyBtnLink') as string
  const storyVideoUrl = formData.get('storyVideoUrl') as string

  const content: Record<string, any> = {
    is_active,
    hero: {
      title: heroTitle,
      videoUrl: heroVideoUrl,
      poster: heroPoster,
      posterAlt: (formData.get('heroPosterAlt') as string) || '',
      heroPoster: heroPoster,
      heroImg: heroPoster,
      scrollIndicator: heroScrollIndicator
    },
    overview: {
      description: overviewDescription,
      btnText: overviewBtnText,
      btnLink: overviewBtnLink,
      videoUrl: overviewVideoUrl
    },
    services: {
      title: servicesTitle,
      items: servicesList
    },
    process: {
      title: processTitle,
      subtitle: processSubtitle,
      steps: processSteps
    },
    faq: {
      eyebrow: faqEyebrow,
      title: faqTitle,
      items: faqItems,
      helpCard: {
        title: helpCardTitle,
        description: helpCardDescription,
        btnText: helpCardBtnText,
        btnLink: helpCardBtnLink
      }
    },
    story: {
      title: storyTitle,
      subtitle: storySubtitle,
      btnText: storyBtnText || 'Contact Us',
      btnLink: storyBtnLink || '/contact',
      videoUrl: storyVideoUrl || '/videos/hero-bg.mp4'
    }
  }

  content.seo = seoFromFormData(formData, existingData?.content?.draft?.seo ?? existingData?.content?.seo)

  const inlineError = inlineMediaError(content)
  if (inlineError) return { success: false, error: inlineError }

  const { error, draftSavedAt } = await persistPageContent(supabase, 'services', content, mode, existingData?.content)

  if (error) {
    console.error('Error updating services content in page_content:', error.message)
    return { success: false, error: error.message }
  }

  if (mode === 'publish') revalidatePublicSite()
  return { draftSavedAt, success: true }
}
