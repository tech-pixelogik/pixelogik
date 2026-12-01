"use client";

import { formatRichText, decodeHtmlEntities } from "@/lib/text/richText";

import { useState, useEffect } from "react";
import ImageLightboxModal, { LightboxImageItem } from "@/components/media/ImageLightboxModal";
import { useLightboxDeepLink, clearLightboxShareParam } from "@/lib/links/lightboxShare";
import MasonryGrid from "@/components/portfolio/MasonryGrid";
import { CardItem } from "@/components/home/OurWork";
import { resolveItemMedia, isVideoSource, isImageSource } from "@/lib/media/video";
import PixelDivider from "@/components/shared/PixelDivider";
import Button from "@/components/ui/Button";
import ScrollRevealText from "@/components/shared/ScrollRevealText";
import { FeaturedProjectItem } from "@/data/service-page-defaults";
import { DEFAULT_SHOWCASE_ITEMS } from "@/data/portfolio-defaults";

export interface ServiceFeaturedShowcaseProps {
  headingTitle?: string;
  headingDescription?: string;
  projects?: FeaturedProjectItem[];
  ctaText?: string;
  ctaLink?: string;
  projectLinkHref?: string;
  projectLinkText?: string;
  sectionClassName?: string;
  headingClassName?: string;
  ctaClassName?: string;
  projectLinkClassName?: string;
  data?: {
    title?: string;
    subtitle?: string;
    btn?: string;
    btn_link?: string;
    btnLink?: string;
    projects?: FeaturedProjectItem[];
  };
}

const getShortCategoryLabel = (cat: string): string => {
  const lower = cat.toLowerCase().trim();
  if (lower === "all" || lower === "all categories") return "All";
  if (lower.includes("photo")) return "Photo";
  if (lower.includes("video") || lower.includes("film")) return "Video";
  if (lower.includes("ai")) return "AI";
  if (lower.includes("high-end") || lower.includes("high end") || lower.includes("production")) return "Productions";
  return cat;
};

function resolveMediaWithFallback(item: {
  id?: number | string;
  alt?: string;
  title?: string;
  image?: string;
  videoUrl?: string;
}) {
  let rawImg = (item.image || "").trim();
  let rawVid = (item.videoUrl || "").trim();

  if (rawImg && isVideoSource(rawImg) && !rawVid) {
    rawVid = rawImg;
    rawImg = "";
  }

  if (rawVid && isImageSource(rawVid) && !rawImg) {
    rawImg = rawVid;
    rawVid = "";
  }

  if (!rawImg && !rawVid) {
    const defaultItem = DEFAULT_SHOWCASE_ITEMS.find(
      (d) => String(d.id) === String(item.id) || d.title === (item.alt || item.title)
    );
    if (defaultItem) {
      if (defaultItem.image) rawImg = defaultItem.image.trim();
      if (defaultItem.videoUrl) rawVid = defaultItem.videoUrl.trim();
    }
  }

  return resolveItemMedia({
    ...item,
    image: rawImg,
    videoUrl: rawVid,
  });
}

