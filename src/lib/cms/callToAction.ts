import { createPublicClient } from '@/lib/supabase/server';
import { cache } from 'react';
import { CallToActionData, DEFAULT_GLOBAL_CTA } from '@/types/callToAction';

export type { CallToActionData };
export { DEFAULT_GLOBAL_CTA };

/**
 * Fetch global Call to Action / Footer Project Inquiry data.
 * Wrapped in React cache for deduping per request across layouts and pages.
 */
export const getGlobalCallToAction = cache(async (): Promise<CallToActionData> => {
  try {
    const supabase = createPublicClient();

    // 1. Try dedicated call-to-action row in page_content
    const { data: ctaRes, error: ctaErr } = await supabase
      .from('page_content')
      .select('content')
      .eq('id', 'call-to-action')
      .single();

    if (!ctaErr && ctaRes?.content && Object.keys(ctaRes.content).length > 0) {
      return {
        ...DEFAULT_GLOBAL_CTA,
        ...ctaRes.content
      };
    }

    // 2. Fallback to homepage.story if call-to-action row not initialized yet
    const { data: homeRes } = await supabase
      .from('page_content')
      .select('content')
      .eq('id', 'homepage')
      .single();

    const story = homeRes?.content?.story;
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
        formId: story.formId || story.form_id || DEFAULT_GLOBAL_CTA.formId,
        email: story.email || DEFAULT_GLOBAL_CTA.email,
        footerAddress: story.footerAddress ?? DEFAULT_GLOBAL_CTA.footerAddress,
        footerEmail: story.footerEmail ?? DEFAULT_GLOBAL_CTA.footerEmail,
        footerPhone: story.footerPhone ?? DEFAULT_GLOBAL_CTA.footerPhone,
        favicon: story.favicon ?? '',
      };
    }

    return DEFAULT_GLOBAL_CTA;
  } catch (err) {
    console.error('Error in getGlobalCallToAction:', err);
    return DEFAULT_GLOBAL_CTA;
  }
});
