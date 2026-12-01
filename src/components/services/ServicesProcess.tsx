"use client";

import { formatRichText, formatInlineRichText, stripHtmlAndEntities } from "@/lib/text/richText";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const PROCESS_STEPS: { id: string; title: string; description: string; image: string; imageAlt?: string }[] = [
  {
    id: "01",
    title: "Creative Development",
    description: "Understanding the objective, audience, message and creative direction.",
    image: "https://images.unsplash.com/photo-1542744173-8e7e53415bb0?q=80&w=2070&auto=format&fit=crop",
  },
  {
    id: "02",
    title: "Pre-Production",
    description: "Planning, logistics, location scouting, and assembling the right crew.",
    image: "https://images.unsplash.com/photo-1533090161767-e6ffed986c88?q=80&w=2069&auto=format&fit=crop",
  },
  {
    id: "03",
    title: "Production",
    description: "Executing the vision with expert cinematography and direction.",
    image: "https://images.unsplash.com/photo-1598899134739-24c46f58b8c0?q=80&w=2056&auto=format&fit=crop",
  },
  {
    id: "04",
    title: "Post-Production",
    description: "Editing, color grading, sound design, VFX, and final delivery.",
    image: "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?q=80&w=2070&auto=format&fit=crop",
  },
  {
    id: "05",
    title: "Distribution",
    description: "Finalizing assets and delivering them across targeted platforms.",
    image: "https://images.unsplash.com/photo-1616423640778-28d1b53229bd?q=80&w=2070&auto=format&fit=crop",
  }
];

interface ServicesProcessProps {
  data?: {
    title?: string;
    subtitle?: string;
    steps?: Array<{
      id: string;
      title: string;
      description: string;
      imageAlt?: string;
      image: string;
    }>;
  };
}

