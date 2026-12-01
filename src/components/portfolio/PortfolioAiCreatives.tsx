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
import { resolveItemMedia } from "@/lib/media/video";
import { prewarmVideo } from "@/lib/media/videoPrewarm";
import MasonryGrid from "@/components/portfolio/MasonryGrid";

interface AiCreativeItem {
  id: number;
  title: string;
  alt?: string;
  client: string;
  category: string;
  subcategory?: string;
  subcategories?: string[];
  image: string;
  videoUrl?: string;
}

const AI_CATEGORIES = [
  "All Categories",
  "Corporates & Brands",
  "Events & Exhibitions",
  "AI Visual Production",
  "Motion & Digital Art",
  "Virtual Environments",
];

const ALL_AI_ITEMS: AiCreativeItem[] = [
  { id: 101, title: "Zenith GT3 – Spirit of the Blade", client: "Porsche Middle East", category: "Virtual Environments", subcategory: "Virtual Environments", image: "/ai/ai-porsche-gt3-samurai-torii.jpg" },
  { id: 102, title: "Nocturne Luxury – Phantom in the Rain", client: "Rolls-Royce Motor Cars", category: "Motion & Digital Art", subcategory: "Motion & Digital Art", image: "/ai/ai-rolls-royce-twilight-rain.jpg" },
  { id: 103, title: "Equine & Engineering – Raw Power", client: "BMW Group Middle East", category: "AI Visual Production", subcategory: "AI Visual Production", image: "/ai/ai-dark-horse-automotive-mist.jpg" },
  { id: 104, title: "Botanical Drift – Electric Flora", client: "BMW Concept Studio", category: "Virtual Environments", subcategory: "Virtual Environments", image: "/ai/ai-bmw-coupe-blue-forest.jpg" },
  { id: 105, title: "Autumn Crimson – GT Heritage", client: "Porsche Club UAE", category: "AI Visual Production", subcategory: "AI Visual Production", image: "/ai/ai-porsche-911-purple-autumn.jpg" },
  { id: 106, title: "Parisian Pulse – Midnight Hypercar", client: "Corvette Performance", category: "Motion & Digital Art", subcategory: "Motion & Digital Art", image: "/ai/ai-corvette-zr1-paris-night.jpg" },
  { id: 107, title: "Zenith GT3 – Spirit of the Blade", client: "Porsche Middle East", category: "Virtual Environments", subcategory: "Virtual Environments", image: "/ai/ai-porsche-gt3-samurai-torii.jpg" },
  { id: 108, title: "Nocturne Luxury – Phantom in the Rain", client: "Rolls-Royce Motor Cars", category: "Motion & Digital Art", subcategory: "Motion & Digital Art", image: "/ai/ai-rolls-royce-twilight-rain.jpg" },
  { id: 109, title: "Equine & Engineering – Raw Power", client: "BMW Group Middle East", category: "AI Visual Production", subcategory: "AI Visual Production", image: "/ai/ai-dark-horse-automotive-mist.jpg" },
  { id: 110, title: "Nocturne Luxury – Phantom in the Rain", client: "Rolls-Royce Motor Cars", category: "Motion & Digital Art", subcategory: "Motion & Digital Art", image: "/ai/ai-rolls-royce-twilight-rain.jpg" },
  { id: 111, title: "Zenith GT3 – Spirit of the Blade", client: "Porsche Middle East", category: "Virtual Environments", subcategory: "Virtual Environments", image: "/ai/ai-porsche-gt3-samurai-torii.jpg" },
  { id: 112, title: "Botanical Drift – Electric Flora", client: "BMW Concept Studio", category: "Virtual Environments", subcategory: "Virtual Environments", image: "/ai/ai-bmw-coupe-blue-forest.jpg" },
  { id: 113, title: "Parisian Pulse – Midnight Hypercar", client: "Corvette Performance", category: "Motion & Digital Art", subcategory: "Motion & Digital Art", image: "/ai/ai-corvette-zr1-paris-night.jpg" },
  { id: 114, title: "Autumn Crimson – GT Heritage", client: "Porsche Club UAE", category: "AI Visual Production", subcategory: "AI Visual Production", image: "/ai/ai-porsche-911-purple-autumn.jpg" },
  { id: 115, title: "Equine & Engineering – Raw Power", client: "BMW Group Middle East", category: "AI Visual Production", subcategory: "AI Visual Production", image: "/ai/ai-dark-horse-automotive-mist.jpg" },
  { id: 116, title: "Zenith GT3 – Spirit of the Blade", client: "Porsche Middle East", category: "Virtual Environments", subcategory: "Virtual Environments", image: "/ai/ai-porsche-gt3-samurai-torii.jpg" },
];

