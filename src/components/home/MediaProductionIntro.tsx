"use client";

import { formatRichText } from "@/lib/text/richText";

import ScrollRevealText from "@/components/shared/ScrollRevealText";

interface MediaProductionIntroProps {
  data?: {
    title?: string;
    subtitle?: string;
  };
}

const DEFAULT_FULL_SUBTITLE = 
  "From concept to final delivery, Pixelogik brings creative, production, and post-production together to create visual content for brands, businesses, and organisations.";

export default function MediaProductionIntro({ data }: MediaProductionIntroProps) {
  const shimmerServicesSpan = '<span class="bg-gradient-to-r from-[#205e78] via-[#45a4cc] to-[#205e78] bg-[length:200%_auto] animate-shimmer bg-clip-text text-transparent inline-block">Services</span>';
  const defaultTitle = `Media Production ${shimmerServicesSpan}`;

  const rawTitle = data?.title || defaultTitle;
  // If title doesn't have custom HTML tags or uses standard styling, format with shimmer
  const formattedTitle = (rawTitle === "Media Production Services" || rawTitle === "Media Production services" || rawTitle === 'Media Production <span style="color: #205B79">Services</span>')
    ? `Media Production ${shimmerServicesSpan}`
    : rawTitle.replace(/<span style="color:\s*#205B79">Services<\/span>/gi, shimmerServicesSpan);

  const rawSubtitle = (data?.subtitle || "").trim();
  const subtitleText = rawSubtitle || DEFAULT_FULL_SUBTITLE;

  return (
    <section id="services-intro" className="bg-white py-16 sm:py-20 md:py-24 lg:py-28 xl:py-32 min-h-[220px] sm:min-h-[260px] md:min-h-[300px] lg:min-h-[340px] flex items-center">
      <div className="w-full px-5 sm:px-8 md:px-[50px]">
        <div className="flex flex-col xl:flex-row justify-between items-start gap-4 sm:gap-6 lg:gap-7 xl:gap-16">
          {/* Left: Section Title */}
          <h2
            className="font-[var(--font-schibsted-grotesk)] text-[26px] sm:text-3xl md:text-[36px] lg:text-[44px] xl:text-[46px] font-medium leading-[118%] tracking-[-0.035em] text-[#000000] shrink-0 rich-text-content whitespace-pre-wrap"
            dangerouslySetInnerHTML={{ __html: formatRichText(formattedTitle) }}
          />

          {/* Right: Section Description with Scroll-Driven Letter-by-Letter Black Fill Animation */}
          <div className="font-[var(--font-dm-sans)] text-[15.5px] sm:text-[16.5px] md:text-[18px] lg:text-[20px] xl:text-[20.5px] font-normal leading-[1.55] sm:leading-[1.6] tracking-[-0.015em] max-w-[680px] lg:max-w-[760px] xl:max-w-[620px] w-full xl:w-auto">
            <ScrollRevealText
              text={subtitleText}
              wordByWord={false}
              revealAll={true}
              startColor="#a8a8a8"
              targetColor="#000000"
              lineClassName="leading-[1.6]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
