"use client";

import { formatRichText } from "@/lib/text/richText";
import ScrollRevealText from "@/components/shared/ScrollRevealText";

import Image from "next/image";
import { useState, useCallback, useEffect, useRef } from "react";
import { motion, AnimatePresence, Variants } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getVisibleDotIndices } from "@/lib/pagination";
import { SocialIcon, getMemberSocial, getMemberSocialHref, getSocialPlatformLabel } from "@/components/team/socialPlatforms";

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  x: string;
  y: string;
  photo: string;
  photoAlt?: string;
  linkedin?: string;
  socialPlatform?: string;
  socialUrl?: string;
}

export interface TeamSlide {
  id: number | string;
  tag: string;
  image: string;
  imageAlt?: string;
  members: TeamMember[];
}

export interface TeamSectionProps {
  data?: {
    titlePrefix?: string;
    title?: string;
    subtitle?: string;
    imageUrl?: string;
    slides?: TeamSlide[];
    is_active?: boolean;
  };
}

function TeamMemberHotspot({ member }: { member: TeamMember }) {
  const [placement, setPlacement] = useState<{
    vertical: "top" | "bottom";
    horizontal: "center" | "left" | "right";
  }>({
    vertical: parseFloat(member.y) > 42 ? "top" : "bottom",
    horizontal: parseFloat(member.x) > 75 ? "right" : parseFloat(member.x) < 20 ? "left" : "center",
  });
  const containerRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const calculatePlacement = useCallback(() => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();

    // Visible area = viewport, narrowed by any ancestor that clips its content
    let top = 0;
    let left = 0;
    let bottom = window.innerHeight || document.documentElement.clientHeight;
    let right = window.innerWidth || document.documentElement.clientWidth;
    let el: HTMLElement | null = containerRef.current.parentElement;
    while (el && el !== document.body) {
      const cs = getComputedStyle(el);
      if (/(hidden|clip|auto|scroll)/.test(`${cs.overflowX} ${cs.overflowY}`)) {
        const r = el.getBoundingClientRect();
        if (/(hidden|clip|auto|scroll)/.test(cs.overflowY)) {
          top = Math.max(top, r.top);
          bottom = Math.min(bottom, r.bottom);
        }
        if (/(hidden|clip|auto|scroll)/.test(cs.overflowX)) {
          left = Math.max(left, r.left);
          right = Math.min(right, r.right);
        }
      }
      el = el.parentElement;
    }

    // Real card size (the popup is invisible but still laid out)
    const cardEl = cardRef.current;
    const cardH = (cardEl?.offsetHeight || 290) + 12;
    const cardW = cardEl?.offsetWidth || 195;
    const margin = 8;

    const spaceBelow = bottom - rect.bottom - margin;
    const spaceAbove = rect.top - top - margin;

    // Bottom if the whole card fits there, else top if it fits there, else the roomier side
    const vertical: "top" | "bottom" =
      spaceBelow >= cardH ? "bottom" : spaceAbove >= cardH ? "top" : spaceAbove > spaceBelow ? "top" : "bottom";

    // Centered if it fits, else align to whichever edge keeps it fully visible
    const cx = rect.left + rect.width / 2;
    let horizontal: "center" | "left" | "right" = "center";
    if (cx + cardW / 2 > right - margin) {
      horizontal = "right";
    } else if (cx - cardW / 2 < left + margin) {
      horizontal = "left";
    }

    setPlacement({ vertical, horizontal });
  }, []);

  const verticalClass =
    placement.vertical === "top"
      ? "bottom-full pb-2.5 mb-0 origin-bottom"
      : "top-full pt-2.5 mt-0 origin-top";

  const horizontalClass =
    placement.horizontal === "right"
      ? "right-0 translate-x-3"
      : placement.horizontal === "left"
      ? "left-0 -translate-x-3"
      : "left-1/2 -translate-x-1/2";

  return (
    <div
      ref={containerRef}
      data-team-hotspot
      onMouseEnter={calculatePlacement}
      className="hidden md:block absolute z-30 hover:z-[60] group -translate-x-1/2 -translate-y-1/2"
      style={{ left: member.x, top: member.y }}
    >
      <button
        type="button"
        className="w-4 h-4 sm:w-5 sm:h-5 flex items-center justify-center cursor-pointer hover:scale-125 transition-transform relative z-10"
        aria-label={`View ${member.name}`}
      >
        <Image
          src="/images/add.svg"
          alt="View Member"
          width={28}
          height={28}
          className="w-full h-full object-contain drop-shadow-sm"
        />
      </button>

      {/* Hover Member Card Popup with Real-Time Viewport Space Detection */}
      <div
        ref={cardRef}
        className={`absolute ${verticalClass} ${horizontalClass} w-[170px] sm:w-[195px] opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 pointer-events-none group-hover:pointer-events-auto z-40`}
      >
        <a
          href={getMemberSocialHref(member)}
          target="_blank"
          rel="noopener noreferrer"
          className="block bg-white p-2 sm:p-2.5 border border-gray-200/90 rounded-[12px] shadow-[0_12px_32px_rgba(0,0,0,0.18)] hover:shadow-[0_16px_40px_rgba(0,0,0,0.24)] transition-all duration-200 text-left group/card cursor-pointer"
        >
          {/* Top side: Image */}
          <div className="relative w-full aspect-[4/5] rounded-[8px] overflow-hidden bg-[#5a7c8e]">
            <Image
              src={member.photo || "/images/mhd.png"}
              alt={member.photoAlt || member.name || "Member"}
              width={185}
              height={200}
              className="w-full h-full object-cover group-hover/card:scale-105 transition-transform duration-300"
            />
          </div>

          {/* Bottom side: Smart Rectangle */}
          <div className="mt-2 p-1.5 sm:p-2 bg-[#F6F9FB] border border-[#E2ECF0] rounded-[8px] flex items-center justify-between gap-1.5 group-hover/card:border-[#BFD5E1] transition-colors">
            {/* Left: Name & Position */}
            <div className="flex flex-col min-w-0 flex-1 pr-1.5">
              <span className="text-[#111827] text-[12px] sm:text-[12.5px] font-semibold leading-snug tracking-tight whitespace-normal break-words font-schibsted-grotesk group-hover/card:text-[#1D5172] transition-colors">
                {member.name}
              </span>
              <span className="text-[#205e78] text-[10px] sm:text-[10.5px] font-medium leading-snug mt-0.5 whitespace-normal break-words">
                {member.role}
              </span>
            </div>

            {/* Right: Social Icon */}
            <div
              className="w-5.5 h-5.5 sm:w-6 sm:h-6 shrink-0 rounded-[5px] overflow-hidden shadow-2xs hover:scale-110 active:scale-95 transition-transform flex items-center justify-center"
              title={`View ${member.name}'s ${getSocialPlatformLabel(getMemberSocial(member).platform)} Profile`}
            >
              <SocialIcon platform={getMemberSocial(member).platform} className="w-full h-full" />
            </div>
          </div>
        </a>
      </div>
    </div>
  );
}

