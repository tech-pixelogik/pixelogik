import type { Metadata } from "next";
import JsonLd from "@/components/shared/JsonLd";
import { breadcrumbJsonLd, projectJsonLd } from "@/lib/seo/structuredData";
import BlogDetail from "@/components/projects/BlogDetail";
import { DEFAULT_PROJECTS } from "@/data/projects-page-defaults";
import { getProjectDetailContent, getRelatedProjects } from "@/app/admin/projects/[slug]/actions";

// Cached for up to 60s; admin saves clear it immediately (revalidatePublicSite)
export const revalidate = 60;

// No slugs prebuilt at deploy; each one is rendered on first visit, then cached
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const rawSlug = params?.slug ? decodeURIComponent(params.slug) : "";
  const slug = rawSlug.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || rawSlug;
  const content = await getProjectDetailContent(slug).catch(() => null);
  if (!content) return { title: "Projects | Pixelogik" };
  return {
    title: content.seo?.metaTitle || `${content.project?.title} | Projects | Pixelogik`,
    description: content.seo?.metaDescription || content.overview?.introduction,
    keywords: content.seo?.keywords ? content.seo.keywords.split(',').map((k: string) => k.trim()) : [],
    alternates: content.seo?.canonicalUrl ? { canonical: content.seo.canonicalUrl } : undefined,
    robots: content.seo?.robots || 'index, follow',
    openGraph: {
      title: content.seo?.ogTitle || content.seo?.metaTitle || `${content.project?.title} | Projects`,
      description: content.seo?.ogDescription || content.seo?.metaDescription || content.overview?.introduction,
      images: content.seo?.ogImage ? [{ url: content.seo.ogImage }] : [],
      type: 'article',
    },
    twitter: {
      card: content.seo?.twitterCard === 'summary' ? 'summary' : 'summary_large_image',
      title: content.seo?.ogTitle || content.seo?.metaTitle || `${content.project?.title} | Projects`,
      description: content.seo?.ogDescription || content.seo?.metaDescription || content.overview?.introduction,
      images: content.seo?.ogImage ? [content.seo.ogImage] : undefined,
    },
  };
}

import { getGlobalCallToAction } from "@/lib/cms/callToAction";

export default async function ProjectDetailPage({ params }: { params: { slug: string } }) {
  const rawSlug = params?.slug ? decodeURIComponent(params.slug) : "";
  const slug = rawSlug.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || rawSlug;

  const [content, relatedStories, globalCta] = await Promise.all([
    getProjectDetailContent(slug).catch(() => null),
    getRelatedProjects(
      slug,
      "",
      "",
      12
    ).catch(() => []),
    getGlobalCallToAction()
  ]);

  return (
    <>
      {content && (
        <JsonLd
          data={[
            breadcrumbJsonLd([
              { name: "Projects", path: "/projects" },
              { name: content.project?.title || slug, path: `/projects/${slug}` },
            ]),
            projectJsonLd({
              name: content.project?.title || slug,
              description: content.seo?.metaDescription || content.overview?.introduction,
              path: `/projects/${slug}`,
              image: content.seo?.ogImage || content.hero?.image,
            }),
          ]}
        />
      )}
      <BlogDetail
        storyContent={content ? { ...content, inquiry: globalCta } : undefined}
        relatedStories={relatedStories}
      />
    </>
  );
}
