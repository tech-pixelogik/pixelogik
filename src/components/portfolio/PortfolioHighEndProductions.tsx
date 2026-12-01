"use client";

import { formatRichText, stripHtmlAndEntities } from "@/lib/text/richText";
import { hasSubcategory, itemSubcategories } from "@/lib/cms/subcategories";

import { useState, useEffect, useRef } from "react";
import type { CSSProperties } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, ChevronLeft, ChevronRight, Scan, Search } from "lucide-react";
import ImageLightboxModal from "@/components/media/ImageLightboxModal";
import { useLightboxDeepLink, clearLightboxShareParam } from "@/lib/links/lightboxShare";
import UniversalVideoPlayer from "@/components/media/UniversalVideoPlayer";
import ScrollHintList from "@/components/portfolio/ScrollHintList";
import PortfolioPagination from "@/components/portfolio/PortfolioPagination";
import MasonryGrid from "@/components/portfolio/MasonryGrid";
import { resolveItemMedia } from "@/lib/media/video";
import { prewarmVideo } from "@/lib/media/videoPrewarm";

interface HighEndItem {
  id: number | string;
  title: string;
  alt?: string;
  client: string;
  category: string;
  subcategory?: string;
  subcategories?: string[];
  image: string;
  videoUrl: string;
  cols?: number;
  size?: string;
  isVideo?: boolean;
}

const HIGH_END_CATEGORIES = [
  "All Categories",
  "Commercial Films",
  "Behind the Scenes",
  "Brand Films",
  "Television Commercials",
  "Campaign Films",
  "Cinematic Productions",
];

const HIGH_END_PROJECTS: HighEndItem[] = [
  {
    id: 401,
    title: "Immersive Stage Experience & Lighting",
    client: "ADNEC Services",
    category: "High-end productions",
    subcategory: "Cinematic Productions",
    image: "/img/photo-studio-lighting-backdrop.jpg",
    videoUrl: "/vid/video-gimbal-operator-event-production.mp4",
  },
  {
    id: 402,
    title: "Grand Summit Live Arena Production",
    client: "Abu Dhabi Government Entity",
    category: "High-end productions",
    subcategory: "Behind the Scenes",
    image: "/img/photo-coastal-sunset-speedboat-aerial.jpg",
    videoUrl: "/vid/video-live-broadcast-camera-stage.mp4",
  },
  {
    id: 403,
    title: "National Day Ceremony Production",
    client: "UAE Ministry of Presidential Affairs",
    category: "High-end productions",
    subcategory: "Campaign Films",
    image: "/img/photo-studio-lighting-backdrop.jpg",
    videoUrl: "/vid/video-gimbal-operator-event-production.mp4",
  },
  {
    id: 404,
    title: "International Trade Forum Coverage",
    client: "Abu Dhabi Chamber of Commerce",
    category: "High-end productions",
    subcategory: "Brand Films",
    image: "/img/photo-coastal-sunset-speedboat-aerial.jpg",
    videoUrl: "/vid/video-live-broadcast-camera-stage.mp4",
  },
  {
    id: 405,
    title: "Luxury Brand Launch Event",
    client: "Rolls-Royce Motor Cars MENA",
    category: "High-end productions",
    subcategory: "Brand Films",
    image: "/img/photo-studio-lighting-backdrop.jpg",
    videoUrl: "/vid/video-gimbal-operator-event-production.mp4",
  },
  {
    id: 406,
    title: "Gala Awards Night Production",
    client: "Dubai Media Awards",
    category: "High-end productions",
    subcategory: "Behind the Scenes",
    image: "/img/photo-coastal-sunset-speedboat-aerial.jpg",
    videoUrl: "/vid/video-live-broadcast-camera-stage.mp4",
  },
  {
    id: 407,
    title: "Cultural Heritage Documentary",
    client: "Department of Culture & Tourism",
    category: "High-end productions",
    subcategory: "Cinematic Productions",
    image: "/img/photo-studio-lighting-backdrop.jpg",
    videoUrl: "/vid/video-gimbal-operator-event-production.mp4",
  },
  {
    id: 408,
    title: "Flagship Product Launch Broadcast",
    client: "Samsung Gulf Electronics",
    category: "High-end productions",
    subcategory: "Commercial Films",
    image: "/img/photo-coastal-sunset-speedboat-aerial.jpg",
    videoUrl: "/vid/video-live-broadcast-camera-stage.mp4",
  },
  {
    id: 409,
    title: "Global Summit Multi-Camera Production",
    client: "World Government Summit",
    category: "High-end productions",
    subcategory: "Television Commercials",
    image: "/img/photo-studio-lighting-backdrop.jpg",
    videoUrl: "/vid/video-gimbal-operator-event-production.mp4",
  },
  {
    id: 410,
    title: "Premiere Film Festival Coverage",
    client: "Abu Dhabi Film Festival",
    category: "High-end productions",
    subcategory: "Cinematic Productions",
    image: "/img/photo-coastal-sunset-speedboat-aerial.jpg",
    videoUrl: "/vid/video-live-broadcast-camera-stage.mp4",
  },
];

