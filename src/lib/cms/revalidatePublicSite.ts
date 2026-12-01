import { revalidatePath } from 'next/cache'

const PUBLIC_SECTIONS = [
  '/about',
  '/careers',
  '/contact',
  '/portfolio',
  '/privacy',
  '/projects',
  '/services',
  '/terms',
]

/**
 * Clear every cached public page after an admin save.
 * Content is shared across pages (CTA in every footer, homepage pulls
 * services/projects/portfolio items), so the whole public site is refreshed.
 *
 * Deliberately NOT `revalidatePath('/', 'layout')`: that also invalidates the /admin
 * routes, which makes Next re-render the whole admin page you are on (several database
 * queries plus a large payload) before the save action is allowed to resolve. The editor
 * then sat on "Publishing…" long after the data had actually been saved. Admin pages are
 * dynamic, so they never need this.
 */
export function revalidatePublicSite() {
  revalidatePath('/', 'page')
  for (const section of PUBLIC_SECTIONS) revalidatePath(section, 'layout')
  revalidatePath('/sitemap.xml')
}
