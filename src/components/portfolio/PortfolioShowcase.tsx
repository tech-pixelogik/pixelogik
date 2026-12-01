"use client";

import { useState, useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import PortfolioMainGrid from "@/components/portfolio/PortfolioMainGrid";
import PortfolioPhotography from "@/components/portfolio/PortfolioPhotography";
import PortfolioVideo from "@/components/portfolio/PortfolioVideo";
import PortfolioAiCreatives from "@/components/portfolio/PortfolioAiCreatives";
import PortfolioHighEndProductions from "@/components/portfolio/PortfolioHighEndProductions";
import { DEFAULT_SHOWCASE_ITEMS } from "@/data/portfolio-defaults";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const TABS = [
  { id: "portfolio-all", label: "All", shortLabel: "All" },
  { id: "portfolio-photography", label: "Photography", shortLabel: "Photo" },
  { id: "portfolio-videos", label: "Videos", shortLabel: "Video" },
  { id: "portfolio-ai-creatives", label: "Ai Creatives", shortLabel: "AI" },
  { id: "portfolio-high-end", label: "Productions", shortLabel: "Productions" },
] as const;

type TabLabel = (typeof TABS)[number]["label"];

const DEFAULT_IMAGE_MAP = new Map(
  DEFAULT_SHOWCASE_ITEMS.map((item) => [String(item.id), item.image || ""])
);

export default function PortfolioShowcase({ data }: { data?: any }) {
  const [activeTab, setActiveTab] = useState<TabLabel>("All");
  const activeTabRef = useRef<TabLabel>("All");
  const barRef = useRef<HTMLDivElement>(null);
  const tabsTrackRef = useRef<HTMLDivElement>(null);
  const isManualScrolling = useRef(false);

  const rawItems = data?.items && Array.isArray(data.items) && data.items.length > 0
    ? data.items
    : undefined;

  const allItems = rawItems?.map((item: any) => {
    let image = (item.image || "").trim();
    if (!image || image.includes("picsum.photos")) {
      const fallback = DEFAULT_IMAGE_MAP.get(String(item.id));
      if (fallback) image = fallback;
    }
    return { ...item, image };
  });

  const subcategoriesByType = data?.subcategoriesByType && typeof data.subcategoriesByType === "object"
    ? data.subcategoriesByType
    : {};

  const normalizeCat = (cat?: string) => (cat || "").toLowerCase().trim();

  const photographyItems = allItems
    ? allItems.filter((i: any) => normalizeCat(i.category) === "photography")
    : undefined;

  const videoItems = allItems
    ? allItems.filter((i: any) => normalizeCat(i.category) === "videos" || normalizeCat(i.category) === "video")
    : undefined;

  const aiCreativesItems = allItems
    ? allItems.filter((i: any) => normalizeCat(i.category).includes("ai"))
    : undefined;

  const highEndItems = allItems
    ? allItems.filter((i: any) => {
        const cat = normalizeCat(i.category);
        return cat.includes("high-end") || cat.includes("high end") || cat === "productions";
      })
    : undefined;

  // Scroll to section when tab is clicked
  const scrollToSection = (id: string, label: TabLabel) => {
    activeTabRef.current = label;
    setActiveTab(label);
    isManualScrolling.current = true;
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
      setTimeout(() => {
        isManualScrolling.current = false;
      }, 1000);
    }
  };

  // Ultra-smooth GPU-driven scroll update without React state thrashing
  useEffect(() => {
    const updateBarPosition = () => {
      if (!barRef.current) return;

      const dockElement = document.getElementById("portfolio-tabs-dock");
      const footerElement = document.getElementById("contact") || document.querySelector("footer");
      const windowHeight = window.innerHeight;
      const isMobile = window.innerWidth < 640;

      // Bottom sticky target position on screen
      const stickyY = windowHeight - (isMobile ? 62 : 68);

      const narrativeEl = document.getElementById("portfolio-intro-narrative");
      let targetY = stickyY;
      let targetOpacity = 0;

      if (narrativeEl) {
        const narrativeRect = narrativeEl.getBoundingClientRect();
        // ScrollRevealText completes its brighten transition when bottom <= windowHeight * 0.75
        // Keep filter bar cleanly hidden while viewing the intro section, smoothly fading in as user scrolls down past the intro buttons
        const revealThreshold = windowHeight * 0.55;
        const fadeRange = 50; // Smooth 50px fade-in after full brightness

        if (narrativeRect.bottom > revealThreshold) {
          // Still in intro view / brightening -> keep filter bar hidden
          targetOpacity = 0;
        } else {
          // Paragraph is fully brightened -> smoothly fade in filter bar
          const fadeProgress = (revealThreshold - narrativeRect.bottom) / fadeRange;
          targetOpacity = Math.min(Math.max(fadeProgress, 0), 1);
        }
      } else {
        // Fallback if narrative element is not present
        const allElement = document.getElementById("portfolio-all");
        if (allElement) {
          const allTop = allElement.getBoundingClientRect().top;
          let visible = allTop <= windowHeight * 0.85;
          targetOpacity = visible ? 1 : 0;
        }
      }

      // Smoothly disappear when approaching and entering the footer section
      if (footerElement) {
        const footerTop = footerElement.getBoundingClientRect().top;
        const fadeDistance = 140; // 140px smooth fade zone
        const hideThreshold = stickyY; // Sticky bar baseline
        if (footerTop <= hideThreshold + fadeDistance) {
          const footerProgress = Math.max(0, Math.min(1, (footerTop - hideThreshold) / fadeDistance));
          targetOpacity = Math.min(targetOpacity, footerProgress);
        }
      }

      // Apply directly to DOM using GPU hardware acceleration (translate3d)
      gsap.set(barRef.current, {
        y: targetY,
        opacity: targetOpacity,
        pointerEvents: targetOpacity > 0.05 ? "auto" : "none",
        visibility: targetOpacity <= 0.001 ? "hidden" : "visible",
        display: targetOpacity <= 0.02 ? "none" : "block",
        force3D: true,
      });

      // Active tab scroll-spy (only triggers React render when activeTab actually changes)
      if (isManualScrolling.current) return;

      const scrollPosition = window.scrollY + windowHeight * 0.45;

      for (let i = TABS.length - 1; i >= 0; i--) {
        const tab = TABS[i];
        const element = document.getElementById(tab.id);
        if (element) {
          const top = element.getBoundingClientRect().top + window.pageYOffset;
          if (scrollPosition >= top) {
            if (activeTabRef.current !== tab.label) {
              activeTabRef.current = tab.label;
              setActiveTab(tab.label);

              // Auto-scroll the active tab into center view on mobile
              if (tabsTrackRef.current) {
                const activeBtn = tabsTrackRef.current.querySelector(
                  `[data-tab="${tab.label}"]`
                ) as HTMLElement | null;
                if (activeBtn) {
                  const container = tabsTrackRef.current;
                  const scrollLeft =
                    activeBtn.offsetLeft -
                    container.offsetWidth / 2 +
                    activeBtn.offsetWidth / 2;
                  container.scrollTo({ left: scrollLeft, behavior: "smooth" });
                }
              }
            }
            break;
          }
        }
      }
    };

    let isTicking = false;
    const onScroll = () => {
      if (!isTicking) {
        requestAnimationFrame(() => {
          updateBarPosition();
          isTicking = false;
        });
        isTicking = true;
      }
    };

    let lastWidth = window.innerWidth;
    const onResize = () => {
      if (window.innerWidth !== lastWidth) {
        lastWidth = window.innerWidth;
        updateBarPosition();
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    
    // Initial call
    updateBarPosition();

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <div id="portfolio-showcase" className="relative w-full">
      {/* ── Single Master Filter Tabs Pill Bar ── */}
      <div
        ref={barRef}
        className="fixed left-1/2 -translate-x-1/2 top-0 z-40 transform-gpu will-change-transform"
        style={{
          opacity: 0,
          transform: "translate3d(-50%, 0px, 0)",
        }}
      >
        <div 
          ref={tabsTrackRef}
          className="inline-flex items-center bg-[#141416]/95 backdrop-blur-xl border border-white/15 rounded-[16px] p-1 sm:p-1.5 gap-1 sm:gap-1.5 max-w-[95vw] overflow-x-auto no-scrollbar scroll-smooth shadow-[0_10px_35px_rgba(0,0,0,0.6)] touch-auto"
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.label;
            return (
              <button
                key={tab.id}
                type="button"
                data-tab={tab.label}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  scrollToSection(tab.id, tab.label);
                  if (tabsTrackRef.current) {
                    const container = tabsTrackRef.current;
                    const btn = container.querySelector(`[data-tab="${tab.label}"]`) as HTMLElement | null;
                    if (btn) {
                      const scrollLeft = btn.offsetLeft - container.offsetWidth / 2 + btn.offsetWidth / 2;
                      container.scrollTo({ left: scrollLeft, behavior: "smooth" });
                    }
                  }
                }}
                className={`h-[34px] sm:h-[42px] px-2.5 sm:px-6 md:px-7 rounded-[10px] sm:rounded-[12px] font-manrope text-[14px] sm:text-[15px] md:text-[16px] tracking-[-0.02em] whitespace-nowrap transition-all duration-300 cursor-pointer pointer-events-auto flex-shrink-0 active:scale-95 touch-manipulation ${
                  isActive
                    ? "bg-white text-[#205B79] font-semibold shadow-md"
                    : "text-white/85 hover:text-white font-medium bg-transparent"
                }`}
              >
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="inline sm:hidden">{tab.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Portfolio Showcase Sections ── */}
      <PortfolioMainGrid items={allItems} />
      <PortfolioPhotography items={photographyItems} subcategories={subcategoriesByType["Photography"]} />
      <PortfolioVideo items={videoItems} subcategories={subcategoriesByType["Videos"]} />
      <PortfolioAiCreatives items={aiCreativesItems} subcategories={subcategoriesByType["Ai Creatives"]} />
      <PortfolioHighEndProductions items={highEndItems} subcategories={subcategoriesByType["Productions"] || subcategoriesByType["High-end productions"]} />
    </div>
  );
}
