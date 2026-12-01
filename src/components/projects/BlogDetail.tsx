"use client";

import { formatRichText, formatInlineRichText, stripHtmlAndEntities } from "@/lib/text/richText";
import { resolveClientForLogo } from "@/lib/cms/clientResolver";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { X, ChevronLeft, ChevronRight, ArrowUpRight } from "lucide-react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import ImageLightboxModal from "@/components/media/ImageLightboxModal";
import { useLightboxDeepLink, clearLightboxShareParam } from "@/lib/links/lightboxShare";
import UniversalVideoPlayer from "@/components/media/UniversalVideoPlayer";
import { isDirectVideoFile, resolveVideoSource } from "@/lib/media/video";
import BlogContact from "./BlogContact";
import MasonryGrid from "@/components/portfolio/MasonryGrid";
import PortfolioPagination from "@/components/portfolio/PortfolioPagination";
import { CardItem } from "@/components/home/OurWork";
import styles from "./detail.module.css";
import Button from "@/components/ui/Button";
import ProjectClientLogos from "./ProjectClientLogos";
import ProjectShareButtons from "./ProjectShareButtons";

import { ProjectDetailPageContent, ProjectPhotoItem } from "@/data/project-detail-defaults";
import { ProjectItem } from "@/data/projects-page-defaults";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP);
}

