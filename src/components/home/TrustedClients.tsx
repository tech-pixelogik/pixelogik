"use client";

import { formatRichText, stripHtml } from "@/lib/text/richText";
import { Fragment, useState, useEffect, useMemo, useRef } from "react";
import {
  motion,
  AnimatePresence,
  MotionConfig,
  useInView,
  type Variants,
} from "framer-motion";
import Button from "@/components/ui/Button";
import ScrollRevealText from "@/components/shared/ScrollRevealText";
import LogoPrefetch from "@/components/shared/LogoPrefetch";
import LogoPageDots from "@/components/shared/LogoPageDots";

import {
  CLIENT_TYPES,
  type ClientType,
  type ClientLogoItem,
  LOGO_GRID_COLS,
  LOGO_GRID_ROWS,
  LOGO_GRID_SLOTS,
  uniqueLogos,
  getLogoPageCount,
  buildLogoPage,
  useVisibleLogoCols,
  usePreloadLogos,
  whenLogosReady,
} from "@/lib/cms/clients";

export {
  CLIENT_TYPES,
  type ClientType,
  type ClientLogoItem,
  LOGO_GRID_COLS,
  LOGO_GRID_ROWS,
  LOGO_GRID_SLOTS,
  uniqueLogos,
  getLogoPageCount,
  buildLogoPage,
};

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

interface ClientsProps {
  data?: {
    title?: string;
    subtitle?: string;
    btn?: string;
    btn_link?: string;
    btnLink?: string;
    items?: ClientLogoItem[];
    logos?:
      ClientLogoItem[] | { src: string; name: string; description: string }[][];
  };
}

