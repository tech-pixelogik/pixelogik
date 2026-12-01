/**
 * Floating images in the "Looking for something specific?" section
 * (SpecialtySection), shown on the homepage and careers page.
 * Stored in page_content under SPECIALTY_IMAGES_ROW_ID as { images: string[] }.
 */
export const SPECIALTY_IMAGES_ROW_ID = 'specialty-images';

// The section has 9 distinct image slots; fewer images are repeated to fill them
export const SPECIALTY_IMAGE_SLOTS = 9;

export const DEFAULT_SPECIALTY_IMAGES: string[] = [
  "https://images.unsplash.com/photo-1542038784456-1ea8e935640e?q=80&w=200&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?q=80&w=200&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?q=80&w=200&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1502920514313-52581002a659?q=80&w=200&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?q=80&w=200&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=200&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1543269865-cbf427effbad?q=80&w=200&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1559128010-7c1ad6e1b6a5?q=80&w=200&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1522071820081-009f0129c71c?q=80&w=200&auto=format&fit=crop",
];

export function normalizeSpecialtyImages(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((src): src is string => typeof src === 'string' && src.trim() !== '');
}
