"use client";

import { useState, useEffect, useRef } from "react";
import gsap from "gsap";
import type { CSSProperties } from "react";
import Image from "next/image";
import { Scan } from "lucide-react";
import ImageLightboxModal from "@/components/media/ImageLightboxModal";
import { useLightboxDeepLink, clearLightboxShareParam } from "@/lib/links/lightboxShare";
import UniversalVideoPlayer from "@/components/media/UniversalVideoPlayer";
import { resolveItemMedia } from "@/lib/media/video";
import MasonryGrid from "@/components/portfolio/MasonryGrid";
import PixelDivider from "@/components/shared/PixelDivider";
import Button from "@/components/ui/Button";
import ScrollRevealText from "@/components/shared/ScrollRevealText";
import { formatRichText, stripHtmlAndEntities } from "@/lib/text/richText";

export interface OurWorkProjectItem {
  id?: number | string;
  title: string;
  alt?: string;
  client: string;
  category: string;
  image: string;
  videoUrl?: string;
  size?: string;
}

const getShortCategoryLabel = (cat: string): string => {
  const lower = cat.toLowerCase().trim();
  if (lower === "all" || lower === "all categories") return "All";
  if (lower.includes("photo")) return "Photo";
  if (lower.includes("video") || lower.includes("film")) return "Video";
  if (lower.includes("ai")) return "AI";
  if (lower.includes("high-end") || lower.includes("high end") || lower.includes("production")) return "Productions";
  return cat;
};

