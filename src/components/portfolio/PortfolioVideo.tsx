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

interface VideoCard {
  id: number;
  title: string;
  alt?: string;
  client: string;
  category: string;
  subcategory?: string;
  subcategories?: string[];
  image: string;
  videoUrl: string;
  cols?: 1 | 2;
  heightClass: string;
}

const VIDEO_CATEGORIES = [
  "All Categories",
  "Corporates & Brands",
  "Events & Exhibitions",
  "Government & Defense",
  "Commercial & Lifestyle",
  "Festivals & Concerts",
];

const VIDEO_PROJECTS: VideoCard[] = [
  {
    id: 301,
    title: "Neon Nightlife & Dynamic Cinema",
    client: "ADNEC Live Experiences",
    category: "Events & Exhibitions",
    subcategory: "Events & Exhibitions",
    image: "/img/photo-studio-lighting-backdrop.jpg",
    videoUrl: "/vid/video-gimbal-operator-event-production.mp4",
    cols: 2,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 302,
    title: "Arena Live Multi-Cam Broadcast",
    client: "Department of Culture & Tourism",
    category: "Festivals & Concerts",
    subcategory: "Festivals & Concerts",
    image: "/img/photo-coastal-sunset-speedboat-aerial.jpg",
    videoUrl: "/vid/video-live-broadcast-camera-stage.mp4",
    cols: 1,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 303,
    title: "Corporate Brand Summit",
    client: "Abu Dhabi Investments",
    category: "Corporates & Brands",
    subcategory: "Corporates & Brands",
    image: "/img/photo-studio-lighting-backdrop.jpg",
    videoUrl: "/vid/video-gimbal-operator-event-production.mp4",
    cols: 1,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 304,
    title: "Grand Exhibition Opening",
    client: "ADNEC Services",
    category: "Events & Exhibitions",
    subcategory: "Events & Exhibitions",
    image: "/img/photo-coastal-sunset-speedboat-aerial.jpg",
    videoUrl: "/vid/video-live-broadcast-camera-stage.mp4",
    cols: 1,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 305,
    title: "Festival Live Coverage",
    client: "Dubai Tourism",
    category: "Festivals & Concerts",
    subcategory: "Festivals & Concerts",
    image: "/img/photo-studio-lighting-backdrop.jpg",
    videoUrl: "/vid/video-gimbal-operator-event-production.mp4",
    cols: 2,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 306,
    title: "Defense Ceremony Broadcast",
    client: "UAE Ministry of Defense",
    category: "Government & Defense",
    subcategory: "Government & Defense",
    image: "/img/photo-coastal-sunset-speedboat-aerial.jpg",
    videoUrl: "/vid/video-live-broadcast-camera-stage.mp4",
    cols: 1,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 307,
    title: "Lifestyle Brand Campaign",
    client: "L'Oréal Middle East",
    category: "Commercial & Lifestyle",
    subcategory: "Commercial & Lifestyle",
    image: "/img/photo-studio-lighting-backdrop.jpg",
    videoUrl: "/vid/video-gimbal-operator-event-production.mp4",
    cols: 1,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 308,
    title: "Government Summit Highlights",
    client: "Abu Dhabi Government Entity",
    category: "Government & Defense",
    subcategory: "Government & Defense",
    image: "/img/photo-coastal-sunset-speedboat-aerial.jpg",
    videoUrl: "/vid/video-live-broadcast-camera-stage.mp4",
    cols: 1,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 309,
    title: "Annual Music Concert Coverage",
    client: "Abu Dhabi Music Arts Foundation",
    category: "Festivals & Concerts",
    subcategory: "Festivals & Concerts",
    image: "/img/photo-studio-lighting-backdrop.jpg",
    videoUrl: "/vid/video-gimbal-operator-event-production.mp4",
    cols: 2,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 310,
    title: "Brand Identity Documentary",
    client: "Pixelogik Media",
    category: "Corporates & Brands",
    subcategory: "Corporates & Brands",
    image: "/img/photo-coastal-sunset-speedboat-aerial.jpg",
    videoUrl: "/vid/video-live-broadcast-camera-stage.mp4",
    cols: 1,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
];

const ITEMS_PER_PAGE = 12;

function VideoCardItem({
  video,
  cardStyle,
  onClick,
}: {
  video: VideoCard;
  cardStyle: CSSProperties;
  onClick: (e: React.MouseEvent<HTMLDivElement>) => void;
}) {
  const { isVideo, videoUrl, imageUrl } = resolveItemMedia(video);
  const displayImage = imageUrl || video.image;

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
            poster={displayImage}
            variant="card"
            autoPlay={false}
            loop={false}
            muted={true}
            className="transition-all duration-700 ease-out group-hover:scale-105 pointer-events-none"
          />
        ) : displayImage ? (
          <Image
            src={displayImage}
            alt={video.alt || video.title || "Video item"}
            fill
            unoptimized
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
            <h3 className="font-schibsted-grotesk font-semibold text-[13.5px] sm:text-[15px] md:text-[16px] leading-tight tracking-[-0.02em] text-white line-clamp-2 break-words drop-shadow-md rich-text-content" dangerouslySetInnerHTML={{ __html: formatRichText(video.title || "") }} />
          </div>

          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-white/90 group-hover:text-white group-hover:bg-[#1E5A78] group-hover:border-[#1E5A78] transition-all duration-300 flex-shrink-0 group-hover:scale-110 shadow-sm">
            <Scan className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.8} />
          </div>
        </div>
      </div>
    </div>
  );
}

