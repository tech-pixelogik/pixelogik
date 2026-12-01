"use client";

import { formatRichText, formatInlineRichText } from "@/lib/text/richText";

import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowDown } from "lucide-react";
import Button from "@/components/ui/Button";
import UniversalVideoPlayer from "@/components/media/UniversalVideoPlayer";

interface CareersHeroProps {
  data?: {
    titlePrefix?: string;
    title?: string;
    subtitle?: string;
    heroImage?: string;
    heroImageAlt?: string;
    videoUrl?: string;
    heroVideoUrl?: string;
    badgeTag?: string;
    badgeText?: string;
  };
  onApplyClick?: (role?: string) => void;
}

function CareerPixelPattern({ right = false }: { right?: boolean }) {
  // 5x5 pixel pattern exactly matching the reference design
  const cells = right
    ? [
        [4, 0],
        [3, 1],
        [4, 2],
        [2, 3],
        [3, 3],
        [0, 4],
        [1, 4],
        [4, 4],
      ]
    : [
        [0, 0],
        [1, 0],
        [3, 0],
        [2, 1],
        [4, 1],
        [1, 2],
        [2, 3],
        [3, 3],
        [4, 4],
      ];

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 5 5"
      className={`absolute pointer-events-none select-none z-0 fill-[#EEF2F5] opacity-90
        top-[145px] xs:top-[160px] sm:top-[190px] md:top-[200px] lg:top-[215px] xl:top-[225px]
        w-[135px] xs:w-[160px] sm:w-[125px] md:w-[125px] lg:max-xl:w-[165px] xl:w-[280px] h-auto
        ${right ? "right-0" : "left-0"}`}
    >
      {cells.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />
      ))}
    </svg>
  );
}

