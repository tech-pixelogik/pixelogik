'use server'

import { createClient } from '@/lib/supabase/server'
import { inlineMediaError } from '@/lib/cms/inlineMedia'
import { revalidatePath } from 'next/cache'
import { SPECIALTY_IMAGES_ROW_ID, normalizeSpecialtyImages } from '@/types/specialtyImages'
import { revalidatePublicSite } from '@/lib/cms/revalidatePublicSite'
import { recordAuditLog } from '@/lib/cms/auditLogger'

// Returns the saved selection only (empty = section uses the default images)
export async function getSavedSpecialtyImages(): Promise<string[]> {
  try {
    const supabase = createClient()
    const { data } = await supabase
      .from('page_content')
      .select('content')
      .eq('id', SPECIALTY_IMAGES_ROW_ID)
      .single()

    return normalizeSpecialtyImages(data?.content?.images)
  } catch (err) {
    console.error('Error fetching specialty images for admin:', err)
    return []
  }
}

export async function saveSpecialtyImages(images: string[]) {
  try {
    const content = { images: normalizeSpecialtyImages(images) }

    const inlineError = inlineMediaError(content)
    if (inlineError) return { success: false, error: inlineError }

    const supabase = createClient()
    const { data: previousData } = await supabase
      .from('page_content')
      .select('content')
      .eq('id', SPECIALTY_IMAGES_ROW_ID)
      .single()

    const { error } = await supabase
      .from('page_content')
      .upsert({ id: SPECIALTY_IMAGES_ROW_ID, content }, { onConflict: 'id' })

    if (error) {
      console.error('Error saving specialty images to page_content:', error.message)
      return { success: false, error: error.message }
    }

    recordAuditLog(
      {
        pageId: 'specialty-images',
        page: 'Specialty Images',
        path: '/admin/specialty-images',
        action: 'UPDATE',
        summary: `Specialty Images: Saved selection of ${content.images.length} mosaic preview image(s)`,
        oldContent: previousData?.content || {},
        newContent: content,
        details: { mode: 'publish' },
      },
      supabase
    ).catch((e) => console.warn('Audit log error for saveSpecialtyImages:', e));

    revalidatePath('/admin/specialty-images')
    revalidatePublicSite()
    return { success: true }
  } catch (err: any) {
    console.error('Exception saving specialty images:', err)
    return { success: false, error: err?.message || 'Failed to save images' }
  }
}
