"use client";

import { formatRichText, decodeHtmlEntities } from "@/lib/text/richText";

import React, { useRef, useEffect, useState, useMemo } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import ScrollRevealText from "@/components/shared/ScrollRevealText";
import UniversalVideoPlayer from "@/components/media/UniversalVideoPlayer";
import { ArrowDown } from "lucide-react";
import Button from "@/components/ui/Button";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({
    ignoreMobileResize: true,
    autoRefreshEvents: "DOMContentLoaded,load,visibilitychange",
  });
}

const SERVICES_NARRATIVE = `Photography and Video Production Services in Abu Dhabi, UAE for government entities, businesses, brands, organisations and large-scale initiatives across the UAE and beyond. We create across video, photography, events, exhibitions, social media, podcasts, motion graphics, post-production and visual storytelling. From creative development and pre-production to filming, editing, and final delivery, our in-house team manages every stage of production. We combine creative direction, local expertise, and scalable execution to create content suited to your audience and platform.`;

export interface ServicesHeroSequenceProps {
  heroTitle?: string;
  heroVideoUrl?: string;
  heroHlsUrl?: string;
  heroFallbackMp4?: string;
  heroPoster?: string;
  heroPosterAlt?: string;
  heroScrollIndicator?: string;
  revealText?: string;
  overview?: {
    description?: string;
    revealText?: string;
    paragraph1?: string;
    paragraph2?: string;
    paragraph3?: string;
    btnText?: string;
    btnLink?: string;
    videoUrl?: string;
  };
}

