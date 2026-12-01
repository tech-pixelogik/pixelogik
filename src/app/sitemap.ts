import type { MetadataRoute } from 'next'
import { createPublicClient } from '@/lib/supabase/server'
import { DEFAULT_SERVICES } from '@/data/services-catalog'
import { DEFAULT_PROJECTS } from '@/data/projects-page-defaults'
import { absoluteUrl } from '@/lib/seo/structuredData'

// Cached for an hour; admin saves clear it immediately (revalidatePublicSite)
export const revalidate = 3600

const PAGES: { id: string; path: string; priority: number }[] = [
  { id: 'homepage', path: '/', priority: 1 },
  { id: 'about', path: '/about', priority: 0.8 },
  { id: 'services', path: '/services', priority: 0.9 },
  { id: 'projects', path: '/projects', priority: 0.8 },
  { id: 'portfolio', path: '/portfolio', priority: 0.8 },
  { id: 'contact', path: '/contact', priority: 0.7 },
  { id: 'careers', path: '/careers', priority: 0.5 },
  { id: 'privacy', path: '/privacy', priority: 0.3 },
  { id: 'terms', path: '/terms', priority: 0.3 },
]

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = createPublicClient()
  const [{ data: rows }, servicesRes, projectsRes] = await Promise.all([
    supabase
      .from('page_content')
      .select('id, active:content->is_active, robots:content->seo->>robots')
      .in('id', PAGES.map((p) => p.id)),
    supabase.from('page_content').select('items:content->services->items').eq('id', 'services').single(),
    supabase.from('page_content').select('content').eq('id', 'projects').single(),
  ])

  const byId = new Map<string, any>((rows || []).map((r: any) => [r.id, r]))
  const entries: MetadataRoute.Sitemap = PAGES.filter((p) => {
    const row = byId.get(p.id)
    return !row || (row.active !== false && !/noindex/i.test(row.robots || ''))
  }).map((p) => ({ url: absoluteUrl(p.path), changeFrequency: 'weekly', priority: p.priority }))

  const serviceItems = (servicesRes.data as any)?.items
  const services: { id: string }[] = Array.isArray(serviceItems) && serviceItems.length ? serviceItems : DEFAULT_SERVICES
  for (const s of services) {
    if (s.id) entries.push({ url: absoluteUrl(`/services/${s.id}`), changeFrequency: 'monthly', priority: 0.7 })
  }

  const projectsContent = projectsRes.data?.content
  const projects: { slug: string }[] = projectsContent?.projectsSection?.projects?.length
    ? projectsContent.projectsSection.projects
    : projectsContent?.storiesSection?.stories?.length
      ? projectsContent.storiesSection.stories
      : DEFAULT_PROJECTS
  for (const p of projects) {
    if (p.slug) entries.push({ url: absoluteUrl(`/projects/${p.slug}`), changeFrequency: 'monthly', priority: 0.6 })
  }

  return entries
}
