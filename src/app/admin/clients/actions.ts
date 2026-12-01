'use server'

import { createClient, createPublicClient } from '@/lib/supabase/server'
import { inlineMediaError } from '@/lib/cms/inlineMedia'
import { type ClientLogoItem } from '@/components/home/TrustedClients'
import { revalidatePublicSite } from '@/lib/cms/revalidatePublicSite'
import { persistSectionDraft, type SaveMode } from '@/lib/cms/pageDraft'

export async function getClientsContent() {
  try {
    const supabase = createPublicClient()
    
    // Clients live inside the homepage row; select only that section
    const { data, error } = await supabase
      .from('page_content')
      .select('clients:content->clients, draft:content->draft_clients, draft_saved_at:content->draft_clients_saved_at')
      .eq('id', 'homepage')
      .single()

    if (error) {
      console.error('Error fetching clients content:', error)
      return null
    }

    const row = data as any
    if (row?.draft) return { ...row.draft, hasDraft: true, draftSavedAt: row.draft_saved_at }
    return row?.clients || null
  } catch (err) {
    console.error('Exception fetching clients content:', err)
    return null
  }
}

export async function saveClientsContent(formData: FormData, mode: SaveMode = 'publish') {
  const supabase = createClient()

  // Fetch existing homepage content
  const { data: existingData } = await supabase
    .from('page_content')
    .select('content')
    .eq('id', 'homepage')
    .single()

  const currentContent = existingData?.content || {}
  const existingClients = currentContent.clients || {}

  const clientsTitle = (formData.get('clientsTitle') as string) || existingClients.title || 'Trusted by 300+ Clients Across Sectors'
  const clientsSubtitle = (formData.get('clientsSubtitle') as string) || existingClients.subtitle || '<span style="color: #000000">We work with</span> government entities, public-sector organizations, leading brands and large-scale events across the UAE and beyond.'
  const clientsBtn = (formData.get('clientsBtn') as string) || existingClients.btn || 'More About Pixelogik'
  const clientsBtnLink = (formData.get('clientsBtnLink') as string) || existingClients.btn_link || existingClients.btnLink || '/about'
  const clientsLogosJson = formData.get('clientsLogosJson') as string

  let clientsLogos: ClientLogoItem[] = existingClients.items || existingClients.logos || []
  if (clientsLogosJson) {
    try {
      clientsLogos = JSON.parse(clientsLogosJson)
    } catch (e) {
      console.error('Error parsing clientsLogosJson:', e)
    }
  }

  const updatedContent = {
    ...currentContent,
    clients: {
      ...existingClients,
      title: clientsTitle,
      subtitle: clientsSubtitle,
      btn: clientsBtn,
      btn_link: clientsBtnLink,
      items: clientsLogos,
      logos: clientsLogos
    }
  }

  const inlineError = inlineMediaError(updatedContent)
  if (inlineError) return { success: false, error: inlineError }

  const { error, draftSavedAt } = await persistSectionDraft(supabase, 'homepage', 'clients', updatedContent.clients, mode, existingData?.content, updatedContent)

  if (error) {
    console.error('Error updating clients content:', error.message)
    return { success: false, error: error.message }
  }

  if (mode === 'publish') revalidatePublicSite()
  return { success: true, draftSavedAt }
}
