'use server'

import { createClient } from '@/lib/supabase/server'
import { inlineMediaError } from '@/lib/cms/inlineMedia'
import { revalidatePublicSite } from '@/lib/cms/revalidatePublicSite'
import { persistPageContent, resolveDraft, type SaveMode } from '@/lib/cms/pageDraft'
import { seoFromFormData } from '@/lib/seo/seo'
import { toTitleTag } from '@/lib/seo/titleTag'

export async function getHomepageContent() {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('page_content')
      .select('content')
      .eq('id', 'homepage')
      .single()
      
    if (error) {
      console.error('Error fetching homepage content:', error)
      return null
    }
    
    return resolveDraft(data?.content)
  } catch (err) {
    console.error('Exception fetching homepage content:', err)
    return null
  }
}

export async function saveHomepageContent(formData: FormData, mode: SaveMode = 'publish') {
  const supabase = createClient()

  // Fetch existing content to preserve properties like is_active and centralized references
  const { data: existingData } = await supabase
    .from('page_content')
    .select('content')
    .eq('id', 'homepage')
    .single()

  const is_active = existingData?.content?.is_active ?? true
  
  // Hero
  const heroTitle = formData.get('heroTitle') as string
  const heroAnimatingWords = formData.get('heroAnimatingWords') as string
  const heroSubtitle = formData.get('heroSubtitle') as string
  const heroVideoUrl = formData.get('heroVideoUrl') as string
  const heroPoster = formData.get('heroPoster') as string
  const heroPosterAlt = (formData.get('heroPosterAlt') as string) || ''
  const heroPrimaryBtnText = (formData.get('heroPrimaryBtnText') as string) || 'View Our Work'
  const heroPrimaryBtnLink = (formData.get('heroPrimaryBtnLink') as string) || '/portfolio'
  const heroSecondaryBtnText = (formData.get('heroSecondaryBtnText') as string) || 'Start a Project'
  const heroSecondaryBtnLink = (formData.get('heroSecondaryBtnLink') as string) || '/contact'
  
  const introTitleTag = toTitleTag(formData.get('introTitleTag'))
  const introText1 = formData.get('introText1') as string
  const introText2 = formData.get('introText2') as string
  const introText3 = formData.get('introText3') as string
  const introImg = formData.get('introImg') as string
  const introImgAlt = (formData.get('introImgAlt') as string) || ''
  const introDesc = formData.get('introDesc') as string
  
  // Statistics
  const statsTitle = formData.get('statsTitle') as string
  const statsDescription = formData.get('statsDescription') as string
  const statsBtnText = formData.get('statsBtnText') as string
  const statsBtnLink = formData.get('statsBtnLink') as string
  const stat1 = formData.get('stat1') as string
  const stat1Label = formData.get('stat1Label') as string
  const stat2 = formData.get('stat2') as string
  const stat2Label = formData.get('stat2Label') as string
  const stat3 = formData.get('stat3') as string
  const stat3Label = formData.get('stat3Label') as string
  const stat4 = formData.get('stat4') as string
  const stat4Label = formData.get('stat4Label') as string
  
  // Stories & Projects fields (Story cards are dynamically loaded from /admin/projects)
  const storiesTitle = formData.get('storiesTitle') as string
  const storiesSubtitle = formData.get('storiesSubtitle') as string
  const storiesBtn = formData.get('storiesBtn') as string
  const storiesBtnLink = formData.get('storiesBtnLink') as string
  
  // Media Production
  const mediaTitle = formData.get('mediaTitle') as string
  const mediaSubtitle = formData.get('mediaSubtitle') as string
  const mediaServicesJson = formData.get('mediaServicesJson') as string
  let mediaServices = []
  try { if (mediaServicesJson) mediaServices = JSON.parse(mediaServicesJson) } catch (e) {}

  // Specialty Section
  const specialtyTitle = formData.get('specialtyTitle') as string
  const specialtySubtitle = formData.get('specialtySubtitle') as string
  const specialtyBtn = formData.get('specialtyBtn') as string
  const specialtyBtnLink = formData.get('specialtyBtnLink') as string

  // Our Work
  const workTitle = formData.get('workTitle') as string
  const workSubtitle = formData.get('workSubtitle') as string
  const workBtn = formData.get('workBtn') as string
  const workBtnLink = formData.get('workBtnLink') as string
  const workProjectsJson = formData.get('workProjectsJson') as string
  let workProjects = []
  try { if (workProjectsJson) workProjects = JSON.parse(workProjectsJson) } catch (e) {}

  // Trusted Clients
  const clientsTitle = formData.get('clientsTitle') as string
  const clientsSubtitle = formData.get('clientsSubtitle') as string
  const clientsBtn = formData.get('clientsBtn') as string
  const clientsBtnLink = formData.get('clientsBtnLink') as string
  const clientsLogosJson = formData.get('clientsLogosJson') as string
  const existingClients = existingData?.content?.clients || {}
  let clientsLogos = existingClients?.items || existingClients?.logos || []
  if (clientsLogosJson) {
    try { clientsLogos = JSON.parse(clientsLogosJson) } catch (e) {}
  }

  const content: Record<string, any> = {
    is_active,
    hero: { 
      title: heroTitle, 
      animatingWords: heroAnimatingWords,
      subtitle: heroSubtitle,
      videoUrl: heroVideoUrl,
      poster: heroPoster,
      posterAlt: heroPosterAlt,
      heroImg: heroPoster,
      introTitleTag, introText1, introText2, introText3, introImg, introImgAlt, introDesc,
      primaryBtnText: heroPrimaryBtnText,
      primaryBtnLink: heroPrimaryBtnLink,
      secondaryBtnText: heroSecondaryBtnText,
      secondaryBtnLink: heroSecondaryBtnLink
    },
    statistics: {
      title_prefix: '',
      title: statsTitle,
      description: statsDescription,
      subtitle: statsDescription,
      btn_text: statsBtnText,
      btn_link: statsBtnLink || '/about',
      stat1, stat1_label: stat1Label,
      stat2, stat2_label: stat2Label,
      stat3, stat3_label: stat3Label,
      stat4, stat4_label: stat4Label
    },
    stories: {
      title: storiesTitle, 
      subtitle: storiesSubtitle,
      btn: storiesBtn,
      btn_link: storiesBtnLink || '/projects',
    },
    media: { title: mediaTitle, subtitle: mediaSubtitle, services: mediaServices },
    specialty: { 
      title: specialtyTitle, 
      subtitle: specialtySubtitle, 
      btn: specialtyBtn, 
      btn_link: specialtyBtnLink || '#contact'
    },
    work: { 
      title: workTitle, 
      subtitle: workSubtitle, 
      btn: workBtn, 
      btn_link: workBtnLink || '/portfolio',
      projects: workProjects 
    },
    clients: { 
      title: clientsTitle, 
      subtitle: clientsSubtitle, 
      btn: clientsBtn, 
      btn_link: clientsBtnLink || '/about',
      items: clientsLogos,
      logos: clientsLogos 
    }
  }

  content.seo = seoFromFormData(formData, existingData?.content?.draft?.seo ?? existingData?.content?.seo)

  // Preserve existing story fallback if previously present
  if (existingData?.content?.story) {
    content.story = existingData.content.story;
  }

  const inlineError = inlineMediaError(content)
  if (inlineError) return { success: false, error: inlineError }

  const { error, draftSavedAt } = await persistPageContent(supabase, 'homepage', content, mode, existingData?.content)

  if (error) {
    console.error('Error updating page_content:', error.message)
    return { success: false, error: error.message }
  }

  if (mode === 'publish') revalidatePublicSite()
  return { success: true, draftSavedAt }
}
