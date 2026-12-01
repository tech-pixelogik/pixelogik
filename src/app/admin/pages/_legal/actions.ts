'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePublicSite } from '@/lib/cms/revalidatePublicSite'
import { persistPageContent, resolveDraft, stripDraft, type SaveMode } from '@/lib/cms/pageDraft'
import { inlineMediaError } from '@/lib/cms/inlineMedia'
import { normalizeLegalContent } from '@/lib/cms/legalContent'
import { seoFromFormData } from '@/lib/seo/seo'
import type { LegalPageData, LegalPageId } from '@/types/legal'

function assertLegalId(id: string): asserts id is LegalPageId {
  if (id !== 'privacy' && id !== 'terms') throw new Error('Unknown legal page')
}

/** Content for the admin editor: the unpublished draft when there is one, otherwise the live content. */
export async function getLegalContent(id: LegalPageId): Promise<LegalPageData> {
  assertLegalId(id)
  try {
    const supabase = createClient()
    const { data } = await supabase.from('page_content').select('content').eq('id', id).single()
    const resolved = resolveDraft(data?.content)
    const normalized = normalizeLegalContent(id, resolved)
    return { ...normalized, hasDraft: !!resolved?.hasDraft, draftSavedAt: resolved?.draftSavedAt }
  } catch (err) {
    console.error(`Error fetching ${id} content:`, err)
    return normalizeLegalContent(id, null)
  }
}

export async function saveLegalContent(id: LegalPageId, formData: FormData, mode: SaveMode = 'publish') {
  assertLegalId(id)
  const supabase = createClient()

  const { data: existing } = await supabase.from('page_content').select('content').eq('id', id).single()
  const live = existing?.content
  const is_active = live?.is_active ?? true

  let sections: unknown = []
  try {
    sections = JSON.parse((formData.get('sectionsJson') as string) || '[]')
  } catch {
    return { success: false, error: 'Could not read the sections. Please try again.' }
  }

  const normalized = normalizeLegalContent(id, {
    is_active,
    hero: {
      titlePrefix: (formData.get('heroTitlePrefix') as string) ?? '',
      title: (formData.get('heroTitle') as string) ?? '',
      subtitle: (formData.get('heroSubtitle') as string) ?? '',
    },
    updated: ((formData.get('updated') as string) || '').trim(),
    sections,
    seo: seoFromFormData(formData, stripDraft(live)?.seo),
  })

  if (normalized.sections.some((s) => !s.title)) {
    return { success: false, error: 'Every section needs a title.' }
  }

  const content = {
    is_active: normalized.is_active,
    hero: normalized.hero,
    updated: normalized.updated,
    sections: normalized.sections,
    seo: normalized.seo,
  }

  const inlineError = inlineMediaError(content)
  if (inlineError) return { success: false, error: inlineError }

  const { error, draftSavedAt } = await persistPageContent(supabase, id, content, mode, live)
  if (error) {
    console.error(`Error updating ${id} page_content:`, error.message)
    return { success: false, error: error.message }
  }

  if (mode === 'publish') revalidatePublicSite()
  return { success: true, draftSavedAt }
}