export default function ServicesHeroSequence({
  heroTitle = "Media Production\nServices in UAE",
  heroVideoUrl = "https://vimeo.com/1192975907",
  heroHlsUrl,
  heroFallbackMp4,
  heroPoster,
  heroPosterAlt,
  heroScrollIndicator = "Scroll to Explore",
  revealText,
  overview = {},
}: ServicesHeroSequenceProps = {}) {
  const containerRef = useRef<HTMLElement>(null);
  const heroContentRef = useRef<HTMLDivElement>(null);
  const heroTitleRef = useRef<HTMLHeadingElement>(null);
  const heroWordsRef = useRef<(HTMLSpanElement | null)[]>([]);
  const targetWordsRef = useRef<(HTMLSpanElement | null)[]>([]);
  const heroScrollBtnRef = useRef<HTMLDivElement>(null);
  const headingTargetRef = useRef<HTMLDivElement>(null);
  const introContentRef = useRef<HTMLDivElement>(null);
  const innerContentRef = useRef<HTMLDivElement>(null);
  const introBgRef = useRef<HTMLDivElement>(null);
  const videoWrapperRef = useRef<HTMLDivElement>(null);
  const videoTargetRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const leftColumnRef = useRef<HTMLDivElement>(null);
  const gridMaskRef = useRef<HTMLDivElement>(null);

  const [sectionHeight, setSectionHeight] = useState<number | null>(null);

  const effectiveDescription = useMemo(() => {
    if (revealText) return revealText;
    if (overview?.revealText) return overview.revealText;
    if (overview?.description) {
      return overview.description
        .replace(/<\/p>/gi, "\n\n")
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<[^>]+>/g, "")
        .trim();
    }
    const paragraphs = [
      overview?.paragraph1,
      overview?.paragraph2,
      overview?.paragraph3,
    ].filter(Boolean) as string[];

    if (paragraphs.length > 0) {
      return paragraphs.join("\n\n").trim();
    }
    return SERVICES_NARRATIVE;
  }, [revealText, overview]);

  // Dynamic height calculation on mobile devices based on content size
  useEffect(() => {
    // Mobile/tablet browsers fire resize (height only) as the URL bar collapses during scrolling.
    // Re-measuring/refreshing on those rebuilds the pin and makes the title jump, so only the
    // first measurement and width changes use the viewport height.
    let stableViewportHeight = window.innerHeight || 0;
    let lastWidth = window.innerWidth;

    const calculateHeight = () => {
      if (typeof window === "undefined") return;
      const isMobile = window.innerWidth < 960;
      if (!isMobile) {
        setSectionHeight(null);
        return;
      }

      if (innerContentRef.current) {
        const contentHeight = innerContentRef.current.offsetHeight || innerContentRef.current.scrollHeight;
        const topPadding = window.innerWidth < 640 ? 84 : 96;
        const bottomPadding = window.innerWidth < 640 ? 48 : 64;
        const totalHeight = Math.ceil(contentHeight + topPadding + bottomPadding);
        const viewportHeight = stableViewportHeight;
        // Only override section height when inner narrative content actually exceeds the viewport
        if (totalHeight > viewportHeight) {
          setSectionHeight(totalHeight);
        } else {
          setSectionHeight(null);
        }
      }
    };

    calculateHeight();

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined" && innerContentRef.current) {
      resizeObserver = new ResizeObserver(() => {
        calculateHeight();
        ScrollTrigger.refresh();
      });
      resizeObserver.observe(innerContentRef.current);
    }

    const handleResize = () => {
      if (window.innerWidth === lastWidth) return;
      lastWidth = window.innerWidth;
      stableViewportHeight = window.innerHeight || 0;
      calculateHeight();
      ScrollTrigger.refresh();
    };

    window.addEventListener("resize", handleResize, { passive: true });
    if (document.fonts) {
      document.fonts.ready.then(() => {
        calculateHeight();
        ScrollTrigger.refresh();
      });
    }

    return () => {
      if (resizeObserver) resizeObserver.disconnect();
      window.removeEventListener("resize", handleResize);
    };
  }, [effectiveDescription]);

  // Parse words and split into balanced lines, respecting explicit user newlines
  const normalizedText = decodeHtmlEntities(
    (heroTitle || "Media Production\nServices in UAE")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div)>/gi, "\n")
      .replace(/<[^>]*>/g, "")
  ).trim();

  const explicitLines = normalizedText.split("\n").map(l => l.trim()).filter(Boolean);
  const allWords = normalizedText.split(/\s+/).filter(Boolean);

  let heroLine1Words: string[] = [];
  let heroLine2Words: string[] = [];

  if (explicitLines.length >= 2) {
    heroLine1Words = explicitLines[0].split(/\s+/).filter(Boolean);
    heroLine2Words = explicitLines.slice(1).join(" ").split(/\s+/).filter(Boolean);
  } else if (allWords.length === 5) {
    heroLine1Words = allWords.slice(0, 2);
    heroLine2Words = allWords.slice(2);
  } else {
    const splitIdx = Math.ceil(allWords.length / 2);
    heroLine1Words = allWords.slice(0, splitIdx);
    heroLine2Words = allWords.slice(splitIdx);
  }

  if (heroLine1Words.length === 0) heroLine1Words = ["Media", "Production"];
  if (heroLine2Words.length === 0) heroLine2Words = ["Services", "in", "UAE"];

  const words = [...heroLine1Words, ...heroLine2Words];
  const targetLine1Words = [...heroLine1Words];
  const targetLine2Words = [...heroLine2Words];

  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          id: "services-hero-sequence",
          trigger: containerRef.current,
          start: "top top",
          end: () => (window.innerWidth < 640 ? "+=100%" : "+=150%"),
          scrub: 0.5,
          pin: true,
          anticipatePin: 1,
          refreshPriority: 10,
          invalidateOnRefresh: true,
        }
      });

      const calculateTargetBounds = () => {
        const target = videoTargetRef.current;
        const container = containerRef.current;
        if (!target || !container) return null;

        const targetRect = target.getBoundingClientRect();
        const containerRect = container.getBoundingClientRect();

        return {
          width: targetRect.width,
          height: targetRect.height,
          top: targetRect.top - containerRect.top,
          left: targetRect.left - containerRect.left,
        };
      };

      const calculateWordBounds = (idx: number) => {
        const heroWordEl = heroWordsRef.current[idx];
        const targetWordEl = targetWordsRef.current[idx];
        if (!heroWordEl || !targetWordEl) return null;

        const curX = (gsap.getProperty(heroWordEl, "x") as number) || 0;
        const curY = (gsap.getProperty(heroWordEl, "y") as number) || 0;
        const curScale = (gsap.getProperty(heroWordEl, "scale") as number) || 1;

        const heroRect = heroWordEl.getBoundingClientRect();
        const targetRect = targetWordEl.getBoundingClientRect();

        const naturalHeroLeft = heroRect.left - curX;
        const naturalHeroTop = heroRect.top - curY;
        const naturalHeroHeight = heroRect.height / curScale;

        const targetLeft = targetRect.left;
        const targetTop = targetRect.top;
        const targetHeight = targetRect.height;

        const deltaX = targetLeft - naturalHeroLeft;
        const deltaY = targetTop - naturalHeroTop;
        const targetScale = naturalHeroHeight > 0 && targetHeight > 0 
          ? targetHeight / naturalHeroHeight 
          : 0.5;

        return {
          x: deltaX,
          y: deltaY,
          scale: targetScale,
        };
      };

      // 1. Fade out scroll indicator button quickly
      tl.to(heroScrollBtnRef.current, {
        y: 20,
        opacity: 0,
        duration: 0.25,
        ease: "power1.inOut"
      }, 0);

      // 2. Fade in white intro background in place
      tl.to(introBgRef.current, {
        opacity: 1,
        duration: 0.7,
        ease: "power1.inOut"
      }, 0);

      // 3. Remove border radius so mask edges are crisp pixel steps
      tl.to(videoWrapperRef.current, {
        borderRadius: "0px",
        duration: 0.1,
        ease: "none"
      }, 0);

      // 4. Shrink video to placeholder position on the right
      // Explicit "from" values keep the start relative to the section on resize/rotation refreshes
      tl.fromTo(videoWrapperRef.current, {
        width: "100%",
        height: "100%",
        top: 0,
        left: 0,
      }, {
        width: () => calculateTargetBounds()?.width || 0,
        height: () => calculateTargetBounds()?.height || 0,
        top: () => calculateTargetBounds()?.top || 0,
        left: () => calculateTargetBounds()?.left || 0,
        duration: 1,
        ease: "power2.inOut"
      }, 0);

      // 5. Fade out gradient overlay
      tl.to(overlayRef.current, {
        opacity: 0,
        duration: 0.5,
        ease: "power2.inOut"
      }, 0);

      // 6. Smoothly scale, translate, and re-align each Word from hero to section heading position
      words.forEach((_, idx) => {
        const wordEl = heroWordsRef.current[idx];
        if (wordEl) {
          tl.to(wordEl, {
            x: () => calculateWordBounds(idx)?.x || 0,
            y: () => calculateWordBounds(idx)?.y || 0,
            scale: () => calculateWordBounds(idx)?.scale || 0.5,
            color: "#080808",
            duration: 0.9,
            ease: "power2.inOut"
          }, 0);
        }
      });

      // When the title arrives above the paragraph, smoothly hand off to the unified single gradient shimmer title
      tl.to(heroTitleRef.current, {
        opacity: 0,
        duration: 0.15,
        ease: "power1.inOut"
      }, 0.85);

      tl.to(headingTargetRef.current, {
        opacity: 1,
        duration: 0.15,
        ease: "power1.inOut"
      }, 0.85);

      // 7. Fade in narrative paragraph in its position
      tl.fromTo(leftColumnRef.current, 
        { opacity: 0 },
        { opacity: 1, duration: 0.6, ease: "power1.out" },
        0.4
      );

      // 8. Reading Animation: progressive color transition from light gray (#a8a8a8) to dark (#080808)
      const targets = leftColumnRef.current?.querySelectorAll('.reveal-letter, .reveal-word');
      if (targets && targets.length > 0) {
        gsap.set(targets, { color: "#a8a8a8" });
        tl.to(targets, {
          color: "#080808",
          duration: 0.1,
          stagger: 1.25 / targets.length,
          ease: "none"
        }, 1.05);
      }

      // 9. Trigger Grid Masking on the video
      if (gridMaskRef.current) {
        const squares = gridMaskRef.current.querySelectorAll('.mask-square');
        tl.to(squares, {
          opacity: 1,
          duration: 0.9,
          stagger: 0.025,
          ease: "power1.inOut"
        }, 1.05);
      }

      let lastWidth = window.innerWidth;
      const onResize = () => {
        if (window.innerWidth !== lastWidth) {
          lastWidth = window.innerWidth;
          ScrollTrigger.refresh();
        }
      };
      window.addEventListener("resize", onResize, { passive: true });
      if (document.fonts) {
        document.fonts.ready.then(() => ScrollTrigger.refresh());
      }
      return () => window.removeEventListener("resize", onResize);
    }, containerRef);

    return () => ctx.revert();
  }, [effectiveDescription, sectionHeight]);

  // Touch devices scroll on the compositor thread, so a fast fling can outrun the pin and flash the hero again.
  // normalizeScroll keeps scrolling on the JS thread so the pin stays in sync. It is only needed around the pin:
  // further down it makes the sticky service cards judder, so the rest of the page scrolls natively.
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia("(hover: none) and (pointer: coarse)").matches) return;
    let normalizing = false;
    const sync = () => {
      const pin = ScrollTrigger.getById("services-hero-sequence");
      // One extra screen of margin so a fling back up is already in sync when it reaches the pin
      const needed = !pin || window.scrollY < pin.end + window.innerHeight;
      if (needed === normalizing) return;
      normalizing = needed;
      // allowNestedScroll: scrollable children (swipe strips, tab bars) keep their native touch scrolling
      ScrollTrigger.normalizeScroll(needed ? { allowNestedScroll: true } : false);
    };
    sync();
    // Switch only once scrolling has stopped, so momentum is never cut off mid-fling
    ScrollTrigger.addEventListener("scrollEnd", sync);
    return () => {
      ScrollTrigger.removeEventListener("scrollEnd", sync);
      ScrollTrigger.normalizeScroll(false);
    };
  }, []);

  return (
    <section 
      ref={containerRef}
      data-hero-section
      style={sectionHeight ? { height: `${sectionHeight}px`, minHeight: `${sectionHeight}px` } : undefined}
      className={`relative w-full ${!sectionHeight ? "h-[100svh] min-h-[100svh] sm:min-h-[640px]" : ""} overflow-hidden bg-white`}
    >
      {/* Background Video Wrapper - z-30 (Above left paragraph) */}
      <div 
        ref={videoWrapperRef} 
        className="absolute inset-0 w-full h-full z-30 overflow-hidden bg-neutral-950 will-change-[width,height,top,left,border-radius]"
      >
        <UniversalVideoPlayer
          src={heroVideoUrl}
          hlsUrl={heroHlsUrl}
          fallbackMp4={heroFallbackMp4}
          poster={heroPoster}
          posterAlt={heroPosterAlt}
          variant="background"
          autoPlay={true}
          muted={true}
          loop={true}
          className="absolute inset-0 w-full h-full object-cover z-0"
        />
        {/* Overlays */}
        <div ref={overlayRef} className="absolute inset-0">
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
          <div className="absolute inset-0 bg-black/10" />
        </div>

        {/* Grid Mask Overlay (Appears in Phase 3 - Exact 6x5 Pixel Silhouette) */}
        <div ref={gridMaskRef} className="absolute inset-0 grid grid-cols-6 grid-rows-5 pointer-events-none z-20">
          {Array.from({ length: 30 }).map((_, i) => {
            const r = Math.floor(i / 6);
            const c = i % 6;
            let isWhite = false;

            // Row 0: White at col 0, col 4
            if (r === 0 && (c === 0 || c === 4)) isWhite = true;
            // Row 1: White at col 1, col 5
            if (r === 1 && (c === 1 || c === 5)) isWhite = true;
            // Row 2: White at col 4
            if (r === 2 && c === 4) isWhite = true;
            // Row 3: White at col 0
            if (r === 3 && c === 0) isWhite = true;
            // Row 4: White at col 1, col 5
            if (r === 4 && (c === 1 || c === 5)) isWhite = true;

            return (
              <div
                key={`pixel-mask-${i}`}
                className={`w-full h-full ${isWhite ? "mask-square bg-white opacity-0" : "opacity-0"}`}
                style={isWhite ? { outline: "1px solid white", boxShadow: "0 0 0 0.6px white" } : undefined}
              />
            );
          })}
        </div>
      </div>

      {/* Hero Content (z-40) */}
      <div 
        ref={heroContentRef} 
        // Sized with svh (not dvh): on iOS the toolbar collapsing changes dvh while scrolling, which moved the
        // title after the flight distances were measured and made it land off target (visible jump).
        className={`absolute top-0 left-0 w-full ${sectionHeight ? "h-full" : "h-[100svh] sm:h-[max(100svh,640px)]"} z-40 px-5 sm:px-8 md:px-12 min-[960px]:px-10 lg:px-[50px] flex flex-col min-[960px]:flex-row items-center min-[960px]:items-end justify-center min-[960px]:justify-between text-center min-[960px]:text-left gap-5 sm:gap-8 min-[960px]:gap-6 pb-10 sm:pb-14 min-[960px]:pb-14 lg:pb-20 pt-16 min-[960px]:pt-0 pointer-events-none`}
      >
        <h1 
          ref={heroTitleRef}
          className="text-white text-[32px] sm:text-5xl md:text-[54px] min-[960px]:text-[48px] min-[1100px]:text-[58px] lg:text-[72px] xl:text-[85px] font-medium leading-[1.14] sm:leading-[1.12] md:leading-[1.1] tracking-[-0.035em] min-[960px]:tracking-[-0.04em] font-schibsted-grotesk text-center min-[960px]:text-left drop-shadow-sm pointer-events-auto min-[960px]:mb-[6px]"
        >
          <div className="whitespace-nowrap overflow-visible">
            {heroLine1Words.map((word, i) => (
              <span
                key={`services-hero-w-1-${i}`}
                ref={(el) => { heroWordsRef.current[i] = el; }}
                className="inline-block origin-top-left will-change-[transform,color] mr-[0.3em] last:mr-0 pb-[0.18em] -mb-[0.18em]"
              >
                {word}
              </span>
            ))}
          </div>
          <div className="whitespace-nowrap overflow-visible">
            {heroLine2Words.map((word, i) => {
              const globalIdx = heroLine1Words.length + i;
              return (
                <span
                  key={`services-hero-w-2-${i}`}
                  ref={(el) => { heroWordsRef.current[globalIdx] = el; }}
                  className="inline-block origin-top-left will-change-[transform,color] mr-[0.3em] last:mr-0 pb-[0.18em] -mb-[0.18em]"
                >
                  {word}
                </span>
              );
            })}
          </div>
        </h1>
        
        {/* Scroll Indicator Button */}
        <div ref={heroScrollBtnRef} className="pointer-events-auto shrink-0 flex justify-center min-[960px]:block min-[960px]:mb-[6px]">
          <a 
            href="#services-intro" 
            className="inline-flex items-center justify-center gap-[10px] text-[15px] sm:text-[14px] tracking-[-0.02em] whitespace-nowrap border border-white/20 rounded-[8px] bg-white/[0.09] backdrop-blur-[12px] px-[20px] sm:px-[22px] py-[9px] sm:py-[10px] mt-6 sm:mt-8 min-[960px]:mt-0 text-white font-manrope font-semibold hover:bg-white/20 transition-all cursor-pointer mx-auto min-[960px]:mx-0 active:scale-95 shadow-md"
          >
            <ArrowDown size={16} strokeWidth={1.5} aria-hidden="true" />
            <span dangerouslySetInnerHTML={{ __html: formatRichText(heroScrollIndicator) }} />
          </a>
        </div>
      </div>

      {/* Intro Background (Fades in behind video) */}
      <div 
        ref={introBgRef} 
        className="absolute inset-0 w-full h-full z-10 bg-white opacity-0 pointer-events-none" 
      />

      {/* Intro Content (Static in-place container - z-20 below video) */}
      <div 
        ref={introContentRef} 
        id="services-intro"
        className={`absolute top-0 left-0 w-full ${sectionHeight ? "h-full" : "h-[100svh] sm:h-[max(100svh,640px)]"} z-20 bg-transparent flex flex-col justify-start min-[960px]:justify-center items-center px-5 sm:px-8 md:px-[50px] pt-[84px] sm:pt-[94px] md:pt-[100px] min-[960px]:pt-20 lg:pt-16 pb-8 sm:pb-10 md:pb-16 pointer-events-none`}
      >
        <div 
          ref={innerContentRef}
          className="w-full max-w-[1400px] flex flex-col min-[960px]:flex-row items-center justify-between gap-4 sm:gap-6 min-[960px]:gap-8 lg:gap-12 xl:gap-16 pointer-events-auto my-auto min-[960px]:my-auto services-hero-inner-content"
        >
          {/* Video Target Placeholder: First on mobile (order-1), Second on desktop (min-[960px]:order-2) */}
          <div className="w-full min-[960px]:max-w-[350px] min-[1100px]:max-w-[420px] lg:max-w-[500px] xl:max-w-[580px] aspect-video sm:aspect-[16/10] min-[960px]:aspect-[6/5] shrink-0 overflow-hidden order-1 min-[960px]:order-2 services-hero-video-placeholder">
            {/* Target for GSAP pinning transition */}
            <div ref={videoTargetRef} className="w-full h-full" />
          </div>

          {/* Text Column: Second on mobile (order-2), First on desktop (min-[960px]:order-1) - Fades in in place */}
          <div ref={leftColumnRef} className="flex-1 w-full max-w-[680px] xl:max-w-[760px] order-2 min-[960px]:order-1 text-left opacity-0 services-hero-text-column">
            {/* Unified Section Title with moving gradient shimmer (Starts when reaching paragraph) */}
            <div ref={headingTargetRef} className="mb-2 sm:mb-3 md:mb-4 min-[960px]:mb-3 lg:mb-5 select-none opacity-0">
              <h2 className="text-[24px] sm:text-3xl md:text-[34px] min-[960px]:text-[30px] min-[1100px]:text-[34px] lg:text-[40px] xl:text-[46px] font-medium leading-[1.15] sm:leading-[1.12] tracking-[-0.03em] font-schibsted-grotesk bg-gradient-to-r from-[#080808] via-[#205e78] via-[#267298] via-[#205e78] to-[#080808] bg-[length:200%_auto] animate-shimmer bg-clip-text text-transparent inline-block">
                <span className="block whitespace-nowrap overflow-visible">
                  {targetLine1Words.map((word, i) => (
                    <span
                      key={`services-target-w-1-${i}`}
                      ref={(el) => { targetWordsRef.current[i] = el; }}
                      className="inline-block mr-[0.3em] last:mr-0 pb-[0.18em] -mb-[0.18em]"
                    >
                      {word}
                    </span>
                  ))}
                </span>
                <span className="block whitespace-nowrap overflow-visible">
                  {targetLine2Words.map((word, i) => {
                    const globalIdx = targetLine1Words.length + i;
                    return (
                      <span
                        key={`services-target-w-2-${i}`}
                        ref={(el) => { targetWordsRef.current[globalIdx] = el; }}
                        className="inline-block mr-[0.3em] last:mr-0 pb-[0.18em] -mb-[0.18em]"
                      >
                        {word}
                      </span>
                    );
                  })}
                </span>
              </h2>
            </div>

            {/* Narrative Paragraph with Reading Animation matching About Us styling */}
            <div className="text-[15px] sm:text-[15px] md:text-[16px] min-[960px]:text-[14px] min-[1100px]:text-[15.5px] lg:text-[17px] xl:text-[19px] 2xl:text-[21px] font-normal font-dm-sans">
              <ScrollRevealText
                text={effectiveDescription}
                wordByWord={false}
                revealAll={true}
                disableScrollTrigger={true}
                startColor="#a8a8a8"
                targetColor="#080808"
                lineClassName="leading-[1.45] min-[960px]:leading-[1.48] lg:leading-[1.5]"
              />
            </div>

            {overview?.btnText && (
              <div className="mt-5 sm:mt-6 md:mt-8">
                <Button
                  href={overview.btnLink || "/contact"}
                  variant="outline-brand"
                  html={overview.btnText}
                  showArrow={true}
                  size="md"
                />
              </div>
            )}
          </div>
          
        </div>
      </div>

    </section>
  );
}