export default function ServicesProcess({ data }: ServicesProcessProps = {}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [isMobilePaused, setIsMobilePaused] = useState(false);

  const stepsList = data?.steps && data.steps.length > 0 ? data.steps : PROCESS_STEPS;
  const sectionTitle = data?.title || "From Concept\nto Final Delivery";
  const sectionSubtitle = data?.subtitle || "Our flexible production process is tailored to your project's needs, scaling seamlessly from single shoots to large campaigns.";

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let mm = gsap.matchMedia();

    const isIpadPro13Portrait = () => {
      if (typeof window === "undefined") return false;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const isPortrait = window.matchMedia("(orientation: portrait)").matches || h > w;
      if (w >= 1000 && w <= 1279 && isPortrait) return true;
      if (w >= 1020 && w <= 1040 && (isPortrait || h >= 1025)) return true;
      return false;
    };

    mm.add("(min-width: 960px)", () => {
      // Do not pin or hijack scrolling on iPad Pro 13-inch vertical view
      if (isIpadPro13Portrait()) {
        return;
      }

      // If CSS hidden the desktop dial view, do not create ScrollTrigger
      const desktopView = container.querySelector(".services-process-desktop-view") as HTMLElement | null;
      if (desktopView && window.getComputedStyle(desktopView).display === "none") {
        return;
      }

      const st = ScrollTrigger.create({
        trigger: container,
        start: "top top",
        end: "+=1500",
        pin: true,
        scrub: true,
        onUpdate: (self) => {
          // Reaches 100% (end point) at 92% of scroll, guaranteeing orange line reaches end before unpinning
          const p = Math.min(1, self.progress / 0.92);
          setProgress(p);
        }
      });

      return () => {
        st.kill();
      };
    });

    return () => {
      mm.revert();
    };
  }, [stepsList.length]);

  // Desktop Finite Steps (with duplicated array to fill the left side at the end)
  const EXTENDED_STEPS = [...stepsList, ...stepsList];
  const activeT = progress * (stepsList.length - 1);

  // Scrubber Math (Desktop)
  const intervals = Math.max(1, EXTENDED_STEPS.length - 1);
  const ticksPerInterval = Math.round(80 / intervals);
  const totalTicks = intervals * ticksPerInterval + 1;

  return (
    <section 
      ref={containerRef} 
      className="services-process-section relative w-full bg-[#0a0a0a] font-dm-sans min-h-[640px] md:h-screen md:min-h-[660px] md:max-h-[1080px] overflow-hidden flex flex-col justify-between pt-24 sm:pt-28 md:pt-36 lg:pt-28 scroll-mt-28 md:scroll-mt-36 pb-6 sm:pb-8 md:pb-12 px-5 sm:px-8 md:px-[50px]"
    >
      {/* Header Section */}
      <div className="relative w-full max-w-xl z-20">
        <h2 
          className="services-process-heading text-[25px] sm:text-3xl md:text-5xl lg:text-[56px] font-medium leading-[1.15] md:leading-[1.1] tracking-tight mb-2 sm:mb-2.5 md:mb-4 lg:mb-5 bg-gradient-to-r from-white via-[#3e7286] to-white bg-[length:200%_auto] animate-shimmer bg-clip-text text-transparent whitespace-pre-line"
          dangerouslySetInnerHTML={{ __html: formatRichText(sectionTitle) }}
        />
        <div 
          className="services-process-subtitle text-white/70 text-[14.5px] sm:text-[14px] md:text-[17px] leading-relaxed max-w-md whitespace-pre-line"
          dangerouslySetInnerHTML={{ __html: formatRichText(sectionSubtitle) }}
        />
      </div>

      {/* ── MOBILE & TABLET VIEW: Smooth Continuous Horizontal Loop Slider (< min-[960px]) ── */}
      <div 
        className="services-process-mobile-view block min-[960px]:hidden relative w-full my-4 md:my-6 z-20 overflow-hidden select-none"
        onTouchStart={() => setIsMobilePaused(true)}
        onTouchEnd={() => setIsMobilePaused(false)}
        onTouchCancel={() => setIsMobilePaused(false)}
        onMouseDown={() => setIsMobilePaused(true)}
        onMouseUp={() => setIsMobilePaused(false)}
        onMouseLeave={() => setIsMobilePaused(false)}
      >
        <div 
          className="flex w-max animate-marquee-left"
          style={{
            animationPlayState: isMobilePaused ? "paused" : "running"
          }}
        >
          {/* Group 1 */}
          <div className="flex gap-4 pr-4">
            {stepsList.map((step, idx) => (
              <div
                key={`group1-${step.id}-${idx}`}
                className="w-[280px] sm:w-[320px] md:w-[350px] shrink-0 flex flex-col justify-between"
              >
                {/* Step Title Header */}
                <div className="flex items-baseline gap-2 mb-2">
                  <span className="text-white/70 text-[13px] sm:text-xs font-mono font-thin">
                    {step.id}
                  </span>
                  <h3 className="text-white text-[15px] sm:text-base md:text-[17px] font-normal tracking-tight line-clamp-2 break-words" dangerouslySetInnerHTML={{ __html: formatInlineRichText(step.title) }} />
                </div>

                {/* Square Image Card */}
                <div className="relative w-full aspect-square rounded-xl overflow-hidden bg-neutral-900">
                  <Image
                    src={step.image}
                    alt={step.imageAlt || stripHtmlAndEntities(step.title)}
                    fill
                    className="object-cover"
                    sizes="(max-width: 640px) 280px, (max-width: 1024px) 350px, 480px"
                  />
                  
                  {/* Clear Readable Description Overlay */}
                  <div className="absolute bottom-2.5 left-2.5 right-2.5 p-3 md:p-3.5 bg-black/75 backdrop-blur-md border border-white/15 rounded-lg">
                    <p className="text-white/95 text-[13px] sm:text-[12.5px] md:text-[13.5px] leading-snug font-normal line-clamp-3" dangerouslySetInnerHTML={{ __html: formatInlineRichText(step.description) }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
          
          {/* Group 2 */}
          <div className="flex gap-4 pr-4">
            {stepsList.map((step, idx) => (
              <div
                key={`group2-${step.id}-${idx}`}
                className="w-[280px] sm:w-[320px] md:w-[350px] shrink-0 flex flex-col justify-between"
              >
                {/* Step Title Header */}
                <div className="flex items-baseline gap-2 mb-2">
                  <span className="text-white/70 text-[13px] sm:text-xs font-mono font-thin">
                    {step.id}
                  </span>
                  <h3 className="text-white text-[15px] sm:text-base md:text-[17px] font-normal tracking-tight line-clamp-2 break-words" dangerouslySetInnerHTML={{ __html: formatInlineRichText(step.title) }} />
                </div>

                {/* Square Image Card */}
                <div className="relative w-full aspect-square rounded-xl overflow-hidden bg-neutral-900">
                  <Image
                    src={step.image}
                    alt={step.imageAlt || stripHtmlAndEntities(step.title)}
                    fill
                    className="object-cover"
                    sizes="(max-width: 640px) 280px, (max-width: 1024px) 350px, 480px"
                  />
                  
                  {/* Clear Readable Description Overlay */}
                  <div className="absolute bottom-2.5 left-2.5 right-2.5 p-3 md:p-3.5 bg-black/75 backdrop-blur-md border border-white/15 rounded-lg">
                    <p className="text-white/95 text-[13px] sm:text-[12.5px] md:text-[13.5px] leading-snug font-normal line-clamp-3" dangerouslySetInnerHTML={{ __html: formatInlineRichText(step.description) }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── LAPTOP & DESKTOP VIEW: EXACT ORIGINAL SCALED DIAL ANIMATION ── */}
      <div className="services-process-desktop-view hidden min-[960px]:block absolute top-0 left-0 w-full h-full pointer-events-none">
        <div className="services-process-cards-container absolute right-5 sm:right-8 min-[960px]:right-10 md:right-[calc(5vw+16px)] bottom-[12%] sm:bottom-[15%] min-[960px]:bottom-[14%] w-[85vw] sm:w-[60vw] min-[960px]:w-[340px] min-[960px]:h-[340px] lg:w-[calc(30vw-11px)] lg:h-[calc(30vw-11px)]">
          {EXTENDED_STEPS.map((step, i) => {
            const d = i - activeT;
            
            const getScale = (val: number) => Math.max(0, 1 - val * 0.20);
            let scale = getScale(d);
            
            let x = 0;
            if (d >= 0) {
              const absD = Math.abs(d);
              const frac = absD - Math.floor(absD);
              let xFloor = 0;
              for (let j = 1; j <= Math.floor(absD); j++) xFloor += getScale(j) * 99; 
              let xCeil = xFloor + getScale(Math.ceil(absD)) * 99;
              x = -(xFloor + frac * (xCeil - xFloor));
            } else {
              x = d * -99; 
            }
            
            let y = 0;
            let opacity = d < 0 ? Math.max(0, 1 - Math.pow(Math.abs(d), 2)) : 1;
            if (scale <= 0.01 || opacity <= 0.01) return null;

            let zIndex = 40 - Math.round(Math.abs(d) * 10);
            
            return (
              <div
                key={`${step.id}-${i}`}
                className="absolute top-0 left-0 w-full h-full origin-bottom-left will-change-transform flex flex-col pointer-events-auto"
                style={{
                  transform: `translate3d(${x}%, ${y}%, 0) scale(${scale})`,
                  zIndex: 50 - i,
                  opacity
                }}
              >
                {/* Title */}
                <div className="mb-4 shrink-0">
                  <div className="flex items-baseline gap-3">
                    <span className="services-process-card-id text-white/70 text-[15px] md:text-xl lg:text-2xl font-thin font-sans">
                      {step.id}
                    </span>
                    <h3 className="services-process-card-title text-white text-[18px] md:text-2xl lg:text-3xl font-normal tracking-tight whitespace-nowrap" dangerouslySetInnerHTML={{ __html: formatInlineRichText(step.title) }} />
                  </div>
                </div>

                {/* Image */}
                <div className="w-full flex-1 min-h-0">
                  <div className="relative w-full h-full rounded-lg overflow-hidden group bg-neutral-900">
                    <Image
                      src={step.image}
                      alt={step.imageAlt || stripHtmlAndEntities(step.title)}
                      fill
                      className="object-cover"
                      sizes="(max-width: 768px) 280px, 480px"
                    />
                    
                    <div 
                      className={`absolute bottom-4 left-4 right-4 p-4 md:p-6 bg-black/40 backdrop-blur-md border border-white/20 rounded-xl transition-opacity duration-300 ${Math.abs(d) < 0.5 ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
                    >
                      <p className="services-process-card-desc text-white/90 text-[15px] md:text-[15px] leading-relaxed" dangerouslySetInnerHTML={{ __html: formatInlineRichText(step.description) }} />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Scrubber */}
      {/* Mobile & Tablet Scrubber (< min-[960px]): Full width to match mobile padding */}
      <div className="services-process-mobile-scrubber block min-[960px]:hidden w-full h-8 relative z-20">
        <div className="w-full h-full flex items-end justify-between">
          {Array.from({ length: totalTicks }).map((_, i) => (
            <div 
              key={i} 
              className={`w-[1px] bg-white/20 ${i % ticksPerInterval === 0 ? 'h-full' : 'h-1/2'}`}
            />
          ))}
        </div>
        <div 
          className="absolute bottom-0 w-[2.5px] h-full bg-[#E53935] z-10 shadow-[0_0_8px_rgba(229,57,53,0.8)] animate-marquee-scrubber"
          style={{ 
            transform: 'translateX(-50%)',
            animationPlayState: isMobilePaused ? 'paused' : 'running'
          }}
        />
      </div>

      {/* Desktop Scrubber */}
      <div className="services-process-desktop-scrubber hidden min-[960px]:flex w-full max-w-[90vw] mx-auto h-12 relative items-end justify-between px-4 z-20">
        <div className="absolute inset-y-0 left-4 right-4 pointer-events-none">
          <div 
            className="absolute bottom-0 w-[2px] h-full bg-[#E53935] z-10 shadow-[0_0_8px_rgba(229,57,53,0.8)]"
            style={{ 
              left: `${progress * 100}%`,
              transform: 'translateX(-50%)'
            }}
          />
        </div>
        {Array.from({ length: totalTicks }).map((_, i) => (
          <div 
            key={i} 
            className={`w-[1px] bg-white/20 ${i % ticksPerInterval === 0 ? 'h-full' : 'h-1/2'}`}
          />
        ))}
      </div>
    </section>
  );
}