const ITEMS_PER_PAGE = 12;

function AiCreativeCard({
  item,
  cardStyle,
  onClick,
}: {
  item: AiCreativeItem;
  cardStyle: CSSProperties;
  onClick: (e: React.MouseEvent<HTMLDivElement>) => void;
}) {
  const { isVideo, videoUrl, imageUrl } = resolveItemMedia(item);
  const fallback = "/ai/ai-porsche-gt3-samurai-torii.jpg";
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
            alt={item.alt || item.title || "AI Creative Item"}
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
            <h3 className="font-schibsted-grotesk font-semibold text-[13.5px] sm:text-[15px] md:text-[16px] leading-tight tracking-[-0.02em] text-white line-clamp-2 break-words drop-shadow-md rich-text-content" dangerouslySetInnerHTML={{ __html: formatRichText(item.title || "") }} />
          </div>

          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-white/90 group-hover:text-white group-hover:bg-[#1E5A78] group-hover:border-[#1E5A78] transition-all duration-300 flex-shrink-0 group-hover:scale-110 shadow-sm">
            <Scan className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.8} />
          </div>
        </div>
      </div>
    </div>
  );
}

function AiPageGrid({
  items,
  onSelect,
}: {
  items: AiCreativeItem[];
  onSelect: (item: AiCreativeItem, rect?: DOMRect) => void;
}) {
  const handleClick = (item: AiCreativeItem) => (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    onSelect(item, rect);
  };

  return (
    <MasonryGrid
      items={items}
      getSeed={(item, idx) => String(item.id ?? `${item.title}-${idx}`)}
      renderItem={(item, idx, cardStyle) => (
        <AiCreativeCard key={item.id || idx} item={item} cardStyle={cardStyle} onClick={handleClick(item)} />
      )}
    />
  );
}

export { PortfolioPagination as PaginationControls };

