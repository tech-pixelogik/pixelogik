'use server'

import { createClient } from '@/lib/supabase/server'
import { inlineMediaError } from '@/lib/cms/inlineMedia'
import { DEFAULT_TEAM_SLIDES, DEFAULT_TEAM_HEADER, type TeamSlide } from './constants'
import { revalidatePublicSite } from '@/lib/cms/revalidatePublicSite'
import { persistSectionDraft, type SaveMode } from '@/lib/cms/pageDraft'

export async function getTeamContent() {
  try {
    const supabase = createClient()
    
    // Team lives inside the about row; select only that section
    const { data, error } = await supabase
      .from('page_content')
      .select('team:content->team, draft:content->draft_team, draft_saved_at:content->draft_team_saved_at')
      .eq('id', 'about')
      .single()

    if (error) {
      console.warn('Team content record not found in about, using defaults:', error.message)
      return {
        ...DEFAULT_TEAM_HEADER,
        slides: DEFAULT_TEAM_SLIDES,
        is_active: true,
      }
    }

    const row = data as any
    const team = row?.draft || row?.team || {}
    return {
      hasDraft: !!row?.draft,
      draftSavedAt: row?.draft ? row.draft_saved_at : undefined,
      titlePrefix: team.titlePrefix !== undefined ? team.titlePrefix : DEFAULT_TEAM_HEADER.titlePrefix,
      title: team.title || DEFAULT_TEAM_HEADER.title,
      subtitle: team.subtitle || DEFAULT_TEAM_HEADER.subtitle,
      imageUrl: team.imageUrl || DEFAULT_TEAM_HEADER.imageUrl,
      slides: (team.slides && Array.isArray(team.slides) && team.slides.length > 0) ? team.slides : DEFAULT_TEAM_SLIDES,
      is_active: team.is_active ?? true,
    }
  } catch (err) {
    console.error('Exception fetching team content:', err)
    return {
      ...DEFAULT_TEAM_HEADER,
      slides: DEFAULT_TEAM_SLIDES,
      is_active: true,
    }
  }
}

export async function saveTeamContent(formData: FormData, mode: SaveMode = 'publish') {
  const supabase = createClient()

  // Fetch existing about page content
  const { data: existingData } = await supabase
    .from('page_content')
    .select('content')
    .eq('id', 'about')
    .single()

  const currentContent = existingData?.content || {}
  const existingTeam = currentContent.team || {}

  const titlePrefix = (formData.get('titlePrefix') as string) ?? existingTeam.titlePrefix ?? DEFAULT_TEAM_HEADER.titlePrefix
  const title = (formData.get('title') as string) || existingTeam.title || DEFAULT_TEAM_HEADER.title
  const subtitle = (formData.get('subtitle') as string) || existingTeam.subtitle || DEFAULT_TEAM_HEADER.subtitle
  const imageUrl = (formData.get('imageUrl') as string) || existingTeam.imageUrl || DEFAULT_TEAM_HEADER.imageUrl
  const slidesJson = formData.get('slidesJson') as string

  let slides: TeamSlide[] = existingTeam.slides || DEFAULT_TEAM_SLIDES
  if (slidesJson) {
    try {
      slides = JSON.parse(slidesJson)
    } catch (e) {
      console.error('Error parsing slidesJson:', e)
    }
  }

  const updatedContent = {
    ...currentContent,
    team: {
      ...existingTeam,
      titlePrefix,
      title,
      subtitle,
      imageUrl,
      slides,
      is_active: existingTeam.is_active ?? true
    }
  }

  const inlineError = inlineMediaError(updatedContent)
  if (inlineError) return { success: false, error: inlineError }

  const { error, draftSavedAt } = await persistSectionDraft(supabase, 'about', 'team', updatedContent.team, mode, existingData?.content, updatedContent)

  if (error) {
    console.error('Error updating team content:', error.message)
    return { success: false, error: error.message }
  }

  if (mode === 'publish') revalidatePublicSite()
  return { success: true, draftSavedAt }
}