export default function TrustedClients({ data }: ClientsProps) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [gridHovered, setGridHovered] = useState(false);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const isAgencyPartner = (item: ClientLogoItem) => {
    const t = (item?.type || "").trim().toLowerCase();
    return (
      t === "agency partnerships" || t === "agency partners" || t === "agency"
    );
  };

  // Memoized so logoPool stays stable between renders; otherwise the reset effect restarts the wave every tick.
  const availableLogos = useMemo<ClientLogoItem[]>(() => {
    const rawList: ClientLogoItem[] =
      data?.items && Array.isArray(data.items) && data.items.length > 0
        ? data.items
        : data?.logos &&
            Array.isArray(data.logos) &&
            !Array.isArray(data.logos[0]) &&
            data.logos.length > 0
          ? (data.logos as ClientLogoItem[])
          : [];
    return rawList.filter((item) => !isAgencyPartner(item));
  }, [data?.items, data?.logos]);

  const [wave, setWave] = useState(0);
  const waveRef = useRef(0);
  waveRef.current = wave;
  const visibleCols = useVisibleLogoCols();
  const sectionRef = useRef<HTMLElement>(null);
  const introPlayed = useRef(false);
  const isInView = useInView(sectionRef, { amount: 0.2 });

  const logoPool = useMemo(() => {
    let list: ClientLogoItem[] = [];
    if (
      data?.logos &&
      Array.isArray(data.logos) &&
      Array.isArray(data.logos[0])
    ) {
      list = (data.logos as ClientLogoItem[][]).flat();
    } else {
      list = availableLogos;
    }
    return uniqueLogos(list.filter((item) => !isAgencyPartner(item)));
  }, [data?.logos, availableLogos]);

  usePreloadLogos(logoPool);

  const pageCount = getLogoPageCount(logoPool.length);

  const activeGrid = useMemo(
    () => buildLogoPage(logoPool, wave % pageCount),
    [logoPool, wave, pageCount],
  );

  useEffect(() => {
    setWave(0);
    setSelectedKey(null);
  }, [logoPool]);

  useEffect(() => {
    setSelectedKey(null);
  }, [wave]);

  // After closing a logo card the pointer may still be over the cell (or a touch hover sticks), which would keep the auto wave paused.
  useEffect(() => {
    if (selectedKey === null) setHoveredKey(null);
  }, [selectedKey]);

  useEffect(() => {
    // Paused while a card is open or hovered.
    if (!isInView || selectedKey !== null || hoveredKey !== null || gridHovered || pageCount < 2) return;

    // Finish the ripple, then hold the complete grid before the next wave.
    let cancelled = false;
    // Only start a wave once the next page's logos are fully loaded, so it never reveals blanks.
    // `inFlight` stops a slow load from stacking up several pending waves.
    let inFlight = false;
    const advance = () => {
      if (inFlight || typeof document === "undefined" || document.visibilityState !== "visible") return Promise.resolve();
      const nextPage = (waveRef.current + 1) % pageCount;
      inFlight = true;
      return whenLogosReady(buildLogoPage(logoPool, nextPage).flat()).then(() => {
        inFlight = false;
        if (!cancelled) setWave(nextPage);
      });
    };

    let interval: ReturnType<typeof setInterval> | undefined;
    // First wave: 3s after the section scrolls into view, then wait for the next logos to load and swap;
    // the regular 6s cycle only starts once that first wave has played. Later waves are unchanged.
    const firstDelay = introPlayed.current ? 6000 : 3000;
    const first = setTimeout(() => {
      introPlayed.current = true;
      advance().then(() => {
        if (!cancelled) interval = setInterval(advance, 6000);
      });
    }, firstDelay);
    return () => {
      cancelled = true;
      clearTimeout(first);
      if (interval) clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isInView, selectedKey, hoveredKey, gridHovered, pageCount, logoPool]);

  // Click outside or press Escape to dismiss the selected logo description
  useEffect(() => {
    if (!selectedKey) return;

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (
        sectionRef.current &&
        !sectionRef.current.contains(e.target as Node)
      ) {
        setSelectedKey(null);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedKey(null);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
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
      })),
    );
  }, [activeGrid]);

  const selectedItem = useMemo(
    () => flatItems.find((item) => item.key === selectedKey),
    [flatItems, selectedKey],
  );

  const defaultSubtitle =
    "We work with government entities, public-sector organizations, leading brands and large-scale events across the UAE and beyond.";
  const rawSubtitle = (data?.subtitle || "").trim();
  const subtitleText = rawSubtitle || defaultSubtitle;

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
      className="pt-8 md:pt-12 pb-16 md:pb-24 bg-gray-50"
    >
      <div className="w-full px-5 sm:px-8 md:px-[50px]">
        {/* ── Header ── */}
        <div className="flex flex-col lg:flex-row justify-between items-start mb-10 sm:mb-14 md:mb-16 lg:mb-20 gap-6 lg:gap-8">
          <h2
            className="font-[var(--font-schibsted-grotesk)] text-[25px] sm:text-3xl md:text-[32px] lg:text-[44px] font-medium leading-[132%] md:leading-[136%] lg:leading-[144%] tracking-[-0.03em] w-full lg:w-auto lg:max-w-[460px] bg-gradient-to-r from-[#080808] via-[#205e78] via-[#267298] via-[#205e78] to-[#080808] bg-[length:200%_auto] animate-shimmer bg-clip-text text-transparent inline-block"
            dangerouslySetInnerHTML={{
              __html: formatRichText(
                data?.title || "Trusted by 300+ Clients Across Sectors",
              ),
            }}
          />
          <div
            className="font-[var(--font-dm-sans)] mt-1 sm:mt-2 text-[15px] sm:text-[17px] md:text-[17px] lg:text-[22px] w-full lg:w-auto md:max-w-[620px] lg:max-w-[550px]"
            style={{
              fontWeight: 400,
              lineHeight: "122%",
              letterSpacing: "-0.02em",
            }}
          >
            <ScrollRevealText
              text={subtitleText}
              wordByWord={false}
              revealAll={true}
              startColor="#a8a8a8"
              targetColor="#000000"
              lineClassName="leading-[1.22]"
            />
          </div>
        </div>

        {/* ── Logos Grid ── */}
        <LogoPrefetch logos={buildLogoPage(logoPool, (wave + 1) % pageCount).flat()} />
        <MotionConfig reducedMotion="never">
          <div className="grid grid-cols-3 md:grid-cols-6 gap-0 w-full items-center" onMouseEnter={() => setGridHovered(true)} onMouseLeave={() => setGridHovered(false)}>
            {flatItems.map((slot, i) => {
              const isSelected = selectedKey === slot.key;
              const isHovered = hoveredKey === slot.key;
              const anySelected = selectedKey !== null;
              const isBlurred = anySelected && !isSelected;

              const tooltipOnLeft = slot.colIndex >= 3;
              // Ripple from the top-left of what is actually visible (3 cols on mobile, 6 on desktop).
              const visualIndex =
                slot.rowIndex * LOGO_GRID_COLS + slot.colIndex;
              const staggerDelay =
                (Math.floor(visualIndex / visibleCols) +
                  (visualIndex % visibleCols)) *
                0.2;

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
                    setSelectedKey((prev) =>
                      prev === slot.key ? null : slot.key,
                    );
                  }}
                >
                  <motion.div
                    className="relative flex items-center justify-center w-full h-full mix-blend-multiply"
                    animate={{
                      opacity: isSelected ? 1 : isBlurred ? 0.2 : 1,
                      scale: isSelected
                        ? 1.12
                        : isHovered && !anySelected
                          ? 1.08
                          : 1,
                      filter: isBlurred ? "blur(4px)" : "blur(0px)",
                    }}
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <AnimatePresence
                      initial={false}
                      mode="sync"
                      custom={staggerDelay}
                    >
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
                          initial={{
                            opacity: 0,
                            scale: 0.94,
                            x: tooltipOnLeft ? 8 : -8,
                          }}
                          animate={{ opacity: 1, scale: 1, x: 0 }}
                          exit={{
                            opacity: 0,
                            scale: 0.94,
                            x: tooltipOnLeft ? 8 : -8,
                          }}
                          transition={{
                            duration: 0.2,
                            ease: [0.22, 1, 0.36, 1],
                          }}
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
                                <svg
                                  className="w-3.5 h-3.5"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M6 18L18 6M6 6l12 12"
                                  />
                                </svg>
                              </button>
                            </div>
                            <div
                              className="font-[var(--font-dm-sans)] text-[12.5px] leading-[155%] text-gray-600 font-normal"
                              dangerouslySetInnerHTML={{
                                __html: formatRichText(slot.description),
                              }}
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
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
              <div
                className="font-[var(--font-dm-sans)] text-[13px] leading-[155%] text-gray-600 font-normal"
                dangerouslySetInnerHTML={{
                  __html: formatRichText(selectedItem.description),
                }}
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

        {/* ── Footer Button ── */}
        <div className="mt-12 sm:mt-16 md:mt-20 flex justify-center w-full">
          <Button
            href={data?.btn_link || data?.btnLink || "/about"}
            variant="outline-brand"
            size="md"
            className="w-auto min-w-[170px] sm:min-w-[190px] lg:min-w-[215px] px-7 sm:px-8 text-[15px] lg:text-[16px]"
          >
            {data?.btn || "More About Pixelogik"}
          </Button>
        </div>
      </div>
    </section>
  );
}
