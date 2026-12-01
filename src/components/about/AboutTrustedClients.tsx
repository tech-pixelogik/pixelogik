"use client";

import { formatRichText, stripHtml } from "@/lib/text/richText";

import { Fragment, useState, useEffect, useMemo, useRef } from "react";
import { motion, AnimatePresence, MotionConfig, useInView, type Variants } from "framer-motion";
import ScrollRevealText from "@/components/shared/ScrollRevealText";
import LogoPrefetch from "@/components/shared/LogoPrefetch";
import LogoPageDots from "@/components/shared/LogoPageDots";
import {
  CLIENT_TYPES,
  buildLogoPage,
  LOGO_GRID_SLOTS,
  uniqueLogos,
  type ClientLogoItem,
  LOGO_GRID_COLS,
  useVisibleLogoCols,
  usePreloadLogos,
  whenLogosReady,
} from "@/lib/cms/clients";

interface AboutTrustedClientsProps {
  data?: {
    titlePrefix?: string;
    title?: string;
    subtitle?: string;
    items?: ClientLogoItem[];
    logos?: ClientLogoItem[];
  };
}

const tabs = CLIENT_TYPES;

// Each card: the old logo shrinks into its centre while the new one grows out of it.
// Size eases in-out over 0.5s; the fade is quicker (0.3s, ease-in).
const flipTransition = (delay: number) => ({
  scale: { duration: 0.5, delay, ease: [0.42, 0, 0.58, 1] as const },
  opacity: { duration: 0.3, delay, ease: [0.42, 0, 1, 1] as const },
});

const logoTransition: Variants = {
  hidden: { opacity: 0, scale: 0 },
  visible: (delay: number) => ({ opacity: 1, scale: 1, transition: flipTransition(delay) }),
  exit: (delay: number) => ({ opacity: 0, scale: 0, transition: flipTransition(delay) }),
};