export default function CareersHero({ data, onApplyClick }: CareersHeroProps) {
  const titlePrefix = data?.titlePrefix ?? "Build";
  const title = data?.title ?? "Your Career with Pixelogik";
  const subtitle =
    data?.subtitle ??
    "We're looking for <strong>talented and creative people</strong> to bring fresh ideas to visual storytelling and media production while working on projects across the UAE and beyond.";
  const videoUrl = data?.videoUrl || data?.heroVideoUrl || "https://vimeo.com/1192975907";
  const heroImage = data?.heroImage || "/images/careers/hero-crew.jpg";
  const badgeTag = data?.badgeTag ?? "Join Our Team";
  const badgeText =
    data?.badgeText ??
    "Think you’re a great fit for Pixelogik? Explore current opportunities that match your skills and experience. If there’s no suitable opening, share your details with us for future opportunities.";

  const handleScrollToRoles = () => {
    const el = document.getElementById("roles");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <section className="relative w-full pt-[200px] xs:pt-[215px] sm:pt-[220px] md:pt-[230px] lg:pt-[250px] xl:pt-[275px] pb-16 sm:pb-20 md:pb-24 xl:pb-28 bg-white overflow-hidden">
      {/* Decorative Pixel Grid Accents matching the reference design */}
      <CareerPixelPattern right={false} />
      <CareerPixelPattern right={true} />

      <div className="w-full px-5 sm:px-8 md:px-[50px] relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-4xl mx-auto mb-16 sm:mb-20 md:mb-24 lg:mb-28 xl:mb-32">
          <motion.h1
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-[28px] xs:text-[32px] sm:text-[31px] md:text-[31px] lg:max-xl:text-[39px] xl:text-[50px] font-schibsted-grotesk tracking-[-0.03em] leading-[1.15] text-[#080808] font-semibold whitespace-normal rich-text-content whitespace-pre-wrap"
          >
            <span
              className="text-[#1E5A78] font-semibold"
              dangerouslySetInnerHTML={{ __html: formatRichText(titlePrefix) }}
            />{" "}
            <span dangerouslySetInnerHTML={{ __html: formatRichText(title) }} />
          </motion.h1>

          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mt-4 sm:mt-5 text-[#555555] text-[14px] sm:text-[14px] md:text-[14.5px] lg:max-xl:text-[15px] xl:text-[15.5px] font-dm-sans leading-[1.55] max-w-[585px] md:max-w-[450px] lg:max-xl:max-w-[480px] xl:max-w-[585px] mx-auto px-1 sm:px-0 max-sm:whitespace-normal max-sm:[text-wrap:balance] max-sm:[&_br]:content-['_'] max-sm:[&_div]:inline max-sm:[&_p]:inline max-sm:[&_div]:after:content-['_'] max-sm:[&_p]:after:content-['_'] [&_strong]:text-[#222222] [&_strong]:font-semibold"
            dangerouslySetInnerHTML={{ __html: formatRichText(subtitle) }}
          />

          {/* Explore Open Roles Pill Button */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mt-6 sm:mt-8 flex justify-center"
          >
            <Button
              type="button"
              onClick={handleScrollToRoles}
              variant="outline-brand"
              size="md"
              className="w-auto min-w-[170px] sm:min-w-[190px] lg:min-w-[215px] px-7 sm:px-8 text-[15px] lg:text-[16px]"
              arrowIcon={
                <ArrowDown
                  size={14}
                  className="stroke-[1.8] text-current transition-transform duration-300 group-hover:translate-y-0.5"
                />
              }
            >
              Explore Open Roles
            </Button>
          </motion.div>
        </div>

        {/* Cinematic Hero Showcase Container with Viewfinder Accents - 11px corners */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="relative w-full rounded-[11px] overflow-hidden border border-black/10 bg-black shadow-2xl h-[380px] sm:h-[450px] md:h-[500px] lg:max-xl:h-[500px] xl:h-[622px] isolate"
        >
          {/* Background Video Player with Poster Fallback */}
          {videoUrl ? (
            <div className="absolute inset-0 w-full h-full overflow-hidden rounded-[11px]">
              <UniversalVideoPlayer
                src={videoUrl}
                poster={heroImage}
                variant="background"
                autoPlay={true}
                muted={true}
                loop={true}
                playsInline={true}
                className="w-full h-full object-cover rounded-[11px]"
              />
            </div>
          ) : (
            <Image
              src={heroImage}
              alt={data?.heroImageAlt || "Pixelogik Production Crew"}
              fill
              priority
              className="object-cover object-center transform scale-100 hover:scale-105 transition-transform duration-1000 ease-out rounded-[11px]"
            />
          )}

          {/* Cinematic Vignette Overlays */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/20 pointer-events-none rounded-[11px] z-10" />
          <div 
            className="absolute inset-0 pointer-events-none rounded-[11px] z-10"
            style={{
              background: "radial-gradient(ellipse at center, transparent 30%, rgba(0,0,0,0.6) 100%)"
            }}
          />

          {/* Camera Viewfinder Corner Brackets */}
          <div className="absolute top-4 left-4 sm:top-6 sm:left-6 md:top-8 md:left-8 w-6 h-6 sm:w-8 sm:h-8 border-t-2 border-l-2 border-white/60 pointer-events-none z-10" />
          <div className="absolute top-4 right-4 sm:top-6 sm:right-6 md:top-8 md:right-8 w-6 h-6 sm:w-8 sm:h-8 border-t-2 border-r-2 border-white/60 pointer-events-none z-10" />
          <div className="absolute bottom-4 right-4 sm:bottom-6 sm:right-6 md:bottom-8 md:right-8 w-6 h-6 sm:w-8 sm:h-8 border-b-2 border-r-2 border-white/60 pointer-events-none z-10" />

          {/* Subtle Rec Indicator in Top Left */}
          <div className="absolute top-5 left-14 sm:top-7 sm:left-18 flex items-center gap-2 pointer-events-none z-10">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse"></span>
            <span className="text-[12px] sm:text-[11px] font-mono tracking-widest text-white/70 uppercase">
              CREW // 4K 60FPS
            </span>
          </div>

          {/* Floating Glassmorphism Badge Card - Centered on mobile, bottom-left on tablet & desktop */}
          <div className="absolute inset-x-3.5 bottom-3.5 sm:inset-x-auto sm:bottom-6 sm:left-6 md:bottom-8 md:left-8 lg:max-xl:bottom-8 lg:max-xl:left-8 xl:bottom-10 xl:left-10 max-w-sm sm:max-w-lg md:max-w-xl lg:max-xl:max-w-xl xl:max-w-2xl z-20 mx-auto sm:mx-0">
            <div className="bg-[#ffffff1A] backdrop-blur-xl border border-white/20 p-4 sm:p-5 md:p-6 lg:max-xl:p-6 xl:p-8 rounded-[11px] text-white shadow-2xl">
              {/* Badge Pill Tag with White Outline - Scaled down for mobile */}
              <div 
                className="inline-flex items-center px-3 sm:px-3.5 md:px-4 py-1 sm:py-1.5 rounded-full border border-white text-[12px] sm:text-[13px] md:text-[15px] lg:max-xl:text-[15px] xl:text-[17px] font-semibold tracking-wide text-white mb-2 sm:mb-3 md:mb-4 font-dm-sans"
              >
                <span dangerouslySetInnerHTML={{ __html: formatInlineRichText(badgeTag) }} />
              </div>

              {/* Badge Text */}
              <p
                className="text-[13px] sm:text-[14.5px] md:text-[16px] lg:max-xl:text-[16px] xl:text-[18px] leading-relaxed text-white font-stack-sans font-[300]"
                style={{ fontFamily: "'Stack Sans Text', sans-serif", fontWeight: 300 }}
                dangerouslySetInnerHTML={{ __html: formatInlineRichText(badgeText) }}
              />
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
