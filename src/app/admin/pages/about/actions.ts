'use server'

import { createClient } from '@/lib/supabase/server'
import { inlineMediaError } from '@/lib/cms/inlineMedia'
import { revalidatePublicSite } from '@/lib/cms/revalidatePublicSite'
import { persistPageContent, resolveDraft, type SaveMode } from '@/lib/cms/pageDraft'
import { seoFromFormData } from '@/lib/seo/seo'

const DEFAULT_ABOUT_TIMELINE = [
  {
    year: "2026",
    subtitle: "And today, in 2026,",
    content: [
      "50+ team members\n2000+ projects delivered across industries\n300+ clients across government, corporate, and brands",
      "But the focus hasn’t changed.\nGetting the work right.\nEvery single time."
    ]
  },
  {
    year: "2016",
    subtitle: "Back in 2016,",
    content: [
      "This didn’t start as a company.\nIt started with a vision. A dream.",
      "No structure.\nJust one person trying to make things work.\nStarting out.",
      "Trying to understand how this industry actually works.\nTrying to build something\nin a system that didn’t have one."
    ]
  },
  {
    year: "2018",
    subtitle: "Moving 2017 & 18",
    content: [
      "Everything was still on the ground.\nProjects came in.\nWith a small freelance creative team,\nOpportunities taken, one by one.",
      "Across the UAE, the team grew.\nLearning. Adapting. Leveling up.",
      "From people → to a team.\nFrom a team → towards a production setup."
    ]
  },
  {
    year: "2019",
    subtitle: "By 2019,",
    content: [
      "Pixelogik was officially registered.\nAs specialized visual production studio\nFirst real step.",
      "Not just working, but building.",
      "Building a team.\nBuilding projects.\nBuilding direction."
    ]
  },
  {
    year: "2020",
    subtitle: "When 2020 hit,",
    content: [
      "Everything paused.",
      "The pandemic slowed things down\nbut the learning didn’t stop.",
      "Figuring new ways.\nAdjusting. Holding ground."
    ]
  },
  {
    year: "2021",
    subtitle: "Post-pandemic, in 2021,",
    content: [
      "Things started picking up again.\nThe market came back.",
      "Expectations were higher.\nBetter projects.\nBigger responsibility.",
      "This is where things started shifting\ntowards more serious production."
    ]
  },
  {
    year: "2022",
    subtitle: "Through 2022,",
    content: [
      "The team and the work both grew.\nMore responsibility.\nLess room for mistakes.",
      "Operations started expanding\nacross GCC and the Middle East.",
      "Handling more complex,\nhigh-volume productions."
    ]
  },
  {
    year: "2023",
    subtitle: "By 2023,",
    content: [
      "Everything started scaling.\nTrust built slowly -\nproject by project, day by day.",
      "More events.\nMore government projects.\nMultiple productions at once.",
      "This is where Pixelogik evolved\ninto a creative media and storytelling agency."
    ]
  },
  {
    year: "2024",
    subtitle: "Across 2024 & 2025,",
    content: [
      "Operations expanded further.\nAcross regions.\nAcross industries.",
      "Handling larger productions,\nwith tighter timelines and higher expectations.",
      "Strengthened capabilities to deliver end-to-end\nvisual communication solutions at scale."
    ]
  },
  {
    year: "2026",
    subtitle: "And today, in 2026,",
    content: [
      "50+ team members\n2000+ projects delivered across industries\n300+ clients across government, corporate, and brands",
      "But the focus hasn’t changed.\nGetting the work right.\nEvery single time."
    ]
  }
];

export async function getAboutContent() {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('page_content')
      .select('content')
      .eq('id', 'about')
      .single()
      
    if (error) {
      console.warn('About content record not found or error, using defaults:', error.message)
      return null
    }
    
    return resolveDraft(data?.content)
  } catch (err) {
    console.error('Exception fetching about content:', err)
    return null
  }
}

