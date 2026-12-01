'use server'

import { createClient } from '@/lib/supabase/server'
import { inlineMediaError } from '@/lib/cms/inlineMedia'
import { revalidatePath } from 'next/cache'
import { DEFAULT_GLOBAL_CTA, CallToActionData } from '@/types/callToAction'
import { revalidatePublicSite } from '@/lib/cms/revalidatePublicSite'
import { recordAuditLog } from '@/lib/cms/auditLogger'

export async function getCallToActionContent(): Promise<CallToActionData> {
  try {
    const supabase = createClient()
    
    // 1. Check dedicated call-to-action row
    const { data: ctaData, error: ctaError } = await supabase
      .from('page_content')
      .select('content')
      .eq('id', 'call-to-action')
      .single()

    if (!ctaError && ctaData?.content && Object.keys(ctaData.content).length > 0) {
      return {
        ...DEFAULT_GLOBAL_CTA,
        ...ctaData.content,
        formId: ctaData.content.formId || DEFAULT_GLOBAL_CTA.formId || 'contact-cta',
      }
    }

    // 2. Fallback to homepage story
    const { data: homeData } = await supabase
      .from('page_content')
      .select('story:content->story')
      .eq('id', 'homepage')
      .single()

    const story = (homeData as any)?.story
    if (story && Object.keys(story).length > 0) {
      return {
        title: story.title || DEFAULT_GLOBAL_CTA.title,
        subtitle: story.subtitle || DEFAULT_GLOBAL_CTA.subtitle,
        btnText: story.btnText || story.btn_text || DEFAULT_GLOBAL_CTA.btnText,
        btnLink: story.btnLink || story.btn_link || DEFAULT_GLOBAL_CTA.btnLink,
        videoUrl: story.videoUrl || story.video_url || DEFAULT_GLOBAL_CTA.videoUrl,
        poster: story.poster || story.heroPoster || story.thumbnail || DEFAULT_GLOBAL_CTA.poster || '',
        posterAlt: story.posterAlt || '',
        googleFormUrl: story.googleFormUrl || story.google_form_url || DEFAULT_GLOBAL_CTA.googleFormUrl,
        formId: story.formId || story.form_id || DEFAULT_GLOBAL_CTA.formId || 'contact-cta',
        email: story.email || DEFAULT_GLOBAL_CTA.email,
        footerAddress: story.footerAddress ?? DEFAULT_GLOBAL_CTA.footerAddress,
        footerEmail: story.footerEmail ?? DEFAULT_GLOBAL_CTA.footerEmail,
        footerPhone: story.footerPhone ?? DEFAULT_GLOBAL_CTA.footerPhone,
        favicon: story.favicon ?? '',
      }
    }

    return DEFAULT_GLOBAL_CTA
  } catch (err) {
    console.error('Error fetching CTA content for admin:', err)
    return DEFAULT_GLOBAL_CTA
  }
}

export async function saveCallToActionContent(formData: FormData) {
  const supabase = createClient()

  const title = (formData.get('title') as string) || DEFAULT_GLOBAL_CTA.title
  const subtitle = (formData.get('subtitle') as string) || DEFAULT_GLOBAL_CTA.subtitle
  const btnText = (formData.get('btnText') as string) || DEFAULT_GLOBAL_CTA.btnText
  const btnLink = (formData.get('btnLink') as string) || DEFAULT_GLOBAL_CTA.btnLink
  const videoUrl = (formData.get('videoUrl') as string) || DEFAULT_GLOBAL_CTA.videoUrl
  const poster = (formData.get('poster') as string) || ''
  const posterAlt = ((formData.get('posterAlt') as string) || '').trim()
  const formId = (formData.get('formId') as string) || DEFAULT_GLOBAL_CTA.formId || 'contact-cta'
  const email = (formData.get('email') as string) || DEFAULT_GLOBAL_CTA.email

  const footerAddress = (formData.get('footerAddress') as string) ?? DEFAULT_GLOBAL_CTA.footerAddress
  const footerEmail = (formData.get('footerEmail') as string) ?? DEFAULT_GLOBAL_CTA.footerEmail
  const footerPhone = (formData.get('footerPhone') as string) ?? DEFAULT_GLOBAL_CTA.footerPhone

  const favicon = ((formData.get('favicon') as string) ?? '').trim()

  const ctaContent: CallToActionData = {
    favicon,
    title,
    subtitle,
    btnText,
    btnLink,
    videoUrl,
    poster,
    posterAlt,
    formId,
    email,
    footerAddress,
    footerEmail,
    footerPhone
  }

  const inlineError = inlineMediaError(ctaContent)
  if (inlineError) return { success: false, error: inlineError }

  // 1. Upsert dedicated call-to-action record, reading existing state for diff
  const [{ data: prevCtaData }, { data: homeData }] = await Promise.all([
    supabase
      .from('page_content')
      .select('content')
      .eq('id', 'call-to-action')
      .single(),
    supabase
      .from('page_content')
      .select('content')
      .eq('id', 'homepage')
      .single(),
  ])

  const { error } = await supabase
    .from('page_content')
    .upsert({ id: 'call-to-action', content: ctaContent }, { onConflict: 'id' })

  if (error) {
    console.error('Error saving call-to-action to page_content:', error.message)
    return { success: false, error: error.message }
  }

  recordAuditLog(
    {
      pageId: 'call-to-action',
      page: 'Call to Action',
      path: '/admin/call-to-action',
      action: 'UPDATE',
      summary: 'Call to Action: Updated global footer banner settings',
      oldContent: prevCtaData?.content || homeData?.content?.story || {},
      newContent: ctaContent,
      details: { mode: 'publish' },
    },
    supabase
  ).catch((e) => console.warn('Audit log error for saveCallToActionContent:', e));

  // 2. Sync to homepage.story for backward compatibility
  try {
    if (homeData?.content) {
      const updatedHome = {
        ...homeData.content,
        story: {
          ...homeData.content.story,
          ...ctaContent
        }
      }
      await supabase
        .from('page_content')
        .upsert({ id: 'homepage', content: updatedHome }, { onConflict: 'id' })
    }
  } catch (syncErr) {
    console.warn('Syncing CTA to homepage story failed:', syncErr)
  }

  revalidatePath('/admin/call-to-action')
  revalidatePublicSite()

  revalidatePublicSite()
  return { success: true }
}
