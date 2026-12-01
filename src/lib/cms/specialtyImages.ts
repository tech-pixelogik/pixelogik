import { createPublicClient } from '@/lib/supabase/server';
import { cache } from 'react';
import {
  DEFAULT_SPECIALTY_IMAGES,
  SPECIALTY_IMAGES_ROW_ID,
  normalizeSpecialtyImages,
} from '@/types/specialtyImages';

/**
 * Fetch the admin-selected images for the specialty section.
 * Falls back to the default set when nothing has been saved yet.
 */
export const getSpecialtyImages = cache(async (): Promise<string[]> => {
  try {
    const supabase = createPublicClient();
    const { data } = await supabase
      .from('page_content')
      .select('content')
      .eq('id', SPECIALTY_IMAGES_ROW_ID)
      .single();

    const images = normalizeSpecialtyImages(data?.content?.images);
    return images.length > 0 ? images : DEFAULT_SPECIALTY_IMAGES;
  } catch (err) {
    console.error('Error in getSpecialtyImages:', err);
    return DEFAULT_SPECIALTY_IMAGES;
  }
});
