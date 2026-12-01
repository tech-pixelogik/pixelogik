import { cache } from 'react';
import JsonLd from "@/components/shared/JsonLd";
import { breadcrumbJsonLd } from "@/lib/seo/structuredData";
import ServicesHeroSequence from "@/components/services/ServicesHeroSequence";
import ServicesList from "@/components/services/ServicesList";
import ServicesProcess from "@/components/services/ServicesProcess";
import ServicesFAQ from "@/components/services/ServicesFAQ";
import StorySection from "@/components/shared/StorySection";
import { createPublicClient } from "@/lib/supabase/server";
import { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo/seo';
import { notFound } from 'next/navigation';
import { getGlobalCallToAction } from "@/lib/cms/callToAction";
import { getHeroMedia, DEFAULT_SERVICES_HERO_VIDEO } from "@/lib/media/heroMedia";

// Cached for up to 60s; admin saves clear it immediately (revalidatePublicSite)
export const revalidate = 60;

const getServicesData = cache(async () => {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('page_content')
    .select('content')
    .eq('id', 'services')
    .single();
  return data;
});

export async function generateMetadata(): Promise<Metadata> {
  const data = await getServicesData();
  const seo = data?.content?.seo || {};

  return buildPageMetadata(seo, {
    title: "Services | Pixelogik",
    description: "Media Production Services in UAE",
    path: "/services",
  });
}

export default async function ServicesPage() {
  const data = await getServicesData();

  const content = data?.content || {};

  // If page is toggled off in admin, return 404
  if (content.is_active === false) {
    notFound();
  }

  // Hero Section
  const hero = content.hero || {};
  const heroTitle = hero.title || "Media Production\nServices in UAE";
  const { videoUrl: heroVideoUrl, playback: heroPlayback, poster: heroPoster } = await getHeroMedia(hero, DEFAULT_SERVICES_HERO_VIDEO);
  const heroScrollIndicator = hero.scrollIndicator || "Scroll to Explore";

  // Overview Section
  const overview = content.overview || {};
  const overviewDescription = overview.revealText || (
    overview.description
      ? overview.description.replace(/<\/p>/gi, "\n\n").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "").trim()
      : [
          overview.paragraph1 || "Photography and Video Production Services in Abu Dhabi, UAE for government entities, businesses, brands, organisations and large-scale initiatives across the UAE and beyond.",
          overview.paragraph2 || "We create across video, photography, events, exhibitions, social media, podcasts, motion graphics, post-production and visual storytelling.",
          overview.paragraph3 || "From creative development and pre-production to filming, editing, and final delivery, our in-house team manages every stage of production. We combine creative direction, local expertise, and scalable execution to create content suited to your audience and platform."
        ].filter(Boolean).join('\n\n')
  );
  const overviewBtnText = overview.btnText || "Discuss Your Project";
  const overviewBtnLink = overview.btnLink || "/contact";
  const overviewVideoUrl = heroVideoUrl;

  // Services Offerings
  const servicesData = content.services || {};

  // Production Process
  const processData = content.process || {};

  // FAQs
  const faqData = content.faq || {};

  // Story / Inquiry Section
  const storyData = content.story || {};

  return (
    <main className="min-h-screen bg-white font-dm-sans">
      <JsonLd data={breadcrumbJsonLd([{ name: "Services", path: "/services" }])} />
      {/* 1 & 2. Hero & Overview Section Transition Sequence */}
      <ServicesHeroSequence
        heroTitle={heroTitle}
        heroVideoUrl={heroVideoUrl}
        heroHlsUrl={heroPlayback?.hlsUrl || undefined}
        heroFallbackMp4={heroPlayback?.mp4Url || undefined}
        heroPoster={heroPoster}
        heroPosterAlt={hero.posterAlt || ""}
        heroScrollIndicator={heroScrollIndicator}
        revealText={overviewDescription}
        overview={{
          description: overviewDescription,
          btnText: overviewBtnText,
          btnLink: overviewBtnLink,
          videoUrl: overviewVideoUrl,
        }}
      />

      {/* 3. Services List Section */}
      <ServicesList title={servicesData.title} services={servicesData.items} />

      {/* 4. Services Process Section */}
      <ServicesProcess data={processData} />

      {/* 5. FAQ Section */}
      <ServicesFAQ data={faqData} />

      {/* 6. Contact/Story Section */}
      <StorySection data={await getGlobalCallToAction()} />

    </main>
  );
}
