import { cache } from "react";
import JsonLd from "@/components/shared/JsonLd";
import { breadcrumbJsonLd } from "@/lib/seo/structuredData";
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo/seo";
import PortfolioHero from "@/components/portfolio/PortfolioHero";
import PortfolioIntro from "@/components/portfolio/PortfolioIntro";
import PortfolioShowcase from "@/components/portfolio/PortfolioShowcase";
import StorySection from "@/components/shared/StorySection";
import { createPublicClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { getGlobalCallToAction } from "@/lib/cms/callToAction";

// Cached for up to 60s; admin saves clear it immediately (revalidatePublicSite)
export const revalidate = 60;

const getPortfolioData = cache(async () => {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('page_content')
    .select('content')
    .eq('id', 'portfolio')
    .single();
  return data;
});

export async function generateMetadata(): Promise<Metadata> {
  const data = await getPortfolioData();
  return buildPageMetadata(data?.content?.seo, {
    title: "Portfolio | Pixelogik",
    description: "Explore our media production, photography, video and creative visual storytelling portfolio.",
    path: "/portfolio",
  });
}

export default async function PortfolioPage() {
  const data = await getPortfolioData();

  const content = data?.content || {};

  // If page is toggled off in admin, return 404
  if (content.is_active === false) {
    notFound();
  }

  const hero = content.hero || {};
  const intro = content.intro || {};
  const showcase = content.showcase || {};
  const inquiry = content.inquiry || content.story || {};

  // Keep admin-saved thumbnails; fall back to local WebP only when one is missing
  const normalizedHeroProjects = (hero.projects && Array.isArray(hero.projects) && hero.projects.length > 0)
    ? hero.projects.map((proj: any, idx: number) => {
        const id = proj.id || idx + 1;
        let thumb = proj.thumbnail;
        if (!thumb || thumb.includes("unsplash.com")) {
          thumb = `/images/portfolio/hero-thumb-${id >= 1 && id <= 5 ? id : 1}.webp`;
        }
        return {
          ...proj,
          thumbnail: thumb,
        };
      })
    : undefined;

  const normalizedHero = {
    ...hero,
    ...(normalizedHeroProjects ? { projects: normalizedHeroProjects } : {}),
  };

  return (
    <main className="min-h-screen bg-black text-white">
      <JsonLd data={breadcrumbJsonLd([{ name: "Portfolio", path: "/portfolio" }])} />
      {/* High-priority preloading of the hero carousel thumbnail images directly in document head */}
      {(normalizedHeroProjects?.map((proj: any) => proj?.thumbnail).filter(Boolean) ??
        [1, 2, 3, 4, 5].map((n) => `/images/portfolio/hero-thumb-${n}.webp`)
      ).map((href: string) => (
        <link key={`preload-thumb-${href}`} rel="preload" as="image" href={href} fetchPriority="high" />
      ))}

      {/* 1. Hero Section with Featured Showcase & Interactive Thumbnails */}
      <PortfolioHero data={normalizedHero} />

      {/* 2. Portfolio Intro Overview with 4 Corner Brackets & Project Inquiry */}
      <PortfolioIntro data={intro} />

      {/* 3. Portfolio Showcase (Sticky Filter Tabs + All, Photography, Videos, AI Creatives, High-End Productions) */}
      <PortfolioShowcase data={showcase} />

      {/* 4. Project Inquiry / CTA Section */}
      <StorySection
        id="contact"
        data={await getGlobalCallToAction()}
      />
    </main>
  );
}
