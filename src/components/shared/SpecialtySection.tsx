"use client";

import { formatRichText } from "@/lib/text/richText";
import Image from "next/image";
import Button from "@/components/ui/Button";
import ScrollRevealText from "@/components/shared/ScrollRevealText";
import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { DEFAULT_SPECIALTY_IMAGES } from "@/types/specialtyImages";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

// Largest size (px) of each floating image; one entry per slot
const IMAGE_SIZES = [90, 65, 85, 125, 75, 95, 105, 90, 65, 85, 125, 75, 95, 105];

// How many images float at once, by section width
const slotsForWidth = (width: number) => (width < 640 ? 8 : width < 1024 ? 10 : IMAGE_SIZES.length);

// Scales with the viewport (full size from 1200px), never below about half size
const fluidSize = (max: number) =>
  `clamp(${Math.max(40, Math.round(max * 0.48))}px, ${((max / 1200) * 100).toFixed(2)}vw, ${max}px)`;

// Motion: every image crosses the whole section before it disappears
const MIN_DURATION = 6; // seconds for one full crossing when not scrolling
const MAX_DURATION = 9;
const SCROLL_BOOST = 60; // scroll px/s that adds 1x speed (lower = stronger boost)
const MAX_SPEED = 12; // cap, so images stay visible during fast flicks
const FADE_PORTION = 0.06; // share of the crossing spent fading at each end

const EDGE_GAP = 8; // space kept from the left and right edges
const TEXT_OPACITY = 0.18; // image opacity while passing behind the text
const TEXT_FADE_DISTANCE = 40; // px over which an image dims as it nears the text
const X_CANDIDATES = 10; // columns compared on each re-entry; the least crowded one wins

type Box = { left: number; top: number; right: number; bottom: number };

// Shortest distance between two boxes (0 when they touch or overlap)
const gapBetween = (a: Box, b: Box) =>
  Math.hypot(
    Math.max(0, a.left - b.right, b.left - a.right),
    Math.max(0, a.top - b.bottom, b.top - a.bottom)
  );

