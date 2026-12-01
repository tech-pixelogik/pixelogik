import { formatRichText } from "@/lib/text/richText";
import JsonLd from "@/components/shared/JsonLd";
import { breadcrumbJsonLd } from "@/lib/seo/structuredData";
import { cache } from 'react';
import TeamSection from "@/components/about/TeamSection";
import AboutTrustedClients from "@/components/about/AboutTrustedClients";
import AboutStoryTimeline from "@/components/about/AboutStoryTimeline";
import ProjectInquiry from "@/components/shared/ProjectInquiry";
import AnimatedCounter from "@/components/shared/AnimatedCounter";
import { createPublicClient } from "@/lib/supabase/server";
import { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo/seo';
import { notFound } from 'next/navigation';
import AboutHeroSequence from "@/components/about/AboutHeroSequence";
import ScrollRevealText from "@/components/shared/ScrollRevealText";
import AboutStatsGrid from "@/components/about/AboutStatsGrid";
import { getGlobalCallToAction } from "@/lib/cms/callToAction";
import { getHeroMedia, DEFAULT_ABOUT_HERO_VIDEO } from "@/lib/media/heroMedia";

// Cached for up to 60s; admin saves clear it immediately (revalidatePublicSite)
export const revalidate = 60;

const getAboutData = cache(async () => {
  const supabase = createPublicClient();
  const [aboutRes, homepageRes] = await Promise.all([
    supabase.from('page_content').select('content').eq('id', 'about').single(),
    supabase.from('page_content').select('content').eq('id', 'homepage').single(),
  ]);
  return {
    aboutData: aboutRes.data,
    homepageData: homepageRes.data
  };
});

export async function generateMetadata(): Promise<Metadata> {
  const { aboutData } = await getAboutData();
  const seo = aboutData?.content?.seo || {};

  return buildPageMetadata(seo, {
    title: "About Us | Pixelogik",
    description: "Creative Media Agency in UAE",
    path: "/about",
  });
}

export default async function AboutPage() {
  const { aboutData, homepageData } = await getAboutData();
  const content = aboutData?.content || {};
  const homepageContent = homepageData?.content || {};

  // If page is toggled off in admin, return 404
  if (content.is_active === false) {
    notFound();
  }

  // Hero Section values
  const hero = content.hero || {};
  const heroTitle = hero.title || "Creative Media\nAgency in UAE";

  // Main Story Section values
  const mainContent = content.mainContent || {};

  // Single video source: prioritize hero.videoUrl, fall back to legacy mainContent.videoUrl, then DEFAULT_ABOUT_HERO_VIDEO
  const resolvedHero = {
    ...hero,
    videoUrl: hero.videoUrl || mainContent.videoUrl || DEFAULT_ABOUT_HERO_VIDEO,
  };
  const { videoUrl: heroVideoUrl, playback: heroPlayback, poster: heroPoster } = await getHeroMedia(resolvedHero, DEFAULT_ABOUT_HERO_VIDEO);
  const heroScrollIndicator = hero.scrollIndicator || "Scroll to Explore";

  const fullRevealText = mainContent.revealText || (mainContent.paragraph1 ? `${mainContent.paragraph1}\n\n${mainContent.paragraph2 || ''}`.trim() : `Pixelogik Media & Advertising is a creative media and brand storytelling agency based in Abu Dhabi, with more than 10 years of UAE-based production experience. Founded in Abu Dhabi in 2016, we work with government entities, businesses, brands and large-scale initiatives to create visual content that communicates clearly, builds credibility and connects with audiences. Our approach brings together creative direction, production and in-house expertise across video, photography, events, exhibitions and digital content. From individual productions to large-scale projects, we manage the process from planning and production through to final delivery.`);
  
  const textParagraphs = fullRevealText.split(/\n\n+/);
  const paragraph1 = textParagraphs[0] || "";
  const paragraph2 = textParagraphs.slice(1).join("\n\n") || "";

  // Experience Section values
  const exp = content.experience || {};
  const expTitlePrefix = exp.titlePrefix !== undefined ? exp.titlePrefix : "Our";
  const expTitle = exp.title || "Experience";
  const expSubtitle = exp.subtitle || "Since 2016, Pixelogik Media And Advertising has evolved from a small freelance creative team into an established creative media and brand storytelling agency supporting government, corporate and large-scale projects across the region.";
  const stat1Value = exp.stat1Value || "300+";
  const stat1Label = exp.stat1Label || "Clients Across Sectors";
  const stat2Value = exp.stat2Value || "2k+";
  const stat2Label = exp.stat2Label || "Projects Delivered";
  const stat3Value = exp.stat3Value || "10+";
  const stat3Label = exp.stat3Label || "Years of Expertise";
  const stat4Value = exp.stat4Value || "50+";
  const stat4Label = exp.stat4Label || "Creative Professionals";

  return (
    <main className="min-h-screen bg-white">
      <JsonLd data={breadcrumbJsonLd([{ name: "About", path: "/about" }])} />
      {/* 1 & 2. Hero & Main Content Sequence */}
      <AboutHeroSequence
        heroTitle={heroTitle}
        heroVideoUrl={heroVideoUrl}
        heroHlsUrl={heroPlayback?.hlsUrl || undefined}
        heroFallbackMp4={heroPlayback?.mp4Url || undefined}
        heroPoster={heroPoster}
        heroPosterAlt={hero.posterAlt || ""}
        heroScrollIndicator={heroScrollIndicator}
        revealText={fullRevealText}
      />

      {/* 3. Experience & Stats Section */}
      <section className="w-full bg-[#f9f9f9] relative z-20 px-5 sm:px-8 md:px-[50px] py-10 sm:py-14 md:py-16 overflow-hidden">
        <div className="w-full flex flex-col xl:flex-row items-start xl:items-center justify-between gap-8 sm:gap-10 md:gap-10 xl:gap-12">
          
          {/* Left Side: Heading & Narrative text */}
          <div className="w-full xl:w-1/2 flex flex-col items-start gap-4 sm:gap-5 max-w-xl md:max-w-[880px] xl:max-w-xl text-left pt-0 xl:pt-1">
            <h2 
              className="text-[26px] sm:text-3xl md:text-[38px] md:max-xl:text-[44px] font-medium font-schibsted-grotesk leading-[1.2] tracking-[-0.03em] text-[#080808]"
              style={{
                fontFamily: "var(--font-schibsted-grotesk), sans-serif",
                fontWeight: 500,
              }}
            >
              <span className="text-[#205e78]" dangerouslySetInnerHTML={{ __html: formatRichText(expTitlePrefix) }} />{" "}
              <span className="font-medium" dangerouslySetInnerHTML={{ __html: formatRichText(expTitle) }} />
            </h2>
            <div 
              className="w-full text-[15px] sm:text-[16px] md:text-[17px] md:max-xl:text-[20px] font-normal font-dm-sans leading-[1.6] text-[#080808] mt-2 sm:mt-3 md:mt-4 max-w-xl md:max-w-[880px] xl:max-w-xl"
              dangerouslySetInnerHTML={{ __html: formatRichText(expSubtitle) }}
            />
          </div>

          {/* Right Side: Animated Number Design Grid */}
          <div className="w-full xl:w-1/2 flex justify-start xl:justify-end">
            <AboutStatsGrid
              bgColor="#f9f9f9"
              className="w-full max-w-[440px] sm:max-w-[480px] md:max-w-[880px] xl:max-w-[580px]"
              stats={[
                { value: stat1Value, label: stat1Label },
                { value: stat2Value, label: stat2Label },
                { value: stat3Value, label: stat3Label },
                { value: stat4Value, label: stat4Label },
              ]}
            />
          </div>

        </div>
      </section>

      {/* 4. Team Section */}
      <TeamSection data={content.team} />

      {/* 5. Trusted Clients Section */}
      <AboutTrustedClients 
        data={{
          ...content.clients,
          items: homepageContent.clients?.items || homepageContent.clients?.logos || content.clients?.items
        }} 
      />

      {/* 6. Story Timeline Section */}
      <AboutStoryTimeline data={content.storyTimeline} />

      {/* 7. Project Inquiry Section */}
      <div className="-mt-[1px] relative z-10">
        <ProjectInquiry data={await getGlobalCallToAction()} />
      </div>

    </main>
  );
}