// Shared masonry card, also used by the service and project detail galleries
export function CardItem({
  item,
  cardStyle,
  onClick,
}: {
  item: OurWorkProjectItem;
  cardStyle: CSSProperties;
  onClick: (e: React.MouseEvent<HTMLDivElement>) => void;
}) {
  const { isVideo, videoUrl, imageUrl } = resolveItemMedia(item);

  return (
    <div
      onClick={onClick}
      className="group flex flex-col w-full cursor-pointer transition-all duration-300"
    >
      <div
        className="relative w-full rounded-[3px] overflow-hidden bg-neutral-900 shadow-md"
        style={cardStyle}
      >
        {isVideo ? (
          <UniversalVideoPlayer
            src={videoUrl}
            poster={imageUrl}
            variant="card"
            autoPlay={false}
            loop={false}
            muted={true}
            className="transition-all duration-700 ease-out group-hover:scale-105 pointer-events-none"
          />
        ) : imageUrl ? (
          <Image
            src={imageUrl}
            alt={item.alt || item.title || "Project Item"}
            fill
            unoptimized
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover grayscale-0 transition-all duration-700 ease-out group-hover:scale-105"
          />
        ) : null}

        {isVideo && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-black/40 backdrop-blur-md border border-white/35 flex items-center justify-center text-white shadow-[0_4px_24px_rgba(0,0,0,0.4)] transition-all duration-300 group-hover:scale-110 group-hover:bg-white/25 group-hover:border-white/70 group-hover:shadow-[0_0_25px_rgba(255,255,255,0.25)]">
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M 9.5 7.8 C 9.5 7.1 10.3 6.6 10.9 7.0 L 16.8 11.2 C 17.4 11.5 17.4 12.5 16.8 12.8 L 10.9 17.0 C 10.3 17.4 9.5 16.9 9.5 16.2 Z" fill="currentColor" />
              </svg>
            </div>
          </div>
        )}

        {/* Permanent Bottom Dark Gradient to Ensure Typography Readability */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent pointer-events-none" />

        {/* Hover Extra Sheen */}
        <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

        {/* Inner Card Content Overlay */}
        <div className="absolute bottom-0 inset-x-0 p-3.5 sm:p-4 flex items-end justify-between gap-3 z-10 pointer-events-none">
          <div className="flex flex-col min-w-0 flex-1 pr-1 sm:pr-2">
            <h3 
              className="font-schibsted-grotesk font-semibold text-[13.5px] sm:text-[15px] md:text-[16px] leading-tight tracking-[-0.02em] text-white line-clamp-2 break-words drop-shadow-md rich-text-content"
              dangerouslySetInnerHTML={{ __html: formatRichText(item.title || "") }}
            />
          </div>

          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-white/90 group-hover:text-white group-hover:bg-[#1E5A78] group-hover:border-[#1E5A78] transition-all duration-300 flex-shrink-0 group-hover:scale-110 shadow-sm">
            <Scan className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" strokeWidth={1.8} />
          </div>
        </div>
      </div>
    </div>
  );
}

interface OurWorkProps {
  data?: {
    title?: string;
    subtitle?: string;
    btn?: string;
    btn_link?: string;
    btnLink?: string;
    projects?: OurWorkProjectItem[];
  };
}

export default function OurWork({ data }: OurWorkProps) {
  const [filter, setFilter] = useState("All");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [sourceRect, setSourceRect] = useState<DOMRect | null>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const tabsTrackRef = useRef<HTMLDivElement>(null);
  const scrollTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
    };
  }, []);

  // Suppress Vimeo's global "Unknown player" errors when iframes are unmounted during filtering
  useEffect(() => {
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      if (event.reason && event.reason.name === "Error" && event.reason.message.includes("Unknown player")) {
        event.preventDefault();
      }
    };
    window.addEventListener("unhandledrejection", handleUnhandledRejection);
    return () => window.removeEventListener("unhandledrejection", handleUnhandledRejection);
  }, []);

  // Ultra-smooth GPU-driven scroll update matching PortfolioShowcase
  useEffect(() => {
    const updateBarPosition = () => {
      if (!barRef.current || !sectionRef.current) return;

      const sectionRect = sectionRef.current.getBoundingClientRect();
      const windowHeight = window.innerHeight;
      const isMobile = window.innerWidth < 640;

      // Bottom sticky target position on screen
      const stickyY = windowHeight - (isMobile ? 62 : 68);

      // Entry & Exit thresholds:
      // Fade in smoothly as soon as the top of #work enters the screen
      const entryThreshold = windowHeight * 0.75;
      const fadeDistance = 120; // 120px smooth transition

      // Exit threshold: fade out before the section exits the bottom of the screen
      const exitThreshold = stickyY;

      let targetOpacity = 0;

      if (sectionRect.top > entryThreshold) {
        // Above section
        targetOpacity = 0;
      } else if (sectionRect.bottom <= exitThreshold) {
        // Below section
        targetOpacity = 0;
      } else {
        const fadeIn = Math.min(1, Math.max(0, (entryThreshold - sectionRect.top) / fadeDistance));
        const fadeOut = Math.min(1, Math.max(0, (sectionRect.bottom - exitThreshold) / fadeDistance));
        targetOpacity = Math.min(fadeIn, fadeOut);
      }

      gsap.set(barRef.current, {
        y: stickyY,
        opacity: targetOpacity,
        pointerEvents: targetOpacity > 0.05 ? "auto" : "none",
        visibility: targetOpacity <= 0.001 ? "hidden" : "visible",
        display: targetOpacity <= 0.02 ? "none" : "block",
        force3D: true,
      });
    };

    let isTicking = false;
    const onScroll = () => {
      if (!isTicking) {
        requestAnimationFrame(() => {
          updateBarPosition();
          isTicking = false;
        });
        isTicking = true;
      }
    };

    let lastWidth = window.innerWidth;
    const onResize = () => {
      if (window.innerWidth !== lastWidth) {
        lastWidth = window.innerWidth;
        updateBarPosition();
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });

    updateBarPosition();

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  // Update bar position when filter changes
  useEffect(() => {
    if (!barRef.current || !sectionRef.current) return;
    const timer = setTimeout(() => {
      const sectionRect = sectionRef.current?.getBoundingClientRect();
      if (!sectionRect || !barRef.current) return;
      const windowHeight = window.innerHeight;
      const isMobile = window.innerWidth < 640;
      const stickyY = windowHeight - (isMobile ? 62 : 68);
      const entryThreshold = windowHeight * 0.75;
      const fadeDistance = 120;
      const exitThreshold = stickyY;

      let targetOpacity = 0;
      if (sectionRect.top <= entryThreshold && sectionRect.bottom > exitThreshold) {
        const fadeIn = Math.min(1, Math.max(0, (entryThreshold - sectionRect.top) / fadeDistance));
        const fadeOut = Math.min(1, Math.max(0, (sectionRect.bottom - exitThreshold) / fadeDistance));
        targetOpacity = Math.min(fadeIn, fadeOut);
      }
      gsap.set(barRef.current, {
        y: stickyY,
        opacity: targetOpacity,
        pointerEvents: targetOpacity > 0.05 ? "auto" : "none",
        visibility: targetOpacity <= 0.001 ? "hidden" : "visible",
        display: targetOpacity <= 0.02 ? "none" : "block",
        force3D: true,
      });
    }, 50);
    return () => clearTimeout(timer);
  }, [filter]);

  const fallbackProjects: OurWorkProjectItem[] = [
    {
      title: "Content Production",
      client: "ADNEC SERVICES",
      category: "Photography",
      image: "https://images.unsplash.com/photo-1542838132-92c53300491e?q=80&w=900&auto=format&fit=crop",
      size: "large",
    },
    {
      title: "Content Production",
      client: "ADNEC SERVICES",
      category: "Film",
      image: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?q=80&w=700&auto=format&fit=crop",
      size: "small",
    },
    {
      title: "Content Production",
      client: "ADNEC SERVICES",
      category: "Video",
      image: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=700&auto=format&fit=crop",
      size: "medium",
    },
    {
      title: "Content Production",
      client: "ADNEC SERVICES",
      category: "Events",
      image: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?q=80&w=900&auto=format&fit=crop",
      size: "wide",
    },
    {
      title: "Content Production",
      client: "ADNEC SERVICES",
      category: "Video",
      image: "https://images.unsplash.com/photo-1436491865332-7a61a109cc05?q=80&w=900&auto=format&fit=crop",
      size: "wide",
    },
    {
      title: "Content Production",
      client: "ADNEC SERVICES",
      category: "Film",
      image: "https://images.unsplash.com/photo-1601506521937-0121a7fc2a6b?q=80&w=900&auto=format&fit=crop",
      size: "medium",
    },
    {
      title: "Content Production",
      client: "ADNEC SERVICES",
      category: "Events",
      image: "https://images.unsplash.com/photo-1511556532299-8f662fc26c06?q=80&w=700&auto=format&fit=crop",
      size: "large",
    },
    {
      title: "Content Production",
      client: "ADNEC SERVICES",
      category: "Photography",
      image: "https://images.unsplash.com/photo-1520333789090-1afc82db536a?q=80&w=700&auto=format&fit=crop",
      size: "small",
    },
  ];

  const activeProjects = data?.projects && data.projects.length > 0 ? data.projects : fallbackProjects;
  const dynamicCategories = ["All", ...Array.from(new Set(activeProjects.map((p) => p.category)))].filter(Boolean);

  const filtered =
    filter === "All" ? activeProjects : activeProjects.filter((p) => p.category === filter);

  const fallbackSubtitle =
    "From government initiatives and corporate campaigns to exhibitions, conferences, launches, and brand stories, our work spans sectors and markets.";
  const rawSubtitle = data?.subtitle?.trim();
  const subtitleText = rawSubtitle || fallbackSubtitle;

  // Lightbox items need stable ids so each can be linked to
  const lightboxImages = filtered.map((p) => ({
    ...p,
    id: p.id ?? `work-${activeProjects.indexOf(p) + 1}`,
  }));

  // Shared link (?media=<id>&from=work): open the item. Items without an id fall back to their position.
  useLightboxDeepLink(
    activeProjects.map((p, idx) => ({ id: p.id ?? `work-${idx + 1}` })),
    (index) => {
      setFilter("All");
      setLightboxIndex(index);
    },
    "work"
  );

  const handleClick = (globalIdx: number) => (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setSourceRect(rect);
    setLightboxIndex(globalIdx);
  };

  const handleCategoryChange = (cat: string) => {
    setFilter(cat);

    if (sectionRef.current) {
      const sectionTop = sectionRef.current.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({
        top: sectionTop,
        behavior: "smooth",
      });

      if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
      scrollTimerRef.current = setTimeout(() => {
        window.scrollTo({
          top: sectionTop,
          behavior: "smooth",
        });
      }, 50);
    }

    if (tabsTrackRef.current) {
      const container = tabsTrackRef.current;
      const btn = container.querySelector(`[data-tab="${cat}"]`) as HTMLElement | null;
      if (btn) {
        const scrollLeft = btn.offsetLeft - container.offsetWidth / 2 + btn.offsetWidth / 2;
        container.scrollTo({ left: scrollLeft, behavior: "smooth" });
      }
    }
  };

  return (
    <section id="work" ref={sectionRef} className="pt-16 sm:pt-20 bg-[#111111] text-white flex flex-col relative">
      {/* ── Floating Category Filter Pill Bar (Appears on entering section, hides on exit) ── */}
      <div
        ref={barRef}
        className="fixed left-1/2 -translate-x-1/2 top-0 z-40 transform-gpu will-change-transform"
        style={{
          opacity: 0,
          transform: "translate3d(-50%, 0px, 0)",
        }}
      >
        <div
          ref={tabsTrackRef}
          className="inline-flex items-center bg-[#141416]/95 backdrop-blur-xl border border-white/15 rounded-[16px] p-1 sm:p-1.5 gap-1 sm:gap-1.5 max-w-[95vw] overflow-x-auto no-scrollbar scroll-smooth shadow-[0_10px_35px_rgba(0,0,0,0.6)] touch-auto"
        >
          {dynamicCategories.map((cat) => {
            const isActive = filter === cat;
            return (
              <button
                key={cat}
                type="button"
                data-tab={cat}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleCategoryChange(cat);
                }}
                className={`h-[34px] sm:h-[42px] px-3 sm:px-6 md:px-7 rounded-[10px] sm:rounded-[12px] font-manrope text-[14px] sm:text-[15px] md:text-[16px] tracking-[-0.02em] whitespace-nowrap transition-all duration-300 cursor-pointer pointer-events-auto flex-shrink-0 active:scale-95 touch-manipulation ${
                  isActive
                    ? "bg-white text-[#205B79] font-semibold shadow-md"
                    : "text-white/85 hover:text-white font-medium bg-transparent"
                }`}
              >
                <span className="hidden sm:inline">{/high[- ]end/i.test(cat) ? "Productions" : cat}</span>
                <span className="inline sm:hidden">{getShortCategoryLabel(cat)}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="w-full px-5 sm:px-8 md:px-[50px] pb-0">
        {/* ── Header ── */}
        <div className="flex flex-col lg:flex-row justify-between items-start mb-10 sm:mb-14 gap-4 sm:gap-6 lg:gap-8">
          <h2
            className="font-[var(--font-schibsted-grotesk)] text-[26px] sm:text-4xl md:text-[45px] lg:text-[48px] font-medium leading-[122%] tracking-[-0.04em] md:tracking-[-0.05em] bg-gradient-to-r from-white via-[#3e7286] to-white bg-[length:200%_auto] animate-shimmer bg-clip-text text-transparent inline-block"
            dangerouslySetInnerHTML={{ __html: formatRichText(data?.title || "Our Work") }}
          />
          <div className="font-[var(--font-dm-sans)] max-w-[602px] md:max-w-[700px] lg:max-w-[650px] text-[15px] sm:text-lg md:text-[22px] lg:text-[23px] font-normal leading-[1.35] md:leading-[122%] tracking-[-0.02em]">
            <ScrollRevealText
              text={subtitleText}
              wordByWord={false}
              revealAll={true}
              startColor="#555555"
              targetColor="#ffffff"
              lineClassName="leading-[1.35] md:leading-[1.22]"
            />
          </div>
        </div>

        {/* ── Pure Balanced Masonry Grid (Matching Portfolio Grid Design) ── */}
        {filtered.length > 0 && (
          <div className="w-full mb-3">
            <MasonryGrid
              items={filtered}
              getSeed={(item, idx) => String(item.id ?? `${item.title}-${idx}`)}
              renderItem={(item, idx, cardStyle) => (
                <CardItem key={item.id || `${item.title}-${idx}`} item={item} cardStyle={cardStyle} onClick={handleClick(idx)} />
              )}
            />
          </div>
        )}

        {/* Empty state */}
        {filtered.length === 0 && (
          <div className="text-center py-24 text-gray-500">
            No projects in this category.
          </div>
        )}

        {/* ── Bottom CTA Button ── */}
        <div className="flex justify-center py-16 sm:py-20 md:py-20">
          <Button
            href={data?.btn_link || data?.btnLink || "/portfolio"}
            onMouseEnter={() => {
              if (typeof window === "undefined") return;
              ["/images/portfolio/hero-thumb-1.webp", "/images/portfolio/hero-thumb-2.webp", "/images/portfolio/hero-thumb-3.webp", "/images/portfolio/hero-thumb-4.webp", "/images/portfolio/hero-thumb-5.webp"].forEach(src => {
                const img = new window.Image(); img.decoding = "sync"; img.src = src; img.decode?.().catch(() => {});
              });
            }}
            onTouchStart={() => {
              if (typeof window === "undefined") return;
              ["/images/portfolio/hero-thumb-1.webp", "/images/portfolio/hero-thumb-2.webp", "/images/portfolio/hero-thumb-3.webp", "/images/portfolio/hero-thumb-4.webp", "/images/portfolio/hero-thumb-5.webp"].forEach(src => {
                const img = new window.Image(); img.decoding = "sync"; img.src = src; img.decode?.().catch(() => {});
              });
            }}
            variant="outline-light"
            size="md"
            className="w-[195px] sm:w-[213px] hover:!bg-white hover:!text-black"
          >
            {data?.btn || "View Our Portfolio"}
          </Button>
        </div>
      </div>

      <PixelDivider bgColor="#111111" fillColor="#f9fafb" />

      {/* ── Fullscreen Lightbox Modal ── */}
      <ImageLightboxModal
        isOpen={lightboxIndex !== null}
        currentIndex={lightboxIndex ?? 0}
        images={lightboxImages}
        sourceRect={sourceRect}
        shareable
        shareScope="work"
        onClose={() => {
          clearLightboxShareParam();
          setLightboxIndex(null);
          setSourceRect(null);
        }}
        onNavigate={(newIdx) => setLightboxIndex(newIdx)}
      />
    </section>
  );
}
