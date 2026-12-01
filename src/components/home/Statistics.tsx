"use client";

import { useEffect, useRef, useState, useMemo, type CSSProperties } from "react";
import { motion, useInView, type Variants } from "framer-motion";
import Button from "@/components/ui/Button";
import AnimatedCounter from "@/components/shared/AnimatedCounter";
import ScrollRevealText from "@/components/shared/ScrollRevealText";
import { type ClientLogoItem } from "@/components/home/TrustedClients";
import { formatRichText } from "@/lib/text/richText";
import { loadReadyLogos, uniqueLogos } from "@/lib/cms/clients";

// Crops transparent / white padding off a logo (this carousel only) so the artwork fills its slot.
// Falls back to the original image if the browser can't read its pixels (e.g. no CORS headers).
const trimCache = new Map<string, Promise<string>>();
const trimLogoPadding = (src: string): Promise<string> => {
  let hit = trimCache.get(src);
  if (hit) return hit;
  hit = new Promise<string>((resolve) => {
    // SVGs are already sharp at any size; rasterising them to a canvas would make them blurry on retina screens.
    if (/\.svg($|\?|#)/i.test(src) || src.startsWith("data:image/svg")) return resolve(src);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onerror = () => resolve(src);
    img.onload = () => {
      try {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        if (!w || !h) return resolve(src);
        // Keep the full source resolution (up to 2400px): the old 600px cap made logos soft on 2x retina screens (iPad).
        const scale = Math.min(1, 2400 / Math.max(w, h));
        const cw = Math.max(1, Math.round(w * scale));
        const ch = Math.max(1, Math.round(h * scale));
        const canvas = document.createElement("canvas");
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) return resolve(src);
        ctx.drawImage(img, 0, 0, cw, ch);
        const { data } = ctx.getImageData(0, 0, cw, ch);
        let minX = cw, minY = ch, maxX = -1, maxY = -1;
        for (let y = 0; y < ch; y++) {
          for (let x = 0; x < cw; x++) {
            const i = (y * cw + x) * 4;
            const a = data[i + 3];
            const nearWhite = data[i] > 245 && data[i + 1] > 245 && data[i + 2] > 245;
            if (a > 24 && !nearWhite) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }
        if (maxX < 0) return resolve(src);
        const pad = 2;
        minX = Math.max(0, minX - pad);
        minY = Math.max(0, minY - pad);
        maxX = Math.min(cw - 1, maxX + pad);
        maxY = Math.min(ch - 1, maxY + pad);
        // Nothing worth cropping → keep the original
        if ((maxX - minX + 1) / cw > 0.97 && (maxY - minY + 1) / ch > 0.97) return resolve(src);
        const out = document.createElement("canvas");
        out.width = maxX - minX + 1;
        out.height = maxY - minY + 1;
        const octx = out.getContext("2d")!;
        octx.imageSmoothingQuality = "high";
        octx.drawImage(canvas, minX, minY, out.width, out.height, 0, 0, out.width, out.height);
        resolve(out.toDataURL("image/png"));
      } catch {
        resolve(src);
      }
    };
    img.src = src;
  });
  trimCache.set(src, hit);
  return hit;
};

interface StatisticsProps {
  data?: {
    titlePrefix?: string;
    title_prefix?: string;
    title?: string;
    description?: string;
    subtitle?: string;
    desc?: string;
    buttonText?: string;
    btn_text?: string;
    buttonLink?: string;
    btn_link?: string;
    stat1?: string;
    stat1_label?: string;
    stat2?: string;
    stat2_label?: string;
    stat3?: string;
    stat3_label?: string;
    stat4?: string;
    stat4_label?: string;
    clientLogosLabel?: string;
  };
  clients?: ClientLogoItem[];
}

export default function Statistics({ data, clients }: StatisticsProps) {
  const stats = [
    { value: data?.stat1 || "100+", label: data?.stat1_label || "Projects" },
    { value: data?.stat2 || "50+", label: data?.stat2_label || "Clients" },
    { value: data?.stat3 || "5", label: data?.stat3_label || "Awards" },
    { value: data?.stat4 || "50+", label: data?.stat4_label || "Creative Professionals" },
  ];

  const titlePrefix = data?.title_prefix ?? data?.titlePrefix ?? "Trusted by ";
  const title = data?.title || "government entities,\nleading brands and major events";
  
  // Keep "leading brands and major events" together on the second line from tablet width up,
  // even when the saved title has no manual line break after "entities,".
  let titleHtml = formatRichText(title);
  if (!/<br\s*\/?>/i.test(titleHtml)) {
    titleHtml = titleHtml.replace(
      /(entities,)\s+(?=leading brands)/i,
      '$1<br class="hidden md:block" /> ',
    );
  }

  const rawDesc = data?.description ?? data?.subtitle ?? data?.desc;
  const defaultDesc = "We partner with leading government entities, visionary brands, and global events to produce world-class creative media and compelling visual stories.";
  const descriptionText = rawDesc !== undefined ? rawDesc : defaultDesc;

  const btnText = data?.btn_text ?? data?.buttonText ?? "More About Us";
  const rawBtnLink = data?.btn_link ?? data?.buttonLink;
  const btnLink = (rawBtnLink && rawBtnLink !== "#about") ? rawBtnLink : "/about";

  const isAgencyPartner = (item: ClientLogoItem) => {
    const t = (item?.type || '').trim().toLowerCase();
    return t === 'agency partnerships' || t === 'agency partners' || t === 'agency';
  };

  const clientList = (clients && Array.isArray(clients) && clients.length > 0)
    // The admin stores newest-first; uniqueLogos reverses it so the first-added logo comes first.
    ? uniqueLogos(clients.filter(c => !isAgencyPartner(c)))
    : [];

  // Logos are brought in a few at a time: the first batch is loaded straight away so the carousel
  // is visible as soon as the section is reached, and the next batch is fetched in the background
  // while the animation runs. Only fully loaded, decoded logos ever enter the carousel, so one can
  // never slide in blank. Names/descriptions are plain text and are only shown when a logo is clicked.
  const logoKey = clientList.map((c) => c.src).join("|");
  const [readyLogos, setReadyLogos] = useState<ClientLogoItem[]>([]);
  const cursorRef = useRef(0);
  const loadingRef = useRef(false);
  const generationRef = useRef(0);
  const clientListRef = useRef(clientList);
  clientListRef.current = clientList;
  const LOGO_BATCH = 4;

  const prepareLogos = async (items: ClientLogoItem[]) => {
    const trimmed = await Promise.all(items.map(async (c) => ({ ...c, src: await trimLogoPadding(c.src) })));
    const plain = trimmed.filter((t) => !t.src.startsWith("data:"));
    const okPlain = new Set((await loadReadyLogos(plain)).map((t) => t.src));
    return trimmed.filter((t) => t.src.startsWith("data:") || okPlain.has(t.src));
  };

  const loadNextBatch = async () => {
    if (loadingRef.current) return;
    const generation = generationRef.current;
    loadingRef.current = true;
    try {
      let ok: ClientLogoItem[] = [];
      // Keep going if a whole batch failed to load, so one bad URL can't stall the carousel
      while (ok.length === 0 && cursorRef.current < clientListRef.current.length) {
        const start = cursorRef.current;
        cursorRef.current = start + LOGO_BATCH;
        ok = await prepareLogos(clientListRef.current.slice(start, start + LOGO_BATCH));
        if (generation !== generationRef.current) return;
      }
      if (ok.length) setReadyLogos((prev) => [...prev, ...ok]);
    } finally {
      if (generation === generationRef.current) loadingRef.current = false;
    }
  };

  useEffect(() => {
    generationRef.current += 1;
    cursorRef.current = 0;
    loadingRef.current = false;
    setReadyLogos([]);
    if (clientListRef.current.length) loadNextBatch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [logoKey]);

  // Stepped carousel: the centre logo is enlarged; every tick the row glides one slot left,
  // the next logo grows into the centre and the old centre shrinks away on the left.
  const carouselLogos = useMemo(() => {
    if (readyLogos.length === 0) return [];
    let base = [...readyLogos];
    while (base.length < 4) base = [...base, ...readyLogos];
    return base;
  }, [readyLogos]);
  const [tick, setTick] = useState(0);

  // Keep a few logos ahead of the carousel loaded
  useEffect(() => {
    if (readyLogos.length - tick <= LOGO_BATCH && cursorRef.current < clientListRef.current.length) {
      loadNextBatch();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readyLogos.length, tick, logoKey]);
  const [carouselPaused, setCarouselPaused] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once: false, amount: 0.15 });

  // Start moving right away when the section comes into view (first step after a short beat),
  // then keep a steady pace. Pausing on hover/click and resuming does not replay the quick start.
  const carouselReady = carouselLogos.length > 1;
  const quickStartRef = useRef(true);
  useEffect(() => {
    if (!isInView) quickStartRef.current = true;
  }, [isInView]);
  useEffect(() => {
    if (!isInView || carouselPaused || !carouselReady) return;
    let interval: ReturnType<typeof setInterval> | undefined;
    const first = setTimeout(
      () => {
        quickStartRef.current = false;
        setTick((t) => t + 1);
        interval = setInterval(() => setTick((t) => t + 1), 2400);
      },
      quickStartRef.current ? 350 : 2400
    );
    return () => {
      clearTimeout(first);
      if (interval) clearInterval(interval);
    };
  }, [isInView, carouselPaused, carouselReady]);

  // Animation cycle step: 0 -> 1 -> 2 -> 3 -> 0 ...
  // Step 0: Box A at Pos 0 (Top-Left), Box B at Pos 3 (Bottom-Right)
  // Step 1: Box A at Pos 1 (Top-Right), Box B at Pos 2 (Bottom-Left)
  // Step 2: Box A at Pos 3 (Bottom-Right), Box B at Pos 0 (Top-Left)
  // Step 3: Box A at Pos 2 (Bottom-Left), Box B at Pos 1 (Top-Right)
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    if (!isInView) return;

    const interval = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % 4);
    }, 3200);

    return () => clearInterval(interval);
  }, [isInView]);

  // Responsive percentage coordinates for the 4 positions
  // Moving element size is 53.834% width x 52.273% height of container
  // Translation offsets relative to moving element: (301/351) = 85.755%, (210/230) = 91.304%
  const posCoords = [
    { x: "0%", y: "0%" },          // Pos 0: Top-Left
    { x: "85.755%", y: "0%" },     // Pos 1: Top-Right
    { x: "0%", y: "91.304%" },     // Pos 2: Bottom-Left
    { x: "85.755%", y: "91.304%" },// Pos 3: Bottom-Right
  ];

  // Map step index to pos indices for Box A and Box B
  const boxAPosOrder = [0, 1, 3, 2];
  const boxBPosOrder = [3, 2, 0, 1];

  const currentBoxAPos = boxAPosOrder[activeStep];
  const currentBoxBPos = boxBPosOrder[activeStep];

  const transitionConfig = {
    type: "spring" as const,
    stiffness: 85,
    damping: 18,
    mass: 0.9,
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.12,
        delayChildren: 0.1,
      },
    },
  };

  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 40, scale: 0.95, filter: "blur(10px)" },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      filter: "blur(0px)",
      transition: {
        type: "spring" as const,
        damping: 25,
        stiffness: 120,
        mass: 1,
      },
    },
  };

  return (
    <section className="pt-16 sm:pt-20 md:pt-24 bg-white flex flex-col items-center w-full overflow-hidden" ref={containerRef}>
      <div className="w-full px-5 sm:px-8 md:px-[50px] flex flex-col xl:flex-row items-center justify-between gap-12 sm:gap-14 xl:gap-10 pb-16 sm:pb-20 md:pb-24">
        
        {/* Top/Left: Text, Description, Client Logos & CTA Button */}
        <motion.div 
          className="w-full xl:w-[46%] xl:max-w-[564px] flex flex-col items-start justify-between shrink-0"
          initial={{ opacity: 0, x: -40 }}
          animate={isInView ? { opacity: 1, x: 0 } : { opacity: 0, x: -40 }}
          transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* Top: Headline & Description */}
          <div className="w-full flex flex-col items-start justify-start">
            {/* 1. Headline Title */}
            <h2 
              className="w-full mb-2.5 sm:mb-3.5 font-schibsted-grotesk xl:max-w-[564px] text-[24px] sm:text-[28px] md:text-[32px] lg:text-[40px] xl:text-[38px] leading-[128%] lg:leading-[136%] tracking-[-0.03em] bg-gradient-to-r from-[#080808] via-[#205e78] via-[#267298] via-[#205e78] to-[#080808] bg-[length:200%_auto] animate-shimmer bg-clip-text text-transparent inline-block rich-text-content"
            >
              {titlePrefix ? (
                <>
                  <span className="font-normal" dangerouslySetInnerHTML={{ __html: formatRichText(titlePrefix) }} />
                  {" "}
                </>
              ) : null}
              <span className="font-medium whitespace-normal" dangerouslySetInnerHTML={{ __html: titleHtml }} />
            </h2>

            {/* Description Text below Title */}
            {descriptionText ? (
              <div className="w-full text-[15px] sm:text-[16.5px] md:text-[18px] lg:text-[20px] xl:text-[18.5px] font-normal font-dm-sans xl:max-w-[540px]">
                <ScrollRevealText
                  text={descriptionText}
                  wordByWord={false}
                  revealAll={true}
                  startColor="#a8a8a8"
                  targetColor="#111111"
                  lineClassName="leading-[1.5] sm:leading-[1.4] md:leading-[1.3] lg:leading-[1.3] tracking-[-0.02em]"
                />
              </div>
            ) : null}
          </div>

          {/* Middle: Trusted Clients Marquee */}
          {clientList.length > 0 && (
            <div className="w-full xl:max-w-[520px] my-[40px] shrink-0">
              {/* Edge-faded carousel viewport */}
              <div className="relative">
              <div
                className="relative w-full h-[110px] sm:h-[130px] md:h-[150px] overflow-x-clip overflow-y-visible"
                onMouseEnter={() => setCarouselPaused(true)}
                onMouseLeave={() => setCarouselPaused(false)}
              >
                <div className="pointer-events-none absolute inset-y-0 left-0 w-[8%] z-10 bg-gradient-to-r from-white to-transparent" />
                <div className="pointer-events-none absolute inset-y-0 right-0 w-[8%] z-10 bg-gradient-to-l from-white to-transparent" />
                {carouselLogos.length > 0 && [-2, -1, 0, 1, 2].map((offset) => {
                  const abs = tick + offset;
                  const n = carouselLogos.length;
                  const client = carouselLogos[((abs % n) + n) % n];
                  if (!client) return null;
                  const isCenter = offset === 0;
                  const visible = Math.abs(offset) <= 1;
                  return (
                    <motion.div
                      key={abs}
                      // Drawn at its full centre size (1.8x the slot) and only ever scaled DOWN for the
                      // side slots. Scaling a small image up to the centre made the browser enlarge a
                      // low-resolution layer first, which looked blurry until the motion settled.
                      className="absolute top-0 h-full w-[60%] flex items-center justify-center px-[14px] sm:px-[18px]"
                      initial={{ x: `${(offset + 1) * 55.5556}%`, scale: 0.4333, opacity: 0 }}
                      animate={{
                        x: `${offset * 55.5556}%`,
                        scale: isCenter ? 1 : 0.4333,
                        opacity: !visible ? 0 : isCenter ? 1 : 0.55,
                      }}
                      exit={{ opacity: 0 }}
                      transition={{ type: "spring", stiffness: 90, damping: 18, mass: 0.9 }}
                      style={{ left: "20%", zIndex: isCenter ? 2 : 1 }}
                    >
                      <img
                        src={client.src}
                        alt={client.alt || client.name || "Client Logo"}
                        className="w-full h-[166px] sm:h-[202px] md:h-[238px] object-contain"
                        loading="eager"
                        decoding="async"
                        draggable={false}
                      />
                    </motion.div>
                  );
                })}
              </div>
              </div>
            </div>
          )}

          {/* Bottom: Call-to-action Button */}
          <div className="w-full flex items-start justify-start mt-2 xl:mt-0 homepage-stats-cta">
            <Button
              href={btnLink}
              variant="outline-brand"
              size="md"
              className="w-[170px] sm:w-[190px] lg:w-[215px] xl:w-[215px] text-[15px] lg:text-[16px]"
              html={btnText}
            />
          </div>
        </motion.div>

        {/* Bottom/Right: Stats Grid with Animated Moving Background Squares */}
        <motion.div 
          className="relative w-full max-w-[420px] sm:max-w-[500px] md:max-w-[560px] lg:max-w-[620px] lg:max-xl:max-w-[880px] xl:max-w-[570px] 2xl:max-w-[652px] aspect-[652/440] mx-auto xl:mx-0 select-none flex-1 shrink min-w-0"
          variants={containerVariants}
          initial="hidden"
          animate={isInView ? "visible" : "hidden"}
        >
          {/* ── UNIFIED ANIMATED BACKGROUND SQUARES LAYER ── */}
          <div className="absolute inset-0 z-0 pointer-events-none">
            {/* Moving Square A */}
            <motion.div
              className="absolute top-0 left-0 w-[53.834%] h-[52.273%] bg-[#2E7498]/[0.08]"
              animate={{
                x: posCoords[currentBoxAPos].x,
                y: posCoords[currentBoxAPos].y,
              }}
              transition={transitionConfig}
            />

            {/* Moving Square B */}
            <motion.div
              className="absolute top-0 left-0 w-[53.834%] h-[52.273%] bg-[#2E7498]/[0.08]"
              animate={{
                x: posCoords[currentBoxBPos].x,
                y: posCoords[currentBoxBPos].y,
              }}
              transition={transitionConfig}
            />

            {/* Center Masking Rectangle (Cuts out inner notch for all positions on all screens) */}
            <div 
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white z-[5] pointer-events-none"
              style={{ width: "12.883%", height: "18.636%" }}
            />
          </div>

          {/* ── 4 STAT COUNTERS CONTENT (FOREGROUND) ── */}
          <div className="absolute inset-0 z-10 w-full h-full pointer-events-none">
            {stats.map((stat, index) => {
              const positions = [
                "top-0 left-0",
                "top-0 right-0",
                "bottom-0 left-0",
                "bottom-0 right-0",
              ];
              
              return (
                <motion.div 
                  key={index} 
                  variants={itemVariants}
                  whileHover={{ scale: 1.02 }}
                  transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  className={`absolute ${positions[index]} flex flex-col items-center justify-center text-center p-2 sm:p-3 md:p-4 lg:p-6 lg:max-xl:p-8 xl:p-7 2xl:p-9 w-[53.834%] h-[52.273%] pointer-events-auto rounded-none`}
                >
                  <div 
                    className="font-schibsted-grotesk font-medium text-[#2E7498] text-[28px] xs:text-[34px] sm:text-[44px] md:text-[54px] lg:text-[64px] lg:max-xl:text-[76px] xl:text-[70px] 2xl:text-[83.54px] leading-[1.1] xl:leading-[116%] tracking-[-0.03em] transition-transform duration-300"
                    style={{
                      fontFamily: "var(--font-schibsted-grotesk), sans-serif",
                      fontWeight: 500,
                    }}
                  >
                    <AnimatedCounter value={stat.value} />
                  </div>
                  <div 
                    className="font-dm-sans font-normal text-[#000000] text-[11px] xs:text-[12px] sm:text-[13px] md:text-[14px] lg:text-[15.5px] lg:max-xl:text-[17px] xl:text-[16px] leading-[1.25] tracking-[-0.02em] mt-0.5 sm:mt-1 max-w-[92%]"
                    dangerouslySetInnerHTML={{ __html: formatRichText(stat.label) }}
                  />
                </motion.div>
              );
            })}
          </div>
        </motion.div>

      </div>
      <div className="w-full px-5 sm:px-8 md:px-[50px]">
        <hr className="border-t border-[#E5E7EB]" />
      </div>
    </section>
  );
}