function VideoPageGrid({
  videos,
  onSelect,
}: {
  videos: VideoCard[];
  onSelect: (video: VideoCard, rect?: DOMRect) => void;
}) {
  const handleClick = (video: VideoCard) => (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    onSelect(video, rect);
  };

  return (
    <MasonryGrid
      items={videos}
      getSeed={(video, idx) => String(video.id ?? `${video.title}-${idx}`)}
      renderItem={(video, idx, cardStyle) => (
        <VideoCardItem key={video.id || idx} video={video} cardStyle={cardStyle} onClick={handleClick(video)} />
      )}
    />
  );
}

export { PortfolioPagination as PaginationControls };

export default function PortfolioVideo({
  items,
  subcategories,
}: {
  items?: VideoCard[];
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

  const allVideos = items && Array.isArray(items) && items.length > 0 ? items : VIDEO_PROJECTS;

  const categories = [
    "All Categories",
    ...((subcategories && subcategories.length > 0) ? subcategories : VIDEO_CATEGORIES.slice(1)),
  ];

  const filteredVideos =
    selectedCategory === "All Categories"
      ? allVideos
      : allVideos.filter(
          (v: any) =>
            v.category?.toLowerCase() === selectedCategory.toLowerCase() ||
            hasSubcategory(v, selectedCategory)
        );

  const displayVideos = filteredVideos.length > 0 ? filteredVideos : allVideos;

  const totalPages = Math.ceil(displayVideos.length / ITEMS_PER_PAGE);
  const pageStart = (currentPage - 1) * ITEMS_PER_PAGE;
  const pageVideos = displayVideos.slice(pageStart, pageStart + ITEMS_PER_PAGE);

  // Shared link (?media=<id>&from=portfolio-videos): jump to the item's page and open it
  useLightboxDeepLink(displayVideos, (index) => {
    setCurrentPage(Math.floor(index / ITEMS_PER_PAGE) + 1);
    setLightboxIndex(index);
  }, "portfolio-videos");

  const handleSelectVideo = (video: VideoCard, rect?: DOMRect) => {
    const globalIdx = displayVideos.findIndex((v) => v.id === video.id);
    setSourceRect(rect || null);
    setLightboxIndex(globalIdx !== -1 ? globalIdx : 0);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    const el = document.getElementById("portfolio-videos");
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

    // Show "All Categories" then cycle through specific categories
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
    <section id="portfolio-videos" className="w-full bg-black text-white py-16 sm:py-20 md:py-28 overflow-visible scroll-mt-28">
      <div className="w-full px-5 sm:px-8 md:px-[50px]">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 mb-8 sm:mb-12 md:mb-16">
          <h2
            className="font-schibsted-grotesk font-medium text-[26px] sm:text-[36px] md:text-[38px] leading-[1.15] tracking-[-0.03em] uppercase select-none inline-block bg-gradient-to-r from-white via-[#3e7286] to-white bg-[length:200%_auto] animate-shimmer bg-clip-text text-transparent"
          >
            VIDEO
          </h2>

          {/* Category Filter */}
          <div ref={dropdownRef} className="relative w-full sm:w-[320px] md:w-[360px] flex items-center z-30">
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
                          ? "text-[#4DB2E0] font-semibold bg-neutral-800"
                          : "text-neutral-200 font-medium"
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
          <p className="font-manrope text-[14px] sm:text-[13px] text-white/40">
            Showing {pageStart + 1}–{Math.min(pageStart + ITEMS_PER_PAGE, displayVideos.length)} of {displayVideos.length}
          </p>
        </div>

        {/* Video Grid - Paginated */}
        <VideoPageGrid videos={pageVideos} onSelect={handleSelectVideo} />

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
        shareScope="portfolio-videos"
        currentIndex={lightboxIndex ?? 0}
        images={displayVideos}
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
