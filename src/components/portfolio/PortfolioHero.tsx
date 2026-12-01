"use client";

import { formatRichText } from "@/lib/text/richText";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import UniversalVideoPlayer from "@/components/media/UniversalVideoPlayer";
import { isDirectVideoFile } from "@/lib/media/video";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP);
}

export interface HeroProject {
  id: number;
  title: string;
  alt?: string;
  description: string;
  videoUrl?: string;
  vimeoEmbedUrl?: string;
  thumbnail: string;
  thumbnailAlt?: string;
}

export const LOCAL_HERO_THUMBS: Record<number, string> = {
  1: "/images/portfolio/hero-thumb-1.webp",
  2: "/images/portfolio/hero-thumb-2.webp",
  3: "/images/portfolio/hero-thumb-3.webp",
  4: "/images/portfolio/hero-thumb-4.webp",
  5: "/images/portfolio/hero-thumb-5.webp",
};

export const HERO_PROJECTS: HeroProject[] = [
  {
    id: 1,
    title: "Brand Storytelling",
    description:
      "We transform bold ideas into cinematic visuals that captivate and convert. From concept to final cut, your story deserves to be seen in full definition.",
    videoUrl: "https://player.vimeo.com/progressive_redirect/playback/1237202703/rendition/1080p/file.mp4%20%281080p%29.mp4?loc=external&signature=f4e1ace8fa435871988563e8e256579d6bf345ba9f504913beb44d4728f5d965",
    thumbnail: "/images/portfolio/hero-thumb-1.webp",
  },
  {
    id: 2,
    title: "Commercial Production",
    description:
      "Dynamic urban activations and immersive multimedia experiences that engage communities and elevate brand awareness across the region.",
    videoUrl: "https://player.vimeo.com/progressive_redirect/playback/1234629469/rendition/1080p/file.mp4%20%281080p%29.mp4?loc=external&signature=0bf3cd0ca68f980aae9e7cfc5deabbf36bdcf10e433935069f0cfea881a79607",
    thumbnail: "/images/portfolio/hero-thumb-2.webp",
  },
  {
    id: 3,
    title: "Event Highlights",
    description:
      "Precision-captured aerial spectacles and defense event coverage showcasing cutting-edge innovation and high-speed maneuvers.",
    videoUrl: "https://player.vimeo.com/progressive_redirect/playback/1202810017/rendition/1080p/file.mp4%20%281080p%29.mp4?loc=external&signature=cb723608e2706f4d7f921de0ff0dc55d7144668c4adbe7622ba8ec8b10398854",
    thumbnail: "/images/portfolio/hero-thumb-3.webp",
  },
  {
    id: 4,
    title: "Creative Visuals",
    description:
      "World-class architectural exhibition visual production and interactive lighting installations for premier global summits.",
    videoUrl: "https://player.vimeo.com/progressive_redirect/playback/1237202609/rendition/1080p/file.mp4%20%281080p%29.mp4?loc=external&signature=ff53ff69e141d685c170a500f2498a3017a56db5d5afabfd8e2aa2864ab5f9db",
    thumbnail: "/images/portfolio/hero-thumb-4.webp",
  },
  {
    id: 5,
    title: "Cinematic Showcase",
    description:
      "Captivating documentary cinematography and grand-scale stage productions capturing every monumental moment in breathtaking detail.",
    videoUrl: "https://player.vimeo.com/progressive_redirect/playback/1237202299/rendition/1080p/file.mp4%20%281080p%29.mp4?loc=external&signature=581357343b2c36aeebcd521fb327a9a9a3b9ba8c7756fd95262684e33c7a205b",
    thumbnail: "/images/portfolio/hero-thumb-5.webp",
  },
];

interface PortfolioHeroProps {
  data?: {
    projects?: HeroProject[];
  };
}

