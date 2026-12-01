import { cache } from 'react'
import { createPublicClient } from '@/lib/supabase/server'
import { DEFAULT_CONTACT_CONTENT, type ContactPageData } from '@/types/contact'

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://pixelogik.ae').replace(/\/$/, '')
const SITE_NAME = 'Pixelogik'

export function absoluteUrl(pathOrUrl: string): string {
  if (!pathOrUrl) return SITE_URL
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl
  return `${SITE_URL}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`
}

const getContactContent = cache(async (): Promise<ContactPageData> => {
  try {
    const supabase = createPublicClient()
    const { data } = await supabase.from('page_content').select('content').eq('id', 'contact').single()
    const c = data?.content || {}
    return {
      ...DEFAULT_CONTACT_CONTENT,
      ...c,
      infoCard: { ...DEFAULT_CONTACT_CONTENT.infoCard, ...(c.infoCard || {}) },
      socialSection: { ...DEFAULT_CONTACT_CONTENT.socialSection, ...(c.socialSection || {}) },
      mapSection: {
        ...DEFAULT_CONTACT_CONTENT.mapSection,
        ...(c.mapSection || {}),
        locationCard: { ...DEFAULT_CONTACT_CONTENT.mapSection.locationCard, ...(c.mapSection?.locationCard || {}) },
      },
    }
  } catch {
    return DEFAULT_CONTACT_CONTENT
  }
})

/** Organization / local business details, taken from the Contact page content. */
export async function organizationJsonLd() {
  const contact = await getContactContent()
  const { infoCard, socialSection, mapSection } = contact
  return {
    '@context': 'https://schema.org',
    '@type': ['Organization', 'LocalBusiness'],
    '@id': `${SITE_URL}/#organization`,
    name: SITE_NAME,
    legalName: 'Pixelogik Media & Advertising',
    url: SITE_URL,
    logo: absoluteUrl('/images/icon.webp'),
    image: absoluteUrl(infoCard.bgImage || '/images/icon.webp'),
    email: infoCard.emailValue || undefined,
    telephone: infoCard.phoneValue || undefined,
    address: {
      '@type': 'PostalAddress',
      streetAddress: mapSection.locationCard.address || infoCard.addressValue,
      addressLocality: 'Abu Dhabi',
      addressCountry: 'AE',
    },
    hasMap: mapSection.locationCard.mapsUrl || undefined,
    sameAs: (socialSection.socials || []).map((s) => s.url).filter(Boolean),
  }
}

export function websiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    url: SITE_URL,
    name: SITE_NAME,
    publisher: { '@id': `${SITE_URL}/#organization` },
  }
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [{ name: 'Home', path: '/' }, ...items].map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  }
}

export function serviceJsonLd(opts: { name: string; description?: string; path: string; image?: string }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: opts.name,
    description: opts.description || undefined,
    url: absoluteUrl(opts.path),
    image: opts.image ? absoluteUrl(opts.image) : undefined,
    serviceType: opts.name,
    areaServed: { '@type': 'Country', name: 'United Arab Emirates' },
    provider: { '@id': `${SITE_URL}/#organization` },
  }
}

export function projectJsonLd(opts: {
  name: string
  description?: string
  path: string
  image?: string
  datePublished?: string
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: opts.name,
    description: opts.description || undefined,
    url: absoluteUrl(opts.path),
    image: opts.image ? absoluteUrl(opts.image) : undefined,
    datePublished: opts.datePublished || undefined,
    creator: { '@id': `${SITE_URL}/#organization` },
  }
}
