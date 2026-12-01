"use client";

import { stripHtmlAndEntities, formatInlineRichText } from "@/lib/text/richText";

import { useState, useRef, useEffect, useCallback } from "react";
import Image from "next/image";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  animate,
} from "framer-motion";
import { Play } from "lucide-react";
import Button from "@/components/ui/Button";
import ScrollRevealText from "@/components/shared/ScrollRevealText";
import { CareerStoryItem, CareersStoriesSectionData } from "@/types/careers";
import { resolveVideoSource } from "@/lib/media/video";

interface CareersStoriesProps {
  data?: CareersStoriesSectionData;
}

const DEFAULT_STORIES: CareerStoryItem[] = [
  {
    id: "story-1",
    title: "Inside Our Creative Days",
    date: "04 Sep 2026",
    image: "/images/blog/detail/people.jpg",
    category: "Culture",
    videoUrl: "https://www.instagram.com/lifeatpixelogik/",
    link: "https://www.instagram.com/lifeatpixelogik/",
  },
  {
    id: "story-2",
    title: "On Set with High-End Productions",
    date: "28 Aug 2026",
    image: "/images/blog/detail/bts-crew.jpg",
    category: "Production",
    videoUrl: "https://www.instagram.com/lifeatpixelogik/",
    link: "https://www.instagram.com/lifeatpixelogik/",
  },
  {
    id: "story-3",
    title: "Crafting Cinematic Stories",
    date: "19 Aug 2026",
    image: "/images/blog/detail/bts-camera.jpg",
    category: "Cinematography",
    videoUrl: "https://www.instagram.com/lifeatpixelogik/",
    link: "https://www.instagram.com/lifeatpixelogik/",
  },
  {
    id: "story-4",
    title: "Studio Workshops & Innovation",
    date: "08 Aug 2026",
    image: "/images/blog/detail/bts-studio.jpg",
    category: "Studio Life",
    videoUrl: "https://www.instagram.com/lifeatpixelogik/",
    link: "https://www.instagram.com/lifeatpixelogik/",
  },
  {
    id: "story-5",
    title: "Post-Production & Color Mastery",
    date: "25 Jul 2026",
    image: "/images/blog/detail/bts-monitor.jpg",
    category: "Post Production",
    videoUrl: "https://www.instagram.com/lifeatpixelogik/",
    link: "https://www.instagram.com/lifeatpixelogik/",
  },
];

/* Exact pixel cube watermark pattern on left side from Figma */
function FigmaPixelWatermarkLeft() {
  return (
    <div className="absolute top-[38%] -translate-y-1/2 left-0 w-[84px] sm:w-[105px] md:w-[126px] pointer-events-none select-none z-0">
      <svg
        viewBox="0 0 126 189"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-auto"
      >
        <rect x="0" y="0" width="63" height="63" fill="#FFFFFF" fillOpacity="0.10" />
        <rect x="63" y="63" width="63" height="63" fill="#FFFFFF" fillOpacity="0.10" />
        <rect x="0" y="126" width="63" height="63" fill="#FFFFFF" fillOpacity="0.10" />
      </svg>
    </div>
  );
}

/* Exact pixel cube watermark pattern on right side from Figma */
function FigmaPixelWatermarkRight() {
  return (
    <div className="absolute bottom-10 right-0 w-[84px] sm:w-[105px] md:w-[126px] pointer-events-none select-none z-0">
      <svg
        viewBox="0 0 126 189"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-auto"
      >
        <rect x="63" y="0" width="63" height="63" fill="#FFFFFF" fillOpacity="0.10" />
        <rect x="0" y="63" width="63" height="63" fill="#FFFFFF" fillOpacity="0.10" />
        <rect x="63" y="126" width="63" height="63" fill="#FFFFFF" fillOpacity="0.10" />
      </svg>
    </div>
  );
}

/* Instagram Logo Icon (Clean, borderless monochrome SVG) */
function InstagramBadgeIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="w-5 h-5 sm:w-6 sm:h-6 text-white hover:text-white/80 fill-current transition-transform duration-200 group-hover/btn:scale-110 shrink-0"
    >
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
    </svg>
  );
}