const slides: TeamSlide[] = [
  {
    id: 1,
    tag: "Core Leadership & Direction",
    image: "/images/team.png",
    members: [
      { id: "s1-m1", name: "Mohammed Ibrahim", role: "Creative Director", x: "9.5%", y: "49%", photo: "/images/mhd.png", linkedin: "https://www.linkedin.com/company/pixelogik/" },
      { id: "s1-m2", name: "Anas Ahmed", role: "Executive Producer", x: "30.5%", y: "20%", photo: "/images/mhd.png", linkedin: "https://www.linkedin.com/company/pixelogik/" },
      { id: "s1-m3", name: "Sara Al Nuaimi", role: "Head of Production", x: "47.5%", y: "38%", photo: "/images/mhd.png", linkedin: "https://www.linkedin.com/company/pixelogik/" },
      { id: "s1-m4", name: "Fatima Al Zaabi", role: "Managing Director", x: "63%", y: "24%", photo: "/images/mhd.png", linkedin: "https://www.linkedin.com/company/pixelogik/" },
      { id: "s1-m5", name: "Zayed Al Mansoori", role: "Strategy Director", x: "80%", y: "28%", photo: "/images/mhd.png", linkedin: "https://www.linkedin.com/company/pixelogik/" },
      { id: "s1-m6", name: "Layla Hassan", role: "Client Partner", x: "66.5%", y: "57%", photo: "/images/mhd.png", linkedin: "https://www.linkedin.com/company/pixelogik/" },
    ],
  },
  {
    id: 2,
    tag: "Production & Creative Media",
    image: "/images/team.png",
    members: [
      { id: "s2-m1", name: "Rashed Saeed", role: "Lead Cinematographer", x: "9.5%", y: "49%", photo: "/images/mhd.png", linkedin: "https://www.linkedin.com/company/pixelogik/" },
      { id: "s2-m2", name: "Tariq Mansoor", role: "Senior Editor", x: "30.5%", y: "20%", photo: "/images/mhd.png", linkedin: "https://www.linkedin.com/company/pixelogik/" },
      { id: "s2-m3", name: "Hamad Al Marzooqi", role: "Camera Operator", x: "47.5%", y: "38%", photo: "/images/mhd.png", linkedin: "https://www.linkedin.com/company/pixelogik/" },
      { id: "s2-m4", name: "Salem Al Kaabi", role: "Gaffer & Lighting", x: "63%", y: "24%", photo: "/images/mhd.png", linkedin: "https://www.linkedin.com/company/pixelogik/" },
      { id: "s2-m5", name: "Nour Al Ali", role: "Production Coordinator", x: "80%", y: "28%", photo: "/images/mhd.png", linkedin: "https://www.linkedin.com/company/pixelogik/" },
      { id: "s2-m6", name: "Khaled Al Shamsi", role: "Sound Engineer", x: "66.5%", y: "57%", photo: "/images/mhd.png", linkedin: "https://www.linkedin.com/company/pixelogik/" },
    ],
  },
  {
    id: 3,
    tag: "Post-Production & Operations",
    image: "/images/team.png",
    members: [
      { id: "s3-m1", name: "Bilal Farooq", role: "Visual Effects & 3D", x: "9.5%", y: "49%", photo: "/images/mhd.png", linkedin: "https://www.linkedin.com/company/pixelogik/" },
      { id: "s3-m2", name: "Reem Al Suwaidi", role: "Motion Graphics Artist", x: "30.5%", y: "20%", photo: "/images/mhd.png", linkedin: "https://www.linkedin.com/company/pixelogik/" },
      { id: "s3-m3", name: "Omar Al Ameri", role: "Senior Colorist", x: "47.5%", y: "38%", photo: "/images/mhd.png", linkedin: "https://www.linkedin.com/company/pixelogik/" },
      { id: "s3-m4", name: "Mona Al Nuaimi", role: "Post-Production Lead", x: "63%", y: "24%", photo: "/images/mhd.png", linkedin: "https://www.linkedin.com/company/pixelogik/" },
      { id: "s3-m5", name: "Sultan Al Mazrouei", role: "Operations Manager", x: "80%", y: "28%", photo: "/images/mhd.png", linkedin: "https://www.linkedin.com/company/pixelogik/" },
      { id: "s3-m6", name: "Aisha Al Blooshi", role: "Content Producer", x: "66.5%", y: "57%", photo: "/images/mhd.png", linkedin: "https://www.linkedin.com/company/pixelogik/" },
    ],
  },
];

