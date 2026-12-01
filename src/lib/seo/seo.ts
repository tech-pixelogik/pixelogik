import type { Metadata } from 'next'

export type SeoContent = {
  metaTitle?: string
  metaDescription?: string
  keywords?: string
  canonicalUrl?: string
  ogTitle?: string
  ogDescription?: string
  ogImage?: string
  twitterCard?: string
  robots?: string
}

export const ROBOTS_OPTIONS = [
  'index, follow',
  'noindex, follow',
  'index, nofollow',
  'noindex, nofollow',
] as const

export const TWITTER_CARD_OPTIONS = ['summary_large_image', 'summary'] as const

/** Form field name for each SEO property, shared by every page editor and its save action. */
export const SEO_FORM_KEYS = {
  metaTitle: 'seoMetaTitle',
  metaDescription: 'seoMetaDescription',
  keywords: 'seoKeywords',
  canonicalUrl: 'seoCanonicalUrl',
  ogTitle: 'seoOgTitle',
  ogDescription: 'seoOgDescription',
  ogImage: 'seoOgImage',
  twitterCard: 'seoTwitterCard',
  robots: 'seoRobots',
} as const satisfies Record<keyof SeoContent, string>

export function seoToFormValues(seo?: SeoContent | null): Record<string, string> {
  const values: Record<string, string> = {}
  for (const [prop, key] of Object.entries(SEO_FORM_KEYS)) {
    const fallback = prop === 'robots' ? 'index, follow' : prop === 'twitterCard' ? 'summary_large_image' : ''
    values[key] = (seo as Record<string, string> | null | undefined)?.[prop] ?? fallback
  }
  return values
}

/** Fields missing from the form keep their existing value; submitted-but-empty fields are cleared. */
export function seoFromFormData(formData: FormData, existing?: SeoContent | null): SeoContent {
  const seo: Record<string, string> = {}
  for (const [prop, key] of Object.entries(SEO_FORM_KEYS)) {
    const submitted = formData.get(key)
    seo[prop] =
      typeof submitted === 'string'
        ? submitted.trim()
        : (existing as Record<string, string> | null | undefined)?.[prop] ?? ''
  }
  return seo as SeoContent
}

type PageDefaults = {
  title: string
  description: string
  /** Site-relative path, e.g. "/about"; resolved against metadataBase. */
  path: string
  ogImage?: string
}

export function buildPageMetadata(seo: SeoContent | null | undefined, defaults: PageDefaults): Metadata {
  const s = seo || {}
  const title = s.metaTitle || defaults.title
  const description = s.metaDescription || defaults.description
  const canonical = s.canonicalUrl || defaults.path
  const ogImage = s.ogImage || defaults.ogImage

  return {
    title,
    description,
    keywords: s.keywords ? s.keywords.split(',').map((k) => k.trim()).filter(Boolean) : undefined,
    alternates: { canonical },
    robots: s.robots || 'index, follow',
    openGraph: {
      type: 'website',
      siteName: 'Pixelogik',
      title: s.ogTitle || title,
      description: s.ogDescription || description,
      url: canonical,
      images: ogImage ? [{ url: ogImage }] : undefined,
    },
    twitter: {
      card: s.twitterCard === 'summary' ? 'summary' : 'summary_large_image',
      title: s.ogTitle || title,
      description: s.ogDescription || description,
      images: ogImage ? [ogImage] : undefined,
    },
  }
}