const shuffled = (length: number) => {
  const list = Array.from({ length }, (_, i) => i);
  for (let i = length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
};

interface SpecialtyProps {
  data?: {
    title?: string;
    subtitle?: string;
    btn?: string;
    btn_link?: string;
    btnLink?: string;
    googleFormUrl?: string;
    formId?: string;
  };
  images?: string[];
  onApplyClick?: (roleTitle?: string, googleFormUrl?: string, formId?: string) => void;
  className?: string;
}

export default function SpecialtySection({ data, images, onApplyClick, className = "" }: SpecialtyProps) {
  const imageList = images && images.length > 0 ? images : DEFAULT_SPECIALTY_IMAGES;
  const n = imageList.length;
  const imagesKey = imageList.join("|");

  // Every floating slot shows a distinct image at any moment. When a slot finishes
  // a cycle it is re-assigned the next image that is not currently on screen, so
  // all selected images rotate through. If fewer images than slots exist, the extra
  // slots are hidden rather than showing duplicates.
  const initialAssign = () => IMAGE_SIZES.map((_, i) => i % n);
  const [imageIdx, setImageIdx] = useState<number[]>(initialAssign);
  // 0 until the section has been measured on the client
  const [slotCount, setSlotCount] = useState(0);
  const activeCount = Math.min(slotCount, n);
  const assignRef = useRef({ current: imageIdx, cursor: activeCount, n });

  useEffect(() => {
    const initial = initialAssign();
    assignRef.current = { current: initial, cursor: activeCount, n };
    setImageIdx(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imagesKey, activeCount]);

  const swapImage = (slot: number) => {
    const a = assignRef.current;
    if (a.n <= activeCount) return; // every image already visible, nothing to rotate in
    const current = a.current.slice();
    const used = new Set(current.slice(0, activeCount));
    let cursor = a.cursor;
    for (let tries = 0; tries < a.n; tries++) {
      const candidate = cursor % a.n;
      cursor++;
      if (!used.has(candidate)) {
        current[slot] = candidate;
        a.cursor = cursor % a.n;
        a.current = current;
        setImageIdx(current);
        return;
      }
    }
  };
  const swapRef = useRef(swapImage);
  swapRef.current = swapImage;

  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const imagesRef = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const measure = () => setSlotCount(slotsForWidth(section.clientWidth));
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    const content = contentRef.current;
    if (!section || !content || activeCount === 0) return;

    let ambientDirection = 1; // 1 = bottom-to-top, -1 = top-to-bottom
    let targetTimeScale = 1;
    let currentTimeScale = 1;
    let isVisible = false;

    // Starting points are spread evenly across the width (columns) and the height (phases)
    const columns = shuffled(activeCount);
    const phases = shuffled(activeCount);
    const tracks = imagesRef.current.slice(0, activeCount).map((el, slot) => {
      const duration = MIN_DURATION + Math.random() * (MAX_DURATION - MIN_DURATION);
      return {
        el,
        slot,
        duration,
        time: duration * ((phases[slot] + Math.random()) / activeCount),
        // Horizontal position as a share of the free width, so it survives resizes
        column: (columns[slot] + Math.random()) / activeCount,
      };
    });
    type Track = (typeof tracks)[number];

    let areaW = 0;
    let areaH = 0;
    let textBoxes: Box[] = [];

    const draw = (track: Track) => {
      const { el, column, time, duration } = track;
      if (!el) return;
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const progress = time / duration;
      const x = EDGE_GAP + column * Math.max(0, areaW - w - EDGE_GAP * 2);
      // From just below the section to just above it (reversed while scrolling up)
      const y = areaH - (areaH + h) * progress;
      const box = { left: x, top: y, right: x + w, bottom: y + h };
      const textGap = Math.min(TEXT_FADE_DISTANCE, ...textBoxes.map(t => gapBetween(box, t)));
      const textFade = TEXT_OPACITY + (1 - TEXT_OPACITY) * (textGap / TEXT_FADE_DISTANCE);
      const edgeFade = Math.max(0, Math.min(1, progress / FADE_PORTION, (1 - progress) / FADE_PORTION));
      gsap.set(el, { x, y, opacity: edgeFade * textFade });
    };

    // A new column for an image that is re-entering, away from the images near that edge
    const pickColumn = (track: Track) => {
      let best = Math.random();
      let bestScore = -1;
      const entry = track.time / track.duration;
      for (let i = 0; i < X_CANDIDATES; i++) {
        const candidate = Math.random();
        const score = Math.min(
          ...tracks
            .filter(t => t !== track)
            .map(t =>
              Math.hypot((t.column - candidate) * areaW, (t.time / t.duration - entry) * areaH)
            )
        );
        if (score > bestScore) {
          bestScore = score;
          best = candidate;
        }
      }
      return best;
    };

    const measureArea = () => {
      areaW = section.clientWidth;
      areaH = section.clientHeight;
      const area = section.getBoundingClientRect();
      textBoxes = Array.from(content.children).map(child => {
        const rect = child.getBoundingClientRect();
        return {
          left: rect.left - area.left,
          top: rect.top - area.top,
          right: rect.right - area.left,
          bottom: rect.bottom - area.top,
        };
      });
      tracks.forEach(draw);
    };

    // Re-measure when the section or the text changes size (rotation, fonts loading).
    // The observer also fires once on start.
    const resizeObserver = new ResizeObserver(measureArea);
    resizeObserver.observe(section);
    Array.from(content.children).forEach(child => resizeObserver.observe(child));

    // ScrollTrigger strictly to track velocity and visibility across all viewports
    const trigger = ScrollTrigger.create({
      trigger: section,
      start: "top bottom",
      end: "bottom top",
      onToggle: (self) => {
        isVisible = self.isActive;
      },
      onRefresh: (self) => {
        isVisible = self.isActive;
      },
      onUpdate: (self) => {
        if (self.direction === 1) {
          ambientDirection = 1;
        } else if (self.direction === -1) {
          ambientDirection = -1;
        }

        const vel = self.getVelocity();
        targetTimeScale = gsap.utils.clamp(-MAX_SPEED, MAX_SPEED, ambientDirection + vel / SCROLL_BOOST);
      }
    });
    isVisible = trigger.isActive;

    // Custom ticker to drive all images with scroll physics
    const updateTimeScale = (_time: number, deltaTime: number) => {
      if (!isVisible) return; // Save CPU when offscreen

      const dt = Math.min(deltaTime, 100) / 1000;

      currentTimeScale += (targetTimeScale - currentTimeScale) * 0.1;
      targetTimeScale += (ambientDirection - targetTimeScale) * 0.05;

      tracks.forEach(track => {
        track.time += dt * currentTimeScale;

        // Crossing finished (image is out of view): rotate in the next image in a new column
        if (track.time >= track.duration || track.time < 0) {
          swapRef.current(track.slot);
          track.time = ((track.time % track.duration) + track.duration) % track.duration;
          track.column = pickColumn(track);
        }

        draw(track);
      });
    };

    gsap.ticker.add(updateTimeScale);

    return () => {
      gsap.ticker.remove(updateTimeScale);
      trigger.kill();
      resizeObserver.disconnect();
    };
  }, [activeCount]);

  return (
    <section 
      ref={sectionRef} 
      className={`h-[100dvh] md:h-[640px] lg:max-xl:h-[550px] xl:h-[100dvh] min-h-[520px] md:min-h-[580px] lg:max-xl:min-h-[550px] bg-white flex items-center justify-center w-full relative overflow-hidden homepage-specialty-section ${className}`}
    >
      <div className="relative w-full h-full overflow-hidden flex items-center justify-center">
        

        {/* ── Floating images, scattered across the whole section (positioned by the effect) ── */}
        <div className="absolute inset-0 w-full h-full pointer-events-none z-0 overflow-hidden">
          {IMAGE_SIZES.map((size, i) => (
            <div
              key={`img-float-${i}`}
              ref={el => { imagesRef.current[i] = el; }}
              className="absolute top-0 left-0 opacity-0 shadow-sm bg-gray-100 rounded-none overflow-hidden"
              style={{
                width: fluidSize(size),
                height: fluidSize(size),
                display: i < activeCount ? undefined : "none",
              }}
            >
              <Image src={imageList[(imageIdx[i] ?? i) % n]} alt="Work" fill sizes={`${size}px`} className="object-cover" />
            </div>
          ))}
        </div>

        {/* ── Central Content ── */}
        <div ref={contentRef} className="relative z-10 w-full flex flex-col items-center justify-center px-4 sm:px-8 py-4 lg:py-8 xl:py-12 max-w-[1200px] lg:max-xl:max-w-[900px] mx-auto">
          <h2 
            className="font-schibsted-grotesk font-medium text-[26px] sm:text-4xl md:text-[38px] lg:text-[44px] xl:text-[48px] 2xl:text-[50px] leading-[1.2] tracking-[-0.05em] text-center px-[0.1em] pb-2 sm:pb-3 mb-2 sm:mb-4 max-w-[680px] lg:max-xl:max-w-[820px] xl:max-w-[800px] bg-gradient-to-r from-[#080808] via-[#205e78] via-[#267298] via-[#205e78] to-[#080808] bg-[length:200%_auto] animate-shimmer bg-clip-text text-transparent inline-block"
            style={{
              fontFamily: "var(--font-schibsted-grotesk), sans-serif",
              fontWeight: 500,
              lineHeight: "1.2",
              letterSpacing: "-0.05em",
            }}
            dangerouslySetInnerHTML={{ __html: formatRichText(data?.title || "Looking for something specific?") }}
          />
          <div
            className="font-dm-sans text-[15px] sm:text-base md:text-[17px] lg:text-[20px] xl:text-[21px] leading-[1.4] sm:leading-[1.45] text-center max-w-[560px] lg:max-w-[660px] lg:max-xl:max-w-[780px] xl:max-w-[680px] mb-8 sm:mb-10 md:mb-12 font-normal"
            style={{
              fontFamily: "var(--font-dm-sans), sans-serif",
            }}
          >
            <ScrollRevealText
              text={
                data?.subtitle ||
                "Tell us what you're trying to create and we'll help you find the right production approach"
              }
              wordByWord={false}
              revealAll={true}
              startColor="#a8a8a8"
              targetColor="#000000"
              lineClassName="leading-[1.4] sm:leading-[1.45]"
            />
          </div>
          {onApplyClick ? (
            <Button
              type="button"
              onClick={() => onApplyClick(data?.title || "Join our Creative Freelancer Community", data?.googleFormUrl || "https://forms.gle/Y1vjDRh36uTAWx76A", data?.formId || "freelancers-circle")}
              variant="outline-brand"
              size="md"
              className="w-auto min-w-[170px] sm:min-w-[190px] lg:min-w-[215px] px-7 sm:px-8 text-[15px] lg:text-[16px]"
              html={data?.btn || "Join Crew"}
            />
          ) : (
            <Button
              href={data?.btn_link || data?.btnLink || "#contact"}
              variant="outline-brand"
              size="md"
              className="w-auto min-w-[170px] sm:min-w-[190px] lg:min-w-[215px] px-7 sm:px-8 text-[15px] lg:text-[16px]"
              html={data?.btn || "Discuss Your Project"}
            />
          )}
        </div>
      </div>
    </section>
  );
}
