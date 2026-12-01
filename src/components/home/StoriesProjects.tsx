"use client";

import { formatRichText, formatInlineRichText, stripHtmlAndEntities } from "@/lib/text/richText";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import ImageLightboxModal from "@/components/media/ImageLightboxModal";import Button from "@/components/ui/Button";

interface StoriesProps {
  data?: {
    title?: string;
    subtitle?: string;
    btn?: string;
    btn_link?: string;
    btnLink?: string;
  };
  dynamicStories?: Array<{
    id: string;
    title: string;
    category: string;
    image_url: string;
    date: string;
    slug?: string;
  }>;
}

export default function StoriesProjects({ data, dynamicStories = [] }: StoriesProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [sourceRect, setSourceRect] = useState<DOMRect | null>(null);

  // Only real projects saved in the admin are shown; no placeholder cards.
  const storiesToRender = dynamicStories;

  const lightboxItems = storiesToRender.map((s) => ({
    id: s.id,
    title: s.title,
    category: s.category,
    client: s.date,
    image: s.image_url,
  }));

  const buttonHref = data?.btn_link || data?.btnLink || "/projects";
  const buttonText = data?.btn || "Explore More";

  return (
    <section id="stories-projects" className="pt-24 sm:pt-24 md:pt-28 pb-14 sm:pb-20 md:pb-24 bg-[#1E5A78]/[0.07] overflow-hidden scroll-mt-24">
      <div className="w-full px-5 sm:px-8 md:px-[50px]">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-6 sm:mb-10 md:mb-12 gap-3 sm:gap-6">
          <div className="flex flex-col gap-1.5 sm:gap-[12px] max-w-2xl">
            <h2 
              className="font-schibsted-grotesk text-[24px] xs:text-[27px] sm:text-3xl md:text-[38.26px] lg:text-[44px] leading-[1.18] sm:leading-[1.2] md:leading-[45.17px] tracking-[-0.02em] font-medium bg-gradient-to-r from-[#080808] via-[#205e78] via-[#267298] via-[#205e78] to-[#080808] bg-[length:200%_auto] animate-shimmer bg-clip-text text-transparent inline-block"
              dangerouslySetInnerHTML={{ __html: formatInlineRichText(data?.title || 'Stories & Projects') }}
            />
            <div 
              className="font-dm-sans text-[14px] sm:text-lg md:text-[22px] lg:text-[23px] leading-[1.35] md:leading-[122%] tracking-[-0.02em] text-black/60 font-normal"
              dangerouslySetInnerHTML={{ __html: formatRichText(data?.subtitle || 'Explore our latest projects, productions and work') }}
            />
          </div>
          <Button
            href={buttonHref}
            variant="outline-brand"
            size="md"
            className="hidden sm:inline-flex shrink-0 w-[170px] sm:w-[190px] lg:w-[215px] xl:w-[215px] text-[15px] lg:text-[16px]"
          >
            {stripHtmlAndEntities(buttonText)}
          </Button>
        </div>

        <div className="w-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 lg:gap-6 homepage-stories-grid">
          {storiesToRender.map((story, idx) => {
            const storyHref = story.slug ? `/projects/${story.slug}` : "/projects";
            const isFirstOfThree = storiesToRender.length === 3 && idx === 0;
            return (
              <Link
                key={story.id || idx}
                href={storyHref}
                className={`group cursor-pointer rounded-[14px] sm:rounded-[16px] overflow-hidden relative w-full aspect-[16/11] sm:aspect-[4/3] shadow-sm block bg-black/10 transition-all duration-500 hover:-translate-y-1 hover:shadow-xl ${
                  isFirstOfThree ? "md:col-span-2 lg:col-span-1 md:aspect-[21/9] lg:aspect-[4/3]" : ""
                }`}
              >
                {story.image_url && (
                  <Image 
                    src={story.image_url} 
                    alt={story.title ? story.title.replace(/<[^>]*>/g, "") : "Project"} 
                    fill 
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    unoptimized
                  />
                )}
                {/* Gradient Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/55 via-60% to-transparent"></div>
                
                {/* Content */}
                <div className="absolute bottom-0 left-0 w-full px-4 sm:px-5 md:px-6 lg:px-7 pt-4 sm:pt-5 md:pt-6 lg:pt-7 pb-0 flex flex-col justify-end">
                  <div className="mb-2 sm:mb-2.5">
                    <span 
                      className="font-schibsted-grotesk text-[10.5px] sm:text-[12px] md:text-[13px] lg:text-[14px] leading-tight tracking-[-0.01em] font-semibold border border-white/80 text-white h-[22px] sm:h-[26px] lg:h-[28px] px-2.5 sm:px-3 lg:px-3.5 inline-flex items-center justify-center rounded-full backdrop-blur-[2px] max-w-full truncate"
                      dangerouslySetInnerHTML={{ __html: formatInlineRichText(story.category || 'Stories') }}
                    />
                  </div>
                  <div className="mb-2.5 sm:mb-4">
                    <h3 
                      className="text-[15px] sm:text-[18px] lg:text-[21px] leading-[1.25] sm:leading-[1.3] tracking-[-0.02em] font-medium text-white line-clamp-2 drop-shadow-sm"
                      dangerouslySetInnerHTML={{ __html: formatInlineRichText(story.title || 'Untitled Story') }}
                    />
                  </div>
                  
                  <div className="border-t border-white/20 py-3.5 sm:py-4 md:py-[18px] lg:py-5 xl:py-[22px] flex items-center justify-between gap-2 text-[11px] sm:text-[12.5px] lg:text-[13.5px]">
                    <span 
                      className="font-dm-sans leading-none tracking-[-0.01em] font-normal text-white/80 shrink min-w-0 truncate"
                      dangerouslySetInnerHTML={{ __html: formatInlineRichText(story.date || '') }}
                    />
                    <div className="font-manrope flex items-center gap-1 sm:gap-1.5 text-white font-semibold leading-none tracking-[-0.01em] uppercase group-hover:text-white transition-colors shrink-0">
                      <span className="text-[10px] sm:text-[11.5px] lg:text-[12.5px] whitespace-nowrap">Explore More</span>
                      <ArrowUpRight size={14} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" strokeWidth={2} />
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
        
        <div className="mt-7 sm:mt-10 flex justify-center sm:hidden">
          <Button
            href={buttonHref}
            variant="outline-brand"
            size="md"
            className="w-[170px] text-[15px]"
          >
            {stripHtmlAndEntities(buttonText)}
          </Button>
        </div>
      </div>

      {/* ── Lightbox Modal ── */}
      <ImageLightboxModal
        isOpen={lightboxIndex !== null}
        currentIndex={lightboxIndex ?? 0}
        images={lightboxItems}
        sourceRect={sourceRect}
        onClose={() => {
          setLightboxIndex(null);
          setSourceRect(null);
        }}
        onNavigate={(newIdx) => setLightboxIndex(newIdx)}
      />
    </section>
  );
}
