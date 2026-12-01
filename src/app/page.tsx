import { cache } from 'react';
import JsonLd from "@/components/shared/JsonLd";
import { organizationJsonLd, websiteJsonLd } from "@/lib/seo/structuredData";
import HeroScrollSequence from "@/components/home/HeroScrollSequence";
import Statistics from "@/components/home/Statistics";
import MediaProductionIntro from "@/components/home/MediaProductionIntro";
import MediaProduction from "@/components/home/MediaProduction";
import SpecialtySection from "@/components/shared/SpecialtySection";
import OurWork from "@/components/home/OurWork";
import TrustedClients from "@/components/home/TrustedClients";
import StoriesProjects from "@/components/home/StoriesProjects";
import StorySection from "@/components/shared/StorySection";
import { createPublicClient } from "@/lib/supabase/server";
import { DEFAULT_SERVICES } from "@/data/services-catalog";
import { DEFAULT_PROJECTS, ProjectItem } from "@/data/projects-page-defaults";
import { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo/seo';
import { notFound } from 'next/navigation';
import { getGlobalCallToAction } from "@/lib/cms/callToAction";
import { getSpecialtyImages } from "@/lib/cms/specialtyImages";
import HeroMediaPreloader from "@/components/media/HeroMediaPreloader";
import { getHeroMedia, DEFAULT_ABOUT_HERO_VIDEO, DEFAULT_SERVICES_HERO_VIDEO } from "@/lib/media/heroMedia";

// Enforce real-time server rendering so admin CMS updates reflect immediately on Firebase
// Cached for up to 60s; admin saves clear it immediately (revalidatePublicSite)
export const revalidate = 60;

const getHomepageData = cache(async () => {
  const supabase = createPublicClient();
  const [homeRes, servicesRes, projectsPageRes, portfolioRes, aboutRes] = await Promise.all([
    supabase.from('page_content').select('content').eq('id', 'homepage').single(),
    supabase.from('page_content').select('content').eq('id', 'services').single(),
    supabase.from('page_content').select('content').eq('id', 'projects').single(),
    supabase.from('page_content').select('content').eq('id', 'portfolio').single(),
    supabase.from('page_content').select('content').eq('id', 'about').single(),
  ]);

  return {
    homeData: homeRes.data,
    servicesData: servicesRes.data,
    projectsPageData: projectsPageRes.data,
    portfolioData: portfolioRes.data,
    aboutData: aboutRes.data,
  };
});

export async function generateMetadata(): Promise<Metadata> {
  const { homeData: data } = await getHomepageData();
  const seo = data?.content?.seo || {};

  return buildPageMetadata(seo, {
    title: "Pixelogik | Creative Media & Video Production Abu Dhabi",
    description: "Pixelogik is a premier creative media and video production company in Abu Dhabi, UAE specializing in commercial video, brand stories, campaigns, and photography.",
    path: "/",
  });
}

export default async function Home() {
  const { homeData: data, servicesData, projectsPageData, portfolioData, aboutData } = await getHomepageData();

  const content = data?.content || {};
  const activeServices = (servicesData?.content?.services?.items && Array.isArray(servicesData.content.services.items) && servicesData.content.services.items.length > 0)
    ? servicesData.content.services.items
    : DEFAULT_SERVICES;

  const portfolioShowcaseItems = portfolioData?.content?.showcase?.items || [];
  const homePortfolioItems = portfolioShowcaseItems.filter((item: any) => item.addToHome).map((item: any) => ({
    title: item.title,
    client: item.client,
    category: item.category,
    image: item.image || item.videoUrl, // Use image if available
    videoUrl: item.videoUrl,
    size: item.cols === 2 ? "wide" : "medium" // Approximate size mapping
  }));

  // Merge the portfolio items into the work section data
  const workData = {
    ...content.work,
    projects: homePortfolioItems.length > 0 ? homePortfolioItems : content.work?.projects
  };

  // Projects for homepage: filter those marked with showOnHomepage
  const allStories: ProjectItem[] =
    projectsPageData?.content?.projectsSection?.projects ||
    projectsPageData?.content?.storiesSection?.stories ||
    projectsPageData?.content?.stories?.items ||
    DEFAULT_PROJECTS;

  const taggedHomeStories = allStories.filter((s: ProjectItem) => s.showOnHomepage);
  const homeStoriesToDisplay =
    taggedHomeStories.length >= 3
      ? taggedHomeStories.slice(0, 3)
      : [
          ...taggedHomeStories,
          ...allStories.filter((s: ProjectItem) => !taggedHomeStories.some(th => th.id === s.id))
        ].slice(0, 3);

  const formattedHomeStories = homeStoriesToDisplay.map((s: any) => ({
    id: s.id || s.slug,
    title: s.title,
    category: s.category || "",
    image_url: s.image || s.image_url || "",
    date: s.client || s.date || "",
    slug: s.slug || "",
  }));

  // If page is toggled off in admin, show 404
  if (content.is_active === false) {
    notFound();
  }

  // Connect media production directly to central services CMS
  const mediaData = {
    ...content.media,
    services: activeServices
  };

  const [globalCta, specialtyImages] = await Promise.all([getGlobalCallToAction(), getSpecialtyImages()]);

  // Hero media of the inner pages, warmed in the browser cache from the homepage so their heroes
  // paint the poster thumbnail instantly on navigation instead of a black frame
  const [aboutHero, servicesHero] = await Promise.all([
    getHeroMedia(aboutData?.content?.hero, DEFAULT_ABOUT_HERO_VIDEO),
    getHeroMedia(servicesData?.content?.hero, DEFAULT_SERVICES_HERO_VIDEO),
  ]);
  const firstPortfolioHeroProject = portfolioData?.content?.hero?.projects?.[0];
  const portfolioHeroProjects: any[] = portfolioData?.content?.hero?.projects || [];
  const dynamicPortfolioPosters = portfolioHeroProjects.map((p: any) => p?.thumbnail).filter(Boolean);
  const heroPostersToPreload = [
    aboutHero.poster,
    servicesHero.poster,
    "/images/portfolio/hero-thumb-1.webp",
    "/images/portfolio/hero-thumb-2.webp",
    "/images/portfolio/hero-thumb-3.webp",
    "/images/portfolio/hero-thumb-4.webp",
    "/images/portfolio/hero-thumb-5.webp",
    ...dynamicPortfolioPosters,
  ];
  const heroVideosToPreload = [
    aboutHero.videoUrl,
    servicesHero.videoUrl,
    firstPortfolioHeroProject?.videoUrl || firstPortfolioHeroProject?.vimeoEmbedUrl,
  ];

  const isAgencyPartner = (item: any) => {
    const type = (item?.type || '').trim().toLowerCase();
    return type === 'agency partnerships' || type === 'agency partners' || type === 'agency';
  };

  const clientLogos = (content.clients?.items && Array.isArray(content.clients.items) && content.clients.items.length > 0)
    ? content.clients.items
    : ((content.clients?.logos && Array.isArray(content.clients.logos) && content.clients.logos.length > 0)
      ? content.clients.logos
      : undefined);

  const nonAgencyClientLogos = clientLogos?.filter((item: any) => !isAgencyPartner(item));

  const homepageClientsData = content.clients ? {
    ...content.clients,
    ...(content.clients.items ? { items: content.clients.items.filter((item: any) => !isAgencyPartner(item)) } : {}),
    ...(content.clients.logos ? {
      logos: Array.isArray(content.clients.logos[0])
        ? (content.clients.logos as any[][]).map(row => row.filter(item => !isAgencyPartner(item)))
        : (content.clients.logos as any[]).filter(item => !isAgencyPartner(item))
    } : {}),
  } : undefined;

  return (
    <main className="min-h-screen bg-white selection:bg-blue-200 selection:text-slate-900">
      <JsonLd data={[await organizationJsonLd(), websiteJsonLd()]} />
      <HeroScrollSequence data={content.hero} />
      <Statistics data={content.statistics} clients={nonAgencyClientLogos} />
      <MediaProductionIntro data={content.media} />
      <MediaProduction data={mediaData} />
      <SpecialtySection data={content.specialty} images={specialtyImages} />
      <OurWork data={workData} />
      <TrustedClients data={homepageClientsData} />
      <StoriesProjects data={content.stories} dynamicStories={formattedHomeStories} />
      <StorySection id="contact" data={globalCta} />
      <HeroMediaPreloader posters={heroPostersToPreload} videoSources={heroVideosToPreload} />
    </main>
  );
}
