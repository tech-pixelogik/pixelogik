"use client";

import { formatRichText } from "@/lib/text/richText";
import { withoutPlaceholderMilestones } from "@/lib/timeline";

import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";
import ScrollRevealText from "@/components/shared/ScrollRevealText";

// Register ScrollTrigger
if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({
    ignoreMobileResize: true,
    autoRefreshEvents: "DOMContentLoaded,load,visibilitychange",
  });
}

const DEFAULT_TIMELINE_MILESTONES: TimelineMilestone[] = [
  {
    year: "2016",
    subtitle: "Back in 2016,",
    content: [
      "This didn’t start as a company.\nIt started with a vision. A dream.",
      "No structure.\nJust one person trying to make things work.\nStarting out.",
      "Trying to understand how this industry actually works.\nTrying to build something\nin a system that didn’t have one."
    ]
  },
  {
    year: "2018",
    subtitle: "Moving 2017 & 18",
    content: [
      "Everything was still on the ground.\nProjects came in.\nWith a small freelance creative team,\nOpportunities taken, one by one.",
      "Across the UAE, the team grew.\nLearning. Adapting. Leveling up.",
      "From people → to a team.\nFrom a team → towards a production setup."
    ]
  },
  {
    year: "2019",
    subtitle: "By 2019,",
    content: [
      "Pixelogik was officially registered.\nAs specialized visual production studio\nFirst real step.",
      "Not just working, but building.",
      "Building a team.\nBuilding projects.\nBuilding direction."
    ]
  },
  {
    year: "2020",
    subtitle: "When 2020 hit,",
    content: [
      "Everything paused.",
      "The pandemic slowed things down\nbut the learning didn’t stop.",
      "Figuring new ways.\nAdjusting. Holding ground."
    ]
  },
  {
    year: "2021",
    subtitle: "Post-pandemic, in 2021,",
    content: [
      "Things started picking up again.\nThe market came back.",
      "Expectations were higher.\nBetter projects.\nBigger responsibility.",
      "This is where things started shifting\ntowards more serious production."
    ]
  },
  {
    year: "2022",
    subtitle: "Through 2022,",
    content: [
      "The team and the work both grew.\nMore responsibility.\nLess room for mistakes.",
      "Operations started expanding\nacross GCC and the Middle East.",
      "Handling more complex,\nhigh-volume productions."
    ]
  },
  {
    year: "2023",
    subtitle: "By 2023,",
    content: [
      "Everything started scaling.\nTrust built slowly -\nproject by project, day by day.",
      "More events.\nMore government projects.\nMultiple productions at once.",
      "This is where Pixelogik evolved\ninto a creative media and storytelling agency."
    ]
  },
  {
    year: "2024",
    subtitle: "Across 2024 & 2025,",
    content: [
      "Operations expanded further.\nAcross regions.\nAcross industries.",
      "Handling larger productions,\nwith tighter timelines and higher expectations.",
      "Strengthened capabilities to deliver end-to-end\nvisual communication solutions at scale."
    ]
  },
  {
    year: "2026",
    subtitle: "And today, in 2026,",
    content: [
      "50+ team members\n2000+ projects delivered across industries\n300+ clients across government, corporate, and brands",
      "But the focus hasn’t changed.\nGetting the work right.\nEvery single time."
    ]
  }
];

interface TimelineMilestone {
  year: string;
  subtitle?: string;
  content: string[];
}

interface AboutStoryTimelineProps {
  data?: {
    title?: string;
    subtitle?: string;
    milestones?: TimelineMilestone[];
  };
}

