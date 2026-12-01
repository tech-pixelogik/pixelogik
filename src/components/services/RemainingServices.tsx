"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { formatRichText, stripHtmlAndEntities } from "@/lib/text/richText";
import { getVisibleDotIndices } from "@/lib/pagination";
import ScrollRevealText from "@/components/shared/ScrollRevealText";
import { ServiceOfferingItem, DEFAULT_SERVICES } from "@/data/services-catalog";
import { normalizeServiceSlug } from "@/data/service-page-defaults";

export interface RemainingServicesProps {
  currentSlug: string;
  services?: ServiceOfferingItem[];
  title?: string;
  subtitle?: string;
  className?: string;
}

function RemainingServiceCard({
  service,
  onCardClick,
}: {
  service: ServiceOfferingItem;
  onCardClick?: (e: React.MouseEvent) => void;
}) {
  const [isHovered, setIsHovered] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const videoUrl = service.video?.trim();
  const isDirectVideo = Boolean(
    videoUrl &&
      (videoUrl.endsWith(".mp4") ||
        videoUrl.endsWith(".webm") ||
        videoUrl.includes(".mp4?") ||
        videoUrl.startsWith("/videos/") ||
        videoUrl.includes("wp-content/uploads"))
  );

  useEffect(() => {
    if (!videoRef.current || !isDirectVideo) return;
    if (isHovered) {
      const playPromise = videoRef.current.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          // Ignore autoplay restriction or interruption errors
        });
      }
    } else {
      videoRef.current.pause();
      try {
        videoRef.current.currentTime = 0;
      } catch {
        // Ignore seek error
      }
    }
  }, [isHovered, isDirectVideo]);

  const cleanTitlePrimary = stripHtmlAndEntities(service.titlePrimary || "");
  const cleanTitleSecondary = service.titleSecondary ? stripHtmlAndEntities(service.titleSecondary) : "";
  const plainTitle = [cleanTitlePrimary, cleanTitleSecondary].filter(Boolean).join(" ");
  const cleanTagBadge = service.tag ? stripHtmlAndEntities(service.tag) : "Media Production";
  const targetHref = service.ctaLink || `/services/${service.id}`;
  const imageUrl = service.image || "https://images.unsplash.com/photo-1485846234645-a62644f84728?q=80&w=800&auto=format&fit=crop";

  return (
    <Link
      href={targetHref}
      aria-label={`Explore ${plainTitle}`}
      onClick={onCardClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="group cursor-pointer snap-start shrink-0 w-full min-[640px]:w-[calc((100%-20px)/1.5)] min-[768px]:w-[calc((100%-20px)/2)] min-[1100px]:w-[calc((100%-48px)/3)] aspect-[16/11] sm:aspect-[4/3] rounded-[14px] sm:rounded-[16px] overflow-hidden relative shadow-sm block bg-black/10 transition-all duration-500 hover:-translate-y-1 hover:shadow-xl select-none"
    >
      {/* ── Background Image ── */}
      <Image
        src={imageUrl}
        alt={service.imageAlt || plainTitle}
        fill
        unoptimized
        sizes="(max-width: 640px) 85vw, (max-width: 1024px) 50vw, 33vw"
        className="object-cover transition-transform duration-700 ease-out group-hover:scale-105 pointer-events-none"
        draggable={false}
      />

      {/* ── Video Preview on Desktop Hover ── */}
      {isDirectVideo && (
        <video
          ref={videoRef}
          src={videoUrl}
          muted
          loop
          playsInline
          preload="none"
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 pointer-events-none ${
            isHovered ? "opacity-100" : "opacity-0"
          }`}
        />
      )}

      {/* ── Gradient Overlay Matching Pixelogik Design ── */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/55 via-60% to-transparent pointer-events-none" />

      {/* ── Inner Bottom Content ── */}
      <div className="absolute bottom-0 left-0 w-full px-4 sm:px-5 md:px-6 lg:px-7 pt-4 sm:pt-5 md:pt-6 lg:pt-7 pb-0 flex flex-col justify-end pointer-events-none">
        {/* Category / Tag Pill */}
        <div className="mb-2 sm:mb-2.5">
          <span className="font-schibsted-grotesk text-[10.5px] sm:text-[12px] md:text-[13px] lg:text-[14px] leading-tight tracking-[-0.01em] font-semibold border border-white/80 text-white h-[22px] sm:h-[26px] lg:h-[28px] px-2.5 sm:px-3 lg:px-3.5 inline-flex items-center justify-center rounded-full backdrop-blur-[2px] max-w-full truncate">
            {cleanTagBadge}
          </span>
        </div>

        {/* Title */}
        <div className="mb-2.5 sm:mb-4">
          <h3 className="text-[15px] sm:text-[18px] lg:text-[21px] leading-[1.25] sm:leading-[1.3] tracking-[-0.02em] font-medium text-white line-clamp-2 drop-shadow-sm font-schibsted-grotesk">
            {cleanTitlePrimary}
            {cleanTitleSecondary && (
              <span className="block sm:inline font-normal text-white/90 sm:ml-1.5 text-[13.5px] sm:text-[16px] lg:text-[18px]">
                {cleanTitleSecondary}
              </span>
            )}
          </h3>
        </div>

        {/* Divider & Bottom Meta Row */}
        <div className="border-t border-white/20 py-3.5 sm:py-4 md:py-[18px] lg:py-5 xl:py-[22px] flex items-center justify-between gap-2 text-[11px] sm:text-[12.5px] lg:text-[13.5px]">
          <span className="font-dm-sans leading-none tracking-[-0.01em] font-normal text-white/80 shrink min-w-0 truncate">
            {service.shortTitle || cleanTitlePrimary}
          </span>
          <div className="font-manrope flex items-center gap-1 sm:gap-1.5 text-white font-semibold leading-none tracking-[-0.01em] uppercase group-hover:text-white transition-colors shrink-0">
            <span className="text-[10px] sm:text-[11.5px] lg:text-[12.5px] whitespace-nowrap">
              {service.cta ? stripHtmlAndEntities(service.cta) : "Explore Service"}
            </span>
            <ArrowUpRight
              size={14}
              strokeWidth={2}
              className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0"
            />
          </div>
        </div>
      </div>
    </Link>
  );
}

export default function RemainingServices({
  currentSlug,
  services = DEFAULT_SERVICES,
  title = "Explore Other Services",
  subtitle = "Explore more of Pixelogik's media production services, creative capabilities and visual solutions. Discover how our different services can support your next project.",
  className = "",
}: RemainingServicesProps) {
  const normalizedCurrent = normalizeServiceSlug(currentSlug).toLowerCase().trim();
  const cleanCurrent = currentSlug.toLowerCase().trim();

  const remainingServices = (services || DEFAULT_SERVICES).filter((service) => {
    if (!service || (service as any).is_active === false) return false;

    const serviceId = (service.id || "").toLowerCase().trim();
    const normalizedServiceId = normalizeServiceSlug(serviceId).toLowerCase().trim();

    // Exclude current service by id or normalized slug
    if (serviceId === cleanCurrent || serviceId === normalizedCurrent) return false;
    if (normalizedServiceId === normalizedCurrent) return false;

    // Exclude current service by ctaLink
    if (service.ctaLink) {
      const linkSlug = service.ctaLink.replace(/^\/services\//, "").toLowerCase().trim();
      if (linkSlug === cleanCurrent || linkSlug === normalizedCurrent) return false;
      if (normalizeServiceSlug(linkSlug) === normalizedCurrent) return false;
    }

    return true;
  });

  const [activeIndex, setActiveIndex] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const idleTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Mouse drag state
  const isDraggingRef = useRef(false);
  const startXRef = useRef(0);
  const scrollLeftRef = useRef(0);
  const dragMovedRef = useRef(false);

  // Infinite loop: three copies of the list, the user rests in the middle copy
  const count = remainingServices.length;
  const loopItems = count > 1 ? [...remainingServices, ...remainingServices, ...remainingServices] : remainingServices;

  const getStep = useCallback(() => {
    const container = trackRef.current;
    const first = container?.children[0] as HTMLElement | undefined;
    const second = container?.children[1] as HTMLElement | undefined;
    return first && second ? second.offsetLeft - first.offsetLeft : 0;
  }, []);

  // Silently jump (no animation/snap) to an absolute scroll position
  const jumpTo = useCallback((left: number) => {
    const container = trackRef.current;
    if (!container) return;
    const prevBehavior = container.style.scrollBehavior;
    const prevSnap = container.style.scrollSnapType;
    container.style.scrollBehavior = "auto";
    container.style.scrollSnapType = "none";
    container.scrollLeft = left;
    container.style.scrollBehavior = prevBehavior;
    container.style.scrollSnapType = prevSnap;
  }, []);

  // Once scrolling settles, move back to the equivalent card in the middle copy
  const normalize = useCallback(() => {
    const container = trackRef.current;
    const step = getStep();
    if (!container || step <= 0 || count < 2) return;
    const pos = Math.round(container.scrollLeft / step);
    const wrapped = (((pos % count) + count) % count) + count;
    if (wrapped !== pos) jumpTo(wrapped * step);
  }, [count, getStep, jumpTo]);

  const scheduleNormalize = useCallback(() => {
    if (idleTimeoutRef.current) clearTimeout(idleTimeoutRef.current);
    idleTimeoutRef.current = setTimeout(() => {
      if (!isDraggingRef.current) normalize();
    }, 150);
  }, [normalize]);

  // Start on the first card of the middle copy; keep that alignment on resize
  useEffect(() => {
    const container = trackRef.current;
    if (!container || count < 2) return;
    const place = () => {
      const step = getStep();
      if (step > 0) jumpTo((count + activeIndexRef.current) * step);
    };
    place();
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("resize", place);
      if (idleTimeoutRef.current) clearTimeout(idleTimeoutRef.current);
    };
  }, [count, getStep, jumpTo]);

  const activeIndexRef = useRef(0);
  activeIndexRef.current = activeIndex;

  const scrollByCards = useCallback(
    (delta: number) => {
      const container = trackRef.current;
      const step = getStep();
      if (!container || step <= 0) return;
      const pos = Math.round(container.scrollLeft / step);
      container.scrollTo({ left: (pos + delta) * step, behavior: "smooth" });
    },
    [getStep]
  );

  const handleNext = () => scrollByCards(1);
  const handlePrev = () => scrollByCards(-1);

  const scrollToCard = (index: number) => {
    let delta = index - activeIndex;
    if (count > 1) {
      // Take the shortest way round the loop
      if (delta > count / 2) delta -= count;
      else if (delta < -count / 2) delta += count;
    }
    scrollByCards(delta);
  };

  // Keep active index in sync as user scrolls or swipes
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const step = getStep();
    if (step <= 0 || count < 1) return;
    const pos = Math.round(e.currentTarget.scrollLeft / step);
    const idx = ((pos % count) + count) % count;
    if (idx !== activeIndex) setActiveIndex(idx);
    scheduleNormalize();
  };

  // Mouse drag handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    if (!trackRef.current) return;
    isDraggingRef.current = true;
    dragMovedRef.current = false;
    startXRef.current = e.pageX - trackRef.current.offsetLeft;
    scrollLeftRef.current = trackRef.current.scrollLeft;
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDraggingRef.current || !trackRef.current) return;
    const x = e.pageX - trackRef.current.offsetLeft;
    const walk = x - startXRef.current;
    if (Math.abs(walk) > 6) {
      dragMovedRef.current = true;
    }
    trackRef.current.scrollLeft = scrollLeftRef.current - walk;
  };

  const handleMouseUp = () => {
    isDraggingRef.current = false;
    scheduleNormalize();
  };

  const handleCardClick = (e: React.MouseEvent) => {
    if (dragMovedRef.current) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  if (remainingServices.length === 0) {
    return null;
  }

  return (
    <section
      id="remaining-services"
      className={`pt-20 sm:pt-24 md:pt-28 pb-14 sm:pb-20 md:pb-24 bg-white overflow-hidden scroll-mt-24 font-dm-sans ${className}`}
      aria-labelledby="remaining-services-heading"
    >
      <div className="w-full px-5 sm:px-8 min-[960px]:px-10 lg:px-[50px]">
        {/* ── Section Header ── */}
        <div className="flex flex-col xl:flex-row justify-between items-start gap-4 sm:gap-6 lg:gap-7 xl:gap-16 mb-8 sm:mb-10 md:mb-12">
          <h2
            id="remaining-services-heading"
            className="font-[var(--font-schibsted-grotesk)] text-[26px] sm:text-3xl md:text-[36px] lg:text-[44px] xl:text-[46px] font-medium leading-[118%] tracking-[-0.035em] text-[#000000] shrink-0 rich-text-content"
            dangerouslySetInnerHTML={{
              __html: formatRichText(
                /<[^>]+>/.test(title)
                  ? title
                  : title.replace(
                      /(\S+)\s*$/,
                      '<span class="bg-gradient-to-r from-[#205e78] via-[#45a4cc] to-[#205e78] bg-[length:200%_auto] animate-shimmer bg-clip-text text-transparent inline-block">$1</span>'
                    )
              ),
            }}
          />
          {subtitle && (
            <div className="font-[var(--font-dm-sans)] text-[15.5px] sm:text-[16.5px] md:text-[18px] lg:text-[20px] xl:text-[20.5px] font-normal leading-[1.55] sm:leading-[1.6] tracking-[-0.015em] max-w-[680px] lg:max-w-[760px] xl:max-w-[620px] w-full xl:w-auto">
              <ScrollRevealText
                text={subtitle}
                wordByWord={false}
                revealAll={true}
                startColor="#a8a8a8"
                targetColor="#000000"
                lineClassName="leading-[1.6]"
              />
            </div>
          )}
        </div>

        {/* ── Single-Row Scrollable Track ── */}
        <div
          ref={trackRef}
          onScroll={handleScroll}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          className="flex flex-nowrap gap-4 min-[640px]:gap-5 min-[1100px]:gap-6 overflow-x-auto no-scrollbar scroll-smooth snap-x snap-mandatory pb-3 pt-1 touch-pan-x cursor-grab active:cursor-grabbing select-none"
          style={{ WebkitOverflowScrolling: "touch" }}
        >
          {loopItems.map((service, index) => (
            <RemainingServiceCard
              key={`${service.id || "service"}-${index}`}
              service={service}
              onCardClick={handleCardClick}
            />
          ))}
        </div>

        {/* ── Bottom Pagination Dots ── */}
        <div className="flex items-center justify-center gap-3 sm:gap-4 mt-6 sm:mt-8">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous service"
            className="w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center shrink-0 text-[#1D5172] hover:text-[#0d3248] transition-all duration-200 cursor-pointer active:scale-90"
          >
            <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
          <div className="flex items-center justify-center gap-2 sm:gap-2.5">
          {getVisibleDotIndices(remainingServices.length, activeIndex).map((idx) => {
            const service = remainingServices[idx];
            return (
              <button
                key={`dot-${service.id || idx}`}
                type="button"
                onClick={() => scrollToCard(idx)}
                aria-label={`Go to slide ${idx + 1}: ${stripHtmlAndEntities(service.titlePrimary || "")}`}
                className={`transition-all duration-300 rounded-full cursor-pointer outline-none focus:outline-none ${
                  activeIndex === idx
                    ? "w-8 sm:w-10 h-2 sm:h-2.5 bg-[#1D5172]"
                    : "w-2 sm:w-2.5 h-2 sm:h-2.5 bg-[#D1DFE7] hover:bg-[#8CAEBE]"
                }`}
              />
            );
          })}
          </div>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next service"
            className="w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center shrink-0 text-[#1D5172] hover:text-[#0d3248] transition-all duration-200 cursor-pointer active:scale-90"
          >
            <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
        </div>

      </div>
    </section>
  );
}