const ITEMS_PER_PAGE = 12;

function HighEndCard({
  item,
  cardStyle,
  onClick,
}: {
  item: HighEndItem;
  cardStyle: CSSProperties;
  onClick: (e: React.MouseEvent<HTMLDivElement>) => void;
}) {
  const { isVideo, videoUrl, imageUrl } = resolveItemMedia(item);
  const fallback = "/img/photo-studio-lighting-backdrop.jpg";
  const rawDisplay = imageUrl || item.image;
  const initialImg = (!rawDisplay || rawDisplay.includes("picsum.photos")) ? fallback : rawDisplay;
  const [imgSrc, setImgSrc] = useState(initialImg);

  return (
    <div
      onClick={onClick}
      onPointerEnter={() => isVideo && prewarmVideo(videoUrl)}
      onPointerDown={() => isVideo && prewarmVideo(videoUrl)}
      className="group flex flex-col w-full cursor-pointer transition-all duration-300"
    >
      {/* Video / Media Box with dynamic Masonry slot styling */}
      <div
        className="relative w-full rounded-[3px] overflow-hidden bg-neutral-900 shadow-md"
        style={cardStyle}
      >
        {isVideo ? (
          <UniversalVideoPlayer
            src={videoUrl}
            poster={imgSrc}
            variant="card"
            autoPlay={false}
            loop={false}
            muted={true}
            className="transition-all duration-700 ease-out group-hover:scale-105 pointer-events-none"
          />
        ) : imgSrc ? (
          <Image
            src={imgSrc}
            alt={item.alt || item.title || "Production"}
            fill
            unoptimized
            onError={() => setImgSrc(fallback)}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover grayscale-0 transition-all duration-700 ease-out group-hover:scale-105"
          />
        ) : null}

        {isVideo && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-black/40 backdrop-blur-md border border-white/35 flex items-center justify-center text-white shadow-[0_4px_24px_rgba(0,0,0,0.4)] transition-all duration-300 group-hover:scale-110 group-hover:bg-white/25 group-hover:border-white/70 group-hover:shadow-[0_0_25px_rgba(255,255,255,0.25)]">
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M 9.5 7.8 C 9.5 7.1 10.3 6.6 10.9 7.0 L 16.8 11.2 C 17.4 11.5 17.4 12.5 16.8 12.8 L 10.9 17.0 C 10.3 17.4 9.5 16.9 9.5 16.2 Z" fill="currentColor" />
              </svg>
            </div>
          </div>
        )}

        {/* Permanent Bottom Dark Gradient to Ensure Typography Readability */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent pointer-events-none" />

        {/* Hover Extra Sheen */}
        <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

        {/* Inner Card Content Overlay */}
        <div className="absolute bottom-0 inset-x-0 p-3.5 sm:p-4 flex items-end justify-between gap-3 z-10 pointer-events-none">
          <div className="flex flex-col min-w-0 flex-1 pr-1 sm:pr-2">
            <h3
              className="font-schibsted-grotesk font-semibold text-[13.5px] sm:text-[15px] md:text-[16px] leading-tight tracking-[-0.02em] text-white line-clamp-2 break-words drop-shadow-md rich-text-content"
              dangerouslySetInnerHTML={{ __html: formatRichText(item.title || "") }}
            />
          </div>

          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-white/90 group-hover:text-white group-hover:bg-[#1E5A78] group-hover:border-[#1E5A78] transition-all duration-300 flex-shrink-0 group-hover:scale-110 shadow-sm">
            <Scan className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" strokeWidth={1.8} />
          </div>
        </div>
      </div>
    </div>
  );
}

function HighEndPageGrid({
  items,
  onSelect,
}: {
  items: HighEndItem[];
  onSelect: (item: HighEndItem, rect?: DOMRect) => void;
}) {
  const handleClick = (item: HighEndItem) => (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    onSelect(item, rect);
  };

  return (
    <MasonryGrid
      items={items}
      getSeed={(item, idx) => String(item.id ?? `${item.title}-${idx}`)}
      renderItem={(item, idx, cardStyle) => (
        <HighEndCard
          key={item.id || idx}
          item={item}
          cardStyle={cardStyle}
          onClick={handleClick(item)}
        />
      )}
    />
  );
}

export { PortfolioPagination as PaginationControls };

export default function PortfolioHighEndProductions({
  items,
  subcategories,
}: {
  items?: HighEndItem[];
  subcategories?: string[];
}) {
  const [selectedCategory, setSelectedCategory] = useState("All Categories");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [sourceRect, setSourceRect] = useState<DOMRect | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [shuffleIndex, setShuffleIndex] = useState(0);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const displaySource = items && Array.isArray(items) && items.length > 0 ? items : HIGH_END_PROJECTS;

  const rawSubcategories = (subcategories && subcategories.length > 0)
    ? subcategories
    : HIGH_END_CATEGORIES.slice(1);

  // Collect any subcategories from items not already in rawSubcategories
  const extraSubcategories = Array.from(
    new Set(
      displaySource
        .flatMap((i) => itemSubcategories(i))
        .filter((sub): sub is string => Boolean(sub && sub !== "High-end productions" && sub !== "Productions" && !rawSubcategories.includes(sub)))
    )
  );

  const categories = [
    "All Categories",
    ...rawSubcategories,
    ...extraSubcategories,
  ];

  const filteredProjects =
    selectedCategory === "All Categories"
      ? displaySource
      : displaySource.filter(
          (p: any) =>
            p.category?.toLowerCase() === selectedCategory.toLowerCase() ||
            hasSubcategory(p, selectedCategory)
        );

  const displayItems = filteredProjects;

  const totalPages = Math.ceil(displayItems.length / ITEMS_PER_PAGE);
  const pageStart = (currentPage - 1) * ITEMS_PER_PAGE;
  const pageItems = displayItems.slice(pageStart, pageStart + ITEMS_PER_PAGE);

  // Shared link (?media=<id>&from=portfolio-high-end): jump to the item's page and open it
  useLightboxDeepLink(displayItems, (index) => {
    setCurrentPage(Math.floor(index / ITEMS_PER_PAGE) + 1);
    setLightboxIndex(index);
  }, "portfolio-high-end");

  const handleSelect = (item: HighEndItem, rect?: DOMRect) => {
    const globalIdx = displayItems.findIndex((p) => p.id === item.id);
    setSourceRect(rect || null);
    setLightboxIndex(globalIdx !== -1 ? globalIdx : 0);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    const el = document.getElementById("portfolio-high-end");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleCategoryChange = (cat: string) => {
    setSelectedCategory(cat);
    setCurrentPage(1);
    setIsDropdownOpen(false);
  };

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    if (isDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isDropdownOpen]);

  // Cycling/shuffling animation between categories when "All Categories" is active
  useEffect(() => {
    if (selectedCategory !== "All Categories" || isDropdownOpen) return;
    const subcats = categories.slice(1);
    if (subcats.length === 0) return;

    const allLabels = ["All Categories", ...subcats];
    const timer = setInterval(() => {
      setShuffleIndex((prev) => (prev + 1) % allLabels.length);
    }, 2400);

    return () => clearInterval(timer);
  }, [selectedCategory, isDropdownOpen, categories]);

  const activeShuffleText =
    selectedCategory === "All Categories"
      ? ["All Categories", ...categories.slice(1)][shuffleIndex % (categories.length || 1)] || "All Categories"
      : selectedCategory;

  return (
    <section id="portfolio-high-end" className="w-full bg-black text-white pt-12 sm:pt-16 md:pt-20 pb-20 sm:pb-28 overflow-visible scroll-mt-28">
      <div className="w-full px-5 sm:px-8 md:px-[50px]">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 mb-8 sm:mb-10 md:mb-12">
          <h2
            className="font-schibsted-grotesk font-medium text-[26px] sm:text-[36px] md:text-[38px] leading-[1.15] tracking-[-0.03em] uppercase select-none inline-block bg-gradient-to-r from-white via-[#3e7286] to-white bg-[length:200%_auto] animate-shimmer bg-clip-text text-transparent"
          >
            PRODUCTIONS
          </h2>

          {/* Category Filter */}
          <div className="relative w-full sm:w-[320px] md:w-[360px] flex items-center z-30" ref={dropdownRef}>
            <div className="relative w-full">
              <button
                type="button"
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className="w-full h-[46px] sm:h-[50px] bg-[#353535] border border-neutral-600 rounded-[14.42px] px-4 sm:px-5 flex items-center justify-between gap-3 text-left font-manrope text-[16px] sm:text-[18px] md:text-[19px] font-semibold tracking-[-0.02em] text-white hover:bg-[#404040] transition-colors focus:outline-none cursor-pointer shadow-lg"
              >
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 overflow-hidden">
                  <Search className="w-4 h-4 sm:w-[18px] sm:h-[18px] text-white/80 flex-shrink-0" strokeWidth={2} />
                  <div className="relative h-6 sm:h-7 w-full overflow-hidden flex items-center">
                    <AnimatePresence mode="wait">
                      <motion.span
                        key={selectedCategory === "All Categories" ? activeShuffleText : selectedCategory}
                        initial={{ y: 14, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: -14, opacity: 0 }}
                        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                        className="truncate block absolute inset-x-0"
                      >
                        {selectedCategory === "All Categories" ? activeShuffleText : selectedCategory}
                      </motion.span>
                    </AnimatePresence>
                  </div>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-white transition-transform duration-200 flex-shrink-0 ${isDropdownOpen ? "rotate-180" : ""}`}
                />
              </button>

              {isDropdownOpen && (
                <ScrollHintList isDark={true} className="absolute top-[54px] left-0 right-0 bg-[#252525] border border-neutral-700 rounded-xl shadow-2xl z-50">
                  {categories.map((cat) => (
                    <button
                      type="button"
                      key={cat}
                      onClick={() => handleCategoryChange(cat)}
                      className={`w-full text-left px-4 py-2.5 font-manrope text-[15px] sm:text-[15.5px] hover:bg-neutral-700/60 transition-colors cursor-pointer ${
                        selectedCategory === cat
                          ? "text-white font-semibold bg-neutral-700/80"
                          : "text-neutral-300 font-medium"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </ScrollHintList>
              )}
            </div>
          </div>
        </div>

        {/* Page indicator */}
        <div className="flex items-center justify-between mb-8">
          <p className="font-manrope text-[14px] sm:text-[13px] text-white/40">
            {displayItems.length === 0
              ? "Showing 0 of 0"
              : `Showing ${pageStart + 1}–${Math.min(pageStart + ITEMS_PER_PAGE, displayItems.length)} of ${displayItems.length}`}
          </p>
        </div>

        {/* Paginated Grid or Empty State */}
        {pageItems.length === 0 ? (
          <div className="py-20 text-center text-neutral-400 font-manrope text-[15px]">
            No productions found in &quot;{selectedCategory}&quot;.
          </div>
        ) : (
          <HighEndPageGrid items={pageItems} onSelect={handleSelect} />
        )}

        <PortfolioPagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={handlePageChange}
          isDark={true}
        />
      </div>

      {/* Lightbox Modal */}
      <ImageLightboxModal
        isOpen={lightboxIndex !== null}
        shareable
        shareScope="portfolio-high-end"
        currentIndex={lightboxIndex ?? 0}
        images={displayItems}
        sourceRect={sourceRect}
        onClose={() => {
          clearLightboxShareParam();
          setLightboxIndex(null);
          setSourceRect(null);
        }}
        onNavigate={(newIdx) => setLightboxIndex(newIdx)}
      />
    </section>
  );
}
