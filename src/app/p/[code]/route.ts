import { NextRequest, NextResponse } from "next/server";
import { createPublicClient } from "@/lib/supabase/server";
import { DEFAULT_SERVICES } from "@/data/services-catalog";
import { DEFAULT_PROJECTS } from "@/data/projects-page-defaults";
import { shortShareId, LIGHTBOX_SHARE_PARAM, LIGHTBOX_SCOPE_PARAM } from "@/lib/links/shortId";
import { parseShortCode, resolveScope } from "@/lib/links/shortLinks";

// Looked up per request so a project or service published a minute ago already resolves
export const dynamic = "force-dynamic";

const STATIC_PATHS = ["/", "/about", "/services", "/projects", "/portfolio", "/contact", "/careers", "/privacy", "/terms"];

/** Every public page a short link can point to (static pages + each project and service). */
async function getPublicPaths(): Promise<string[]> {
  const paths = [...STATIC_PATHS];
  try {
    const supabase = createPublicClient();
    const [servicesRes, projectsRes] = await Promise.all([
      supabase.from("page_content").select("items:content->services->items").eq("id", "services").single(),
      supabase.from("page_content").select("content").eq("id", "projects").single(),
    ]);

    const serviceItems = (servicesRes.data as any)?.items;
    const services: { id: string }[] = Array.isArray(serviceItems) && serviceItems.length ? serviceItems : DEFAULT_SERVICES;
    for (const s of services) if (s.id) paths.push(`/services/${s.id}`);

    const content = projectsRes.data?.content;
    const projects: { slug: string }[] = content?.projectsSection?.projects?.length
      ? content.projectsSection.projects
      : content?.storiesSection?.stories?.length
        ? content.storiesSection.stories
        : DEFAULT_PROJECTS;
    for (const p of projects) if (p.slug) paths.push(`/projects/${p.slug}`);
  } catch (err) {
    console.error("Short link: could not load page list", err);
  }
  return paths;
}

export async function GET(request: NextRequest, { params }: { params: { code: string } }) {
  // Behind Firebase Hosting the request URL can carry an internal host, so prefer the forwarded one
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const proto = request.headers.get("x-forwarded-proto") || "https";
  const base = host ? `${request.nextUrl.hostname === "localhost" ? request.nextUrl.protocol.replace(":", "") : proto}://${host}` : request.url;

  const parsed = parseShortCode(String(params.code || "").toLowerCase());
  const home = new URL("/", base);
  if (!parsed) return NextResponse.redirect(home, 302);

  const paths = await getPublicPaths();
  const path = paths.find((p) => shortShareId(p) === parsed.page);
  if (!path) return NextResponse.redirect(new URL("/not-found-link", base), 302);

  const target = new URL(path, base);
  if (parsed.media) {
    target.searchParams.set(LIGHTBOX_SHARE_PARAM, parsed.media);
    const scope = resolveScope(parsed.scope);
    if (scope) target.searchParams.set(LIGHTBOX_SCOPE_PARAM, scope);
  }
  return NextResponse.redirect(target, 302);
}