export default function AboutTrustedClients({ data }: AboutTrustedClientsProps) {
  const [activeTab, setActiveTab] = useState<string>(tabs[0]);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [gridHovered, setGridHovered] = useState(false);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [wave, setWave] = useState(0);
  const visibleCols = useVisibleLogoCols();
  const sectionRef = useRef<HTMLElement>(null);
  const introPlayed = useRef(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const isInView = useInView(sectionRef, { amount: 0.2 });

  const scrollToCenterTab = (tab: string) => {
    const btn = tabRefs.current[tab];
    const container = scrollContainerRef.current;
    if (btn && container) {
      const containerRect = container.getBoundingClientRect();
      const btnRect = btn.getBoundingClientRect();
      const currentScroll = container.scrollLeft;
      const offset = btnRect.left - containerRect.left;
      const targetScroll = currentScroll + offset - (container.clientWidth / 2) + (btn.clientWidth / 2);

      container.scrollTo({
        left: Math.max(0, targetScroll),
        behavior: "smooth",
      });
    }
  };

  // Mouse drag-to-scroll for the tab strip (touch already scrolls natively)
  const tabDragRef = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const handleTabsPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    tabDragRef.current = { x: e.clientX, left: e.currentTarget.scrollLeft, moved: false };
  };
  const handleTabsPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = tabDragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) > 5) {
      drag.moved = true;
      e.currentTarget.setPointerCapture?.(e.pointerId);
    }
    if (drag.moved) e.currentTarget.scrollLeft = drag.left - dx;
  };
  const endTabsDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = tabDragRef.current;
    if (!drag) return;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    // Keep the "moved" flag until the click that ends the drag has been swallowed
    setTimeout(() => { tabDragRef.current = null; }, 0);
  };

  const handleTabClick = (tab: string) => {
    setActiveTab(tab);
    setWave(0);
    setSelectedKey(null);
    scrollToCenterTab(tab);
  };

  const rawLogos: ClientLogoItem[] = useMemo(() => {
    if (data?.items && Array.isArray(data.items) && data.items.length > 0) {
      return data.items;
    }
    if (data?.logos && Array.isArray(data.logos) && !Array.isArray(data.logos[0]) && data.logos.length > 0) {
      return data.logos as ClientLogoItem[];
    }
    return [];
  }, [data?.items, data?.logos]);

  const filteredLogos = useMemo(
    () => rawLogos.filter(l => (l.type || "Govt & Public") === activeTab),
    [rawLogos, activeTab]
  );

  const logoPool = useMemo(() => uniqueLogos(filteredLogos), [filteredLogos]);

  // Preload every category's logos, not just the visible one, so tab switches never show unloaded images.
  usePreloadLogos(rawLogos);

  // A category that fits in the grid is one page; bigger ones are paged 18 at a time.
  const pageCount = Math.max(1, Math.ceil(logoPool.length / LOGO_GRID_SLOTS));

  // Categories that actually have logos, in tab order, for the auto-advance loop.
  const loopTabs = useMemo<string[]>(
    () => tabs.filter(tab => rawLogos.some(l => (l.type || "Govt & Public") === tab)),
    [rawLogos]
  );

  const activeGrid = useMemo(
    () => buildLogoPage(logoPool, wave % pageCount),
    [logoPool, wave, pageCount]
  );

  // The logos the next wave will show: the next page of this category, or the first page of the next one.
  const upcomingLogos = useMemo(() => {
    if (wave + 1 < pageCount) return buildLogoPage(logoPool, wave + 1).flat();
    const next = loopTabs[(loopTabs.indexOf(activeTab) + 1) % Math.max(loopTabs.length, 1)];
    if (!next || next === activeTab) return [];
    return buildLogoPage(uniqueLogos(rawLogos.filter(l => (l.type || "Govt & Public") === next)), 0).flat();
  }, [wave, pageCount, logoPool, loopTabs, activeTab, rawLogos]);

  useEffect(() => {
    setWave(0);
    setSelectedKey(null);
  }, [activeTab, logoPool]);

  useEffect(() => {
    setSelectedKey(null);
  }, [wave]);

  // After closing a logo card the pointer may still be over the cell (or a touch hover sticks), which would keep the auto wave paused.
  useEffect(() => {
    if (selectedKey === null) setHoveredKey(null);
  }, [selectedKey]);

  useEffect(() => {
    if (!isInView || selectedKey !== null || hoveredKey !== null || gridHovered) return;
    if (pageCount < 2 && loopTabs.length < 2) return;

    let cancelled = false;

    // Show every page of the current category, then move on to the next category (looping).
    const advance = () => {
      if (document.visibilityState !== "visible") return;
      if (wave + 1 < pageCount) {
        whenLogosReady(buildLogoPage(logoPool, wave + 1).flat()).then(() => {
          if (!cancelled) setWave(wave + 1);
        });
        return;
      }
      const index = loopTabs.indexOf(activeTab);
      const next = loopTabs[(index + 1) % loopTabs.length];
      if (next && next !== activeTab) {
        // Only switch once the next category's logos are decoded, so the wave never reveals blanks.
        const nextLogos = uniqueLogos(rawLogos.filter(l => (l.type || "Govt & Public") === next));
        whenLogosReady(nextLogos).then(() => {
          if (cancelled) return;
          setActiveTab(next);
          scrollToCenterTab(next);
        });
      } else if (pageCount > 1) {
        setWave(0);
      }
    };

    // First wave plays 3s after the section scrolls into view (when the category has several pages), then every 6s.
    const delay = !introPlayed.current && pageCount > 1 ? 3000 : 6000;
    const timer = setTimeout(() => {
      introPlayed.current = true;
      advance();
    }, delay);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isInView, selectedKey, hoveredKey, gridHovered, wave, activeTab, pageCount, loopTabs]);

  // Click outside or press Escape to dismiss the selected logo description
  useEffect(() => {
    if (!selectedKey) return;

    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (sectionRef.current && !sectionRef.current.contains(e.target as Node)) {
        setSelectedKey(null);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedKey(null);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedKey]);

  const flatItems = useMemo(() => {
    return activeGrid.flatMap((row, rowIndex) =>
      row.map((slot, colIndex) => ({
        ...slot,
        rowIndex,
        colIndex,
        globalIndex: rowIndex * 6 + colIndex,
        key: `${rowIndex}-${colIndex}`,
      }))
    );
  }, [activeGrid]);

  const selectedItem = useMemo(
    () => flatItems.find((item) => item.key === selectedKey),
    [flatItems, selectedKey]
  );

  const rawTitlePrefix = data?.titlePrefix !== undefined ? data.titlePrefix : "Trusted";
  const rawTitle = data?.title || "by Government, Brands & Global Events";
  let subtitle = data?.subtitle || "We work with government entities, public-sector organizations, leading\nbrands and large-scale events across the UAE and beyond.";
  if (subtitle.includes("major events")) {
    subtitle = subtitle.replace("major events", "large-scale events");
  }

  const selectedIdx = selectedKey
    ? flatItems.findIndex((item) => item.key === selectedKey)
    : -1;
  const mobileCardRowEnd =
    selectedIdx < 0
      ? -1
      : Math.min(
          (Math.floor(selectedIdx / visibleCols) + 1) * visibleCols - 1,
          flatItems.length - 1,
        );

  return (
    <section 
      ref={sectionRef} 
      onClick={() => {
        if (selectedKey) setSelectedKey(null);
      }}
      className="w-full bg-white px-5 sm:px-8 md:px-[50px] pb-16 md:pb-24 pt-8 md:pt-16"
    >
      <div className="w-full flex flex-col items-center text-center">
        {/* Separator Line */}
        <div className="w-full h-[1px] bg-gray-200 mb-12 md:mb-20"></div>

        {/* Title */}
        <h2 className="text-[26px] sm:text-4xl md:text-[42px] font-medium tracking-tight text-[#1a1a1a] mb-4 sm:mb-6 font-schibsted-grotesk rich-text-content whitespace-pre-wrap">
          <span
            className="text-[#1D5172]"
            dangerouslySetInnerHTML={{ __html: formatRichText(rawTitlePrefix) }}
          />{" "}
          <span dangerouslySetInnerHTML={{ __html: formatRichText(rawTitle) }} />
        </h2>

        {/* Subtitle */}
        <div className="max-w-3xl text-[15px] sm:text-[16px] md:text-[18px] mb-8 sm:mb-12 font-dm-sans max-sm:text-center max-sm:[text-wrap:balance]">
          <ScrollRevealText
            text={subtitle}
            wordByWord={false}
            revealAll={true}
            startColor="#a8a8a8"
            targetColor="#000000"
            lineClassName="leading-relaxed max-sm:!inline max-sm:after:content-['_']"
          />
        </div>

        {/* Category Tabs Filter */}
        <div 
          ref={scrollContainerRef}
          onPointerDown={handleTabsPointerDown}
          onPointerMove={handleTabsPointerMove}
          onPointerUp={endTabsDrag}
          onPointerCancel={endTabsDrag}
          onClickCapture={(e) => {
            if (tabDragRef.current?.moved) {
              e.preventDefault();
              e.stopPropagation();
            }
          }}
          className="w-full mb-10 sm:mb-14 md:mb-16 overflow-x-auto no-scrollbar py-1 overscroll-x-contain cursor-grab active:cursor-grabbing"
        >
          <div className="flex w-max min-w-full justify-center px-4 sm:px-6">
            <div className="inline-flex flex-row flex-nowrap items-center bg-[#F0F4F7] border border-[#D0DFE8] rounded-full p-1 sm:p-1.5 gap-1 sm:gap-1.5 md:gap-1.5 lg:gap-2 select-none shadow-sm shrink-0">
              {tabs.map((tab) => (
                <button
                  key={tab}
                  ref={(el) => {
                    tabRefs.current[tab] = el;
                  }}
                  onClick={() => handleTabClick(tab)}
                  className={`transition-all duration-300 font-manrope flex items-center justify-center text-center whitespace-nowrap shrink-0 py-2 sm:py-2.5 px-3 sm:px-3.5 md:px-4.5 lg:px-6 h-[38px] sm:h-[40px] md:h-11 rounded-full text-[12.5px] sm:text-[13px] md:text-[13.5px] lg:text-[15px] tracking-[-0.02em] font-medium cursor-pointer active:scale-95 leading-tight ${
                    activeTab === tab
                      ? "bg-[#1D5172] text-white font-semibold shadow-sm"
                      : "bg-transparent text-[#3A7592] hover:text-[#1D5172]"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ── Logos Grid (Matching Homepage Style) ── */}
        <LogoPrefetch logos={upcomingLogos} />
        <MotionConfig reducedMotion="never">
          <div className="grid grid-cols-3 md:grid-cols-6 gap-0 w-full items-center" onMouseEnter={() => setGridHovered(true)} onMouseLeave={() => setGridHovered(false)}>
            {flatItems.map((slot, i) => {
              const isSelected = selectedKey === slot.key;
              const isHovered = hoveredKey === slot.key;
              const anySelected = selectedKey !== null;
              const isBlurred = anySelected && !isSelected;

              const tooltipOnLeft = slot.colIndex >= 3;
              // Ripple from the top-left of what is actually visible (3 cols on mobile, 6 on desktop).
              const visualIndex = slot.rowIndex * LOGO_GRID_COLS + slot.colIndex;
              const staggerDelay = (Math.floor(visualIndex / visibleCols) + (visualIndex % visibleCols)) * 0.2;

              return (
                <Fragment key={slot.key}>
                <div
                  className={`relative flex items-center justify-center cursor-pointer h-[76px] sm:h-[96px] md:h-[88px] lg:h-[124px] xl:h-[148px] w-full transition-all duration-300 ${
                    isSelected ? "z-40" : isHovered ? "z-20" : "z-10"
                  }`}
                  onMouseEnter={() => setHoveredKey(slot.key)}
                  onMouseLeave={() => setHoveredKey(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedKey(prev => prev === slot.key ? null : slot.key);
                  }}
                >
                  <motion.div
                    className="relative flex items-center justify-center w-full h-full mix-blend-multiply"
                    animate={{
                      opacity: isSelected ? 1 : isBlurred ? 0.2 : 1,
                      scale: isSelected ? 1.12 : (isHovered && !anySelected ? 1.08 : 1),
                      filter: isBlurred ? "blur(4px)" : "blur(0px)",
                    }}
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <AnimatePresence initial={false} mode="sync" custom={staggerDelay}>
                      <motion.img
                        key={slot.src}
                        src={slot.src}
                        alt={slot.alt || stripHtml(slot.name)}
                        className="absolute inset-0 w-full h-full object-contain object-center"
                        custom={staggerDelay}
                        variants={logoTransition}
                        initial="hidden"
                        animate="visible"
                        exit="exit"
                      />
                    </AnimatePresence>
                  </motion.div>

                  {/* Inline desktop tooltip / card — only on click */}
                      <div
                        className={`absolute top-0 bottom-0 z-50 hidden lg:flex items-center pointer-events-none ${tooltipOnLeft ? "right-full pr-4" : "left-full pl-4"}`}
                      >
                  <AnimatePresence>
                    {isSelected && slot.description && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.94, x: tooltipOnLeft ? 8 : -8 }}
                        animate={{ opacity: 1, scale: 1, x: 0 }}
                        exit={{ opacity: 0, scale: 0.94, x: tooltipOnLeft ? 8 : -8 }}
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        onClick={(e) => e.stopPropagation()}
                        className="pointer-events-auto"
                        style={{ width: "240px" }}
                      >
                        <div className="bg-white/95 backdrop-blur-md rounded-xl p-3.5 shadow-[0_8px_30px_rgba(0,0,0,0.12)] border border-gray-200/80 text-left select-text">
                          <div className="flex items-start justify-between gap-2 mb-1">
                            <span className="font-semibold text-[13px] text-gray-900 font-[var(--font-schibsted-grotesk)] tracking-tight leading-snug min-w-0 break-words">
                              {stripHtml(slot.name)}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedKey(null);
                              }}
                              className="text-gray-400 hover:text-gray-700 p-0.5 rounded-full hover:bg-gray-100 transition-colors shrink-0 cursor-pointer"
                              aria-label="Close"
                            >
                              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                              </svg>
                            </button>
                          </div>
                          <div
                            className="font-[var(--font-dm-sans)] text-[12.5px] leading-[155%] text-gray-600 font-normal"
                            dangerouslySetInnerHTML={{ __html: formatRichText(slot.description) }}
                          />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                      </div>
                </div>
                {i === mobileCardRowEnd && (
                  <div className="col-span-full relative h-0 z-50 lg:hidden">
                  <AnimatePresence>
                    {selectedItem && selectedItem.description && (
                      <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              key="mobile-card"
              className="absolute left-0 right-0 top-0 z-50 lg:hidden mx-auto w-full max-w-md bg-white/95 backdrop-blur-md rounded-xl p-4 shadow-lg border border-gray-200/80 text-left select-text"
            >
              <div className="flex items-start justify-between gap-2 mb-1.5">
                <span className="font-semibold text-[14px] text-gray-900 font-[var(--font-schibsted-grotesk)] leading-snug min-w-0 break-words">
                  {stripHtml(selectedItem.name)}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedKey(null)}
                  className="shrink-0 text-gray-400 hover:text-gray-700 p-1 rounded-full hover:bg-gray-100 transition-colors cursor-pointer"
                  aria-label="Close"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div
                className="font-[var(--font-dm-sans)] text-[13px] leading-[155%] text-gray-600 font-normal"
                dangerouslySetInnerHTML={{ __html: formatRichText(selectedItem.description) }}
              />
            </motion.div>
                    )}
                  </AnimatePresence>
                  </div>
                )}
                </Fragment>
              );
            })}
          </div>
        </MotionConfig>

        <LogoPageDots
          count={pageCount}
          active={wave % pageCount}
          onSelect={setWave}
          className="mt-8 sm:mt-10"
        />
      </div>
    </section>
  );
}