export default function BlogDetail({
  storyContent,
  relatedStories = [],
}: {
  storyContent?: ProjectDetailPageContent;
  relatedStories?: ProjectItem[];
}) {
  // Everything shown here comes from the admin; nothing is hard-coded.
  const overview = {
    introduction: storyContent?.overview?.introduction || "",
    date: storyContent?.overview?.date || "",
    location: storyContent?.overview?.location || "",
    category: storyContent?.overview?.category || "",
    services: storyContent?.overview?.services || "",
  };
  const heroImage = storyContent?.hero?.image || "";
  const projectTitle = storyContent?.project?.title || "";
  const projectShortTitle = storyContent?.project?.shortTitle || "";
  const projectDescription = storyContent?.project?.description || "";
  const stripText = (v: unknown) => (typeof v === "string" ? v.replace(/<[^>]*>/g, "").trim() : "");
  // True when a rich-text value has visible content (tags, &nbsp; and whitespace don't count)
  const hasText = (v: unknown) =>
    typeof v === "string" && v.replace(/<[^>]*>/g, "").replace(/&nbsp;|&#160;|\u00a0|\s/gi, "") !== "";
  // Default client name: the one entered for the project, else the answer to "Who was the client?"
  const clientNameData =
    stripText(storyContent?.project?.clientName) ||
    stripText(
      (storyContent?.project?.questions || []).find(
        (q: any) => /^who/i.test(stripText(q?.lead)) && /client/i.test(stripText(q?.rest))
      )?.answer
    )
      .split(/[,.]/)[0]
      .trim();
  const projectLogoUrl = storyContent?.project?.logoUrl || "";
  const logoUrlsData: string[] =
    Array.isArray(storyContent?.project?.logos) && storyContent.project.logos.length > 0
      ? storyContent.project.logos
      : projectLogoUrl
      ? [projectLogoUrl]
      : [];
  const logoNamesData: string[] = Array.isArray(storyContent?.project?.logoNames) ? storyContent.project.logoNames : [];
  // Each logo card carries its own client name (falls back to the default name or auto-resolved name)
  const clientLogoItems = logoUrlsData
    .map((url, i) => {
      const explicitName = stripHtmlAndEntities(logoNamesData[i]);
      const defaultName = stripHtmlAndEntities(clientNameData);
      const fallbackResolved = resolveClientForLogo(url).name;
      return {
        logo: url,
        name: explicitName || defaultName || fallbackResolved,
      };
    })
    .filter((item) => typeof item.logo === "string" && item.logo.trim().length > 0);
  const introPhotosAlt: string[] = storyContent?.project?.introPhotosAlt || [];
  const introPhotosData: { url: string; alt: string }[] = ((storyContent?.project?.introPhotos || []) as string[])
    .map((url, i) => ({ url, alt: (introPhotosAlt[i] || "").trim() }))
    .filter((p) => Boolean(p.url));
  const questionsData = storyContent?.project?.questions?.length ? storyContent.project.questions : [];
  const briefTextData = storyContent?.brief?.briefText || "";
  const challengesListData = storyContent?.brief?.challengesList?.length ? storyContent.brief.challengesList : [];
  const approachTextData = storyContent?.production?.approachText || "";
  const tagsData = storyContent?.production?.tags?.length ? storyContent.production.tags : [];
  const behindScenesTitleData = storyContent?.galleries?.behindScenesTitle || "Behind the Scenes";
  const behindScenesData = storyContent?.galleries?.behindScenes?.length ? storyContent.galleries.behindScenes : [];
  const finalWorkTitleData = storyContent?.galleries?.finalWorkTitle || "The Final WORK";
  const finalWorkData = storyContent?.galleries?.finalWork?.length ? storyContent.galleries.finalWork : [];
  const projectGalleryTitleData = storyContent?.galleries?.projectGalleryTitle || "PROJECT GALLERY";
  const projectGalleryData = storyContent?.galleries?.projectGallery?.length ? storyContent.galleries.projectGallery : [];
  
  const rawFinalWork: ProjectPhotoItem[] = storyContent?.galleries?.finalWork || [];

  const normalizedFinalWork = useMemo(() => {
    return rawFinalWork.map((item: any, idx: number) => {
      const vSrc = item.videoUrl || item.vimeoEmbedUrl || "";
      const vInfo = vSrc ? resolveVideoSource(vSrc) : null;
      const img = item.image || item.thumbnail || vInfo?.thumbnailUrl || heroImage;
      return {
        ...item,
        id: item.id || `fw-${idx + 1}`,
        title: item.title || "",
        alt: item.alt || "",
        description: item.description || "",
        videoUrl: vSrc,
        image: img,
        thumbnail: img,
        client: item.client || projectTitle || "",
      };
    });
  }, [rawFinalWork, projectTitle]);

  // Related projects pagination: how many cards fit per page depends on the screen width
  const [relatedPage, setRelatedPage] = useState(1);
  const [relatedPerPage, setRelatedPerPage] = useState(3);
  useEffect(() => {
    const update = () => {
      const w = window.innerWidth;
      setRelatedPerPage(w >= 1100 ? 3 : w >= 768 ? 2 : 1);
    };
    update();
    window.addEventListener("resize", update, { passive: true });
    return () => window.removeEventListener("resize", update);
  }, []);
  const relatedTotalPages = Math.max(1, Math.ceil(relatedStories.length / relatedPerPage));
  const safeRelatedPage = Math.min(relatedPage, relatedTotalPages);
  const relatedPageItems = relatedStories.slice(
    (safeRelatedPage - 1) * relatedPerPage,
    safeRelatedPage * relatedPerPage
  );

  const [finalWorkPage, setFinalWorkPage] = useState(1);
  const FINAL_WORK_PER_PAGE = 12;
  const finalWorkTotalPages = Math.ceil(normalizedFinalWork.length / FINAL_WORK_PER_PAGE);
  const finalWorkPageStart = (finalWorkPage - 1) * FINAL_WORK_PER_PAGE;
  const finalWorkPageItems = normalizedFinalWork.slice(
    finalWorkPageStart,
    finalWorkPageStart + FINAL_WORK_PER_PAGE
  );



  // Suppress Vimeo's global "Unknown player" errors when iframes are unmounted during page transitions
  useEffect(() => {
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      if (event.reason && event.reason.name === 'Error' && event.reason.message.includes('Unknown player')) {
        event.preventDefault(); // Prevent Next.js error overlay
      }
    };
    window.addEventListener("unhandledrejection", handleUnhandledRejection);
    return () => window.removeEventListener("unhandledrejection", handleUnhandledRejection);
  }, []);

  const [openQuestion, setOpenQuestion] = useState<number | null>(0);
  const questionsContainerRef = useRef<HTMLDivElement>(null);
  const questionRefs = useRef<(HTMLDivElement | null)[]>([]);
  const userClickedTimeRef = useRef<number>(0);

  // Scroll-driven accordion opening for iPad Mini, iPad Pro (horizontal & vertical)
  useEffect(() => {
    if (typeof window === "undefined" || !questionsData || questionsData.length === 0) return;

    let ticking = false;

    const handleScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;

        // Respect recent manual user taps for 750ms
        if (Date.now() - userClickedTimeRef.current < 750) return;

        // Active on touch screens, tablets, iPad Mini, and iPad Pro (width <= 1366px or touch pointer)
        const isTouchOrTablet =
          window.matchMedia("(hover: none)").matches ||
          window.matchMedia("(pointer: coarse)").matches ||
          window.innerWidth <= 1366;

        if (!isTouchOrTablet) return;

        const container = questionsContainerRef.current;
        if (!container) return;

        const viewportHeight = window.innerHeight;
        const containerRect = container.getBoundingClientRect();

        // Only evaluate when the questions section is in the viewport
        if (containerRect.bottom < 40 || containerRect.top > viewportHeight - 40) {
          return;
        }

        // Focal reading zone in viewport: ~46% of window height
        const focalY = viewportHeight * 0.46;

        let closestIndex = -1;
        let minDistance = Infinity;

        questionRefs.current.forEach((el, index) => {
          if (!el) return;
          const rect = el.getBoundingClientRect();
          // Calculate distance from center of question header to the focal line
          const elHeaderCenter = rect.top + Math.min(rect.height, 90) / 2;
          const distance = Math.abs(elHeaderCenter - focalY);
          if (distance < minDistance) {
            minDistance = distance;
            closestIndex = index;
          }
        });

        if (closestIndex !== -1 && minDistance < viewportHeight * 0.38) {
          setOpenQuestion((prev) => (prev === closestIndex ? prev : closestIndex));
        }
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    // Check initial scroll state
    handleScroll();

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, [questionsData]);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [sourceRect, setSourceRect] = useState<DOMRect | null>(null);
  const lightboxItems = [
    ...normalizedFinalWork,
    ...projectGalleryData.map((item: any, idx: number) => ({ ...item, id: `pg-${item.id ?? idx + 1}` })),
    ...behindScenesData.map((item: any, idx: number) => {
      const vSrc = item.videoUrl || undefined;
      const vInfo = vSrc ? resolveVideoSource(vSrc) : null;
      return {
        ...item,
        id: `bs-${item.id ?? idx + 1}`,
        videoUrl: vSrc,
        image: item.image || item.thumbnail || vInfo?.thumbnailUrl || heroImage,
      };
    })
  ].map((item: any) => ({ ...item, image: item.image || "/images/blog/detail/hero.jpg" }));

  // Shared link (?media=<id>): open the item, revealing its page in the Final Work grid if needed
  useLightboxDeepLink(lightboxItems, (index) => {
    if (index < normalizedFinalWork.length) {
      setFinalWorkPage(Math.floor(index / FINAL_WORK_PER_PAGE) + 1);
    }
    setLightboxIndex(index);
  });

  const showImage = (index: number, element: HTMLElement) => {
    setSourceRect(element.getBoundingClientRect()); 
    setLightboxIndex(index); 
  };

  return (
    <div className={styles.detail}>
      <div className="absolute top-0 left-0 w-full h-[72px] sm:h-[84px] md:h-[100px] bg-[#111111] z-0" />
      <main>
        <article>
          <section className={`${styles.container} ${styles.intro}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link href="/projects" className={styles.pill}>Projects</Link>
              <ProjectShareButtons title={projectTitle.replace(/<[^>]*>/g, "")} />
            </div>
            <h1 dangerouslySetInnerHTML={{ __html: formatInlineRichText(projectTitle) }} />
            <div className={styles.overviewRow}>
              {hasText(overview.introduction) ? (
                <div className={styles.overviewText} dangerouslySetInnerHTML={{ __html: formatRichText(overview.introduction) }} />
              ) : (
                <div />
              )}
              {[overview.date, overview.location, overview.category, overview.services].some(hasText) && (
                <dl className={styles.metadata}>
                  {hasText(overview.date) && <div><dt>Date:</dt><dd dangerouslySetInnerHTML={{ __html: formatRichText(overview.date) }} /></div>}
                  {hasText(overview.location) && <div><dt>Location:</dt><dd dangerouslySetInnerHTML={{ __html: formatRichText(overview.location) }} /></div>}
                  {hasText(overview.category) && <div><dt>Category:</dt><dd dangerouslySetInnerHTML={{ __html: formatRichText(overview.category) }} /></div>}
                  {hasText(overview.services) && <div><dt>Services:</dt><dd dangerouslySetInnerHTML={{ __html: formatRichText(overview.services) }} /></div>}
                </dl>
              )}
            </div>
          </section>
          {heroImage && (
            <div className={styles.hero}>
              <Image src={heroImage} alt={storyContent?.hero?.imageAlt || projectTitle.replace(/<[^>]*>/g, "")} fill priority unoptimized sizes="100vw" />
            </div>
          )}
          {(hasText(projectShortTitle) || hasText(projectDescription) || clientLogoItems.length > 0 || introPhotosData.length > 0 || questionsData.length > 0) && (
          <section className={`${styles.container} ${styles.project} ${clientLogoItems.length > 0 ? styles.projectWithLogos : ""}`} aria-labelledby="project-heading">
            {hasText(projectShortTitle) && (
              <h2 id="project-heading" className={styles.projectHeading}><strong dangerouslySetInnerHTML={{ __html: formatInlineRichText(projectShortTitle) }} /></h2>
            )}
            {(hasText(projectDescription) || clientLogoItems.length > 0) && (
              <div className={styles.overviewRow}>
                {hasText(projectDescription) ? (
                  <div className={`${styles.overviewText} ${styles.richText}`} dangerouslySetInnerHTML={{ __html: formatRichText(projectDescription) }} />
                ) : (
                  <div />
                )}
                <ProjectClientLogos items={clientLogoItems} />
              </div>
            )}
            {introPhotosData.length > 0 && (
            <div className={styles.introPhotos}>
              {introPhotosData.map(({ url, alt }, idx: number) => (
                <div key={idx} className={styles.photo}>
                  <Image src={url} alt={alt || `Intro photo ${idx + 1}`} fill unoptimized sizes="(max-width: 640px) 90vw, 33vw" />
                </div>
              ))}
            </div>
            )}
            {questionsData.length > 0 && (
            <div ref={questionsContainerRef} className={styles.questions}>
              {questionsData.map((question: any, index: number) => (
                <div
                  ref={(el) => { questionRefs.current[index] = el; }}
                  className={styles.question}
                  key={question.id || index}
                  onMouseEnter={() => setOpenQuestion(index)}
                >
                  <h3>
                    <button
                      type="button"
                      aria-expanded={openQuestion === index}
                      aria-controls={`question-${index}`}
                      onClick={() => {
                        userClickedTimeRef.current = Date.now();
                        setOpenQuestion(openQuestion === index ? null : index);
                      }}
                      onFocus={() => setOpenQuestion(index)}
                    >
                      <span style={{ marginRight: "0.3em" }} dangerouslySetInnerHTML={{ __html: formatInlineRichText(question.lead) }} />
                      <em style={{ font: "inherit", color: "inherit", fontStyle: "normal" }} dangerouslySetInnerHTML={{ __html: formatInlineRichText((question.rest || "").trimStart()) }} />
                    </button>
                  </h3>
                  <div
                    id={`question-${index}`}
                    className={`${styles.answerWrapper} ${openQuestion === index ? styles.open : ""}`}
                    aria-hidden={openQuestion !== index}
                  >
                    <div className={styles.answerInner}>
                      <div className={styles.richText} dangerouslySetInnerHTML={{__html: formatRichText(question.answer)}} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
            )}
          </section>
          )}
          {(hasText(briefTextData) || challengesListData.length > 0) && (
          <section className={styles.briefSection} aria-label="Project brief and challenges">
            <div className={styles.container}>
              {hasText(briefTextData) && (
              <div className={styles.editorialRow}>
                <h2>The <strong>Brief</strong></h2>
                <div>
                  <div className={styles.richText} dangerouslySetInnerHTML={{__html: formatRichText(briefTextData)}} />
                </div>
              </div>
              )}
              {challengesListData.length > 0 && (
                <div className={styles.editorialRow}>
                  <h2>The <strong>Challenges</strong></h2>
                  <ul>
                    {challengesListData.map((c: string, i: number) => <li key={i} dangerouslySetInnerHTML={{ __html: formatInlineRichText(c) }} />)}
                  </ul>
                </div>
              )}
            </div>
          </section>
          )}
          {(hasText(approachTextData) || tagsData.length > 0) && (
          <section className={styles.production} aria-label="Our approach and production">
            <div className={styles.container}>
              <div className={styles.editorialRow}>
                <h2>Our <strong>Approach</strong></h2>
                <div>
                  {hasText(approachTextData) && (
                    <div className={styles.richText} dangerouslySetInnerHTML={{__html: formatRichText(approachTextData)}} />
                  )}
                  {tagsData.length > 0 && (
                    <ul className={styles.tags}>
                      {tagsData.map((tag: string) => <li key={tag}>{tag}</li>)}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          </section>
          )}
          {behindScenesData.length > 0 && (
          <section className={`${styles.container} ${styles.behind}`} aria-labelledby="behind-heading">
            <h2 id="behind-heading" dangerouslySetInnerHTML={{ __html: formatInlineRichText(behindScenesTitleData).replace(/\b(\w+)$/, '<strong>$1</strong>') }} />
            <MasonryGrid
              items={behindScenesData}
              getSeed={(item: any, idx) => String(item.id || `bts-${item.title}-${idx}`)}
              renderItem={(item: any, index, cardStyle) => {
                const vInfo = item.videoUrl ? resolveVideoSource(item.videoUrl) : null;
                return (
                  <CardItem
                    key={`bts-${item.id || index}`}
                    item={{
                      id: item.id,
                      title: item.title || "",
                      alt: item.alt || "",
                      client: item.client || projectTitle || "",
                      category: "",
                      image: item.image || item.thumbnail || vInfo?.thumbnailUrl || "/images/blog/detail/bts-studio.jpg",
                      videoUrl: item.videoUrl,
                    }}
                    cardStyle={cardStyle}
                    onClick={(e) => {
                      setSourceRect(e.currentTarget.getBoundingClientRect());
                      setLightboxIndex(normalizedFinalWork.length + projectGalleryData.length + index);
                    }}
                  />
                );
              }}
            />
          </section>
          )}
          {normalizedFinalWork.length > 0 && (
          <section id="final-work-section" className={styles.finalWork} aria-labelledby="final-heading">
            <div className={styles.container}>
              {/* Section Header */}
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6 sm:mb-8 md:mb-10">
                <h2
                  id="final-heading"
                  className="!mb-0 select-none"
                  dangerouslySetInnerHTML={{ __html: formatInlineRichText(finalWorkTitleData).replace(/\b(\w+)$/, '<strong>$1</strong>') }}
                />
                {normalizedFinalWork.length > 0 && (
                  <p className="font-manrope text-[14px] sm:text-[13px] text-neutral-500">
                    Showing {finalWorkPageStart + 1}–{Math.min(finalWorkPageStart + FINAL_WORK_PER_PAGE, normalizedFinalWork.length)} of {normalizedFinalWork.length}
                  </p>
                )}
              </div>

              {/* Randomized Cards Masonry Grid (Matching Portfolio Design) */}
              {finalWorkPageItems.length > 0 && (
                <div className="w-full">
                  <MasonryGrid
                    items={finalWorkPageItems}
                    getSeed={(item: any, idx) => String(item.id || `${item.title}-${idx}`)}
                    renderItem={(item: any, idx, cardStyle) => (
                      <CardItem
                        key={`fw-${item.id || idx}`}
                        item={{
                          id: item.id,
                          title: item.title || "",
                          alt: item.alt || "",
                          client: item.client || projectTitle || "",
                          category: item.category || "",
                          image: item.image,
                          videoUrl: item.videoUrl,
                        }}
                        cardStyle={cardStyle}
                        onClick={(e) => {
                          setSourceRect(e.currentTarget.getBoundingClientRect());
                          setLightboxIndex(finalWorkPageStart + idx);
                        }}
                      />
                    )}
                  />
                </div>
              )}

              {/* Pagination Controls */}
              <PortfolioPagination
                currentPage={finalWorkPage}
                totalPages={finalWorkTotalPages}
                onPageChange={(page: number) => {
                  setFinalWorkPage(page);
                  const el = document.getElementById("final-work-section");
                  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                isDark={false}
              />
            </div>
          </section>
          )}
          {projectGalleryData.length > 0 && (
          <section className={`${styles.container} ${styles.gallerySection}`} aria-labelledby="gallery-heading">
            <h2 id="gallery-heading" className={styles.galleryHeading} dangerouslySetInnerHTML={{ __html: formatInlineRichText(projectGalleryTitleData).replace(/\b(\w+)$/, '<strong>$1</strong>') }} />
            {projectGalleryData.length > 0 && (
              <MasonryGrid
                items={projectGalleryData}
                getSeed={(photo: any, index) => String(photo.id || `${photo.title}-${index}`)}
                renderItem={(photo: any, index, cardStyle) => (
                  <CardItem
                    key={`pg-${photo.id || index}`}
                    item={{
                      id: photo.id,
                      title: photo.title || "",
                      alt: photo.alt || "",
                      client: photo.client || "PIXELOGIK",
                      category: "",
                      image: photo.image || "",
                      videoUrl: photo.videoUrl,
                    }}
                    cardStyle={cardStyle}
                    onClick={(e) => {
                      setSourceRect(e.currentTarget.getBoundingClientRect());
                      setLightboxIndex(normalizedFinalWork.length + index);
                    }}
                  />
                )}
              />
            )}
          </section>
          )}
        </article>
        {relatedStories.length > 0 && (
        <section className={styles.related} aria-labelledby="related-heading">
          <div className={styles.container}>
            <div className={styles.relatedHeading}>
              <h2 id="related-heading">Related <strong>Projects</strong></h2>
              <Button href="/projects" variant="outline-dark" size="auto">
                Explore More Projects
              </Button>
            </div>
            <div className="w-full flex flex-nowrap gap-4 min-[640px]:gap-5 min-[1100px]:gap-6 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1 touch-pan-x">
              {relatedPageItems.map((project, index) => {
                const projectHref = project.slug ? `/projects/${project.slug}` : "/projects";
                const projectDate = (project as any).date || project.client || "Explore";

                return (
                  <Link
                    key={project.id || project.slug || index}
                    href={projectHref}
                    aria-label={`Explore related project: ${(project.title || "").replace(/<[^>]*>/g, "")}`}
                    className="group cursor-pointer snap-start shrink-0 w-full min-[640px]:w-[calc((100%-20px)/1.5)] min-[768px]:w-[calc((100%-20px)/2)] min-[1100px]:w-[calc((100%-48px)/3)] rounded-[14px] sm:rounded-[16px] overflow-hidden relative aspect-[16/11] sm:aspect-[4/3] shadow-sm block bg-black/10 transition-all duration-500 hover:-translate-y-1 hover:shadow-xl"
                  >
                    <Image
                      src={project.image || (project as any).image_url || "/images/blog/featured.jpg"}
                      alt={(project.title || "").replace(/<[^>]*>/g, "") || "Related project"}
                      fill
                      unoptimized
                      sizes="(max-width: 640px) 90vw, 30vw"
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                    {/* Gradient Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/55 via-60% to-transparent pointer-events-none" />

                    {/* Content */}
                    <div className="absolute bottom-0 left-0 w-full px-4 sm:px-5 md:px-6 lg:px-7 pt-4 sm:pt-5 md:pt-6 lg:pt-7 pb-0 flex flex-col justify-end pointer-events-none">
                      {project.category && (
                        <div className="mb-2 sm:mb-2.5">
                          <span
                            className="font-schibsted-grotesk text-[10.5px] sm:text-[12px] md:text-[13px] lg:text-[14px] leading-tight tracking-[-0.01em] font-semibold border border-white/80 text-white h-[22px] sm:h-[26px] lg:h-[28px] px-2.5 sm:px-3 lg:px-3.5 inline-flex items-center justify-center rounded-full backdrop-blur-[2px] max-w-full truncate"
                            dangerouslySetInnerHTML={{ __html: project.category }}
                          />
                        </div>
                      )}
                      <div className="mb-2.5 sm:mb-4">
                        <h3
                          className="text-[15px] sm:text-[18px] lg:text-[21px] leading-[1.25] sm:leading-[1.3] tracking-[-0.02em] font-medium text-white line-clamp-3 text-balance [overflow-wrap:anywhere] [text-shadow:0_1px_12px_rgb(0_0_0/45%)] font-schibsted-grotesk [&_*]:!m-0 [&_*]:!p-0 [&_*]:![line-height:inherit] [&_*]:![font-size:inherit]"
                          dangerouslySetInnerHTML={{ __html: formatInlineRichText(project.title) || "Untitled Project" }}
                        />
                      </div>

                      <div className="border-t border-white/20 py-3.5 sm:py-4 md:py-[18px] lg:py-5 xl:py-[22px] flex items-center justify-between gap-2 text-[11px] sm:text-[12.5px] lg:text-[13.5px]">
                        <span
                          className="font-dm-sans leading-none tracking-[-0.01em] font-normal text-white/80 shrink min-w-0 truncate"
                          dangerouslySetInnerHTML={{ __html: formatInlineRichText(projectDate) }}
                        />
                        <div className="font-manrope flex items-center gap-1 sm:gap-1.5 text-white font-semibold leading-none tracking-[-0.01em] uppercase group-hover:text-white transition-colors shrink-0">
                          <span className="text-[10px] sm:text-[11.5px] lg:text-[12.5px] whitespace-nowrap">Explore More</span>
                          <ArrowUpRight size={14} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" strokeWidth={2} />
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
            <PortfolioPagination
              currentPage={safeRelatedPage}
              totalPages={relatedTotalPages}
              onPageChange={setRelatedPage}
              isDark={false}
            />
          </div>
        </section>
        )}

        <BlogContact data={storyContent?.inquiry} />
      </main>
      <ImageLightboxModal 
        isOpen={lightboxIndex !== null} 
        currentIndex={lightboxIndex ?? 0} 
        images={lightboxItems} 
        sourceRect={sourceRect}
        shareable
        onClose={() => { clearLightboxShareParam(); setLightboxIndex(null); setSourceRect(null); }}
        onNavigate={setLightboxIndex} 
      />
    </div>
  );
}
