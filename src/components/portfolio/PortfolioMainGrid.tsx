"use client";

import { formatRichText, stripHtmlAndEntities } from "@/lib/text/richText";

import { useState } from "react";
import type { CSSProperties } from "react";
import Image from "next/image";
import { Scan, ChevronLeft, ChevronRight } from "lucide-react";
import ImageLightboxModal from "@/components/media/ImageLightboxModal";
import UniversalVideoPlayer from "@/components/media/UniversalVideoPlayer";
import PortfolioPagination from "@/components/portfolio/PortfolioPagination";
import MasonryGrid from "@/components/portfolio/MasonryGrid";
import { resolveItemMedia } from "@/lib/media/video";
import { prewarmVideo } from "@/lib/media/videoPrewarm";
import { useLightboxDeepLink, clearLightboxShareParam } from "@/lib/links/lightboxShare";

interface PortfolioItem {
  id: number;
  title: string;
  alt?: string;
  client: string;
  category: "Photography" | "Videos" | "Ai Creatives" | "High-end productions" | "Productions";
  image: string;
  videoUrl?: string;
  cols?: 1 | 2;
  heightClass: string;
}

const PORTFOLIO_ITEMS: PortfolioItem[] = [
  {
    id: 201,
    title: "Arabian Gulf Coastal Chase",
    client: "Abu Dhabi Maritime",
    category: "Photography",
    image: "/img/photo-coastal-sunset-speedboat-aerial.jpg",
    cols: 1,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 301,
    title: "Neon Nightlife & Dynamic Cinema",
    client: "ADNEC Live Experiences",
    category: "Videos",
    image: "/img/photo-studio-lighting-backdrop.jpg",
    videoUrl: "/vid/video-gimbal-operator-event-production.mp4",
    cols: 2,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 302,
    title: "Arena Live Multi-Cam Broadcast",
    client: "Department of Culture & Tourism",
    category: "Videos",
    image: "/img/photo-coastal-sunset-speedboat-aerial.jpg",
    videoUrl: "/vid/video-live-broadcast-camera-stage.mp4",
    cols: 1,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 202,
    title: "SanDisk Connected Moments",
    client: "Western Digital / SanDisk",
    category: "Photography",
    image: "/img/photo-lifestyle-commercial-friends.jpg",
    cols: 1,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 401,
    title: "Immersive Stage Experience & Lighting",
    client: "ADNEC Services",
    category: "High-end productions",
    image: "/img/photo-studio-lighting-backdrop.jpg",
    videoUrl: "/vid/video-gimbal-operator-event-production.mp4",
    cols: 1,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 101,
    title: "Zenith GT3 – Spirit of the Blade",
    client: "Porsche Middle East",
    category: "Ai Creatives",
    image: "/ai/ai-porsche-gt3-samurai-torii.jpg",
    cols: 2,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 402,
    title: "Grand Summit Live Arena Production",
    client: "Abu Dhabi Government Entity",
    category: "High-end productions",
    image: "/img/photo-coastal-sunset-speedboat-aerial.jpg",
    videoUrl: "/vid/video-live-broadcast-camera-stage.mp4",
    cols: 1,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 203,
    title: "High-Key Studio Production Rig",
    client: "Pixelogik Master Studio",
    category: "Photography",
    image: "/img/photo-studio-lighting-backdrop.jpg",
    cols: 1,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 102,
    title: "Nocturne Luxury – Phantom in the Rain",
    client: "Rolls-Royce Motor Cars",
    category: "Ai Creatives",
    image: "/ai/ai-rolls-royce-twilight-rain.jpg",
    cols: 1,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 204,
    title: "Horizon Expedition – Golden Hour",
    client: "UAE Tourism Board",
    category: "Photography",
    image: "/img/photo-photographer-silhouette-sunset.jpg",
    cols: 1,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 103,
    title: "Equine & Engineering – Raw Power",
    client: "BMW Group Middle East",
    category: "Ai Creatives",
    image: "/ai/ai-dark-horse-automotive-mist.jpg",
    cols: 1,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 205,
    title: "Floral Lens Perspective",
    client: "Dubai Culture",
    category: "Photography",
    image: "/img/photo-woman-photographer-flowers.jpg",
    cols: 2,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 104,
    title: "Botanical Drift – Electric Flora",
    client: "BMW Concept Studio",
    category: "Ai Creatives",
    image: "/ai/ai-bmw-coupe-blue-forest.jpg",
    cols: 2,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 206,
    title: "Zero Gravity Creative Campaign",
    client: "Nikon Middle East",
    category: "Photography",
    image: "/img/photo-levitating-nikon-camera-forest.jpg",
    cols: 1,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 105,
    title: "Autumn Crimson – GT Heritage",
    client: "Porsche Club UAE",
    category: "Ai Creatives",
    image: "/ai/ai-porsche-911-purple-autumn.jpg",
    cols: 1,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 207,
    title: "Optics & Precision Gear Showcase",
    client: "Canon Professional Services",
    category: "Photography",
    image: "/img/photo-canon-dslr-prime-lenses.jpg",
    cols: 1,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 106,
    title: "Parisian Pulse – Midnight Hypercar",
    client: "Corvette Performance",
    category: "Ai Creatives",
    image: "/ai/ai-corvette-zr1-paris-night.jpg",
    cols: 1,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
];

const ITEMS_PER_PAGE = 12;

const DEFAULT_IMAGE_MAP: Record<string | number, string> = {
  101: "/ai/ai-porsche-gt3-samurai-torii.jpg",
  102: "/ai/ai-rolls-royce-twilight-rain.jpg",
  103: "/ai/ai-dark-horse-automotive-mist.jpg",
  104: "/ai/ai-bmw-coupe-blue-forest.jpg",
  105: "/ai/ai-porsche-911-purple-autumn.jpg",
  106: "/ai/ai-corvette-zr1-paris-night.jpg",
  201: "/img/photo-coastal-sunset-speedboat-aerial.jpg",
  202: "/img/photo-lifestyle-commercial-friends.jpg",
  203: "/img/photo-studio-lighting-backdrop.jpg",
  204: "/img/photo-photographer-silhouette-sunset.jpg",
  205: "/img/photo-woman-photographer-flowers.jpg",
  206: "/img/photo-levitating-nikon-camera-forest.jpg",
  207: "/img/photo-canon-dslr-prime-lenses.jpg",
  301: "/img/photo-studio-lighting-backdrop.jpg",
  302: "/img/photo-coastal-sunset-speedboat-aerial.jpg",
  401: "/img/photo-studio-lighting-backdrop.jpg",
  402: "/img/photo-coastal-sunset-speedboat-aerial.jpg",
};

function CardItem({
  item,
  cardStyle,
  onClick,
}: {
  item: PortfolioItem;
  cardStyle: CSSProperties;
  onClick: (e: React.MouseEvent<HTMLDivElement>) => void;
}) {
  const { isVideo, videoUrl, imageUrl } = resolveItemMedia(item);
  const fallback = DEFAULT_IMAGE_MAP[item.id] || "/img/photo-studio-lighting-backdrop.jpg";
  const resolvedImg = (!imageUrl || imageUrl.includes("picsum.photos")) ? fallback : imageUrl;
  const [imgSrc, setImgSrc] = useState(resolvedImg);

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
            alt={item.alt || item.title || "Portfolio Item"}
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

        {/* Inner Card Content Overlay (like reference design) */}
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

function PaginatedGrid({
  items,
  onSelect,
}: {
  items: PortfolioItem[];
  onSelect: (idx: number, rect?: DOMRect) => void;
}) {
  const handleClick = (globalIdx: number) => (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    onSelect(globalIdx, rect);
  };

  return (
    <MasonryGrid
      items={items}
      getSeed={(item, idx) => String(item.id ?? `${item.title}-${idx}`)}
      renderItem={(item, idx, cardStyle) => (
        <CardItem key={item.id || idx} item={item} cardStyle={cardStyle} onClick={handleClick(idx)} />
      )}
    />
  );
}

export { PortfolioPagination as PaginationControls };

export default function PortfolioMainGrid({ items }: { items?: PortfolioItem[] }) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [sourceRect, setSourceRect] = useState<DOMRect | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const displayItems = items && Array.isArray(items) && items.length > 0 ? items : PORTFOLIO_ITEMS;

  const totalPages = Math.ceil(displayItems.length / ITEMS_PER_PAGE);
  const pageStart = (currentPage - 1) * ITEMS_PER_PAGE;
  const pageItems = displayItems.slice(pageStart, pageStart + ITEMS_PER_PAGE);

  const handleSelect = (idx: number, rect?: DOMRect) => {
    // Map local page index to global index for lightbox
    setSourceRect(rect || null);
    setLightboxIndex(pageStart + idx);
  };

  // Shared link (?media=<id>): jump to the item's page and open it in the lightbox
  useLightboxDeepLink(displayItems, (index) => {
    setCurrentPage(Math.floor(index / ITEMS_PER_PAGE) + 1);
    setLightboxIndex(index);
  }, "portfolio-all");

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    // Scroll to section top
    const el = document.getElementById("portfolio-all");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section id="portfolio-all" className="w-full bg-black text-white pt-4 pb-16 sm:pb-20 md:pb-28 scroll-mt-28">
      <div className="w-full px-5 sm:px-8 md:px-[50px]">
        {/* Page indicator */}
        <div className="flex items-center justify-between mb-6 sm:mb-8">
          <p className="font-manrope text-[14px] sm:text-[13px] text-white/40">
            Showing {pageStart + 1}–{Math.min(pageStart + ITEMS_PER_PAGE, displayItems.length)} of {displayItems.length}
          </p>
        </div>

        <PaginatedGrid items={pageItems} onSelect={handleSelect} />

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
        currentIndex={lightboxIndex ?? 0}
        images={displayItems}
        sourceRect={sourceRect}
        shareable
        shareScope="portfolio-all"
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
