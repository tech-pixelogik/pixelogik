"use client";

import React, { useRef, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Flip } from "gsap/Flip";
import IPhoneZoomDial from "@/components/home/IPhoneZoomDial";
import ScrollRevealText from "@/components/shared/ScrollRevealText";
import DirectVideo from "@/components/media/DirectVideo";
import { markStageReady, watchInitialBuffer } from "@/lib/media/videoLoadOrder";
import { formatRichText, formatInlineRichText, splitLastWordForPill } from "@/lib/text/richText";
import { toTitleTag } from "@/lib/seo/titleTag";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, Flip);
  ScrollTrigger.config({
    autoRefreshEvents: "DOMContentLoaded,load,visibilitychange,resize",
  });
}

export interface HeroScrollSequenceProps {
  data?: { 
    title?: string;
    animatingWords?: string;
    subtitle?: string;
    videoUrl?: string;
    poster?: string;
    posterAlt?: string;
    heroImg?: string;
    introTitleTag?: string;
    introText1?: string;
    introText2?: string;
    introText3?: string;
    introImg?: string;
    introImgAlt?: string;
    introDesc?: string;
    primaryBtnText?: string;
    primaryBtnLink?: string;
    secondaryBtnText?: string;
    secondaryBtnLink?: string;
  };
}