const slideVariants: Variants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 350 : -350,
    opacity: 0,
    scale: 0.95,
  }),
  center: {
    zIndex: 40,
    x: 0,
    opacity: 1,
    scale: 1,
    transition: {
      x: { type: "spring" as const, stiffness: 280, damping: 28 },
      opacity: { duration: 0.3 },
      scale: { duration: 0.3 },
    },
  },
  exit: (direction: number) => ({
    zIndex: 0,
    x: direction < 0 ? 350 : -350,
    opacity: 0,
    scale: 0.95,
    transition: {
      x: { type: "spring" as const, stiffness: 280, damping: 28 },
      opacity: { duration: 0.25 },
      scale: { duration: 0.25 },
    },
  }),
};

export default function TeamSection({ data }: TeamSectionProps = {}) {
  const rawSlides = (data?.slides && Array.isArray(data.slides) && data.slides.length > 0)
    ? data.slides
    : slides;

  // Pin coordinates come straight from the admin canvas
  const effectiveSlides = rawSlides.map((slide) => ({
    ...slide,
    members: slide.members || [],
  }));

  const [[currentSlide, direction], setSlide] = useState<[number, number]>([0, 0]);
  const [mobileActiveCard, setMobileActiveCard] = useState(0);
  const mobileScrollRef = useRef<HTMLDivElement>(null);

  // The visible photo loads first; only once it has painted are the other slides' photos
  // fetched (as hidden images using the exact same optimized URLs), so switching slides
  // shows an already-cached picture instead of a blank frame.
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);

  if (data?.is_active === false) {
    return null;
  }

  const cleanTitleHtml = (str: string) => {
    if (!str) return "";
    return str
      .replace(/<\/?(p|div|h[1-6])[^>]*>/gi, "")
      .trim();
  };

  const rawTitlePrefix = data?.titlePrefix !== undefined ? data.titlePrefix : "The People";
  const rawTitle = data?.title || "Behind Pixelogik";

  const paginate = useCallback(
    (newDirection: number) => {
      setSlide(([prev]) => {
        let next = prev + newDirection;
        if (next < 0) next = effectiveSlides.length - 1;
        if (next >= effectiveSlides.length) next = 0;
        return [next, newDirection];
      });
    },
    [effectiveSlides.length]
  );

  const goToSlide = (index: number) => {
    setSlide(([prev]) => [index, index > prev ? 1 : -1]);
  };

  // Reset mobile card strip to the beginning whenever the slide changes
  useEffect(() => {
    const el = mobileScrollRef.current;
    if (!el) return;
    el.scrollTo({ left: 0, behavior: "smooth" });
    setMobileActiveCard(0);
  }, [currentSlide]);

  // Width of one full set of cards when the strip renders a duplicated set for looping (0 = no loop)
  const getLoopWidth = (el: HTMLDivElement) => {
    const count = Number(el.dataset.loopCount || 0);
    if (!count) return 0;
    const first = el.children[0] as HTMLElement | undefined;
    const firstClone = el.children[count] as HTMLElement | undefined;
    return first && firstClone ? firstClone.offsetLeft - first.offsetLeft : 0;
  };

  // Once the strip reaches the cloned set, jump back by one set width without animation
  // so the cards keep moving right seamlessly instead of rewinding to the start
  const normalizeLoop = (el: HTMLDivElement) => {
    const loopWidth = getLoopWidth(el);
    if (!loopWidth || el.scrollLeft < loopWidth - 1) return;
    el.style.scrollBehavior = "auto";
    el.scrollLeft -= loopWidth;
    el.style.scrollBehavior = "";
  };

  // Cards only render below md; the hotspot layout takes over from there
  const [isDesktop, setIsDesktop] = useState(false);
  const carouselRef = useRef<HTMLDivElement>(null);
  const interactingRef = useRef(false);
  const pauseTimeoutRef = useRef<NodeJS.Timeout>(undefined);
  const stepsRef = useRef(0);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Desktop: move to the next team image every 8 seconds.
  // Skips a tick while a hotspot card is hovered (live :hover check, so it can never get stuck paused).
  // After a hover ends, wait 4 seconds before moving on; hovering another plus icon restarts that wait.
  useEffect(() => {
    if (!isDesktop || effectiveSlides.length < 2) return;
    const root = carouselRef.current;
    let hoverWait: ReturnType<typeof setTimeout> | undefined;
    let waiting = false;

    const onOver = (e: MouseEvent) => {
      if (!(e.target as Element | null)?.closest?.("[data-team-hotspot]")) return;
      clearTimeout(hoverWait);
      waiting = false;
    };
    const onOut = (e: MouseEvent) => {
      const from = (e.target as Element | null)?.closest?.("[data-team-hotspot]");
      if (!from) return;
      const to = (e.relatedTarget as Element | null)?.closest?.("[data-team-hotspot]");
      if (to === from) return; // still inside the same hotspot
      clearTimeout(hoverWait);
      waiting = true;
      hoverWait = setTimeout(() => {
        waiting = false;
        paginate(1);
      }, 4000);
    };
    root?.addEventListener("mouseover", onOver);
    root?.addEventListener("mouseout", onOut);

    const interval = setInterval(() => {
      if (waiting || root?.querySelector("[data-team-hotspot]:hover")) return;
      paginate(1);
    }, 8000);

    return () => {
      clearInterval(interval);
      clearTimeout(hoverWait);
      root?.removeEventListener("mouseover", onOver);
      root?.removeEventListener("mouseout", onOut);
    };
  }, [isDesktop, currentSlide, effectiveSlides.length, paginate]);

  const handleCardsInteractStart = () => {
    interactingRef.current = true;
    clearTimeout(pauseTimeoutRef.current);
  };

  // After the user lets go, keep auto-advance paused for a while so it never fights a swipe (or its momentum)
  const handleCardsInteractEnd = () => {
    clearTimeout(pauseTimeoutRef.current);
    pauseTimeoutRef.current = setTimeout(() => {
      interactingRef.current = false;
      stepsRef.current = 0;
    }, 8000);
  };

  // Mouse drag-to-scroll for the card strip (touch already scrolls natively)
  const dragScrollRef = useRef<{ x: number; left: number; moved: boolean } | null>(null);

  const handleStripPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    handleCardsInteractStart();
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    const el = e.currentTarget;
    dragScrollRef.current = { x: e.clientX, left: el.scrollLeft, moved: false };
    el.style.scrollSnapType = "none";
    el.style.scrollBehavior = "auto";
    el.setPointerCapture?.(e.pointerId);
  };

  const handleStripPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragScrollRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 5) drag.moved = true;
    e.currentTarget.scrollLeft = drag.left - dx;
  };

  const finishStripDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragScrollRef.current;
    if (drag) {
      const el = e.currentTarget;
      el.releasePointerCapture?.(e.pointerId);
      // Re-enable snapping, then settle on the nearest card
      const first = el.children[0] as HTMLElement | undefined;
      const second = el.children[1] as HTMLElement | undefined;
      el.style.scrollBehavior = "";
      if (first && second) {
        const step = second.offsetLeft - first.offsetLeft;
        el.scrollTo({ left: Math.round(el.scrollLeft / step) * step, behavior: "smooth" });
      }
      el.style.scrollSnapType = "";
      // Swallow the click that ends a drag so it doesn't open a profile link
      if (drag.moved) setTimeout(() => (dragScrollRef.current = null), 0);
      else dragScrollRef.current = null;
    }
    handleCardsInteractEnd();
  };

  // Mobile: step through the member cards one by one, then move on to the next team image
  useEffect(() => {
    if (isDesktop) return;
    stepsRef.current = 0;

    const interval = setInterval(() => {
      const el = mobileScrollRef.current;
      if (interactingRef.current || !el) return;
      const loopCount = Number(el.dataset.loopCount || 0);

      // Every card has been shown once (or all fit on screen): next team image
      if (!loopCount || stepsRef.current >= loopCount - 1) {
        stepsRef.current = 0;
        if (effectiveSlides.length > 1) paginate(1);
        else el.scrollTo({ left: 0, behavior: "smooth" });
        return;
      }

      normalizeLoop(el);
      const firstCard = el.firstElementChild as HTMLElement | null;
      const cardStep = firstCard ? firstCard.offsetWidth + 10 : 180;
      el.scrollBy({ left: cardStep, behavior: "smooth" });
      stepsRef.current += 1;
    }, 6000);

    return () => {
      clearInterval(interval);
      clearTimeout(pauseTimeoutRef.current);
    };
  }, [isDesktop, currentSlide, effectiveSlides.length, paginate]);

  const handleMobileScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    normalizeLoop(el);
    const first = el.children[0] as HTMLElement | undefined;
    const second = el.children[1] as HTMLElement | undefined;
    if (!first || !second) return;
    const cardStep = second.offsetLeft - first.offsetLeft;
    const count = Number(el.dataset.loopCount || 0) || el.children.length;
    // Modulo keeps the active dot wrapping forward from the last card back to the first
    setMobileActiveCard(Math.round(el.scrollLeft / cardStep) % count);
  };

  const scrollToMobileCard = (index: number) => {
    const el = mobileScrollRef.current;
    if (!el) return;
    const count = Number(el.dataset.loopCount || 0);
    // When looping, jump to an earlier dot through the cloned set so the strip keeps moving right
    const target = count && index < mobileActiveCard ? index + count : index;
    const card = el.children[target] as HTMLElement | undefined;
    const first = el.children[0] as HTMLElement | undefined;
    if (card && first) el.scrollTo({ left: card.offsetLeft - first.offsetLeft, behavior: "smooth" });
  };

  const activeIndex = Math.min(currentSlide, Math.max(0, effectiveSlides.length - 1));
  const activeSlideData = effectiveSlides[activeIndex] || effectiveSlides[0];
  const currentSrc = activeSlideData.image || data?.imageUrl || "/images/team.png";
  // Two cards are visible at once, so only loop when there are more members than fit
  const mobileLoopCount = activeSlideData.members.length > 2 ? activeSlideData.members.length : 0;
  const mobileCards = mobileLoopCount
    ? [...activeSlideData.members, ...activeSlideData.members]
    : activeSlideData.members;

  return (
    <section className="w-full bg-white px-5 sm:px-8 md:px-[50px] py-16 md:py-24 min-[960px]:pt-12 min-[960px]:pb-7 min-[1100px]:pt-14 min-[1100px]:pb-10 xl:py-20 relative isolate overflow-hidden">
      <div className="max-w-7xl mx-auto flex flex-col items-center text-center">
        {/* Title */}
        <h2 
          className={`text-[26px] sm:text-4xl md:text-[38px] min-[960px]:text-[34px] min-[1100px]:text-[38px] xl:text-[46px] font-medium tracking-[-0.03em] font-schibsted-grotesk ${data?.subtitle ? "mb-3 sm:mb-4" : "mb-8 sm:mb-12 md:mb-14 min-[960px]:mb-7 min-[1100px]:mb-9 xl:mb-14"} text-center leading-[1.18] rich-text-content whitespace-pre-wrap`}
          style={{
            fontFamily: "var(--font-schibsted-grotesk), sans-serif",
            fontWeight: 500,
            letterSpacing: "-0.03em",
          }}
        >
          <span className="text-[#205e78] inline" dangerouslySetInnerHTML={{ __html: cleanTitleHtml(rawTitlePrefix) }} />{" "}
          <span className="text-[#111111] inline" dangerouslySetInnerHTML={{ __html: cleanTitleHtml(rawTitle) }} />
        </h2>

        {data?.subtitle && (
          <div
            className="text-[15px] sm:text-[16px] md:text-[17px] font-dm-sans max-w-3xl mx-auto mb-8 sm:mb-12 md:mb-14 min-[960px]:mb-[75px] min-[1100px]:mb-9 xl:mb-14 text-center max-sm:[text-wrap:balance]"
          >
            <ScrollRevealText
              text={data.subtitle}
              wordByWord={false}
              revealAll={true}
              startColor="#a8a8a8"
              targetColor="#52525b"
              lineClassName="leading-relaxed max-sm:!inline max-sm:after:content-['_']"
            />
          </div>
        )}


        {/* Carousel Container */}
        <div ref={carouselRef} className="relative w-full max-w-5xl mx-auto flex flex-col items-center">
          {/* Slider Viewport with Navigation Buttons */}
          <div className="relative w-full flex items-center justify-center">
            
            {/* Left Prev Arrow Button */}
            <button
              onClick={() => paginate(-1)}
              className="absolute -left-2 sm:left-1 md:left-2 min-[960px]:-left-9 min-[1100px]:-left-12 z-50 min-[960px]:z-20 [@media(hover:hover)_and_(min-width:960px)]:hidden min-[1024px]:hidden w-9 h-9 sm:w-10 sm:h-10 md:w-11 md:h-11 xl:w-12 xl:h-12 rounded-full bg-white/90 hover:bg-[#1D5172] text-[#1D5172] hover:text-white border border-gray-200 shadow-md backdrop-blur-sm flex items-center justify-center transition-all duration-200 cursor-pointer active:scale-90"
              aria-label="Previous slide"
            >
              <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={2} />
            </button>

            {/* Slide Motion Area */}
            <div className="relative w-full max-w-4xl min-[960px]:max-w-[650px] min-[1100px]:max-w-[740px] xl:max-w-4xl min-h-[260px] sm:min-h-[380px] md:min-h-[440px] min-[960px]:min-h-[380px] min-[1100px]:min-h-[430px] xl:min-h-[520px] flex items-center justify-center">
              {/* Decorative Squares - Left (Stepped Zig-Zag Pattern outside the photo) */}
              <div className="absolute -left-4 sm:-left-6 md:-left-10 lg:-left-14 bottom-[18%] lg:bottom-[20%] hidden xl:flex flex-col z-0 pointer-events-none select-none">
                {/* Row 1: Left square (medium/slate blue) */}
                <div className="flex">
                  <div className="w-8 h-8 lg:w-10 lg:h-10 bg-[#4281A4]" />
                  <div className="w-8 h-8 lg:w-10 lg:h-10" />
                </div>
                {/* Row 2: Right square (brand blue) */}
                <div className="flex">
                  <div className="w-8 h-8 lg:w-10 lg:h-10" />
                  <div className="w-8 h-8 lg:w-10 lg:h-10 bg-[#267298]" />
                </div>
                {/* Row 3: Left square (dark teal) */}
                <div className="flex">
                  <div className="w-8 h-8 lg:w-10 lg:h-10 bg-[#1D5172]" />
                  <div className="w-8 h-8 lg:w-10 lg:h-10" />
                </div>
              </div>

              {/* Decorative Squares - Right (Stepped Zig-Zag Pattern outside the photo) */}
              <div className="absolute -right-4 sm:-right-6 md:-right-10 lg:-right-14 top-[34%] lg:top-[36%] hidden xl:flex flex-col z-0 pointer-events-none select-none">
                {/* Row 1: Left square (dark teal) */}
                <div className="flex">
                  <div className="w-8 h-8 lg:w-10 lg:h-10 bg-[#1D5172]" />
                  <div className="w-8 h-8 lg:w-10 lg:h-10" />
                </div>
                {/* Row 2: Right square (medium blue) */}
                <div className="flex">
                  <div className="w-8 h-8 lg:w-10 lg:h-10" />
                  <div className="w-8 h-8 lg:w-10 lg:h-10 bg-[#4281A4]" />
                </div>
                {/* Row 3: Left square (dark teal) */}
                <div className="flex">
                  <div className="w-8 h-8 lg:w-10 lg:h-10 bg-[#1D5172]" />
                  <div className="w-8 h-8 lg:w-10 lg:h-10" />
                </div>
              </div>

              <AnimatePresence initial={false} custom={direction} mode="wait">
                <motion.div
                  key={currentSlide}
                  custom={direction}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  drag="x"
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.2}
                  onDragEnd={(e, { offset, velocity }) => {
                    const swipe = Math.abs(offset.x) * velocity.x;
                    if (swipe < -100 || offset.x < -60) {
                      paginate(1);
                    } else if (swipe > 100 || offset.x > 60) {
                      paginate(-1);
                    }
                  }}
                  className="relative w-full flex justify-center items-center cursor-grab active:cursor-grabbing select-none"
                >
                  <Image
                    src={currentSrc}
                    alt={activeSlideData.imageAlt || activeSlideData.tag || "The Pixelogik Team"}
                    width={1200}
                    height={800}
                    className={`w-full h-auto object-contain relative z-10 pointer-events-none transition-opacity duration-300 ${
                      loadedSrc === currentSrc ? "opacity-100" : "opacity-0"
                    }`}
                    priority
                    onLoad={() => setLoadedSrc(currentSrc)}
                  />
                  {loadedSrc !== currentSrc && (
                    <div
                      aria-hidden="true"
                      className="absolute inset-x-[10%] inset-y-[6%] rounded-3xl bg-zinc-100 animate-pulse z-0"
                    />
                  )}

                  {/* Plus Indicators (Desktop Only) with Real-Time Viewport-Aware Positioning */}
                  {activeSlideData.members.map((member) => (
                    <TeamMemberHotspot key={member.id} member={member} />
                  ))}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Right Next Arrow Button */}
            <button
              onClick={() => paginate(1)}
              className="absolute -right-2 sm:right-1 md:right-2 min-[960px]:-right-9 min-[1100px]:-right-12 z-50 min-[960px]:z-20 [@media(hover:hover)_and_(min-width:960px)]:hidden min-[1024px]:hidden w-9 h-9 sm:w-10 sm:h-10 md:w-11 md:h-11 xl:w-12 xl:h-12 rounded-full bg-white/90 hover:bg-[#1D5172] text-[#1D5172] hover:text-white border border-gray-200 shadow-md backdrop-blur-sm flex items-center justify-center transition-all duration-200 cursor-pointer active:scale-90"
              aria-label="Next slide"
            >
              <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={2} />
            </button>
          </div>

          {/* Hidden warm-up of the other slides' photos (after the visible one has loaded) */}
          {loadedSrc === currentSrc && (
            <div aria-hidden="true" className="absolute w-px h-px overflow-hidden opacity-0 pointer-events-none">
              {effectiveSlides.map((slide, i) =>
                i === activeIndex || !slide.image ? null : (
                  <Image key={`warm-${slide.id}`} src={slide.image} alt="" width={1200} height={800} loading="eager" />
                )
              )}
            </div>
          )}

          {/* Mobile Single Member Cards Slider */}
          <div className="block md:hidden w-full mt-4">
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={currentSlide}
                custom={direction}
                initial={{ opacity: 0, x: direction >= 0 ? 30 : -30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: direction >= 0 ? -30 : 30 }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                className="w-full"
              >
                <div 
                  ref={mobileScrollRef}
                  onScroll={handleMobileScroll}
                  onTouchStart={handleCardsInteractStart}
                  onTouchEnd={handleCardsInteractEnd}
                  onPointerDown={handleStripPointerDown}
                  onPointerMove={handleStripPointerMove}
                  onPointerUp={finishStripDrag}
                  onPointerCancel={handleCardsInteractEnd}
                  onClickCapture={(e) => {
                    if (dragScrollRef.current?.moved) {
                      e.preventDefault();
                      e.stopPropagation();
                    }
                  }}
                  data-loop-count={mobileLoopCount}
                  className="flex gap-2.5 overflow-x-auto no-scrollbar w-full px-1 py-1.5 snap-x snap-mandatory scroll-smooth overscroll-x-contain cursor-grab active:cursor-grabbing"
                >
                  {mobileCards.map((member, idx) => (
                    <a
                      key={`${activeSlideData.id}-${member.id}-${idx}`}
                      aria-hidden={mobileLoopCount > 0 && idx >= mobileLoopCount ? true : undefined}
                      tabIndex={mobileLoopCount > 0 && idx >= mobileLoopCount ? -1 : undefined}
                      href={getMemberSocialHref(member)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="snap-start shrink-0 w-[calc(50%-6px)] bg-white border border-gray-200/90 rounded-[12px] p-2.5 flex flex-col shadow-xs active:scale-98 transition-transform group/card text-left cursor-pointer"
                    >
                      {/* Top side: Image */}
                      <div className="relative w-full aspect-[4/5] rounded-[7px] overflow-hidden bg-[#5a7c8e] mb-1.5">
                        <Image
                          src={member.photo || "/images/mhd.png"}
                          alt={member.photoAlt || member.name || "Member"}
                          width={185}
                          height={200}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      {/* Bottom side: Smart Rectangle */}
                      <div className="w-full bg-[#F6F9FB] border border-[#E2ECF0] rounded-[7px] p-1.5 flex items-center justify-between gap-1">
                        {/* Left: Name & Position */}
                        <div className="flex flex-col min-w-0 flex-1 pr-1.5">
                          <span className="text-[#111827] text-[12px] sm:text-[12.5px] font-semibold leading-snug tracking-tight whitespace-normal break-words">
                            {member.name}
                          </span>
                          <span className="text-[#205e78] text-[10.5px] sm:text-[10.5px] font-medium leading-snug mt-0.5 whitespace-normal break-words">
                            {member.role}
                          </span>
                        </div>

                        {/* Right: Social Icon */}
                        <div className="w-5 h-5 shrink-0 rounded-[4px] overflow-hidden shadow-2xs flex items-center justify-center">
                          <SocialIcon platform={getMemberSocial(member).platform} className="w-full h-full" />
                        </div>
                      </div>
                    </a>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Mobile Card Dot Indicators (max 9 visible) */}
            {activeSlideData.members.length > 2 && (
              <div className="flex items-center justify-center gap-1.5 mt-3">
                {getVisibleDotIndices(activeSlideData.members.length, mobileActiveCard).map((idx) => {
                  const member = activeSlideData.members[idx];
                  return (
                    <button
                      key={`${activeSlideData.id}-dot-${member.id}`}
                      onClick={() => scrollToMobileCard(idx)}
                      className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                        mobileActiveCard === idx ? "w-5 bg-[#1D5172]" : "w-1.5 bg-[#D1DFE7]"
                      }`}
                      aria-label={`Show ${member.name || `member ${idx + 1}`}`}
                    />
                  );
                })}
              </div>
            )}
          </div>

          {/* Pagination & Indicators */}
          <div className="hidden md:flex flex-col items-center justify-center mt-6 sm:mt-8 min-[960px]:mt-[75px] min-[1100px]:mt-5 xl:mt-8 gap-2 min-[960px]:gap-1.5 min-[1100px]:gap-3">
            {/* Pill / Dot Indicators */}
            <div className="flex items-center justify-center gap-3 sm:gap-4">
              <button
                type="button"
                onClick={() => paginate(-1)}
                aria-label="Previous slide"
                className="w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center shrink-0 text-[#1D5172] hover:text-[#0d3248] transition-all duration-200 cursor-pointer active:scale-90"
              >
                <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>
              <div className="flex items-center justify-center gap-2 sm:gap-2.5">
              {getVisibleDotIndices(effectiveSlides.length, activeIndex).map((idx) => {
                const slide = effectiveSlides[idx];
                return (
                  <button
                    key={slide.id}
                    onClick={() => goToSlide(idx)}
                    className={`transition-all duration-300 rounded-full cursor-pointer ${
                      activeIndex === idx
                        ? "w-8 sm:w-10 h-2 sm:h-2.5 bg-[#1D5172]"
                        : "w-2 sm:w-2.5 h-2 sm:h-2.5 bg-[#D1DFE7] hover:bg-[#8CAEBE]"
                    }`}
                    aria-label={`Go to slide ${idx + 1}`}
                  />
                );
              })}
              </div>
              <button
                type="button"
                onClick={() => paginate(1)}
                aria-label="Next slide"
                className="w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center shrink-0 text-[#1D5172] hover:text-[#0d3248] transition-all duration-200 cursor-pointer active:scale-90"
              >
                <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>
            </div>

          </div>

        </div>
      </div>
    </section>
  );
}