export async function saveAboutContent(formData: FormData, mode: SaveMode = 'publish') {
  const supabase = createClient()

  // Fetch existing content to preserve properties like is_active
  const { data: existingData } = await supabase
    .from('page_content')
    .select('content')
    .eq('id', 'about')
    .single()

  const is_active = existingData?.content?.is_active ?? true

  // 1. Hero
  const heroTitle = formData.get('heroTitle') as string
  const heroVideoUrl = formData.get('heroVideoUrl') as string
  const heroPoster = formData.get('heroPoster') as string
  const heroScrollIndicator = formData.get('heroScrollIndicator') as string

  // 2. Main Story / Reveal Text
  const mainRevealText = formData.get('mainRevealText') as string
  const mainVideoUrl = formData.get('mainVideoUrl') as string

  // 3. Experience & Stats
  const expTitlePrefix = formData.get('expTitlePrefix') as string
  const expTitle = formData.get('expTitle') as string
  const expSubtitle = formData.get('expSubtitle') as string
  const stat1Value = formData.get('stat1Value') as string
  const stat1Label = formData.get('stat1Label') as string
  const stat2Value = formData.get('stat2Value') as string
  const stat2Label = formData.get('stat2Label') as string
  const stat3Value = formData.get('stat3Value') as string
  const stat3Label = formData.get('stat3Label') as string
  const stat4Value = formData.get('stat4Value') as string
  const stat4Label = formData.get('stat4Label') as string

  // 4. Team (Header)
  const teamTitlePrefix = formData.get('teamTitlePrefix') as string
  const teamTitle = formData.get('teamTitle') as string
  const teamSubtitle = formData.get('teamSubtitle') as string

  // 5. Trusted Clients
  const clientsTitlePrefix = formData.get('clientsTitlePrefix') as string
  const clientsTitle = formData.get('clientsTitle') as string
  const clientsSubtitle = formData.get('clientsSubtitle') as string

  // 6. Story Timeline
  const storyTitle = formData.get('storyTitle') as string
  const storySubtitle = formData.get('storySubtitle') as string
  const timelineMilestonesJson = formData.get('timelineMilestonesJson') as string
  let timelineMilestones = DEFAULT_ABOUT_TIMELINE
  try {
    if (timelineMilestonesJson) timelineMilestones = JSON.parse(timelineMilestonesJson)
  } catch (e) {
    console.error('Error parsing timelineMilestonesJson:', e)
  }

  const existingTeam = existingData?.content?.team || {}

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
    mainContent: {
      revealText: mainRevealText,
      videoUrl: heroVideoUrl || mainVideoUrl || ''
    },
    experience: {
      titlePrefix: expTitlePrefix,
      title: expTitle,
      subtitle: expSubtitle,
      stat1Value,
      stat1Label,
      stat2Value,
      stat2Label,
      stat3Value,
      stat3Label,
      stat4Value,
      stat4Label
    },
    team: {
      ...existingTeam,
      titlePrefix: teamTitlePrefix !== undefined && teamTitlePrefix !== null ? teamTitlePrefix : existingTeam.titlePrefix,
      title: teamTitle || existingTeam.title,
      subtitle: teamSubtitle !== undefined && teamSubtitle !== null ? teamSubtitle : existingTeam.subtitle,
    },
    clients: {
      titlePrefix: clientsTitlePrefix,
      title: clientsTitle,
      subtitle: clientsSubtitle
    },
    storyTimeline: {
      title: storyTitle,
      subtitle: storySubtitle,
      milestones: timelineMilestones
    }
  }

  content.seo = seoFromFormData(formData, existingData?.content?.draft?.seo ?? existingData?.content?.seo)

  const inlineError = inlineMediaError(content)
  if (inlineError) return { success: false, error: inlineError }

  const { error, draftSavedAt } = await persistPageContent(supabase, 'about', content, mode, existingData?.content)

  if (error) {
    console.error('Error updating about page_content:', error.message)
    return { success: false, error: error.message }
  }

  if (mode === 'publish') revalidatePublicSite()
  return { success: true, draftSavedAt }
}