export default function ServiceFeaturedShowcase({
  headingTitle,
  headingDescription,
  projects,
  ctaText,
  ctaLink,
  projectLinkHref = "/contact",
  projectLinkText = "Discuss Your Project",
  data,
}: ServiceFeaturedShowcaseProps) {
  const [filter, setFilter] = useState("All");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [sourceRect, setSourceRect] = useState<DOMRect | null>(null);

  // Suppress Vimeo's global "Unknown player" errors when iframes are unmounted during filtering
  useEffect(() => {
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      if (event.reason && event.reason.name === "Error" && event.reason.message.includes("Unknown player")) {
        event.preventDefault();
      }
    };
    window.addEventListener("unhandledrejection", handleUnhandledRejection);
    return () => window.removeEventListener("unhandledrejection", handleUnhandledRejection);
  }, []);

  const rawProjects = projects && projects.length > 0 ? projects : data?.projects || [];

  // Shared link (?media=<id>&from=featured-work): open the item. Must run before the early return below.
  useLightboxDeepLink(
    rawProjects.map((p, idx) => ({ id: p.id || `project-${idx}` })),
    (index) => {
      setFilter("All");
      setLightboxIndex(index);
    },
    "featured-work"
  );

  if (rawProjects.length === 0) {
    return null;
  }

  const normalizedProjects = rawProjects.map((p, idx) => {
    const { isVideo, videoUrl, imageUrl } = resolveMediaWithFallback(p);
    const title = decodeHtmlEntities((p.alt || (p as any).title || "Featured Production").replace(/<[^>]*>?/gm, "")).trim();
    const client = decodeHtmlEntities((p.client || p.tag || p.category || "Pixelogik").replace(/<[^>]*>?/gm, "")).trim();
    const category = (p.category || p.tag || p.subcategory || "").trim();

    return {
      id: p.id || `project-${idx}`,
      title,
      client,
      category,
      image: imageUrl,
      videoUrl,
      isVideo,
      size: (p as any).size,
      cols: (p as any).cols,
    };
  });

  const distinctCategories = Array.from(
    new Set(normalizedProjects.map((p) => p.category).filter((c) => Boolean(c) && c.toLowerCase() !== "all"))
  );
  const dynamicCategories = ["All", ...distinctCategories];

  const filtered =
    filter === "All"
      ? normalizedProjects
      : normalizedProjects.filter((p) => p.category.toLowerCase() === filter.toLowerCase());

  const fallbackSubtitle =
    "Every project has its own story, audience and visual language. Our work is shaped around what each project needs to communicate.";
  const rawSubtitle = (headingDescription || data?.subtitle)?.trim();
  const subtitleText = rawSubtitle || fallbackSubtitle;
  const titleText = headingTitle || data?.title || "Featured Production";

  return (
    <section id="featured-work" className="pt-16 sm:pt-20 bg-[#111111] text-white flex flex-col">
      <div className="w-full px-5 sm:px-8 min-[960px]:px-10 lg:px-[50px] pb-16 sm:pb-24 min-[960px]:pb-28 lg:pb-44">
        {/* ── Header: Title stacked above description ── */}
        <div className="flex flex-col items-start mb-8 sm:mb-10 md:mb-12 gap-3 sm:gap-4 max-w-4xl">
          <h2
            className="font-[var(--font-schibsted-grotesk)] text-white text-[28px] sm:text-4xl md:text-[42px] lg:text-[46px] font-medium leading-[1.18] tracking-[-0.035em] md:tracking-[-0.04em]"
            dangerouslySetInnerHTML={{ __html: formatRichText(titleText) }}
          />
          <div className="font-[var(--font-dm-sans)] max-w-[720px] text-[15px] sm:text-lg md:text-[19px] lg:text-[21px] font-normal leading-[1.4] tracking-[-0.015em]">
            <ScrollRevealText
              text={subtitleText}
              wordByWord={false}
              revealAll={true}
              startColor="#555555"
              targetColor="#ffffff"
              lineClassName="leading-[1.4]"
            />
          </div>
        </div>

        {/* ── Filter Tabs (Shown when multiple categories exist) ── */}
        {distinctCategories.length > 1 && (
          <div className="w-full overflow-x-auto no-scrollbar scroll-smooth mb-8 sm:mb-10 pb-1">
            <div className="inline-flex items-center bg-[#222222] rounded-[12px] sm:rounded-[14px] p-1 sm:p-1.5 gap-1 sm:gap-2 select-none">
              {dynamicCategories.map((cat) => (
                <button
                  key={cat}
                  onClick={(e) => {
                    setFilter(cat);
                    e.currentTarget.scrollIntoView({
                      behavior: "smooth",
                      inline: "center",
                      block: "nearest",
                    });
                  }}
                  className={`transition-all duration-300 font-manrope flex items-center justify-center h-8 sm:h-11 px-3 sm:px-6 rounded-[8px] sm:rounded-[12px] text-[14px] sm:text-[15px] tracking-[-0.02em] whitespace-nowrap cursor-pointer active:scale-95 ${
                    filter === cat
                      ? "bg-white text-[#194a6e] font-semibold shadow-sm"
                      : "bg-transparent text-white/80 hover:text-white font-medium"
                  }`}
                >
                  <span className="hidden sm:inline">{/high[- ]end/i.test(cat) ? "Productions" : cat}</span>
                  <span className="inline sm:hidden">{getShortCategoryLabel(cat)}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── Masonry Grid (Matching Portfolio Grid Design) ── */}
        {filtered.length > 0 && (
          <div className="w-full mb-3">
            <MasonryGrid
              items={filtered}
              getSeed={(project, i) => String(project.id ?? `${project.title}-${i}`)}
              renderItem={(project, i, cardStyle) => (
                <CardItem
                  key={`${project.id}-${project.title}-${project.image || project.videoUrl}-${i}`}
                  item={project}
                  cardStyle={cardStyle}
                  onClick={(e) => {
                    setSourceRect(e.currentTarget.getBoundingClientRect());
                    setLightboxIndex(i);
                  }}
                />
              )}
            />
          </div>
        )}

        {/* Empty state */}
        {filtered.length === 0 && (
          <div className="text-center py-24 text-gray-500">
            No projects in this category.
          </div>
        )}

        {/* ── Bottom CTA Button ── */}
        <div className="flex justify-center mt-12 sm:mt-16 min-[960px]:mt-16 lg:mt-24">
          <Button
            href={ctaLink || projectLinkHref || "/contact"}
            variant="outline-light"
            size="md"
            className="w-[195px] sm:w-[213px] hover:!bg-white hover:!text-black"
          >
            {ctaText || projectLinkText || "Discuss Your Project"}
          </Button>
        </div>
      </div>

      {/* ── Pixel Divider Transition to Remaining Services Section (#1E5A78 @ 7% over white) ── */}
      <PixelDivider bgColor="#111111" fillColor="#EFF4F6" height="clamp(80px, 12vw, 150px)" rows={8} />

      {/* ── Fullscreen Lightbox Modal ── */}
      <ImageLightboxModal
        isOpen={lightboxIndex !== null}
        currentIndex={lightboxIndex ?? 0}
        images={filtered as LightboxImageItem[]}
        sourceRect={sourceRect}
        shareable
        shareScope="featured-work"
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