function getNormalizedOffset(index: number, current: number, total: number) {
  let offset = (index - current) % total;
  if (offset > Math.floor(total / 2)) offset -= total;
  if (offset < -Math.floor(total / 2)) offset += total;
  return offset;
}

export default function CareersStories({ data }: CareersStoriesProps) {
  const title = data?.title || "Stories From Pixelogik";
  const btnText = data?.btnText || "Inside Pixelogik";
  const btnLink = data?.btnLink || "/projects";

  const rawStories =
    data?.stories && data.stories.length > 0 ? data.stories : DEFAULT_STORIES;
  const stories =
    rawStories.length >= 3
      ? rawStories
      : [...rawStories, ...DEFAULT_STORIES].slice(0, 5);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [, setDirection] = useState(1); // 1 = forward, -1 = backward
  const [isHovered, setIsHovered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isLargeScreen, setIsLargeScreen] = useState(true);

  const containerRef = useRef<HTMLDivElement>(null);
  const prevIndexRef = useRef(currentIndex);

  // Update prevIndexRef on index change
  useEffect(() => {
    prevIndexRef.current = currentIndex;
  }, [currentIndex]);

  // "Large screen" = wide viewport driven by a mouse (click side cards to switch).
  // Touch devices of any size, including iPads, use swipe gestures instead.
  useEffect(() => {
    const checkIsLargeScreen = () => {
      const isTouchPrimary = window.matchMedia("(pointer: coarse)").matches;
      setIsLargeScreen(window.innerWidth >= 768 && !isTouchPrimary);
    };

    checkIsLargeScreen();
    window.addEventListener("resize", checkIsLargeScreen);
    return () => window.removeEventListener("resize", checkIsLargeScreen);
  }, []);

  // Gesture tracking refs
  const pointerStartRef = useRef<{
    x: number;
    y: number;
    time: number;
    pointerId: number;
  } | null>(null);
  const isPointerDownRef = useRef(false);
  const isDragCommittedRef = useRef(false);
  const dragMovedRef = useRef(false);
  const axisLockedRef = useRef<"horizontal" | "vertical" | null>(null);
  const clickSuppressionTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastWheelTimeRef = useRef(0);

  // Framer Motion live drag values for smooth tactile displacement
  const dragX = useMotionValue(0);
  const deckDragX = useSpring(dragX, { stiffness: 450, damping: 35 });
  const deckDragRotate = useTransform(deckDragX, [-300, 300], [-3, 3]);

  const total = stories.length;

  const nextStory = useCallback(() => {
    setDirection(1);
    setCurrentIndex((prev) => (prev + 1) % total);
  }, [total]);

  const prevStory = useCallback(() => {
    setDirection(-1);
    setCurrentIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  const goToStory = useCallback(
    (targetIndex: number) => {
      if (targetIndex === currentIndex) return;
      const offset = getNormalizedOffset(targetIndex, currentIndex, total);
      setDirection(offset > 0 ? 1 : -1);
      setCurrentIndex(targetIndex);
    },
    [currentIndex, total]
  );

  // Automatic timed progression every 5 seconds (pauses on hover and during drag)
  useEffect(() => {
    if (isDragging || isHovered) return;
    const interval = setInterval(() => {
      nextStory();
    }, 5000);
    return () => clearInterval(interval);
  }, [isDragging, isHovered, nextStory]);

  // Clean up timer on unmount
  useEffect(() => {
    return () => {
      if (clickSuppressionTimerRef.current) {
        clearTimeout(clickSuppressionTimerRef.current);
      }
    };
  }, []);

  // Keyboard navigation (Arrow keys, ignoring typing in form inputs)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === "ArrowLeft") prevStory();
      if (e.key === "ArrowRight") nextStory();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [nextStory, prevStory]);

  // Unified Pointer Gestures (Mobile touch, tablets, desktop mouse)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    // On large screens with mouse, leave pointer uncaptured so clicks always pass cleanly
    if (isLargeScreen && e.pointerType === "mouse") return;

    pointerStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      time: Date.now(),
      pointerId: e.pointerId,
    };
    isPointerDownRef.current = true;
    isDragCommittedRef.current = false;
    dragMovedRef.current = false;
    axisLockedRef.current = null;
    setIsDragging(false);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPointerDownRef.current || !pointerStartRef.current) return;
    if (pointerStartRef.current.pointerId !== e.pointerId) return;

    const deltaX = e.clientX - pointerStartRef.current.x;
    const deltaY = e.clientY - pointerStartRef.current.y;

    if (!axisLockedRef.current) {
      const absX = Math.abs(deltaX);
      const absY = Math.abs(deltaY);

      if (absY > absX && absY > 8) {
        axisLockedRef.current = "vertical";
        return;
      }

      const threshold = e.pointerType === "mouse" ? 25 : 8;
      if (absX >= absY && absX > threshold) {
        axisLockedRef.current = "horizontal";
        isDragCommittedRef.current = true;
        dragMovedRef.current = true;
        setIsDragging(true);

        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {}
      }
    }

    if (axisLockedRef.current === "horizontal") {
      const dampedX = deltaX * 0.45;
      dragX.set(dampedX);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPointerDownRef.current) return;

    const startInfo = pointerStartRef.current;
    const wasCommitted = isDragCommittedRef.current;
    const wasHorizontal = axisLockedRef.current === "horizontal";

    isPointerDownRef.current = false;
    pointerStartRef.current = null;
    axisLockedRef.current = null;
    setIsDragging(false);

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {}

    animate(dragX, 0, { type: "spring", stiffness: 450, damping: 30 });

    if (startInfo && wasCommitted && wasHorizontal) {
      const deltaX = e.clientX - startInfo.x;
      const elapsed = Math.max(1, Date.now() - startInfo.time);
      const velocity = deltaX / elapsed;

      const isSwipeNext = deltaX < -35 || (velocity < -0.35 && deltaX < -15);
      const isSwipePrev = deltaX > 35 || (velocity > 0.35 && deltaX > 15);

      if (isSwipeNext) {
        nextStory();
      } else if (isSwipePrev) {
        prevStory();
      }

      dragMovedRef.current = true;
      if (clickSuppressionTimerRef.current) {
        clearTimeout(clickSuppressionTimerRef.current);
      }
      clickSuppressionTimerRef.current = setTimeout(() => {
        dragMovedRef.current = false;
      }, 150);
    } else {
      dragMovedRef.current = false;
    }
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    isPointerDownRef.current = false;
    pointerStartRef.current = null;
    axisLockedRef.current = null;
    setIsDragging(false);

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {}

    animate(dragX, 0, { type: "spring", stiffness: 450, damping: 30 });
    setTimeout(() => {
      dragMovedRef.current = false;
    }, 50);
  };

  // Horizontal trackpad two-finger swipe support
  const handleWheel = (e: React.WheelEvent) => {
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 25) {
      const now = Date.now();
      if (now - lastWheelTimeRef.current > 400) {
        lastWheelTimeRef.current = now;
        if (e.deltaX > 0) {
          nextStory();
        } else {
          prevStory();
        }
      }
    }
  };

  const handleClickCapture = (e: React.MouseEvent) => {
    if (isLargeScreen) return;
    if (dragMovedRef.current) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  const openStoryLink = (story: CareerStoryItem) => {
    const rawTarget = story.videoUrl?.trim() || story.link?.trim();
    const targetUrl =
      rawTarget && rawTarget.length > 0
        ? rawTarget
        : "https://www.instagram.com/lifeatpixelogik/";
    if (targetUrl.startsWith("http://") || targetUrl.startsWith("https://")) {
      window.open(targetUrl, "_blank", "noopener,noreferrer");
    } else {
      window.location.href = targetUrl;
    }
  };

  return (
    <section className="relative w-full bg-[#1b526d] text-white pt-16 sm:pt-20 md:pt-24 lg:pt-28 pb-10 sm:pb-12 md:pb-14 lg:pb-16 overflow-hidden select-none">
      {/* Background Watermark Pixel Grids */}
      <FigmaPixelWatermarkLeft />
      <FigmaPixelWatermarkRight />

      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 md:px-[50px] relative z-10 flex flex-col items-center">
        {/* Header: Title & Subtitle */}
        <div className="text-center max-w-3xl mx-auto pt-4 sm:pt-6 md:pt-8 lg:pt-10 mb-5 sm:mb-6 md:mb-7 lg:mb-8">
          <motion.h2
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="font-[var(--font-schibsted-grotesk)] text-[25px] sm:text-4xl md:text-[40px] font-medium leading-[116%] tracking-[-0.03em] text-white text-center"
            dangerouslySetInnerHTML={{ __html: formatInlineRichText(title) }}
          />

          <div
            className="text-[14px] sm:text-[15px] md:text-[16px] font-dm-sans font-normal leading-[1.4] sm:leading-[1.45] text-center max-w-[580px] mx-auto mt-3.5 sm:mt-4 md:mt-5"
            style={{
              fontFamily: "var(--font-dm-sans), sans-serif",
            }}
          >
            <ScrollRevealText
              text={
                data?.subtitle ||
                "A glimpse into the people, projects, and moments behind Pixelogik.\nSee what’s happening beyond the final frame."
              }
              wordByWord={false}
              revealAll={true}
              startColor="rgba(255, 255, 255, 0.40)"
              targetColor="#ffffff"
              lineClassName="leading-[1.4] sm:leading-[1.45]"
            />
          </div>
        </div>

        {/* 3D Curved Card Deck Stage */}
        <div
          ref={containerRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onPointerLeave={(e) => {
            if (
              isPointerDownRef.current &&
              !e.currentTarget.hasPointerCapture(e.pointerId)
            ) {
              handlePointerUp(e);
            }
          }}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          onWheel={handleWheel}
          onClickCapture={handleClickCapture}
          className={`relative w-full max-w-6xl mx-auto flex items-center justify-center min-h-[360px] sm:min-h-[400px] md:min-h-[440px] select-none ${
            isDragging
              ? "cursor-grabbing"
              : isLargeScreen
              ? "cursor-default"
              : "cursor-grab"
          }`}
          style={{
            perspective: "1200px",
            perspectiveOrigin: "50% 50%",
            touchAction: "pan-y",
          }}
        >
          {/* Preserved 3D Space Container with dynamic spring drag displacement */}
          <motion.div
            className="relative w-full h-[400px] sm:h-[450px] md:h-[500px] flex items-center justify-center"
            style={{
              transformStyle: "preserve-3d",
              x: deckDragX,
              rotateZ: deckDragRotate,
            }}
          >
            {/* Unified 3D Curved Cards (Every story is in the continuous 3D deck — no holes, no gaps) */}
            {stories.map((story, i) => {
              const offset = getNormalizedOffset(i, currentIndex, total);
              const prevOffset = getNormalizedOffset(i, prevIndexRef.current, total);
              const isWrapping = Math.abs(offset - prevOffset) > 2;

              const isCenter = offset === 0;
              const isLeft = offset === -1;
              const isRight = offset === 1;
              const isFarLeft = offset === -2;
              const isFarRight = offset === 2;
              const isVisible = Math.abs(offset) <= 2;

              let xPos = "0%";
              let yPos = 0;
              let rotateY = 0;
              let rotateZ = 0;
              let scale = 1;
              let opacity = 1;
              let zIndex = 40;

              if (isCenter) {
                xPos = "0%";
                yPos = 0;
                rotateY = 0;
                rotateZ = 0;
                scale = 1;
                opacity = 1;
                zIndex = 40;
              } else if (isLeft) {
                xPos = "-64%";
                yPos = 22;
                rotateY = 8;
                rotateZ = -8;
                scale = 0.92;
                opacity = 0.75;
                zIndex = 30;
              } else if (isRight) {
                xPos = "64%";
                yPos = 22;
                rotateY = -8;
                rotateZ = 8;
                scale = 0.92;
                opacity = 0.75;
                zIndex = 30;
              } else if (isFarLeft) {
                xPos = "-122%";
                yPos = 62;
                rotateY = 14;
                rotateZ = -16;
                scale = 0.84;
                opacity = 0.45;
                zIndex = 20;
              } else if (isFarRight) {
                xPos = "122%";
                yPos = 62;
                rotateY = -14;
                rotateZ = 16;
                scale = 0.84;
                opacity = 0.45;
                zIndex = 20;
              } else {
                xPos = offset < 0 ? "-170%" : "170%";
                yPos = 110;
                rotateY = offset < 0 ? 18 : -18;
                rotateZ = offset < 0 ? -24 : 24;
                scale = 0.7;
                opacity = 0;
                zIndex = 10;
              }

              // Snappy 0.38s continuous glide; wrapping cards instantly reset behind the deck
              const cardTransition = isWrapping
                ? {
                    x: { duration: 0 },
                    y: { duration: 0 },
                    rotateY: { duration: 0 },
                    rotateZ: { duration: 0 },
                    scale: { duration: 0 },
                    opacity: { duration: 0.35, ease: "easeOut" as const },
                  }
                : {
                    duration: 0.38,
                    ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
                  };

              return (
                <motion.div
                  key={`story-card-${story.id || i}`}
                  animate={{
                    x: xPos,
                    y: yPos,
                    rotateY: rotateY,
                    rotateZ: rotateZ,
                    scale: scale,
                    opacity: opacity,
                  }}
                  transition={cardTransition}
                  whileHover={
                    isLargeScreen && isVisible && !isCenter
                      ? {
                          scale: scale * 1.04,
                          opacity: Math.min(1, opacity + 0.2),
                          transition: { duration: 0.2 },
                        }
                      : undefined
                  }
                  onPointerDown={(e) => {
                    if (isLargeScreen) {
                      e.stopPropagation();
                    }
                  }}
                  onClick={(e) => {
                    if (!isLargeScreen) {
                      // On mobile touch screens, tapping center card opens the story video link
                      if (isCenter && !dragMovedRef.current) {
                        openStoryLink(story);
                      }
                      return;
                    }

                    // ONLY allow changing the card on large screens
                    e.preventDefault();
                    e.stopPropagation();

                    if (isCenter) {
                      nextStory();
                    } else {
                      goToStory(i);
                    }
                  }}
                  role={isLargeScreen ? "button" : undefined}
                  tabIndex={isLargeScreen && isVisible ? 0 : -1}
                  aria-label={
                    isCenter
                      ? `Current story: ${stripHtmlAndEntities(story.title)}`
                      : isLargeScreen
                      ? `Switch to story: ${stripHtmlAndEntities(story.title)}`
                      : undefined
                  }
                  onKeyDown={(e) => {
                    if (!isLargeScreen) return;
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      if (isCenter) {
                        nextStory();
                      } else {
                        goToStory(i);
                      }
                    }
                  }}
                  className={`group absolute w-[250px] min-[390px]:w-[270px] sm:w-[295px] md:w-[325px] h-[350px] sm:h-[395px] md:h-[435px] rounded-[18px] overflow-hidden select-none transition-[box-shadow,border-color] duration-300 ${
                    isCenter
                      ? "shadow-[0_25px_60px_-12px_rgba(0,0,0,0.85)] border-2 border-white/25 ring-1 ring-black/40 hover:shadow-[0_30px_70px_-10px_rgba(0,0,0,0.95)] z-40 bg-[#0d161c]"
                      : isVisible
                      ? isLargeScreen
                        ? "cursor-pointer pointer-events-auto bg-[#0d161c] border border-white/10 shadow-xl hover:border-white/40 hover:shadow-2xl"
                        : "pointer-events-none cursor-default bg-[#0d161c] border border-white/10 shadow-xl"
                      : "pointer-events-none opacity-0"
                  }`}
                  style={{
                    transformStyle: "preserve-3d",
                    transformOrigin: "center center",
                    backfaceVisibility: "hidden",
                    WebkitBackfaceVisibility: "hidden",
                    willChange: "transform, opacity",
                    zIndex,
                  }}
                >
                  <div className="relative w-full h-full overflow-hidden bg-black/95">
                    {(() => {
                      const storyVideoUrl = story.videoUrl || story.link || "";
                      const storyVideoInfo = resolveVideoSource(storyVideoUrl);
                      const cardImg =
                        story.image ||
                        storyVideoInfo.thumbnailUrl ||
                        "/images/blog/detail/people.jpg";

                      return (
                        <Image
                          src={cardImg}
                          alt={story.imageAlt || stripHtmlAndEntities(story.title) || "Story"}
                          fill
                          draggable={false}
                          priority={isCenter}
                          className={`object-cover transition-transform duration-700 pointer-events-none select-none ${
                            isCenter
                              ? "group-hover:scale-105 filter brightness-100"
                              : "filter brightness-90 group-hover:scale-105"
                          }`}
                          sizes="(max-width: 640px) 270px, (max-width: 768px) 295px, 325px"
                        />
                      );
                    })()}

                    {/* Gradient Overlay for Depth and Contrast */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-black/25 pointer-events-none" />

                    {/* Flanking Card Depth Dimming Gradients */}
                    <div
                      className={`absolute inset-0 bg-black transition-opacity duration-300 pointer-events-none z-10 ${
                        isCenter
                          ? "opacity-0"
                          : isLeft || isRight
                          ? "opacity-30"
                          : isFarLeft || isFarRight
                          ? "opacity-55"
                          : "opacity-75"
                      }`}
                    />

                    {/* Centered Frosted Glass Play Button Overlay */}
                    <div
                      className={`absolute inset-0 flex items-center justify-center pb-[70px] sm:pb-[78px] transition-all duration-300 z-20 ${
                        isCenter
                          ? "opacity-100 pointer-events-auto scale-100"
                          : "opacity-0 pointer-events-none scale-90"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openStoryLink(story);
                        }}
                        title="Watch on Instagram"
                        aria-label="Watch on Instagram"
                        className="w-13 h-13 sm:w-16 sm:h-16 rounded-full bg-white/20 backdrop-blur-md border border-white/40 flex items-center justify-center text-white shadow-2xl transition-all duration-300 hover:scale-110 hover:bg-white/30 hover:border-white cursor-pointer"
                      >
                        <Play className="w-6 h-6 sm:w-7 sm:h-7 fill-white ml-0.5 text-white drop-shadow-md" />
                      </button>
                    </div>

                    {/* Bottom Information Bar on Center Card */}
                    <div
                      className={`absolute bottom-0 inset-x-0 bg-[#0b1217]/95 backdrop-blur-md min-h-[70px] sm:min-h-[78px] px-3.5 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-3 border-t border-white/10 z-30 transition-all duration-300 ${
                        isCenter
                          ? "opacity-100 pointer-events-auto translate-y-0"
                          : "opacity-0 pointer-events-none translate-y-2"
                      }`}
                    >
                      <div
                        onClick={(e) => {
                          if (isLargeScreen) {
                            e.stopPropagation();
                            nextStory();
                          }
                        }}
                        className="min-w-0 flex-1 overflow-hidden cursor-pointer"
                      >
                        <h3 className="text-white font-dm-sans font-medium text-[13px] sm:text-[15px] leading-tight truncate hover:text-[#267298] transition-colors">
                          {stripHtmlAndEntities(story.title)}
                        </h3>
                        <span className="text-[#8899a6] text-[11px] sm:text-xs font-dm-sans mt-0.5 block">
                          {stripHtmlAndEntities(story.date)}
                        </span>
                      </div>

                      {/* Instagram Action Button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (dragMovedRef.current) return;
                          openStoryLink(story);
                        }}
                        title="Watch on Instagram"
                        aria-label="Watch on Instagram"
                        className="group/btn shrink-0 transition-transform active:scale-95 hover:scale-110 cursor-pointer p-1"
                      >
                        <InstagramBadgeIcon />
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </div>

        {/* Bottom CTA Button */}
        <div className="text-center mt-2 sm:mt-3 md:mt-4 mb-1 sm:mb-2 md:mb-3 relative z-20">
          <Button
            href={btnLink}
            variant="outline-light"
            size="md"
            showArrow={true}
            className="!h-[40px] sm:!h-[44px] !px-5 sm:!px-6 !text-[13px] sm:!text-[14px] !border-white/50 hover:!border-white !bg-transparent hover:!bg-white/10 !text-white !font-manrope !font-medium !rounded-[12px] sm:!rounded-[14px] shadow-md"
          >
            {stripHtmlAndEntities(btnText)}
          </Button>
        </div>
      </div>
    </section>
  );
}