export default function PortfolioAiCreatives({
  items,
  subcategories,
}: {
  items?: AiCreativeItem[];
  subcategories?: string[];
}) {
  const [selectedCategory, setSelectedCategory] = useState("All Categories");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close the category dropdown when clicking/tapping outside it
  useEffect(() => {
    if (!isDropdownOpen) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
    };
  }, [isDropdownOpen]);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [sourceRect, setSourceRect] = useState<DOMRect | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const allItems = items && Array.isArray(items) && items.length > 0 ? items : ALL_AI_ITEMS;

  const categories = [
    "All Categories",
    ...((subcategories && subcategories.length > 0) ? subcategories : AI_CATEGORIES.slice(1)),
  ];

  const filteredItems =
    selectedCategory === "All Categories"
      ? allItems
      : allItems.filter(
          (item: any) =>
            item.category?.toLowerCase() === selectedCategory.toLowerCase() ||
            hasSubcategory(item, selectedCategory)
        );

  const displayItems = filteredItems.length > 0 ? filteredItems : allItems;

  const totalPages = Math.ceil(displayItems.length / ITEMS_PER_PAGE);
  const pageStart = (currentPage - 1) * ITEMS_PER_PAGE;
  const pageItems = displayItems.slice(pageStart, pageStart + ITEMS_PER_PAGE);

  // Shared link (?media=<id>&from=portfolio-ai-creatives): jump to the item's page and open it
  useLightboxDeepLink(displayItems, (index) => {
    setCurrentPage(Math.floor(index / ITEMS_PER_PAGE) + 1);
    setLightboxIndex(index);
  }, "portfolio-ai-creatives");

  const handleSelectItem = (item: AiCreativeItem, rect?: DOMRect) => {
    const globalIdx = displayItems.findIndex((p) => p.id === item.id);
    setSourceRect(rect || null);
    setLightboxIndex(globalIdx !== -1 ? globalIdx : 0);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    const el = document.getElementById("portfolio-ai-creatives");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleCategoryChange = (cat: string) => {
    setSelectedCategory(cat);
    setCurrentPage(1);
    setIsDropdownOpen(false);
  };

  const [shuffleIndex, setShuffleIndex] = useState(0);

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
    <section id="portfolio-ai-creatives" className="w-full bg-white text-black py-16 sm:py-20 md:py-28 overflow-visible scroll-mt-28">
      <div className="w-full px-5 sm:px-8 md:px-[50px]">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 mb-8 sm:mb-10 md:mb-12">
          <h2
            className="font-schibsted-grotesk font-medium text-[26px] sm:text-[36px] md:text-[38px] leading-[1.15] tracking-[-0.03em] uppercase select-none inline-block bg-gradient-to-r from-[#080808] via-[#205e78] via-[#267298] via-[#205e78] to-[#080808] bg-[length:200%_auto] animate-shimmer bg-clip-text text-transparent"
          >
            AI CREATIVES
          </h2>

          {/* Category Filter */}
          <div ref={dropdownRef} className="relative w-full sm:w-[320px] md:w-[360px] flex items-center z-30">
            <div className="relative w-full">
              <button
                type="button"
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className="w-full h-[46px] sm:h-[50px] bg-[#205B79]/[0.05] border border-[#1E5A78] rounded-[14.42px] px-4 sm:px-5 flex items-center justify-between gap-3 text-left font-manrope text-[16px] sm:text-[18px] md:text-[19px] font-semibold tracking-[-0.02em] text-[#1E5A78] hover:bg-[#205B79]/[0.08] transition-colors focus:outline-none cursor-pointer shadow-sm"
              >
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 overflow-hidden">
                  <Search className="w-4 h-4 sm:w-[18px] sm:h-[18px] text-[#1E5A78] flex-shrink-0" strokeWidth={2} />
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
                  className={`w-4 h-4 text-[#1E5A78] transition-transform duration-200 flex-shrink-0 ${isDropdownOpen ? "rotate-180" : ""}`}
                />
              </button>

              {isDropdownOpen && (
                <ScrollHintList isDark={false} className="absolute top-[54px] left-0 right-0 bg-white border border-[#1E5A78]/30 rounded-xl shadow-xl z-50">
                  {categories.map((cat) => (
                    <button
                      type="button"
                      key={cat}
                      onClick={() => handleCategoryChange(cat)}
                      className={`w-full text-left px-4 py-2.5 font-manrope text-[15px] sm:text-[15.5px] hover:bg-[#1E5A78]/10 transition-colors cursor-pointer ${
                        selectedCategory === cat
                          ? "text-[#1E5A78] font-semibold bg-[#1E5A78]/5"
                          : "text-neutral-700 font-medium"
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
        <div className="flex items-center justify-between mb-6">
          <p className="font-manrope text-[14px] sm:text-[13px] text-black/40">
            Showing {pageStart + 1}–{Math.min(pageStart + ITEMS_PER_PAGE, displayItems.length)} of {displayItems.length}
          </p>
        </div>

        {/* Paginated Grid */}
        <AiPageGrid items={pageItems} onSelect={handleSelectItem} />

        <PortfolioPagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={handlePageChange}
          isDark={false}
        />
      </div>

      {/* Lightbox Modal */}
      <ImageLightboxModal
        isOpen={lightboxIndex !== null}
        shareable
        shareScope="portfolio-ai-creatives"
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