export default function PortfolioHero({ data }: PortfolioHeroProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const projectList =
    data?.projects && Array.isArray(data.projects) && data.projects.length > 0
      ? data.projects
      : HERO_PROJECTS;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [virtualIndex, setVirtualIndex] = useState(0);
  const [isJumping, setIsJumping] = useState(false);
  const [playbackProgress, setPlaybackProgress] = useState(0);
  const [stepWidth, setStepWidth] = useState(0);
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);

  const carouselContainerRef = useRef<HTMLDivElement>(null);

  // Use the thumbnail saved in admin; fall back to local WebP only when none is set
  const getEffectivePoster = useCallback((proj?: HeroProject) => {
    if (!proj) return "/images/portfolio/hero-thumb-1.webp";
    const raw = proj.thumbnail || "";
    if (raw && !raw.includes("unsplash.com")) return raw;
    return (proj.id ? LOCAL_HERO_THUMBS[proj.id] : "") || "/images/portfolio/hero-thumb-1.webp";
  }, []);

  // Alt text saved in admin for the project whose thumbnail is currently shown
  const getPosterAlt = (posterUrl?: string) =>
    (posterUrl && projectList.find((p) => getEffectivePoster(p) === posterUrl)?.thumbnailAlt) || "";

  // Dual-Layer Ping-Pong State for 0ms Zero-Flash Seamless Video Crossfade
  const [activeLayer, setActiveLayer] = useState<"A" | "B">("A");
  const [layerAVideo, setLayerAVideo] = useState<string>(
    () => projectList[0]?.videoUrl || projectList[0]?.vimeoEmbedUrl || ""
  );
  const [layerAPoster, setLayerAPoster] = useState<string>(
    () => getEffectivePoster(projectList[0]) || projectList[0]?.thumbnail || "/images/portfolio/hero-thumb-1.webp"
  );
  const [layerBVideo, setLayerBVideo] = useState<string>("");
  const [layerBPoster, setLayerBPoster] = useState<string>("");

  const prevIndexRef = useRef<number>(0);
  const isAnimatingRef = useRef(false);
  const isVisibleRef = useRef(true);

  const videoRefA = useRef<HTMLVideoElement>(null);
  const videoRefB = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (data?.projects && Array.isArray(data.projects) && data.projects.length > 0) {
      const firstVid = data.projects[0]?.videoUrl || data.projects[0]?.vimeoEmbedUrl || "";
      const firstPoster = getEffectivePoster(data.projects[0]) || "/images/portfolio/hero-thumb-1.webp";
      if (!layerAVideo && !layerBVideo) {
        setLayerAVideo(firstVid);
        setLayerAPoster(firstPoster);
      }
    }
  }, [data?.projects, layerAVideo, layerBVideo, getEffectivePoster]);

  const safeCurrentIndex = Math.min(currentIndex, Math.max(0, projectList.length - 1));
  const activeProject = projectList[safeCurrentIndex] || projectList[0];
  const activeVideoUrl = activeProject?.videoUrl || activeProject?.vimeoEmbedUrl || "";

  // Preload ONLY the next video one by one while current video is active
  const nextProjectIndex = (safeCurrentIndex + 1) % projectList.length;
  const nextProjectToPreload = projectList.length > 1 ? projectList[nextProjectIndex] : null;

  // Repeated items array for smooth continuous conveyor display
  const repeatedItems = [
    ...projectList,
    ...projectList,
    ...projectList,
    ...projectList,
  ];

  // Measure card step width dynamically
  useEffect(() => {
    const updateMetrics = () => {
      if (!carouselContainerRef.current) return;
      const firstCard = carouselContainerRef.current.querySelector<HTMLElement>(".carousel-card-item");
      if (firstCard) {
        const cardRect = firstCard.getBoundingClientRect();
        const parentStyle = window.getComputedStyle(firstCard.parentElement || firstCard);
        const gap = parseFloat(parentStyle.columnGap || parentStyle.gap || "16") || 16;
        setStepWidth(cardRect.width + gap);
      }
    };

    updateMetrics();
    window.addEventListener("resize", updateMetrics, { passive: true });
    const timer = setTimeout(updateMetrics, 150);
    return () => {
      window.removeEventListener("resize", updateMetrics);
      clearTimeout(timer);
    };
  }, [projectList.length]);

  const performTransition = useCallback((newIndex: number, stepOffset?: number) => {
    if (isAnimatingRef.current || (newIndex === safeCurrentIndex && stepOffset === undefined) || projectList.length <= 1) return;
    
    isAnimatingRef.current = true;
    prevIndexRef.current = safeCurrentIndex;
    setPlaybackProgress(0);

    const nextProject = projectList[newIndex];
    const nextVideo = nextProject?.videoUrl || nextProject?.vimeoEmbedUrl || "";
    const nextPoster = getEffectivePoster(nextProject) || nextProject?.thumbnail || "/images/portfolio/hero-thumb-1.webp";

    if (activeLayer === "A") {
      setLayerBVideo(nextVideo);
      setLayerBPoster(nextPoster);
      setActiveLayer("B");
    } else {
      setLayerAVideo(nextVideo);
      setLayerAPoster(nextPoster);
      setActiveLayer("A");
    }

    const calculatedStep = stepOffset !== undefined
      ? stepOffset
      : (newIndex - safeCurrentIndex + projectList.length) % projectList.length;

    setVirtualIndex((prev) => prev + calculatedStep);
    setCurrentIndex(newIndex);
  }, [safeCurrentIndex, projectList, activeLayer, getEffectivePoster]);

  const handleNext = useCallback(() => {
    if (projectList.length <= 1) return;
    const n = projectList.length;
    const lead = ((virtualIndex % n) + n) % n;
    const next = (safeCurrentIndex + 1) % n;
    performTransition(next, (next - lead + n) % n);
  }, [safeCurrentIndex, virtualIndex, projectList.length, performTransition]);

  const handlePrev = useCallback(() => {
    if (projectList.length <= 1) return;
    const n = projectList.length;
    const lead = ((virtualIndex % n) + n) % n;
    const prev = (safeCurrentIndex - 1 + n) % n;
    performTransition(prev, -((lead - prev + n) % n));
  }, [safeCurrentIndex, virtualIndex, projectList.length, performTransition]);

  const handleTransitionEnd = () => {
    if (virtualIndex >= projectList.length * 2) {
      setIsJumping(true);
      setVirtualIndex((prev) => prev - projectList.length);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setIsJumping(false);
        });
      });
    } else if (virtualIndex < 0) {
      setIsJumping(true);
      setVirtualIndex((prev) => prev + projectList.length);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setIsJumping(false);
        });
      });
    }
  };

  // Swipe / drag support for the thumbnail strip
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartXRef = useRef<number | null>(null);
  const dragPointerIdRef = useRef<number | null>(null);
  const hasDraggedRef = useRef(false);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (projectList.length <= 1) return;
    dragStartXRef.current = e.clientX;
    dragPointerIdRef.current = e.pointerId;
    hasDraggedRef.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null) return;
    const dx = e.clientX - dragStartXRef.current;
    if (!hasDraggedRef.current) {
      if (Math.abs(dx) < 6) return;
      hasDraggedRef.current = true;
      setIsDragging(true);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {}
    }
    setDragX(dx);
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null) return;
    const dx = e.clientX - dragStartXRef.current;
    const wasDragging = hasDraggedRef.current;
    dragStartXRef.current = null;
    if (dragPointerIdRef.current !== null) {
      try {
        e.currentTarget.releasePointerCapture(dragPointerIdRef.current);
      } catch {}
      dragPointerIdRef.current = null;
    }
    setIsDragging(false);
    setDragX(0);
    if (!wasDragging) return;
    // Swallow the click that follows a drag
    setTimeout(() => {
      hasDraggedRef.current = false;
    }, 50);

    const n = projectList.length;
    // Swiping only pans the strip; the hero video changes on card click
    const steps = stepWidth > 0 ? Math.max(-n, Math.min(n, Math.round(-dx / stepWidth))) : 0;
    if (steps !== 0) {
      setVirtualIndex((prev) => prev + steps);
    }
  };

  const handleNextRef = useRef(handleNext);
  handleNextRef.current = handleNext;

  // Viewport Intersection Observer: detect when section is visible
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisibleRef.current = entry.isIntersecting;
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

  // Ensure active video is playing as soon as mounted or layer switches
  useEffect(() => {
    const vid = activeLayer === "A" ? videoRefA.current : videoRefB.current;
    if (vid) {
      vid.defaultMuted = true;
      vid.muted = true;
      vid.playsInline = true;
      vid.play().catch(() => {});
    }
  }, [activeLayer, layerAVideo, layerBVideo]);

  // Global user interaction resume fallback
  useEffect(() => {
    const resumePlay = () => {
      const vid = activeLayer === "A" ? videoRefA.current : videoRefB.current;
      if (vid && vid.paused) {
        vid.play().catch(() => {});
      }
    };
    window.addEventListener("pointerdown", resumePlay, { passive: true, once: true });
    window.addEventListener("touchstart", resumePlay, { passive: true, once: true });
    window.addEventListener("scroll", resumePlay, { passive: true, once: true });
    return () => {
      window.removeEventListener("pointerdown", resumePlay);
      window.removeEventListener("touchstart", resumePlay);
      window.removeEventListener("scroll", resumePlay);
    };
  }, [activeLayer]);

  // Video-based 20s playback timer: advances only after 20 seconds of actual video playback
  useEffect(() => {
    if (isVideoModalOpen || projectList.length <= 1) return;

    const TARGET_PLAY_SECONDS = 20.0;
    const SAFETY_MAX_WALL_SECONDS = 60.0;

    let accumulatedPlaySeconds = 0;
    let lastPerformanceTime = performance.now();
    let lastVideoTime: number | null = null;
    let isVideoActuallyAdvancing = false;
    let wallClockSafetySeconds = 0;

    const timer = setInterval(() => {
      if (isVideoModalOpen || !isVisibleRef.current || (typeof document !== "undefined" && document.hidden) || isAnimatingRef.current) {
        lastPerformanceTime = performance.now();
        return;
      }

      const now = performance.now();
      const deltaRealSeconds = (now - lastPerformanceTime) / 1000;
      lastPerformanceTime = now;
      wallClockSafetySeconds += deltaRealSeconds;

      const activeVideo = activeLayer === "A" ? videoRefA.current : videoRefB.current;

      if (activeVideo) {
        const curTime = activeVideo.currentTime;
        const isMediaPlaying = !activeVideo.paused && !activeVideo.ended && !activeVideo.seeking && activeVideo.readyState >= 2;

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
        if (deltaRealSeconds > 0 && deltaRealSeconds < 0.5) {
          accumulatedPlaySeconds += deltaRealSeconds;
        }
      }

      if (accumulatedPlaySeconds >= TARGET_PLAY_SECONDS || wallClockSafetySeconds >= SAFETY_MAX_WALL_SECONDS) {
        clearInterval(timer);
        isAnimatingRef.current = false;
        handleNextRef.current();
      } else {
        setPlaybackProgress(Math.min(100, Math.max(0, (accumulatedPlaySeconds / TARGET_PLAY_SECONDS) * 100)));
      }
    }, 50);

    return () => {
      clearInterval(timer);
    };
  }, [safeCurrentIndex, activeLayer, isVideoModalOpen, projectList.length]);

  // GSAP 0ms Zero-Flash Crossfade Animation
  useGSAP(() => {
    if (activeLayer === "B") {
      gsap.fromTo(
        ".layer-b-video",
        { opacity: 0, zIndex: 10 },
        { 
          opacity: 1, 
          zIndex: 10, 
          duration: 0.8, 
          ease: "power2.inOut",
          onComplete: () => {
            isAnimatingRef.current = false;
          }
        }
      );
      gsap.set(".layer-a-video", { opacity: 1, zIndex: 5 });
    } else {
      gsap.fromTo(
        ".layer-a-video",
        { opacity: 0, zIndex: 10 },
        { 
          opacity: 1, 
          zIndex: 10, 
          duration: 0.8, 
          ease: "power2.inOut",
          onComplete: () => {
            isAnimatingRef.current = false;
          }
        }
      );
      gsap.set(".layer-b-video", { opacity: 1, zIndex: 5 });
    }
  }, { dependencies: [activeLayer, layerAVideo, layerBVideo], scope: containerRef });

  return (
    <section ref={containerRef} className="relative w-full h-[100svh] h-[100dvh] max-h-[100dvh] bg-black text-white pt-[58px] sm:pt-[76px] md:pt-[84px] pb-2.5 sm:pb-5 md:pb-6 overflow-hidden flex flex-col justify-between">
      <div className="w-full h-full px-3.5 sm:px-8 md:px-[50px] flex flex-col justify-between min-h-0">
        {/* ── Main Featured Hero Card ── */}
        <div className="relative flex-1 w-full min-h-0 rounded-[10px] sm:rounded-[11.5px] overflow-hidden group shadow-2xl bg-neutral-950 mb-2 sm:mb-4">
          {/* Background Video (Dual Persistent Fullscreen Native Video Layers with Universal Video Player) */}
          <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none flex items-center justify-center bg-black">
            {/* Layer A */}
            <div className="layer-a-video absolute inset-0 w-full h-full opacity-100 z-10 transform-gpu overflow-hidden bg-neutral-950">
              {layerAVideo && (activeLayer === "A" || isAnimatingRef.current) ? (
                <UniversalVideoPlayer
                  src={layerAVideo}
                  poster={layerAPoster}
                  posterAlt={getPosterAlt(layerAPoster)}
                  variant="background"
                  autoPlay={true}
                  muted={true}
                  loop={true}
                  playsInline={true}
                  preload="metadata"
                  className="w-full h-full object-cover"
                  videoRef={videoRefA}
                />
              ) : layerAPoster ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={layerAPoster}
                  alt={getPosterAlt(layerAPoster)}
                  className="absolute inset-0 w-full h-full object-cover pointer-events-none z-0"
                  loading="eager"
                  decoding="sync"
                  // @ts-ignore
                  fetchPriority="high"
                />
              ) : null}
            </div>

            {/* Layer B */}
            <div className="layer-b-video absolute inset-0 w-full h-full opacity-0 z-5 transform-gpu overflow-hidden bg-neutral-950">
              {layerBVideo && (activeLayer === "B" || isAnimatingRef.current) ? (
                <UniversalVideoPlayer
                  src={layerBVideo}
                  poster={layerBPoster}
                  posterAlt={getPosterAlt(layerBPoster)}
                  variant="background"
                  autoPlay={true}
                  muted={true}
                  loop={true}
                  playsInline={true}
                  preload="metadata"
                  className="w-full h-full object-cover"
                  videoRef={videoRefB}
                />
              ) : layerBPoster ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={layerBPoster}
                  alt={getPosterAlt(layerBPoster)}
                  className="absolute inset-0 w-full h-full object-cover pointer-events-none z-0"
                  loading="eager"
                  decoding="sync"
                  // @ts-ignore
                  fetchPriority="high"
                />
              ) : null}
            </div>
          </div>

          {/* Targeted one-by-one preloader: loads only the NEXT video while current video is active */}
          {Boolean(nextProjectToPreload?.videoUrl || nextProjectToPreload?.vimeoEmbedUrl) && isDirectVideoFile(nextProjectToPreload?.videoUrl || nextProjectToPreload?.vimeoEmbedUrl || "") && (
            <div className="absolute opacity-0 pointer-events-none w-0 h-0 overflow-hidden" aria-hidden="true">
              <video
                key={`preload-${nextProjectToPreload?.id}-${nextProjectToPreload?.videoUrl || nextProjectToPreload?.vimeoEmbedUrl}`}
                src={nextProjectToPreload?.videoUrl || nextProjectToPreload?.vimeoEmbedUrl}
                preload="metadata"
                muted
                playsInline
              />
            </div>
          )}

          {/* Subtle reduced-intensity gradient overlays */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/20 to-transparent pointer-events-none z-[15]" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/40 via-transparent to-transparent pointer-events-none z-[15]" />

          {/* Card Content Overlay */}
          <div className="relative z-20 w-full h-full flex flex-col justify-end p-4 sm:p-7 md:p-10 pb-4 sm:pb-6 md:pb-8 pointer-events-none">
            {/* Project Title */}
            <h1
              key={`title-${activeProject.id}`}
              className="font-schibsted-grotesk font-semibold text-[26px] sm:text-[40px] md:text-[50px] lg:text-[60px] leading-[120%] tracking-[-0.04em] text-white drop-shadow-md mb-1.5 sm:mb-2 md:mb-3 max-w-[650px] transition-all duration-300 pointer-events-auto"
              style={{
                fontFamily: "var(--font-schibsted-grotesk), sans-serif",
                fontWeight: 600,
                lineHeight: "120%",
                letterSpacing: "-0.04em",
              }}
              dangerouslySetInnerHTML={{ __html: formatRichText(activeProject.title) }}
            />

            {/* Description */}
            <div
              key={`desc-${activeProject.id}`}
              className="font-schibsted-grotesk font-normal text-[13px] sm:text-sm md:text-[15px] leading-snug md:leading-[1.25] tracking-[-0.03em] text-white/90 max-w-[420px] mb-3 sm:mb-4 md:mb-5 transition-all duration-300 pointer-events-auto line-clamp-2 sm:line-clamp-3 md:line-clamp-none"
              dangerouslySetInnerHTML={{ __html: formatRichText(activeProject.description) }}
            />

            {/* View Full Video Button */}
            <button
              onClick={() => setIsVideoModalOpen(true)}
              className="group/btn inline-flex items-center justify-center gap-2 w-[140px] sm:w-[172px] h-[34px] sm:h-[40px] bg-white/20 hover:bg-white/30 backdrop-blur-md rounded-[8px] sm:rounded-[10px] shadow-[0px_1.24px_9px_rgba(0,0,0,0.1)] transition-all duration-300 cursor-pointer active:scale-95 z-20 pointer-events-auto"
            >
              <Image
                src="/images/play-icon.png"
                alt="Play"
                width={18}
                height={18}
                className="w-4 h-4 sm:w-5 sm:h-5 object-contain group-hover/btn:scale-110 transition-transform"
              />
              <span className="font-manrope font-semibold text-[14px] sm:text-[14.5px] text-white tracking-[-0.02em]">
                View full video
              </span>
            </button>
          </div>
        </div>

        {/* ── 5 Interactive Conveyor Thumbnails Carousel ── */}
        <div
          ref={carouselContainerRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          className={`group/carousel relative w-full overflow-hidden select-none flex-shrink-0 py-1 touch-pan-y ${
            isDragging ? "cursor-grabbing" : "cursor-grab"
          }`}
        >
          {/* Selection spotlight frame at slot 0 */}
          <div className="absolute top-1 left-0 z-20 pointer-events-none w-[calc((100%-20px)/2.5)] sm:w-[calc((100%-28px)/3)] md:w-[calc((100%-48px)/4)] lg:w-[calc((100%-64px)/5)] h-[95px] sm:h-[120px] md:h-[135px] lg:h-[150px] rounded-[6px] shadow-[0_0_20px_rgba(0,0,0,0.5)] overflow-hidden" />

          {/* Left Arrow Button */}
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous project"
            className="absolute left-2 top-1/2 -translate-y-1/2 z-30 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-black/70 hover:bg-black/95 border border-white/20 text-white flex items-center justify-center transition-all opacity-0 group-hover/carousel:opacity-100 cursor-pointer shadow-xl active:scale-95 hover:scale-105"
          >
            <ChevronLeft className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
          </button>

          {/* Right Arrow Button */}
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next project"
            className="absolute right-2 top-1/2 -translate-y-1/2 z-30 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-black/70 hover:bg-black/95 border border-white/20 text-white flex items-center justify-center transition-all opacity-0 group-hover/carousel:opacity-100 cursor-pointer shadow-xl active:scale-95 hover:scale-105"
          >
            <ChevronRight className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
          </button>

          {/* Sliding Conveyor Track */}
          <div
            onTransitionEnd={handleTransitionEnd}
            className="flex gap-2.5 sm:gap-3.5 md:gap-4 w-full will-change-transform"
            style={{
              transform: `translate3d(${dragX - virtualIndex * stepWidth}px, 0px, 0px)`,
              transition: isJumping || isDragging ? "none" : "transform 0.65s cubic-bezier(0.25, 1, 0.5, 1)",
            }}
          >
            {repeatedItems.map((project, idx) => {
              const realIndex = idx % projectList.length;
              const posterSrc = getEffectivePoster(project) || (project.id ? LOCAL_HERO_THUMBS[project.id] : "") || "/images/portfolio/hero-thumb-1.webp";
              const isSpotlight = realIndex === safeCurrentIndex;
              const isInitialVisible = idx < projectList.length;
              return (
                <button
                  key={`thumb-${project.id}-${idx}`}
                  type="button"
                  onClick={() => {
                    if (hasDraggedRef.current) return;
                    performTransition(realIndex, idx - virtualIndex);
                  }}
                  draggable={false}
                  className={`carousel-card-item group relative flex-shrink-0 w-[calc((100%-20px)/2.5)] sm:w-[calc((100%-28px)/3)] md:w-[calc((100%-48px)/4)] lg:w-[calc((100%-64px)/5)] h-[95px] sm:h-[120px] md:h-[135px] lg:h-[150px] rounded-[6px] overflow-hidden text-left cursor-pointer focus:outline-none bg-[#101b22] transition-all duration-300 active:scale-95 ${
                    isSpotlight ? "opacity-100" : "opacity-75 hover:opacity-100"
                  }`}
                >
                  {/* Base Thumbnail Image (Full Color, Synchronous Immediate Paint) */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={posterSrc}
                    alt={project.alt ? project.alt : project.title ? project.title.replace(/<[^>]*>/g, "") : "Hero Project"}
                    className="absolute inset-0 w-full h-full min-w-full min-h-full object-cover grayscale-0 transition-transform duration-500 group-hover:scale-105 pointer-events-none"
                    loading={isInitialVisible ? "eager" : "lazy"}
                    decoding={isInitialVisible ? "sync" : "async"}
                    // @ts-ignore
                    fetchPriority={isInitialVisible ? "high" : "low"}
                  />

                  {/* Active Spotlight Card: Bottom Loading Progress Bar */}
                  {isSpotlight && (
                    <div className="absolute bottom-0 left-0 right-0 h-[3px] sm:h-[4px] bg-black/40 backdrop-blur-xs z-20 pointer-events-none overflow-hidden">
                      <div
                        className="h-full bg-[#267298] transition-all duration-75 ease-linear shadow-[0_0_8px_rgba(38,114,152,0.85)]"
                        style={{
                          width: `${playbackProgress}%`
                        }}
                      />
                    </div>
                  )}

                  {/* Dark gradient on non-active cards */}
                  {!isSpotlight && (
                    <div className="absolute inset-0 bg-black/25 group-hover:bg-transparent transition-colors pointer-events-none" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Video Lightbox Modal ── */}
      {isVideoModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 sm:p-6"
          onClick={() => setIsVideoModalOpen(false)}
        >
          <div
            className="relative w-full max-w-5xl bg-neutral-950 rounded-2xl overflow-hidden border border-white/10 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button
              onClick={() => setIsVideoModalOpen(false)}
              className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-black/60 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Video Player */}
            <div className="relative aspect-video w-full bg-black flex items-center justify-center">
              <UniversalVideoPlayer
                src={activeVideoUrl}
                variant="lightbox"
                controls={false}
                autoPlay={true}
                muted={false}
                loop={true}
                className="w-full h-full"
              />
            </div>

            {/* Modal Info Footer */}
            <div className="p-5 sm:p-6 bg-neutral-900/90 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div>
                <h3
                  className="font-schibsted-grotesk font-semibold text-[18px] sm:text-xl text-white rich-text-content whitespace-pre-wrap"
                  dangerouslySetInnerHTML={{ __html: formatRichText(activeProject.title) }}
                />
                <div
                  className="font-dm-sans text-[15px] sm:text-sm text-neutral-400 mt-1 rich-text-content whitespace-pre-wrap"
                  dangerouslySetInnerHTML={{ __html: formatRichText(activeProject.description) }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
