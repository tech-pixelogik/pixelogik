"use client";

import { formatRichText } from "@/lib/text/richText";

import ScrollRevealText from "@/components/shared/ScrollRevealText";
import GradientTitle from "@/components/shared/GradientTitle";
import { ArrowUpRight, ArrowDown } from "lucide-react";

interface PortfolioIntroProps {
  data?: {
    title?: string;
    narrative?: string;
    primaryBtnText?: string;
    primaryBtnLink?: string;
    btnText?: string;
    btnLink?: string;
  };
}

const NEW_DEFAULT_NARRATIVE =
  "Take a closer look at what we create across video production, photography, events, exhibitions, AI visuals and high-end productions. Explore our work across different formats, industries and creative approaches.";

export default function PortfolioIntro({ data }: PortfolioIntroProps) {
  const title = data?.title || "Explore What We Create.";
  const rawNarrative = data?.narrative?.trim();
  const narrative =
    !rawNarrative || rawNarrative.startsWith("Explore a selection of Pixelogik")
      ? NEW_DEFAULT_NARRATIVE
      : data!.narrative!;

  // Preserve user-defined newlines and paragraphs cleanly
  const cleanNarrative = narrative;

  const primaryBtnText = data?.primaryBtnText || "Explore Our Work";
  const primaryBtnLink = data?.primaryBtnLink || "#portfolio-showcase";
  const btnText = data?.btnText || "Discuss Your Project";
  const btnLink = data?.btnLink || "/contact";

  // Split title so first two words are white and remaining words are brand shimmer gradient
  const renderFormattedTitle = (rawTitle: string) => {
    // If the title contains explicit gradient classes, custom markup, or newlines, honor it directly
    if (rawTitle.includes("animate-shimmer") || rawTitle.includes("bg-clip-text") || /<br\b|<\/(p|div)>|\r?\n/i.test(rawTitle)) {
      return <span dangerouslySetInnerHTML={{ __html: formatRichText(rawTitle) }} />;
    }

    // Strip wrapping block tags (<p>, <div>, <br>) and &nbsp;
    const clean = rawTitle
      .replace(/&nbsp;/g, " ")
      .replace(/<\/?(p|div|h[1-6]|br)[^>]*>/gi, " ")
      .replace(/\s+/g, " ")
      .trim();

    const words = clean.split(/\s+/).filter(Boolean);

    // Fallback if 2 or fewer words
    if (words.length <= 2) {
      return <span className="text-white">{clean}</span>;
    }

    const firstTwoWords = words.slice(0, 2).join(" ");
    const remainingWords = words.slice(2).join(" ");

    return (
      <>
        <span className="text-white">{firstTwoWords}</span>{" "}
        <GradientTitle as="span" variant="brand">
          {remainingWords}
        </GradientTitle>
      </>
    );
  };

  return (
    <section
      id="portfolio-intro"
      className="relative w-full min-h-[520px] sm:min-h-[560px] md:min-h-[620px] lg:min-h-screen bg-black text-white flex items-center justify-center py-32 sm:py-16 md:py-20 lg:py-24 overflow-hidden"
    >
      {/* ── Outer container with standard fluid spacing ── */}
      <div className="w-full px-5 sm:px-8 md:px-[50px]">
        {/* ── Framed Box containing the 4 L-angles (aligned to content height with breathing room) ── */}
        <div className="relative w-full mx-auto flex items-center justify-center">
          {/* Top-Left L-Angle */}
          <div className="absolute -top-16 sm:-top-12 md:-top-14 lg:-top-16 left-0 w-7 h-7 sm:w-9 sm:h-9 md:w-12 md:h-12 border-t-[1.5px] border-l-[1.5px] border-white/70 pointer-events-none z-20" />

          {/* Top-Right L-Angle */}
          <div className="absolute -top-16 sm:-top-12 md:-top-14 lg:-top-16 right-0 w-7 h-7 sm:w-9 sm:h-9 md:w-12 md:h-12 border-t-[1.5px] border-r-[1.5px] border-white/70 pointer-events-none z-20" />

          {/* Bottom-Left L-Angle */}
          <div className="absolute -bottom-16 sm:-bottom-12 md:-bottom-14 lg:-bottom-16 left-0 w-7 h-7 sm:w-9 sm:h-9 md:w-12 md:h-12 border-b-[1.5px] border-l-[1.5px] border-white/70 pointer-events-none z-20" />

          {/* Bottom-Right L-Angle */}
          <div className="absolute -bottom-16 sm:-bottom-12 md:-bottom-14 lg:-bottom-16 right-0 w-7 h-7 sm:w-9 sm:h-9 md:w-12 md:h-12 border-b-[1.5px] border-r-[1.5px] border-white/70 pointer-events-none z-20" />

          {/* ── Inner Content (Framed closely from headline to buttons) ── */}
          <div className="w-full max-w-4xl lg:max-w-5xl mx-auto px-4 sm:px-6 md:px-10 py-8 sm:py-6 md:py-8 flex flex-col items-center justify-center text-center">
            
            {/* Title: first two words in white, remaining words in brand shimmer gradient */}
            <h2 className="font-schibsted-grotesk font-semibold text-[24px] sm:text-[30px] md:text-[36px] lg:text-[42px] leading-[1.2] tracking-[-0.03em] mb-4 sm:mb-6 md:mb-8 text-center">
              {renderFormattedTitle(title)}
            </h2>

            {/* Narrative text with ScrollReveal effect */}
            <div id="portfolio-intro-narrative" className="font-dm-sans font-normal text-[15px] sm:text-[18px] md:text-[21px] lg:text-[24px] xl:text-[26px] leading-[1.6] sm:leading-[1.5] md:leading-[1.5] tracking-[-0.015em] text-white max-w-3xl lg:max-w-4xl xl:max-w-5xl mx-auto [text-wrap:balance]">
              <ScrollRevealText
                text={cleanNarrative}
                wordByWord={false}
                revealAll={true}
                startColor="#555555"
                targetColor="#ffffff"
                start="top 90%"
                end="bottom 75%"
                scrub={0.3}
                lineClassName="leading-[1.6] sm:leading-[1.5] md:leading-[1.5]"
              />
            </div>

            {/* Action Buttons: Responsive Outlined Pill Buttons */}
            <div className="mt-8 sm:mt-9 md:mt-11 flex flex-col-reverse sm:flex-row items-center justify-center gap-3.5 sm:gap-4 md:gap-6 w-full sm:w-auto">
              <a
                href={primaryBtnLink}
                className="w-fit inline-flex items-center justify-center whitespace-nowrap gap-2.5 h-[44px] sm:h-[48px] md:h-[52px] px-6 sm:px-7 md:px-8 rounded-[16px] sm:rounded-[18px] md:rounded-[20px] border border-[#1E5A78] hover:border-[#267298] bg-black/60 hover:bg-[#1E5A78]/20 text-white font-schibsted-grotesk font-medium text-[14px] sm:text-[15px] md:text-[16px] tracking-[-0.015em] transition-all duration-200 active:scale-95 shadow-sm group"
              >
                <span dangerouslySetInnerHTML={{ __html: formatRichText(primaryBtnText) }} />
                <ArrowDown className="w-4 h-4 sm:w-[17px] sm:h-[17px] stroke-[2.2] text-white transition-transform duration-200 group-hover:translate-y-0.5 shrink-0" />
              </a>

              <a
                href={btnLink}
                className="w-fit inline-flex items-center justify-center whitespace-nowrap gap-2.5 h-[44px] sm:h-[48px] md:h-[52px] px-6 sm:px-7 md:px-8 rounded-[16px] sm:rounded-[18px] md:rounded-[20px] border border-[#1E5A78] hover:border-[#267298] bg-black/60 hover:bg-[#1E5A78]/20 text-white font-schibsted-grotesk font-medium text-[14px] sm:text-[15px] md:text-[16px] tracking-[-0.015em] transition-all duration-200 active:scale-95 shadow-sm group"
              >
                <span dangerouslySetInnerHTML={{ __html: formatRichText(btnText) }} />
                <ArrowUpRight className="w-4 h-4 sm:w-[17px] sm:h-[17px] stroke-[2.2] text-white transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
              </a>
            </div>
          </div>

          {/* ── Tabs Dock Anchor (marks the exact spot in between the bottom corner angles) ── */}
          <div
            id="portfolio-tabs-dock"
            className="absolute -bottom-16 sm:-bottom-12 md:-bottom-14 lg:-bottom-16 left-1/2 -translate-x-1/2 w-full max-w-[900px] h-[50px] pointer-events-none flex items-center justify-center"
          />
        </div>
      </div>
    </section>
  );
}
