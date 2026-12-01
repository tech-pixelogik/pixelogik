"use client";

import React, { useState, useRef, useCallback, useEffect, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Button from "@/components/ui/Button";
import { gsap } from "gsap";
import { Flip } from "gsap/Flip";
import { useGSAP } from "@gsap/react";
import DirectVideo from "@/components/media/DirectVideo";
import { formatRichText, stripHtmlAndEntities } from "@/lib/text/richText";
import { markStageReady, useStageReady, watchInitialBuffer } from "@/lib/media/videoLoadOrder";

if (typeof window !== "undefined") {
  gsap.registerPlugin(Flip, useGSAP);
}

export interface MediaSlide {
  id: string;
  title: string;
  video: string;
  image?: string;
  cta?: string;
  ctaLink?: string;
  cta_link?: string;
  tag?: string;
  subtitle?: string;
  shortTitle?: string;
}

export const DEFAULT_MEDIA_SLIDES: MediaSlide[] = [
  {
    id: "slide-1",
    tag: "Visual · Dynamic",
    title: "Video\nProduction in Abu\nDhabi",
    subtitle: "From concept to final delivery, bringing creative and production together to create visual content for brands.",
    video: "https://pixelogik.ae/wp-content/uploads/2025/01/ADBW-WRAPUP-WEBSITE-FILE.mp4",
    image: "https://images.unsplash.com/photo-1579227114347-15d08fc37cae?q=80&w=800&auto=format&fit=crop",
    shortTitle: "Video",
    cta: "Explore Video Production"
  },
  {
    id: "slide-2",
    tag: "Creative · Captivating",
    title: "Commercial\nPhotography in Abu\nDhabi",
    subtitle: "Capturing the essence of your brand through high-end photography for commercial, editorial, and product campaigns.",
    video: "https://pixelogik.ae/wp-content/uploads/2025/01/china.mp4",
    image: "https://images.unsplash.com/photo-1554048612-b6a482bc67e5?q=80&w=800&auto=format&fit=crop",
    shortTitle: "Photography",
    cta: "Explore Photography"
  },
  {
    id: "slide-3",
    tag: "Premium · Cinematic",
    title: "High-End\nProductions in Abu\nDhabi",
    subtitle: "Cinematic quality and precision for high-end campaigns, feature films, and exclusive brand storytelling.",
    video: "https://pixelogik.ae/wp-content/uploads/2025/01/GITEX-2024-WRAPUP-FOR-WEBSITE-REVISED-V4.mp4",
    image: "https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?q=80&w=800&auto=format&fit=crop",
    shortTitle: "Productions",
    cta: "Explore Productions"
  },
  {
    id: "slide-4",
    tag: "Live · Immersive",
    title: "Events &\nExhibitions in Abu\nDhabi",
    subtitle: "Comprehensive coverage for major corporate events, product launches, and international exhibitions.",
    video: "https://pixelogik.ae/wp-content/uploads/2025/06/Soudah-Peaks-Da03_REV.mp4",
    image: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?q=80&w=800&auto=format&fit=crop",
    shortTitle: "Events & Exhibitions",
    cta: "Explore Event Coverage"
  },
  {
    id: "slide-5",
    tag: "Broadcast · Real-time",
    title: "Live\nStreaming in Abu\nDhabi",
    subtitle: "Professional live streaming services connecting your events with global audiences in real-time.",
    video: "https://pixelogik.ae/wp-content/uploads/2025/03/DAY-5-WRAPUP-Branded-2.mp4",
    image: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?q=80&w=800&auto=format&fit=crop",
    shortTitle: "Live Streaming",
    cta: "Explore Live Streaming"
  },
  {
    id: "slide-6",
    tag: "Edit · Color · Sound",
    title: "Post\nProduction in Abu\nDhabi",
    subtitle: "Expert editing, color grading, and sound design to bring the final polish to your visual content.",
    video: "https://pixelogik.ae/wp-content/uploads/2025/03/NCMS_Day01_HD.mp4",
    image: "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?q=80&w=800&auto=format&fit=crop",
    shortTitle: "Post-Production",
    cta: "Explore Post-Production"
  },
  {
    id: "slide-7",
    tag: "Audio · Storytelling",
    title: "Podcast\nProduction in Abu\nDhabi",
    subtitle: "Full-service podcast production from recording in studio to final audio mastering and distribution.",
    video: "https://pixelogik.ae/wp-content/uploads/2025/01/gami-day-5.mp4",
    image: "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?q=80&w=800&auto=format&fit=crop",
    shortTitle: "Podcast Production",
    cta: "Explore Podcast Production"
  },
  {
    id: "slide-8",
    tag: "Design · Motion",
    title: "Motion Graphics\n& Animation in Abu\nDhabi",
    subtitle: "Engaging 2D and 3D animations to explain complex ideas and captivate your audience.",
    video: "https://pixelogik.ae/wp-content/uploads/2025/01/ADBW-WRAPUP-WEBSITE-FILE.mp4",
    image: "https://images.unsplash.com/photo-1550745165-9bc0b252726f?q=80&w=800&auto=format&fit=crop",
    shortTitle: "Motion Graphics",
    cta: "Explore Motion Graphics"
  },
  {
    id: "slide-9",
    tag: "Social · Viral",
    title: "Social Media\nContent in Abu\nDhabi",
    subtitle: "Engaging and dynamic short-form content tailored for modern social media platforms to maximize reach.",
    video: "https://pixelogik.ae/wp-content/uploads/2025/01/china.mp4",
    image: "https://images.unsplash.com/photo-1611162617474-5b21e879e113?q=80&w=800&auto=format&fit=crop",
    shortTitle: "Social Media",
    cta: "Explore Social Media Content"
  },
  {
    id: "slide-10",
    tag: "Future · Technology",
    title: "AI Visual\nProduction in Abu\nDhabi",
    subtitle: "Leveraging cutting-edge artificial intelligence to create impossible visuals and futuristic concepts.",
    video: "https://pixelogik.ae/wp-content/uploads/2025/01/GITEX-2024-WRAPUP-FOR-WEBSITE-REVISED-V4.mp4",
    image: "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?q=80&w=800&auto=format&fit=crop",
    shortTitle: "AI Production",
    cta: "Explore AI Visual Production"
  }
];

export default function MediaProduction({ data }: { data?: any } = {}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipState, setFlipState] = useState<Flip.FlipState | null>(null);
  const [videoThumbnails, setVideoThumbnails] = useState<Record<string, string>>({});
  const [processedImages] = useState<Record<string, string>>({});
  
  const prevIndexRef = useRef<number>(0);
  const isAnimatingRef = useRef(false);
  const isVisibleRef = useRef(false);
  const autoSlideTimerRef = useRef<NodeJS.Timeout | null>(null);

  const activeVideoRef = useRef<HTMLVideoElement>(null);

  const rawSlides = useMemo(() => {
    return (data?.services && Array.isArray(data.services) && data.services.length > 0)
      ? data.services
      : ((data?.slides && Array.isArray(data.slides) && data.slides.length > 0) ? data.slides : DEFAULT_MEDIA_SLIDES);
  }, [data?.services, data?.slides]);

  const slides: MediaSlide[] = useMemo(() => {
    return rawSlides.map((s: any, idx: number) => {
      const defaultSlide = DEFAULT_MEDIA_SLIDES.find((d) => d.id === s.id) || DEFAULT_MEDIA_SLIDES[idx % DEFAULT_MEDIA_SLIDES.length];
      
      // Construct title
      let displayTitle = s.title || "";
      if (!displayTitle && s.titlePrimary) {
        displayTitle = s.titlePrimary + (s.titleSecondary ? `\n${s.titleSecondary}` : "");
      }
      if (!displayTitle && defaultSlide) {
        displayTitle = defaultSlide.title;
      }

      const plainPrimary = s.titlePrimary ? stripHtmlAndEntities(s.titlePrimary) : (s.title ? stripHtmlAndEntities(s.title) : `Service ${idx + 1}`);

      return {
        id: s.id || `slide-${idx + 1}`,
        tag: s.tag || (s.tags && s.tags[0]) || defaultSlide?.tag || "",
        title: displayTitle,
        subtitle: s.subtitle || s.description || defaultSlide?.subtitle || "",
        video: s.video || s.videoUrl || defaultSlide?.video || "https://pixelogik.ae/wp-content/uploads/2025/01/ADBW-WRAPUP-WEBSITE-FILE.mp4",
        image: s.image || s.poster || s.coverImage || defaultSlide?.image || "https://images.unsplash.com/photo-1579227114347-15d08fc37cae?q=80&w=800&auto=format&fit=crop",
        shortTitle: s.shortTitle || s.short_title || defaultSlide?.shortTitle || plainPrimary,
        cta: s.cta || s.ctaText || defaultSlide?.cta || `Explore ${plainPrimary}`,
        ctaLink: s.ctaLink || s.cta_link || s.buttonLink || (s.id ? `/services/${s.id}` : (defaultSlide?.ctaLink || "/services"))
      };
    });
  }, [rawSlides]);

  // Read any pre-existing cache from storage without running active extraction network requests
  useEffect(() => {
    if (typeof window === "undefined" || !slides || slides.length === 0) return;

    const initialCache: Record<string, string> = {};
    slides.forEach((slide) => {
      if (!slide.video) return;
      try {
        const cached = sessionStorage.getItem(`pix_vthumb_v3_${slide.video}`) || localStorage.getItem(`pix_vthumb_v3_${slide.video}`);
        if (cached) {
          initialCache[slide.video] = cached;
        }
      } catch {
        // ignore storage errors
      }
    });

    if (Object.keys(initialCache).length > 0) {
      setVideoThumbnails((prev) => ({ ...initialCache, ...prev }));
    }
  }, [slides]);

  const safeCurrentIndex = Math.min(currentIndex, Math.max(0, slides.length - 1));

  // Determine the sequence for the carousel track
  const orderedSlides = useMemo(() => [
    ...slides.slice(safeCurrentIndex),
    ...slides.slice(0, safeCurrentIndex)
  ], [slides, safeCurrentIndex]);
  
  // Thumbnails are all other slides in the queue, allowing complete swipeable browsing
  const thumbnails = useMemo(() => orderedSlides.slice(1), [orderedSlides]);
  const activeSlide = slides[safeCurrentIndex] || slides[0];

  // Repeat thumbnails across 5 sets for an endless, seamless bidirectional infinite loop
  const loopedThumbnails = useMemo(() => {
    if (thumbnails.length === 0) return [];
    const list: { slide: MediaSlide; uniqueKey: string; originalIndex: number; setIndex: number }[] = [];
    for (let setIndex = 0; setIndex < 5; setIndex++) {
      thumbnails.forEach((slide) => {
        list.push({
          slide,
          uniqueKey: `${slide.id}-set-${setIndex}`,
          originalIndex: slides.findIndex((s) => s.id === slide.id),
          setIndex,
        });
      });
    }
    return list;
  }, [thumbnails, slides]);

  const trackScrollRef = useRef<HTMLDivElement>(null);
  const isMouseDownRef = useRef(false);
  const startXRef = useRef(0);
  const scrollLeftRef = useRef(0);
  const hasDraggedRef = useRef(false);
  const [isDraggingState, setIsDraggingState] = useState(false);
  const [targetFlipId, setTargetFlipId] = useState<string | null>(null);

  const touchStartXRef = useRef(0);
  const touchStartYRef = useRef(0);

  // Width of one full set of cards when the strip renders a duplicated set for looping
  const getLoopWidth = useCallback(() => {
    const container = trackScrollRef.current;
    if (!container) return 0;
    const track = container.firstElementChild as HTMLElement;
    if (!track) return 0;
    const count = thumbnails.length;
    if (count === 0) return 0;
    const first = track.children[0] as HTMLElement | undefined;
    const secondSetFirst = track.children[count] as HTMLElement | undefined;
    if (!first || !secondSetFirst) return 0;
    return secondSetFirst.offsetLeft - first.offsetLeft;
  }, [thumbnails.length]);

  const normalizeLoop = useCallback(() => {
    const container = trackScrollRef.current;
    if (!container) return;
    const loopWidth = getLoopWidth();
    if (loopWidth <= 0) return;

    const minScroll = 1.5 * loopWidth;
    const maxScroll = 2.5 * loopWidth;

    if (container.scrollLeft >= maxScroll) {
      container.style.scrollBehavior = "auto";
      while (container.scrollLeft >= maxScroll) {
        container.scrollLeft -= loopWidth;
      }
    } else if (container.scrollLeft < minScroll) {
      container.style.scrollBehavior = "auto";
      while (container.scrollLeft < minScroll) {
        container.scrollLeft += loopWidth;
      }
    }
  }, [getLoopWidth]);

  // Set initial scroll to Set 2 (center set) so user can swipe left or right infinitely
  useEffect(() => {
    const container = trackScrollRef.current;
    if (!container) return;

    const frameId = requestAnimationFrame(() => {
      const loopWidth = getLoopWidth();
      if (loopWidth > 0 && container) {
        container.style.scrollBehavior = "auto";
        container.scrollLeft = 2 * loopWidth;
      }
    });

    return () => cancelAnimationFrame(frameId);
  }, [safeCurrentIndex, getLoopWidth]);

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const container = trackScrollRef.current;
    if (!container) return;

    isMouseDownRef.current = true;
    hasDraggedRef.current = false;
    startXRef.current = e.pageX - container.offsetLeft;
    scrollLeftRef.current = container.scrollLeft;
    setIsDraggingState(true);
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!isMouseDownRef.current) return;
    const container = trackScrollRef.current;
    if (!container) return;

    const x = e.pageX - container.offsetLeft;
    const walk = x - startXRef.current;

    if (Math.abs(walk) > 5) {
      hasDraggedRef.current = true;
    }

    container.scrollLeft = scrollLeftRef.current - walk;

    const loopWidth = getLoopWidth();
    if (loopWidth > 0) {
      if (container.scrollLeft >= 2.5 * loopWidth) {
        while (container.scrollLeft >= 2.5 * loopWidth) {
          container.scrollLeft -= loopWidth;
          scrollLeftRef.current -= loopWidth;
        }
      } else if (container.scrollLeft < 1.5 * loopWidth) {
        while (container.scrollLeft < 1.5 * loopWidth) {
          container.scrollLeft += loopWidth;
          scrollLeftRef.current += loopWidth;
        }
      }
    }
  }, [getLoopWidth]);

  const handleMouseUpOrLeave = useCallback(() => {
    if (isMouseDownRef.current) {
      isMouseDownRef.current = false;
      setIsDraggingState(false);
      setTimeout(() => {
        hasDraggedRef.current = false;
      }, 50);
    }
  }, []);

  const handleTouchStart = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length > 0) {
      touchStartXRef.current = e.touches[0].clientX;
      touchStartYRef.current = e.touches[0].clientY;
      hasDraggedRef.current = false;
    }
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length > 0) {
      const dx = Math.abs(e.touches[0].clientX - touchStartXRef.current);
      const dy = Math.abs(e.touches[0].clientY - touchStartYRef.current);
      if (dx > 6 || dy > 6) {
        hasDraggedRef.current = true;
      }
    }
  }, []);

  const handleTouchEnd = useCallback(() => {
    if (hasDraggedRef.current) {
      setTimeout(() => {
        hasDraggedRef.current = false;
      }, 100);
    }
  }, []);

  const handleScroll = useCallback(() => {
    normalizeLoop();
  }, [normalizeLoop]);

  // Helper to get exact video thumbnail or fallback image with zero black borders
  const getEffectivePoster = useCallback((slide?: MediaSlide) => {
    if (!slide) return "";
    if (slide.video && videoThumbnails[slide.video]) {
      return videoThumbnails[slide.video];
    }
    if (processedImages[slide.id]) {
      return processedImages[slide.id];
    }
    return slide.image || "";
  }, [videoThumbnails, processedImages]);

  // Viewport Intersection State: videos only play once the section is (nearly) on screen
  const [isInView, setIsInView] = useState(false);

  // Loading order: the active video waits for the hero, the next video waits for the active one to play
  const heroReady = useStageReady("hero");
  const [isActivePlaying, setIsActivePlaying] = useState(false);
  useEffect(() => {
    setIsActivePlaying(false);
  }, [safeCurrentIndex]);

  // Once the first services video has its start buffered, the CTA video may prefetch its start
  useEffect(() => {
    const video = activeVideoRef.current;
    if (!heroReady) return;
    if (!video) {
      markStageReady("services");
      return;
    }
    return watchInitialBuffer(video, () => markStageReady("services"));
  }, [heroReady, safeCurrentIndex]);
  const safetyTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Dual-Layer Ping-Pong State for 0ms Zero-Flash Seamless Video Crossfade & Proactive Preloading
  const [activeLayer, setActiveLayer] = useState<"A" | "B">("A");
  
  const [layerA, setLayerA] = useState<{ slideIndex: number; video: string; poster: string }>(() => ({
    slideIndex: 0,
    video: DEFAULT_MEDIA_SLIDES[0]?.video || "",
    poster: DEFAULT_MEDIA_SLIDES[0]?.image || ""
  }));

  const [layerB, setLayerB] = useState<{ slideIndex: number; video: string; poster: string }>(() => ({
    slideIndex: DEFAULT_MEDIA_SLIDES.length > 1 ? 1 : 0,
    video: DEFAULT_MEDIA_SLIDES.length > 1 ? (DEFAULT_MEDIA_SLIDES[1]?.video || "") : "",
    poster: DEFAULT_MEDIA_SLIDES.length > 1 ? (DEFAULT_MEDIA_SLIDES[1]?.image || "") : ""
  }));

  // Sync slides data and videoThumbnails if external props or extracted thumbnails update
  useEffect(() => {
    if (slides.length > 0) {
      const currentSlide = slides[safeCurrentIndex];
      const nextIdx = (safeCurrentIndex + 1) % slides.length;
      const nextSlide = slides[nextIdx];

      if (activeLayer === "A") {
        setLayerA(prev => {
          const newVideo = currentSlide?.video || prev.video;
          const newPoster = getEffectivePoster(currentSlide) || prev.poster;
          if (prev.slideIndex === safeCurrentIndex && prev.video === newVideo && prev.poster === newPoster) {
            return prev;
          }
          return { slideIndex: safeCurrentIndex, video: newVideo, poster: newPoster };
        });
        setLayerB(prev => {
          const newVideo = nextSlide?.video || "";
          const newPoster = getEffectivePoster(nextSlide);
          if (prev.slideIndex === nextIdx && prev.video === newVideo && prev.poster === newPoster) {
            return prev;
          }
          return { slideIndex: nextIdx, video: newVideo, poster: newPoster };
        });
      } else {
        setLayerB(prev => {
          const newVideo = currentSlide?.video || prev.video;
          const newPoster = getEffectivePoster(currentSlide) || prev.poster;
          if (prev.slideIndex === safeCurrentIndex && prev.video === newVideo && prev.poster === newPoster) {
            return prev;
          }
          return { slideIndex: safeCurrentIndex, video: newVideo, poster: newPoster };
        });
        setLayerA(prev => {
          const newVideo = nextSlide?.video || "";
          const newPoster = getEffectivePoster(nextSlide);
          if (prev.slideIndex === nextIdx && prev.video === newVideo && prev.poster === newPoster) {
            return prev;
          }
          return { slideIndex: nextIdx, video: newVideo, poster: newPoster };
        });
      }
    }
  }, [slides, safeCurrentIndex, activeLayer, getEffectivePoster]);

  // Preload ONLY the next video, and only while the current video is playing
  const nextSlideIndex = (safeCurrentIndex + 1) % slides.length;
  const nextSlideToPreload = slides.length > 1 ? slides[nextSlideIndex] : null;
  const shouldPreloadNext =
    isActivePlaying && Boolean(nextSlideToPreload?.video) && nextSlideToPreload?.video !== activeSlide?.video;

  const performTransition = useCallback((newIndex: number, cardFlipId?: string) => {
    if (isAnimatingRef.current || newIndex === safeCurrentIndex || slides.length <= 1) return;
    
    isAnimatingRef.current = true;
    prevIndexRef.current = safeCurrentIndex;

    if (cardFlipId) {
      setTargetFlipId(cardFlipId);
    }

    // Safety timeout release after 1100ms
    if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);
    safetyTimerRef.current = setTimeout(() => {
      isAnimatingRef.current = false;
      setTargetFlipId(null);
    }, 1100);

    // Capture the flip state of BOTH the thumbnail cards and the expanding background card
    try {
      const state = Flip.getState(".thumb-track .slide-card, .bg-expanding", { props: "borderRadius" });
      setFlipState(state);
    } catch {
      // Ignore FLIP errors
    }

    setCurrentIndex(newIndex);
  }, [safeCurrentIndex, slides.length]);

  const handleNext = useCallback(() => {
    if (slides.length <= 1) return;
    performTransition((safeCurrentIndex + 1) % slides.length);
  }, [safeCurrentIndex, slides.length, performTransition]);

  const handlePrev = useCallback(() => {
    if (slides.length <= 1) return;
    performTransition((safeCurrentIndex - 1 + slides.length) % slides.length);
  }, [safeCurrentIndex, slides.length, performTransition]);

  const handleNextRef = useRef(handleNext);
  handleNextRef.current = handleNext;

  // Viewport Intersection Observer: start playing only when user reaches this section
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        const intersecting = entry.isIntersecting;
        isVisibleRef.current = intersecting;
        setIsInView(intersecting);
      },
      { threshold: 0.01, rootMargin: "200px" }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => {
      observer.disconnect();
    };
  }, []);

  // Auto-slide functionality: advances only after 20 seconds of actual video playback
  useEffect(() => {
    if (!isInView || slides.length <= 1) return;

    let accumulatedPlaySeconds = 0;
    let lastPerformanceTime = performance.now();
    let lastVideoTime: number | null = null;
    let isVideoActuallyAdvancing = false;
    let wallClockSafetySeconds = 0;

    const timer = setInterval(() => {
      // Pause progression if not in view, tab is hidden, transition is animating, or user is interacting
      if (!isVisibleRef.current || (typeof document !== "undefined" && document.hidden) || isAnimatingRef.current || isMouseDownRef.current) {
        lastPerformanceTime = performance.now();
        return;
      }

      const now = performance.now();
      const deltaRealSeconds = (now - lastPerformanceTime) / 1000;
      lastPerformanceTime = now;
      wallClockSafetySeconds += deltaRealSeconds;

      const videoEl = activeVideoRef.current;

      if (videoEl) {
        const curTime = videoEl.currentTime;
        const isMediaPlaying = !videoEl.paused && !videoEl.ended && !videoEl.seeking && videoEl.readyState >= 2;

        if (isMediaPlaying) {
          if (lastVideoTime !== null) {
            if (curTime !== lastVideoTime) {
              isVideoActuallyAdvancing = true;
            }
          }
          lastVideoTime = curTime;

          if (isVideoActuallyAdvancing) {
            if (deltaRealSeconds > 0 && deltaRealSeconds < 0.5) {
              accumulatedPlaySeconds += deltaRealSeconds;
            }
          }
        } else {
          isVideoActuallyAdvancing = false;
        }
      } else {
        // Fallback for non-video slides (e.g. static images)
        if (deltaRealSeconds > 0 && deltaRealSeconds < 0.5) {
          accumulatedPlaySeconds += deltaRealSeconds;
        }
      }

      // Advance strictly after playing for a full 20 actual seconds (or 50s safety limit for hard network failures)
      if (accumulatedPlaySeconds >= 20.0 || wallClockSafetySeconds >= 50.0) {
        clearInterval(timer);
        isAnimatingRef.current = false;
        handleNextRef.current();
      }
    }, 50);

    return () => {
      clearInterval(timer);
      if (safetyTimerRef.current) {
        clearTimeout(safetyTimerRef.current);
      }
    };
  }, [isInView, safeCurrentIndex, slides.length]);

  useGSAP(() => {
    if (!flipState) {
      gsap.set(`.text-block-${currentIndex}`, { visibility: "visible" });
      gsap.set(`.text-block-${currentIndex} .text-line`, { yPercent: 0, opacity: 1 });
      return;
    }

    const prevIndex = prevIndexRef.current;

    // Ghost Background crossfade out underneath the expanding card
    gsap.fromTo(".ghost-bg", 
      { opacity: 1 }, 
      { opacity: 0, duration: 0.9, ease: "power2.inOut" }
    );

    // FLIP Animation: animate small card expanding to full screen + slide remaining cards
    Flip.from(flipState, {
      targets: ".thumb-track .slide-card, .bg-expanding",
      duration: 0.9,
      ease: "power3.inOut",
      scale: false,
      stagger: 0.02,
      onEnter: (elements) => {
        return gsap.fromTo(elements, 
          { opacity: 0, x: 40 },
          { opacity: 1, x: 0, duration: 0.7, ease: "power2.out" }
        );
      },
      onComplete: () => {
        if (safetyTimerRef.current) {
          clearTimeout(safetyTimerRef.current);
          safetyTimerRef.current = null;
        }
        isAnimatingRef.current = false;
        setFlipState(null);
        setTargetFlipId(null);
      }
    });

    // Masked Typography Reveal
    const tl = gsap.timeline();
    gsap.set(`.text-block-${currentIndex}`, { visibility: "visible", zIndex: 10 });
    gsap.set(`.text-block-${prevIndex}`, { zIndex: 5 });

    tl.to(`.text-block-${prevIndex} .text-line`, {
      yPercent: -100,
      opacity: 0,
      duration: 0.4,
      ease: "power3.inOut",
    }, 0);

    tl.fromTo(`.text-block-${currentIndex} .text-line`, 
      { yPercent: 100, opacity: 0 },
      {
        yPercent: 0,
        opacity: 1,
        duration: 0.6,
        ease: "power3.out",
      }, 
      0
    );

    tl.set(`.text-block-${prevIndex}`, { visibility: "hidden" });

  }, { dependencies: [currentIndex], scope: containerRef });

  const prevSlide = slides[prevIndexRef.current] || slides[0];

  return (
    <section ref={containerRef} className="relative w-full h-[100dvh] md:h-screen overflow-hidden bg-black font-dm-sans">
      
      {/* 1. Ghost Background Layer (Previous slide poster visible underneath while new card expands over it) */}
      <div className="ghost-bg absolute inset-0 z-0 pointer-events-none opacity-0 overflow-hidden bg-black">
        {getEffectivePoster(prevSlide) && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={getEffectivePoster(prevSlide) || prevSlide?.image}
            alt=""
            className="absolute inset-0 w-full h-full object-cover pointer-events-none z-0"
            loading="eager"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/50 z-10 pointer-events-none" />
      </div>

      {/* 2. Main Background Layer: The Expanding Card (Morphs from thumbnail position to full screen) */}
      <div className="absolute inset-0 z-[1] pointer-events-none overflow-hidden" id="bg-layer">
        <div 
          key={activeSlide.id}
          data-flip-id={targetFlipId || activeSlide.id}
          className="bg-expanding absolute inset-0 w-full h-full will-change-[transform,border-radius] rounded-none translate-z-0 overflow-hidden bg-black"
        >
          {getEffectivePoster(activeSlide) && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={getEffectivePoster(activeSlide) || activeSlide?.image}
              alt=""
              className="absolute inset-0 w-full h-full object-cover pointer-events-none z-0"
              loading="eager"
            />
          )}
          {activeSlide?.video && (
            <DirectVideo
              key={`active-video-${activeSlide.id}`}
              videoRef={activeVideoRef}
              src={heroReady ? activeSlide.video : ""}
              poster={getEffectivePoster(activeSlide) || activeSlide?.image}
              autoPlay={isInView}
              preload="auto"
              onPlaying={() => setIsActivePlaying(true)}
              className="relative z-[1]"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/50 z-10 pointer-events-none" />
        </div>
      </div>

      {/* Targeted one-by-one preloader: loads only the NEXT video while the current video is playing */}
      {shouldPreloadNext && nextSlideToPreload && (
        <div className="absolute opacity-0 pointer-events-none w-0 h-0 overflow-hidden" aria-hidden="true">
          <video
            key={`preload-${nextSlideToPreload.id}-${nextSlideToPreload.video}`}
            src={nextSlideToPreload.video}
            preload="auto"
            muted
            playsInline
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="absolute inset-0 z-20 flex flex-col justify-end px-4 sm:px-8 md:px-12 lg:px-14 xl:px-16 pb-4 sm:pb-6 lg:pb-7 pointer-events-none">
        
        {/* Middle Row: Title & Thumbnails */}
        <div className="flex flex-col lg:flex-row w-full gap-3 sm:gap-5 lg:gap-6 xl:gap-8 items-start lg:items-end mb-2 sm:mb-3">
          
          {/* Left Block: Title & CTA */}
          <div className="w-full lg:w-[38%] xl:w-[35%] flex flex-col justify-end pointer-events-auto shrink-0 relative">
            
            {/* Absolute positioning wrapper for text blocks to allow cross-fading */}
            <div className="relative w-full h-[75px] sm:h-[100px] md:h-[120px] lg:h-[150px] xl:h-[160px] min-h-[75px] sm:min-h-[100px] md:min-h-[120px] lg:min-h-[150px] xl:min-h-[160px] mb-2 sm:mb-3">
              {slides.map((slide, i) => (
                <div 
                  key={`text-${slide.id}`}
                  className={`text-block-${i} absolute bottom-0 left-0 w-full ${i === currentIndex ? 'visible' : 'invisible'}`}
                >
                  <div className="overflow-hidden">
                    <h3 
                      className="text-line text-white font-schibsted-grotesk font-medium text-[24px] sm:text-[32px] md:text-[38px] lg:text-[37px] xl:text-[48px] leading-[105%] tracking-[-0.05em] drop-shadow-lg opacity-100 whitespace-pre-line pb-1 sm:pb-2 rich-text-content"
                      style={{
                        fontFamily: "var(--font-schibsted-grotesk), sans-serif",
                        fontWeight: 500,
                        lineHeight: "105%",
                        letterSpacing: "-0.05em",
                      }}
                      dangerouslySetInnerHTML={{ __html: formatRichText(slide.title) }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* CTA Button */}
            <div className="shrink-0 overflow-hidden mb-1 sm:mb-2 lg:mb-3">
              <Button 
                href={activeSlide?.ctaLink || activeSlide?.cta_link || "/services"}
                variant="outline-light"
                size="md"
                html={activeSlide?.cta || "Explore Service"}
              />
            </div>
          </div>

          {/* Right Block: Thumbnail Carousel Track (Swipeable & Draggable Infinite Loop) */}
          <div 
            ref={trackScrollRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUpOrLeave}
            onMouseLeave={handleMouseUpOrLeave}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onScroll={handleScroll}
            className={`w-full lg:flex-1 flex flex-col pointer-events-auto overflow-x-auto no-scrollbar h-[115px] sm:h-[145px] md:h-[165px] lg:h-[190px] xl:h-[215px] shrink-0 touch-pan-x select-none ${
              isDraggingState ? "cursor-grabbing" : "cursor-grab"
            }`}
            style={{
              WebkitOverflowScrolling: "touch",
            }}
          >
            {/* The carousel track */}
            <div className="thumb-track flex gap-2.5 sm:gap-3.5 lg:gap-4 xl:gap-5 pr-6 sm:pr-8 lg:pr-14 pb-1 h-full items-center w-max">
              {loopedThumbnails.map((item) => (
                <div
                  key={item.uniqueKey}
                  data-flip-id={item.uniqueKey}
                  onClick={() => {
                    if (hasDraggedRef.current) return;
                    performTransition(item.originalIndex, item.uniqueKey);
                  }}
                  className="slide-card relative w-[110px] h-[110px] sm:w-[140px] sm:h-[140px] md:w-[160px] md:h-[160px] lg:w-[185px] lg:h-[185px] xl:w-[210px] xl:h-[210px] rounded-[10px] sm:rounded-[14px] lg:rounded-[16px] overflow-hidden cursor-pointer group shadow-2xl flex-shrink-0 will-change-[transform,border-radius] translate-z-0 bg-neutral-900 select-none"
                >
                  {/* Crisp Cover Image */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={getEffectivePoster(item.slide) || item.slide.image || "https://images.unsplash.com/photo-1579227114347-15d08fc37cae?q=80&w=800&auto=format&fit=crop"}
                    alt={stripHtmlAndEntities(item.slide.shortTitle || item.slide.title)}
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out pointer-events-none select-none"
                    loading="eager"
                    draggable={false}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent pointer-events-none" />
                  
                  {/* Bottom-left aligned text in cards */}
                  <div className="absolute bottom-2 sm:bottom-3.5 left-2 sm:left-3.5 right-2 sm:right-3 flex flex-col gap-0.5 sm:gap-1 pointer-events-none z-10 select-none">
                    <div className="text-white/80 text-[10px] sm:text-[11px] lg:text-[12px] font-semibold">
                      {String(item.originalIndex + 1).padStart(2, '0')}
                    </div>
                    <div 
                      className="text-white font-semibold text-[12px] sm:text-[13px] lg:text-[15px] xl:text-[15.5px] leading-tight line-clamp-2 rich-text-content"
                      dangerouslySetInnerHTML={{ __html: formatRichText(item.slide.shortTitle) }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
          
        </div>

        {/* Bottom Row: Progress Bar & Arrows */}
        <div className="flex w-full gap-3 sm:gap-5 lg:gap-6 xl:gap-8 items-center pointer-events-auto relative pt-1.5 sm:pt-3 lg:pt-4 border-t border-transparent">
           
           {/* Left Spacer to align progress bar with Right Block */}
           <div className="w-full lg:w-[38%] xl:w-[35%] shrink-0 hidden lg:block"></div>

           {/* Center Progress Bar aligned exactly with the cards */}
           <div className="flex-1 flex items-center gap-2.5 sm:gap-4 text-white/90 text-[13px] sm:text-[14px] lg:text-[15.5px] xl:text-[16px]">
              <span className="font-semibold tracking-wide">{String(currentIndex + 1).padStart(2, '0')}</span>
              <div className="flex-1 max-w-[440px] h-[2px] bg-white/20 relative rounded-full overflow-hidden">
                 <div 
                    className="absolute top-0 left-0 h-full bg-white rounded-full transition-all duration-[900ms]" 
                    style={{ 
                      width: `${((currentIndex + 1) / slides.length) * 100}%`,
                      transitionTimingFunction: "cubic-bezier(0.77, 0, 0.175, 1)"
                    }}
                 />
              </div>
              <span className="font-semibold tracking-wide">{String(slides.length).padStart(2, '0')}</span>
           </div>

           {/* Arrows on the right */}
           <div className="flex gap-1.5 sm:gap-2 shrink-0">
              <button 
                onClick={handlePrev} 
                className="w-8 h-8 sm:w-10 sm:h-10 lg:w-11 lg:h-11 border border-white/40 flex items-center justify-center text-white hover:bg-white/20 transition-all rounded-[8px] sm:rounded-[10px] backdrop-blur-md active:scale-95 cursor-pointer"
                aria-label="Previous slide"
              >
                 <ArrowLeft size={16} className="sm:w-4 sm:h-4 lg:w-5 lg:h-5" strokeWidth={1.5} />
              </button>
              <button 
                onClick={handleNext} 
                className="w-8 h-8 sm:w-10 sm:h-10 lg:w-11 lg:h-11 border border-white/40 flex items-center justify-center text-white hover:bg-white/20 transition-all rounded-[8px] sm:rounded-[10px] backdrop-blur-md active:scale-95 cursor-pointer"
                aria-label="Next slide"
              >
                 <ArrowRight size={16} className="sm:w-4 sm:h-4 lg:w-5 lg:h-5" strokeWidth={1.5} />
              </button>
           </div>
        </div>

      </div>
    </section>
  );
}