export default function HeroScrollSequence({ data }: HeroScrollSequenceProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const heroContentRef = useRef<HTMLDivElement>(null);
  const introContentRef = useRef<HTMLDivElement>(null);
  const videoWrapperRef = useRef<HTMLDivElement>(null);
  const videoTargetRef = useRef<HTMLSpanElement>(null);
  // Tag chosen in the admin (H1 by default); the classes keep the design identical for every tag
  const IntroTitleTag = toTitleTag(data?.introTitleTag);
  const overlayRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);

  const introBgRef = useRef<HTMLDivElement>(null);
  
  const textLeftRef = useRef<HTMLSpanElement>(null);
  const textRightRef = useRef<HTMLSpanElement>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const [progress, setVideoProgress] = useState(0);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);

  // Animated Words Logic
  // The editor wraps these in block tags (<p>, <h2>). Strip them before splitting: a tag cut in half
  // at a comma makes the server HTML nest the words side by side, pushing the title left on load.
  const prefix = formatInlineRichText(data?.title || "We ");
  const rawAnimatingWords = data?.animatingWords || "Capture, Create, Produce, Inspire";
  const animatingWordsArray = formatInlineRichText(rawAnimatingWords)
    .split(/,|<br\s*\/?>/i)
    .map(w => w.trim())
    .filter(w => w);
  const [currentWordIndex, setCurrentWordIndex] = useState(0);

  useEffect(() => {
    if (animatingWordsArray.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentWordIndex((prev) => (prev + 1) % animatingWordsArray.length);
    }, 2500); // Change word every 2.5s
    return () => clearInterval(interval);
  }, [animatingWordsArray.length]);

  // Background video: the direct video link pasted in the admin
  const videoUrl = (data?.videoUrl || "").trim();

  // Effective first-frame poster (uses selected first frame from admin or hero image)
  const effectivePoster = data?.poster || data?.heroImg || "";

  // Video autoplay and progress tracking
  useEffect(() => {
    const video = videoRef.current;
    if (!video) {
      // No hero video: let the other home page videos load straight away
      markStageReady("hero");
      return;
    }

    video.defaultMuted = true;
    video.muted = true;
    // The video may already be playing from the server-rendered HTML before hydration
    if (!video.paused && video.readyState >= 3) setIsVideoPlaying(true);
    video.play().catch(() => {});

    const updateProgress = () => {
      if (video.duration > 0 && video.duration !== Infinity) {
        setVideoProgress((video.currentTime / video.duration) * 100);
      }
    };

    // Release the other home page videos once the hero has its first seconds buffered
    const stopWatchingBuffer = watchInitialBuffer(video, () => markStageReady("hero"));

    video.addEventListener("timeupdate", updateProgress);
    const intervalId = setInterval(updateProgress, 100);

    return () => {
      stopWatchingBuffer();
      video.removeEventListener("timeupdate", updateProgress);
      clearInterval(intervalId);
    };
  }, [videoUrl]);

  // Pause the hero while it is scrolled out of view (cuts its downloading), resume when it returns
  useEffect(() => {
    const video = videoRef.current;
    const section = containerRef.current;
    if (!video || !section) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    });
    observer.observe(section);
    return () => observer.disconnect();
  }, [videoUrl]);

  // GSAP ScrollTrigger Sequence
  useEffect(() => {
    const ctx = gsap.context(() => {
      // Set initial states
      if (videoTargetRef.current) gsap.set(videoTargetRef.current, { opacity: 0 }); // Hide placeholder
      
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: containerRef.current,
          start: "top top",
          end: () => (window.innerWidth < 640 ? "+=80%" : "+=150%"),
          scrub: 1,
          pin: true,
          anticipatePin: 1,
          invalidateOnRefresh: true, // Recalculates function-based values on resize/refresh
        }
      });

      // Calculate target bounds relative to the container
      const calculateTargetBounds = () => {
        const target = videoTargetRef.current;
        const parent = introContentRef.current;
        if (!target || !parent) return null;

        const targetRect = target.getBoundingClientRect();
        const parentRect = parent.getBoundingClientRect();

        // The intro section slides up to 0px (top of the pinned viewport container)
        const finalParentTop = 0;

        return {
          width: targetRect.width,
          height: targetRect.height,
          top: (targetRect.top - parentRect.top) + finalParentTop,
          left: targetRect.left - parentRect.left,
        };
      };

      // Step 1: Fade out the hero content and progress bar suddenly (fast)
      tl.to([heroContentRef.current, progressRef.current], {
        y: -50,
        opacity: 0,
        duration: 0.15,
        ease: "power1.inOut"
      }, 0);

      // Step 2: Prominently round video corners as soon as scroll begins
      tl.to(videoWrapperRef.current, {
        borderRadius: () => (window.innerWidth < 640 ? "16px" : "28px"),
        duration: 0.15,
        ease: "power1.out"
      }, 0);

      // Step 3: Slide up the intro background and content to fit full screen
      tl.to([introBgRef.current, introContentRef.current], {
        y: () => -(containerRef.current?.offsetHeight || window.innerHeight),
        duration: 1,
        ease: "power2.inOut"
      }, 0);

      // Step 4: Shrink and move the video wrapper to match the inline target placeholder with smooth final radius
      // Explicit "from" values keep the start relative to the section, so a resize/rotation
      // refresh doesn't reuse the previous viewport's pixel size (which left a white gap)
      tl.fromTo(videoWrapperRef.current, {
        width: "100%",
        height: "100%",
        top: 0,
        left: 0,
      }, {
        width: () => calculateTargetBounds()?.width || 0,
        height: () => calculateTargetBounds()?.height || 0,
        top: () => calculateTargetBounds()?.top || 0,
        left: () => `${calculateTargetBounds()?.left || 0}px`,
        xPercent: 0,
        borderRadius: () => (window.innerWidth < 640 ? "8px" : "10px"),
        duration: 1,
        ease: "power2.inOut"
      }, 0);

      // Step 4.5: Translate text spans to initially cover the gap, then slide open (desktop view)
      if (textLeftRef.current) {
        tl.from(textLeftRef.current, {
          x: () => {
            if (window.innerWidth < 640) return 0;
            const target = videoTargetRef.current;
            if (!target) return 0;
            const style = window.getComputedStyle(target);
            return (target.offsetWidth + parseFloat(style.marginLeft || "0") + parseFloat(style.marginRight || "0")) / 2;
          },
          duration: 1,
          ease: "power2.inOut"
        }, 0);
      }

      if (textRightRef.current) {
        tl.from(textRightRef.current, {
          x: () => {
            if (window.innerWidth < 640) return 0;
            const target = videoTargetRef.current;
            if (!target) return 0;
            const style = window.getComputedStyle(target);
            return -(target.offsetWidth + parseFloat(style.marginLeft || "0") + parseFloat(style.marginRight || "0")) / 2;
          },
          duration: 1,
          ease: "power2.inOut"
        }, 0);
      }

      // Fade out video overlay
      tl.to(overlayRef.current, {
        opacity: 0,
        ease: "power2.inOut"
      }, 0);

      // Progressive letter-by-letter reading animation for intro paragraph
      const introLetters = introContentRef.current?.querySelectorAll(".reveal-letter, .reveal-word");
      if (introLetters && introLetters.length > 0) {
        gsap.set(introLetters, { color: "#a8a8a8" });
        tl.to(
          introLetters,
          {
            color: "#111111",
            duration: 0.5,
            stagger: 0.5 / introLetters.length,
            ease: "none",
          },
          0.45
        );
      }

      // Refresh ScrollTrigger on width change (orientation rotation between portrait & landscape)
      let lastWidth = window.innerWidth;
      const onResize = () => {
        if (window.innerWidth !== lastWidth) {
          lastWidth = window.innerWidth;
          ScrollTrigger.refresh();
        }
      };
      const onOrientationChange = () => {
        setTimeout(() => {
          lastWidth = window.innerWidth;
          ScrollTrigger.refresh();
        }, 250);
      };
      window.addEventListener("resize", onResize, { passive: true });
      window.addEventListener("orientationchange", onOrientationChange, { passive: true });
      if (document.fonts) {
        document.fonts.ready.then(() => ScrollTrigger.refresh());
      }
      return () => {
        window.removeEventListener("resize", onResize);
        window.removeEventListener("orientationchange", onOrientationChange);
      };

    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={containerRef} data-hero-section className="relative w-full h-[100svh] md:h-screen overflow-hidden bg-white">
      
      {/* 1. Intro White Background (Slides up, BEHIND video) */}
      <div 
        ref={introBgRef} 
        className="absolute top-full left-0 w-full h-full min-h-[100svh] md:min-h-screen z-10 bg-white" 
      />

      {/* 2. Video Background / Shrinking Element (Starts full screen, z-20) */}
      <div 
        ref={videoWrapperRef} 
        className="absolute top-0 left-0 w-full h-full z-20 overflow-hidden bg-neutral-950 will-change-[width,height,top,left,border-radius] [container-type:size]"
      >
        {/* 1. Instant High-Priority Poster Image: displays immediately at 0ms so there is NEVER a black screen */}
        {effectivePoster && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={effectivePoster}
            alt={data?.posterAlt || "Hero Video Background Poster"}
            fetchPriority="high"
            loading="eager"
            decoding="sync"
            className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none z-0"
          />
        )}

        {/* 2. Video (direct MP4 link, or .m3u8 via hls.js so the first chunk follows the 240/480/720 start rule) */}
        {videoUrl && (
          <DirectVideo
            videoRef={videoRef}
            src={videoUrl}
            preload="auto"
            poster={effectivePoster || undefined}
            onPlaying={() => setIsVideoPlaying(true)}
            className={`relative z-[1] object-center transition-opacity duration-700 ${
              isVideoPlaying || !effectivePoster ? "opacity-100" : "opacity-0"
            }`}
          />
        )}
        <div ref={overlayRef} className="absolute inset-0 bg-black/30 pointer-events-none z-10" />
      </div>

      {/* 3. HERO CONTENT (z-30) */}
      <div ref={heroContentRef} className="absolute inset-0 z-30 text-center flex flex-col items-center justify-center px-4 pt-6 sm:pt-16 pointer-events-none">
        {/* ... hero content ... */}
        <div 
          className="text-[#FFFFFF] mb-3 sm:mb-6 text-center flex items-center justify-center font-schibsted-grotesk text-[30px] sm:text-7xl md:text-[88px] lg:text-[100px] xl:text-[120px] 2xl:text-[132px] px-2 max-w-full"
          style={{
            lineHeight: "82%",
            letterSpacing: "-0.05em",
          }}
        >
          <span 
            className="whitespace-nowrap font-light font-[300]" 
            style={{ fontWeight: 300 }}
            dangerouslySetInnerHTML={{ __html: formatRichText(prefix) }}
          />
          <span className="relative inline-grid items-center h-[1.1em] ml-2 sm:ml-4 md:ml-6" style={{ perspective: "1000px" }}>
            {animatingWordsArray.map((word, i) => {
              const isCurrent = i === currentWordIndex;
              const isPrevious = i === (currentWordIndex - 1 + animatingWordsArray.length) % animatingWordsArray.length;
              
              const transitionClass = (isCurrent || isPrevious) 
                ? "transition-all duration-[600ms] ease-[cubic-bezier(0.16,1,0.3,1)] transform-gpu" 
                : "transition-none";
                
              const transformStyle = isCurrent 
                ? { transform: "rotateX(0deg)", opacity: 1 }
                : isPrevious
                  ? { transform: "rotateX(90deg)", opacity: 0 }
                  : { transform: "rotateX(-90deg)", opacity: 0 };

              return (
                <span 
                  key={word + i}
                  className={`col-start-1 row-start-1 text-left whitespace-nowrap text-white text-[#FFFFFF] font-semibold font-[600] ${transitionClass}`}
                  style={{ ...transformStyle, transformOrigin: "center center -20px", fontWeight: 600, color: "#FFFFFF" }}
                  dangerouslySetInnerHTML={{ __html: formatRichText(word) }}
                />
              );
            })}
          </span>
        </div>
        <div 
          className="text-white text-[#FFFFFF] mb-6 sm:mb-10 text-center font-schibsted-grotesk font-medium text-[15px] sm:text-[16px] md:text-[18px] lg:text-[19px] leading-[140%] w-full max-w-[440px] sm:max-w-xl lg:max-w-[480px] px-4"
          style={{
            fontFamily: "var(--font-schibsted-grotesk), sans-serif",
            fontWeight: 500,
            lineHeight: 1.4,
            letterSpacing: "0%",
            color: "#FFFFFF",
          }}
          dangerouslySetInnerHTML={{ __html: formatRichText(data?.subtitle || "We capture what matters, create what inspires & connect brands with the people they want to reach.") }}
        />
        
        <div 
          className="flex items-center bg-white/20 backdrop-blur-md pointer-events-auto max-w-[310px] lg:max-w-[340px] w-full"
          style={{
            height: "44px",
            borderRadius: "7px",
            padding: "3.5px",
            boxShadow: "0px 1.24px 9px 0px rgba(0, 0, 0, 0.10)"
          }}
        >
          <Link
            href={data?.primaryBtnLink || "/portfolio"}
            className="flex items-center justify-center transition-colors hover:bg-gray-50 shrink-0 px-3"
            style={{ 
              width: "auto",
              minWidth: "140px", 
              height: "37px",
              borderRadius: "6px",
              backgroundColor: "#FFFFFF"
            }}
          >
            <span
              className="font-manrope font-bold text-[14px] sm:text-[15px] lg:text-[15.5px] truncate"
              style={{
                lineHeight: "117%",
                letterSpacing: "0%",
                background: "linear-gradient(90deg, #0D3F59 0%, #1E5A78 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
              dangerouslySetInnerHTML={{ __html: formatRichText(data?.primaryBtnText || "View Our Work") }}
            />
          </Link>
          <Link
            href={data?.secondaryBtnLink || "/contact"}
            className="flex-1 flex items-center justify-center h-full transition-colors hover:opacity-80 gap-[8px] text-white min-w-0 px-2"
          >
            <span
              className="font-manrope font-bold text-[14px] sm:text-[15px] lg:text-[15.5px] truncate"
              style={{
                lineHeight: "117%",
                letterSpacing: "0%",
              }}
              dangerouslySetInnerHTML={{ __html: formatRichText(data?.secondaryBtnText || "Start a Project") }}
            />
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none" xmlns="http://www.w3.org/2000/svg" className="shrink-0">
              <path d="M0.462891 9.1272L8.9358 0.654297M2.15747 0.654297L8.9358 0.654297V7.43262" stroke="white" strokeWidth="1.30877" strokeLinejoin="round"/>
            </svg>
          </Link>
        </div>

        {/* Bottom Progress Bar & Scroll Indicator */}
        <div ref={progressRef} className="absolute bottom-5 sm:bottom-8 md:bottom-12 left-0 w-full px-5 sm:px-8 md:px-[50px] z-10 flex flex-col gap-3 sm:gap-5 md:gap-[30px]">
          <div className="w-full relative h-[2px] bg-white/40">
            <div 
              className="absolute top-0 left-0 h-full bg-[#1E5A78] transition-all duration-100 ease-linear" 
              style={{ width: `${progress}%` }}
            ></div>
            <div 
              className="absolute top-1/2 -translate-y-1/2 w-[7px] h-[7px] bg-[#1E5A78] transition-all duration-100 ease-linear"
              style={{ left: `calc(${progress}% - 3.5px)` }}
            ></div>
          </div>
          <div className="w-full flex justify-between items-center text-white pointer-events-auto">
            {/* Left side: Arrow */}
            <div className="flex items-center text-white">
              <svg width="15" height="17" viewBox="0 0 11 13" fill="none" xmlns="http://www.w3.org/2000/svg" className="animate-bounce opacity-90 hover:opacity-100 transition-opacity">
                <path d="M5.25484 0.000937635V11.9834M10.0478 7.19044L5.25484 11.9834L0.461844 7.19044" stroke="white" strokeWidth="1.4" strokeLinejoin="round"/>
              </svg>
            </div>

            {/* Right side: Scroll to Explore */}
            <div className="flex items-center text-white font-dm-sans">
              <span 
                className="font-medium text-[13px] sm:text-[15.4px] lg:text-[16.5px] text-white/90 hover:text-white transition-colors"
                style={{
                  lineHeight: "100%",
                  letterSpacing: "-0.04em",
                }}
              >
                Scroll to Explore
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 4. INTRO TEXT CONTENT (Slides up over Video, bg-transparent, z-40) */}
      <div 
        ref={introContentRef} 
        className="absolute top-full left-0 w-full h-full min-h-[100svh] md:min-h-screen z-40 bg-transparent pointer-events-auto flex flex-col items-center justify-center px-4 sm:px-8 py-8 sm:py-12"
      >
        
        {/* Corner Brackets - Exactly aligned with floating topbar bounds & grid padding */}
        <div className="absolute top-[78px] sm:top-[90px] md:top-[98px] lg:top-[100px] left-5 sm:left-8 md:left-[50px] w-6 h-6 sm:w-9 sm:h-9 md:w-[46px] lg:w-[54px] lg:max-xl:w-[68px] md:h-[46px] lg:h-[54px] lg:max-xl:h-[68px] border-t-[0.67px] border-l-[0.67px] border-[#111111]/[0.66] pointer-events-none z-30"></div>
        <div className="absolute top-[78px] sm:top-[90px] md:top-[98px] lg:top-[100px] right-5 sm:right-8 md:right-[50px] w-6 h-6 sm:w-9 sm:h-9 md:w-[46px] lg:w-[54px] lg:max-xl:w-[68px] md:h-[46px] lg:h-[54px] lg:max-xl:h-[68px] border-t-[0.67px] border-r-[0.67px] border-[#111111]/[0.66] pointer-events-none z-30"></div>
        <div className="absolute bottom-5 sm:bottom-8 md:bottom-10 lg:bottom-[50px] left-5 sm:left-8 md:left-[50px] w-6 h-6 sm:w-9 sm:h-9 md:w-[46px] lg:w-[54px] lg:max-xl:w-[68px] md:h-[46px] lg:h-[54px] lg:max-xl:h-[68px] border-b-[0.67px] border-l-[0.67px] border-[#111111]/[0.66] pointer-events-none z-30"></div>
        <div className="absolute bottom-5 sm:bottom-8 md:bottom-10 lg:bottom-[50px] right-5 sm:right-8 md:right-[50px] w-6 h-6 sm:w-9 sm:h-9 md:w-[46px] lg:w-[54px] lg:max-xl:w-[68px] md:h-[46px] lg:h-[54px] lg:max-xl:h-[68px] border-b-[0.67px] border-r-[0.67px] border-[#111111]/[0.66] pointer-events-none z-30"></div>

        {/* Central Content */}
        <div className="hero-intro-central-content w-full flex flex-col items-center justify-center max-w-[1028px] lg:max-xl:max-w-[940px] my-auto">
          <IntroTitleTag 
            className="hero-intro-headline font-schibsted-grotesk font-semibold text-[26px] xs:text-[34px] sm:text-[32px] md:text-[38px] lg:text-[42px] lg:max-xl:text-[52px] xl:text-[50px] 2xl:text-[61.06px] leading-[1.14] sm:leading-[1.12] md:leading-[1.1] lg:leading-[1.08] lg:max-xl:leading-[1.12] tracking-[-0.02em] sm:tracking-[-0.03em] lg:tracking-[-0.05em] mb-3 sm:mb-5 md:mb-6 lg:max-xl:mb-7 text-center flex flex-col justify-between items-center w-full gap-2 xs:gap-2.5 sm:gap-3 md:gap-4 lg:max-xl:gap-5"
          >
            <span className="flex flex-col sm:flex-row items-center justify-center text-center relative rich-text-content whitespace-pre-wrap">
              <span className="inline-flex items-center justify-center">
                <span 
                  ref={textLeftRef} 
                  className="pb-[0.2em] -mb-[0.2em] bg-gradient-to-r from-[#205e78] via-[#45a4cc] to-[#205e78] bg-[length:200%_auto] animate-shimmer bg-clip-text text-transparent inline-block rich-text-content"
                  dangerouslySetInnerHTML={{ __html: formatInlineRichText(data?.introText1 || "Photography") }}
                />
                
                {/* TARGET PLACEHOLDER FOR VIDEO (Locked right next to Photography) */}
                <span 
                  ref={videoTargetRef} 
                  className="hero-video-target-pill inline-block relative w-[64px] h-[32px] xs:w-[74px] xs:h-[37px] sm:w-[84px] sm:h-[42px] md:w-[98px] md:h-[49px] lg:w-[108px] lg:h-[54px] lg:max-xl:w-[132px] lg:max-xl:h-[66px] xl:w-[126px] xl:h-[63px] 2xl:w-[145.58px] 2xl:h-[71.02px] ml-1.5 xs:ml-2 sm:mx-2 md:mx-2.5 lg:mx-3 lg:max-xl:mx-3.5 xl:mx-4 shrink-0 align-middle" 
                />
              </span>
              
              <span 
                ref={textRightRef} 
                className="pb-[0.2em] -mb-[0.2em] mt-0.5 sm:mt-0 bg-gradient-to-r from-[#205e78] via-[#45a4cc] to-[#205e78] bg-[length:200%_auto] animate-shimmer bg-clip-text text-transparent inline-block rich-text-content" 
                dangerouslySetInnerHTML={{ __html: formatInlineRichText(data?.introText2 || "& Video Production") }} 
              />
            </span>
            
            {(() => {
              // Strip the editor's <p> wrappers first, otherwise they force "UAE" onto its own line
              const text3 = formatInlineRichText(data?.introText3 || "Company in Abu Dhabi, UAE");
              const pillData = splitLastWordForPill(text3, "UAE");

              const mediaPill = (
                <span 
                  className="hero-media-pill inline-block relative w-[64px] h-[32px] xs:w-[74px] xs:h-[37px] sm:w-[84px] sm:h-[42px] md:w-[98px] md:h-[49px] lg:w-[108px] lg:h-[54px] lg:max-xl:w-[132px] lg:max-xl:h-[66px] xl:w-[126px] xl:h-[63px] 2xl:w-[145.58px] 2xl:h-[71.02px] ml-1.5 xs:ml-2 sm:mx-2 md:mx-2.5 lg:mx-3 lg:max-xl:mx-3.5 xl:mx-4 overflow-hidden shadow-sm rounded-[6px] xs:rounded-[7px] sm:rounded-[8px] md:rounded-[8px] lg:rounded-[9px] lg:max-xl:rounded-[10px] align-middle shrink-0"
                >
                  {data?.introImg?.endsWith(".mp4") ? (
                    <video src={data.introImg} autoPlay loop muted playsInline className="w-full h-full object-cover" />
                  ) : (
                    <Image 
                      src={data?.introImg || "https://images.unsplash.com/photo-1522071820081-009f0129c71c?q=80&w=400&auto=format&fit=crop"} 
                      alt={data?.introImgAlt || "Intro Media"}
                      fill 
                      className="object-cover" 
                    />
                  )}
                </span>
              );

              if (pillData) {
                return (
                  <span 
                    className="hero-intro-cascade-line-3 text-center rich-text-content block w-full leading-[1.2] whitespace-pre-wrap"
                    style={{ color: "#111111", wordBreak: "break-word" }}
                  >
                    <span dangerouslySetInnerHTML={{ __html: pillData.beforeHtml }} />
                    <span dangerouslySetInnerHTML={{ __html: pillData.spacerHtml }} />
                    <span className="inline-flex items-center whitespace-nowrap align-baseline max-sm:flex max-sm:justify-center max-sm:w-full">
                      <span dangerouslySetInnerHTML={{ __html: pillData.lastWordHtml }} />
                      {mediaPill}
                    </span>
                  </span>
                );
              }

              return (
                <span 
                  className="hero-intro-cascade-line-3 text-center rich-text-content block w-full leading-[1.2] whitespace-pre-wrap"
                  style={{ color: "#111111", wordBreak: "break-word" }}
                >
                  <span dangerouslySetInnerHTML={{ __html: formatRichText(text3) }} />
                  {" "}
                  {mediaPill}
                </span>
              );
            })()}
          </IntroTitleTag>

          <div className="hero-intro-desc text-[15px] sm:text-[17px] md:text-[18.5px] lg:text-[20.5px] lg:max-xl:text-[23.5px] xl:text-[21px] max-w-[620px] md:max-w-[720px] lg:max-w-[800px] lg:max-xl:max-w-[860px] text-center font-normal mt-3 xs:mt-4 sm:mt-4 md:mt-5 lg:mt-6 lg:max-xl:mt-7 font-dm-sans px-3 sm:px-4">
            <ScrollRevealText
              text={
                data?.introDesc ||
                "Pixelogik is a creative media and video production company in Abu Dhabi, with 10+ years of experience creating visual stories for brands, events, campaigns, and digital experiences across the UAE and beyond."
              }
              wordByWord={false}
              revealAll={true}
              disableScrollTrigger={true}
              startColor="#a8a8a8"
              targetColor="#111111"
              lineClassName="leading-[1.5] sm:leading-[1.4] md:leading-[1.3] lg:leading-[1.28] lg:max-xl:leading-[1.42] tracking-[-0.02em]"
            />
          </div>
        </div>

        {/* Bottom Dial - Always at bottom of section on all screens */}
        <div className="absolute bottom-6 sm:bottom-8 md:bottom-10 lg:bottom-12 lg:max-xl:bottom-14 left-1/2 -translate-x-1/2 z-30 pointer-events-auto">
          <IPhoneZoomDial className="scale-90 sm:scale-100 lg:scale-110 lg:max-xl:scale-125" />
        </div>
      </div>
    </section>
  );
}