export default function AboutStoryTimeline({ data }: AboutStoryTimelineProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const scannerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const timelineContainerRef = useRef<HTMLDivElement>(null);
  // Memoised: the scroll animation effect depends on this array, so it must keep a stable identity
  const milestones = useMemo(() => {
    const saved = data?.milestones && Array.isArray(data.milestones)
      ? withoutPlaceholderMilestones(data.milestones)
      : [];
    return saved.length > 0 ? saved : DEFAULT_TIMELINE_MILESTONES;
  }, [data?.milestones]);

  const hasLeadingDuplicate = milestones.length > 1 && (
    (milestones[0].year === milestones[milestones.length - 1].year && milestones[1]?.year !== milestones[0].year) ||
    (milestones[0].year === "2026" && milestones[1]?.year === "2016")
  );
  const initialActiveIndex = hasLeadingDuplicate ? 1 : 0;
  const initialActiveTick = hasLeadingDuplicate ? 10 : 0;

  const [activeYearIndex, setActiveYearIndex] = useState(initialActiveIndex);
  const [activeTickGlobal, setActiveTickGlobal] = useState(initialActiveTick);

  const title = data?.title || "Our Story";
  let subtitle = data?.subtitle || "We work with government entities, public-sector organizations, leading\nbrands and large-scale events across the UAE and beyond.";
  if (subtitle.includes("major events")) {
    subtitle = subtitle.replace("major events", "large-scale events");
  }

  const ticksPerGap = 10; 
  const tickWidth = 36;
  const itemWidth = 360;

  // Dynamically calculate section height so all paragraphs/lines fit comfortably without cutting off
  const maxContentHeight = Math.max(
    ...milestones.map(m => {
      const contentList = Array.isArray(m.content) ? m.content : (m.content ? [m.content] : []);
      // Count what is actually shown: line breaks / block tags start a new line, other tags add no width,
      // and each line wraps to the card width (about 36 characters per line, a deliberately safe estimate).
      const effectiveLines = contentList.reduce((sum, p) => {
        const plain = (p || "")
          .replace(/<br\s*\/?>|<\/(div|p|li|h[1-6])>/gi, "\n")
          .replace(/<[^>]+>/g, "")
          .replace(/&nbsp;/gi, " ");
        return sum + plain.split("\n").reduce((n, line) => n + Math.max(1, Math.ceil(line.trim().length / 36)), 0);
      }, 0);
      const subtitleHeight = m.subtitle ? 44 : 0;
      const paragraphsGap = Math.max(0, (contentList.length - 1) * 18);
      return effectiveLines * 24 + subtitleHeight + paragraphsGap;
    }),
    220
  );

  // Portrait tablets (e.g. 13" iPad upright) have a lot of spare vertical space,
  // so the timeline is scaled up there to fill it instead of leaving an empty gap
  const [isPortraitTablet, setIsPortraitTablet] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px) and (orientation: portrait)");
    const update = () => setIsPortraitTablet(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const dynamicTrackHeight = isPortraitTablet
    ? Math.max(680, 260 + Math.round(maxContentHeight * 1.15) + 80)
    : Math.max(520, 220 + maxContentHeight + 80);

  useEffect(() => {
    const container = containerRef.current;
    const timelineContainer = timelineContainerRef.current;

    if (!container || !timelineContainer || milestones.length === 0) return;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      // Mobile View (< 768px): each year holds while its text and ticks fill together,
      // and only slides to the next year once that text is fully revealed
      mm.add("(max-width: 767px)", () => {
        const startExactIndex = hasLeadingDuplicate ? 1 : 0;
        const stepCount = Math.max(1, milestones.length - startExactIndex);
        const holdDuration = 300; // scroll distance the year stays put while its text reveals
        const revealDuration = 180; // portion of the hold spent revealing (rest is a short pause)
        const moveDuration = 260; // scroll distance for sliding to the next year
        const stepLength = holdDuration + moveDuration;
        const totalScroll = stepCount * holdDuration + (stepCount - 1) * moveDuration + 150;

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: container,
            pin: true,
            invalidateOnRefresh: true,
            refreshPriority: 1,
            scrub: 0.6,
            start: "top top",
            end: () => "+=" + totalScroll,
            onUpdate: (self) => {
              const t = self.progress * totalScroll;
              const r = Math.min(Math.floor(t / stepLength), stepCount - 1);
              const local = t - r * stepLength;
              const moveProgress = r < stepCount - 1 && local > holdDuration
                ? (local - holdDuration) / moveDuration
                : 0;
              const exactIndex = startExactIndex + r + moveProgress;
              setActiveYearIndex(Math.min(Math.floor(exactIndex + 0.3), milestones.length - 1));
              const tickProgress = Math.min(1, Math.max(0, local / revealDuration));
              setActiveTickGlobal((startExactIndex + r) * ticksPerGap + Math.round(tickProgress * ticksPerGap));
            }
          }
        });

        gsap.set(timelineContainer, { x: 0 });

        for (let r = 0; r < stepCount; r++) {
          const stepStart = r * stepLength;

          const contentEl = container.querySelector(`[data-milestone-content="${r + startExactIndex}"]`);
          const targets = contentEl?.querySelectorAll('.reveal-letter, .reveal-word');
          if (targets && targets.length > 0) {
            gsap.set(targets, { color: "#7195A8" });
            // duration + stagger together span revealDuration
            tl.to(targets, {
              color: "#ffffff",
              duration: revealDuration / 2,
              stagger: revealDuration / 2 / targets.length,
              ease: "none",
            }, stepStart);
          }

          if (r < stepCount - 1) {
            tl.to(timelineContainer, {
              x: -((r + 1) * itemWidth),
              duration: moveDuration,
              ease: "power2.inOut",
            }, stepStart + holdDuration);
          }
        }

        // Pad the timeline so its length matches the scroll distance
        tl.to({}, { duration: 0.001 }, totalScroll);
      });

      // Tablet, Laptop & Desktop (>= 768px): each card holds in place while its text reveals,
      // and the track only slides to the next card once that text is fully revealed
      mm.add("(min-width: 768px)", () => {
        const startExactIndex = hasLeadingDuplicate ? 1 : 0;
        const lastMilestoneIndex = milestones.length - 1;
        const stepCount = Math.max(1, milestones.length - startExactIndex);

        const totalPhysicalWidth = itemWidth * milestones.length;
        const leftPadding = 50;
        const maxTranslate = Math.max(0, totalPhysicalWidth - (window.innerWidth - leftPadding) + 60);

        // The leading duplicate (2026) is only a placeholder: start with it scrolled off,
        // so the first year (2016) sits in its slot instead of the 2026 text being visible
        const startMag = hasLeadingDuplicate ? itemWidth - tickWidth * 3 : 0;
        const endMag = hasLeadingDuplicate ? Math.max(maxTranslate, itemWidth) : maxTranslate;
        const xFor = (r: number) => -Math.min(startMag + r * itemWidth, Math.max(endMag, startMag));

        const holdDuration = 240; // scroll distance the card stays put while its text reveals
        const revealDuration = 150; // portion of the hold spent revealing (rest is a short pause)
        const moveDuration = 300; // scroll distance for sliding to the next card
        const stepLength = holdDuration + moveDuration;
        const totalScroll = stepCount * holdDuration + (stepCount - 1) * moveDuration + 120;

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: container,
            pin: true,
            invalidateOnRefresh: true,
            refreshPriority: 1,
            scrub: 0.5,
            start: "top top",
            end: () => "+=" + totalScroll,
            onUpdate: (self) => {
              const t = self.progress * totalScroll;
              const r = Math.min(Math.floor(t / stepLength), stepCount - 1);
              const local = t - r * stepLength;
              const moveProgress = r < stepCount - 1 && local > holdDuration
                ? (local - holdDuration) / moveDuration
                : 0;
              const exactIndex = startExactIndex + r + moveProgress;
              setActiveYearIndex(Math.min(Math.floor(exactIndex + 0.3), lastMilestoneIndex));
              // Ticks fill in sync with the text reveal while the card is held, then stay full while sliding
              const tickProgress = Math.min(1, Math.max(0, local / revealDuration));
              setActiveTickGlobal((startExactIndex + r) * ticksPerGap + Math.round(tickProgress * ticksPerGap));
            }
          }
        });

        gsap.set(timelineContainer, { x: xFor(0) });

        for (let r = 0; r < stepCount; r++) {
          const stepStart = r * stepLength;

          // Letter-by-letter reveal while the card is held in place
          const contentEl = container.querySelector(`[data-milestone-content="${r + startExactIndex}"]`);
          const targets = contentEl?.querySelectorAll('.reveal-letter, .reveal-word');
          if (targets && targets.length > 0) {
            gsap.set(targets, { color: "#7195A8" });
            // duration + stagger together span revealDuration
            tl.to(targets, {
              color: "#ffffff",
              duration: revealDuration / 2,
              stagger: revealDuration / 2 / targets.length,
              ease: "none",
            }, stepStart);
          }

          // Slide to the next card only after the hold
          if (r < stepCount - 1) {
            tl.to(timelineContainer, {
              x: xFor(r + 1),
              ease: "power1.inOut",
              duration: moveDuration,
            }, stepStart + holdDuration);
          }
        }

        // Pad the timeline so its length matches the scroll distance
        tl.to({}, { duration: 0.001 }, totalScroll);
      });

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
      const timer = setTimeout(() => {
        ScrollTrigger.refresh();
      }, 150);

      return () => {
        window.removeEventListener("resize", onResize);
        clearTimeout(timer);
      };
    }, container);

    return () => ctx.revert();
  }, [milestones, dynamicTrackHeight]);

  return (
    <section 
      ref={containerRef} 
      className="w-full bg-[#275A70] text-white min-h-[100dvh] min-h-screen flex flex-col justify-between md:portrait:!justify-center pt-32 sm:pt-36 md:pt-40 lg:pt-36 pb-8 sm:pb-12 lg:pb-16 overflow-hidden relative font-dm-sans"
    >
      <div className="about-story-header px-5 sm:px-8 md:px-[50px] mb-4 sm:mb-6 md:mb-6 lg:mb-8 md:portrait:!mb-14 w-full">
        <h2 
          className="font-schibsted-grotesk font-medium text-[25px] sm:text-3xl md:text-[37px] leading-[100%] tracking-[-0.03em] text-white mb-2 md:mb-3"
          style={{
            fontFamily: "var(--font-schibsted-grotesk), sans-serif",
            fontWeight: 500,
            lineHeight: "100%",
            letterSpacing: "-0.03em",
          }}
          dangerouslySetInnerHTML={{ __html: formatRichText(title) }}
        />
        <div className="max-w-2xl text-[15px] sm:text-[16px] md:text-[17px] lg:text-[18px] leading-relaxed font-dm-sans">
          <ScrollRevealText
            text={subtitle}
            wordByWord={false}
            revealAll={true}
            startColor="#7195A8"
            targetColor="#ffffff"
            lineClassName="leading-relaxed"
          />
        </div>
      </div>

      <div className="w-full overflow-hidden pl-5 sm:pl-8 md:pl-[50px] flex-1 md:portrait:!flex-none flex flex-col justify-end">
        <div ref={trackRef} className="relative" style={{ height: `${dynamicTrackHeight}px` }}>
          {/* Static Scanner Reference (Invisible) */}
          <div 
            ref={scannerRef}
            className="absolute top-0 w-0 h-0 opacity-0 invisible pointer-events-none"
            style={{ left: 0 }}
          />

          <div ref={timelineContainerRef} className="flex items-start h-full absolute inset-0 pointer-events-none">
            {milestones.map((item, index) => {
              const itemTick = index * ticksPerGap;
              const isActive = index === activeYearIndex;
              
              // Mobile-specific fill state
              const isLineFilledMobile = itemTick <= activeTickGlobal;
              const isYearPassedMobile = itemTick <= activeTickGlobal;

              // Laptop-specific scanner state
              const isPastDesktop = itemTick < activeTickGlobal - 5;
              
              const isHiddenOnMobile = index === 0 && hasLeadingDuplicate;

              return (
                <div key={index} className={isHiddenOnMobile ? "hidden md:flex h-full" : "flex h-full"}>
                  
                  <div className="relative shrink-0" style={{ width: tickWidth }}>
                    {/* Tall Year Divider Line */}
                    <div 
                      className={`absolute top-0 left-0 w-[3px] transition-all duration-300 bg-gradient-to-b ${
                        // Mobile: Progressive filling
                        isLineFilledMobile ? "from-white to-transparent opacity-100" : "from-[#7195A8] to-transparent opacity-35"
                      } ${
                        // Laptop (md+):
                        (isActive || index < activeYearIndex)
                          ? "md:from-white md:to-transparent md:opacity-100" 
                          : "md:from-[#7195A8] md:to-transparent md:opacity-50"
                      }`}
                      style={{ height: `${dynamicTrackHeight}px` }}
                    />

                    {/* Year Number */}
                    <div
                      className={`${isHiddenOnMobile ? "invisible " : ""}absolute top-0 left-[25px] transition-all duration-500 tracking-tight text-[33px] sm:text-7xl md:text-[80px] lg:text-[86px] leading-none ${
                        // Mobile classes
                        isActive 
                          ? "text-white opacity-100 font-bold" 
                          : isYearPassedMobile 
                            ? "text-white opacity-85 font-medium" 
                            : "text-[#7195A8] opacity-50 font-normal"
                      } ${
                        // Laptop (md+):
                        (isActive || index < activeYearIndex)
                          ? "md:text-white md:opacity-100 md:font-medium" 
                          : "md:text-[#7195A8] md:opacity-80 md:font-normal"
                      }`}
                    >
                      {item.year}
                    </div>

                    {/* Year Story Content */}
                    {!isHiddenOnMobile && item.content && (Array.isArray(item.content) ? item.content.length > 0 : Boolean(item.content)) && (
                      <div 
                        data-milestone-content={index}
                        className={`absolute top-[180px] lg:top-[195px] md:portrait:!top-[250px] left-[25px] w-[calc(100vw-80px)] sm:w-[350px] max-w-[350px] transition-opacity transition-transform duration-500 ease-out ${
                          isActive 
                            ? "opacity-100 translate-y-0 visible pointer-events-auto" 
                            : "opacity-0 translate-y-4 invisible pointer-events-none"
                        }`}
                      >
                        {item.subtitle && (
                          <div className="text-[15px] sm:text-[15px] md:portrait:!text-[17px] md:portrait:mb-1 font-normal mb-1.5 sm:mb-2">
                            <ScrollRevealText
                              text={item.subtitle}
                              wordByWord={false}
                              revealAll={true}
                              disableScrollTrigger={true}
                              startColor="#7195A8"
                              targetColor="#ffffff"
                              lineClassName="leading-normal font-normal"
                            />
                          </div>
                        )}
                        <div className="flex flex-col gap-3 sm:gap-4 text-[14px] sm:text-[13.5px] md:portrait:!text-[15px] leading-[1.6] sm:leading-[1.65] md:portrait:!leading-[1.7] tracking-wide">
                          {Array.isArray(item.content) ? (
                            item.content.map((paragraph, pIndex) => (
                              <ScrollRevealText
                                key={pIndex}
                                text={paragraph}
                                wordByWord={false}
                                revealAll={true}
                                disableScrollTrigger={true}
                                startColor="#7195A8"
                                targetColor="#ffffff"
                                lineClassName="leading-[1.6] sm:leading-[1.65] md:portrait:!leading-[1.7]"
                              />
                            ))
                          ) : (
                            <ScrollRevealText
                              text={item.content}
                              wordByWord={false}
                              revealAll={true}
                              disableScrollTrigger={true}
                              startColor="#7195A8"
                              targetColor="#ffffff"
                              lineClassName="leading-[1.6] sm:leading-[1.65] md:portrait:!leading-[1.7]"
                            />
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Intermediary Ticks */}
                  <div className="flex">
                    {Array.from({ length: ticksPerGap - 1 }).map((_, tickIndex) => {
                      const smallTickIndex = index * ticksPerGap + (tickIndex + 1);
                      
                      // Check if the tick has been passed globally (applicable to both mobile and desktop now)
                      const isTickPassedGlobally = smallTickIndex <= activeTickGlobal;
                      
                      return (
                        <div 
                          key={tickIndex} 
                          className="relative shrink-0"
                          style={{ width: tickWidth }}
                        >
                          <div 
                            className={`absolute top-[90px] lg:top-[95px] left-0 w-[2.5px] sm:w-[3px] h-[80px] lg:h-[90px] md:portrait:!h-[125px] transition-all duration-200 bg-gradient-to-b ${
                              // Global: Stay white once passed
                              isTickPassedGlobally 
                                ? "from-white to-transparent opacity-100 z-20 md:from-white md:to-transparent md:opacity-100 md:z-30" 
                                : "from-[#7195A8] to-transparent opacity-30 md:from-[#7195A8] md:to-transparent md:opacity-60"
                            }`}
                          />
                        </div>
                      );
                    })}
                    </div>

                  </div>
                );
              })}

              {/* Trailing ticks extending past the final year to seamlessly fill any remaining viewport space without an empty gap */}
              <div className="flex h-full shrink-0 pointer-events-none" aria-hidden="true">
                {Array.from({ length: 64 }).map((_, trailingIdx) => (
                  <div 
                    key={`trailing-tick-${trailingIdx}`} 
                    className="relative shrink-0"
                    style={{ width: tickWidth }}
                  >
                    <div 
                      className="absolute top-[90px] lg:top-[95px] left-0 w-[2.5px] sm:w-[3px] h-[80px] lg:h-[90px] md:portrait:!h-[125px] transition-all duration-200 bg-gradient-to-b from-[#7195A8] to-transparent opacity-30 md:from-[#7195A8] md:to-transparent md:opacity-60"
                    />
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      </section>
    );
  }

