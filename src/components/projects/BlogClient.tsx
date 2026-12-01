"use client";

import { formatRichText, formatInlineRichText } from "@/lib/text/richText";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, ArrowDown, Sun, ChevronLeft, ChevronRight } from "lucide-react";
import { getVisibleDotIndices } from "@/lib/pagination";
import Button from "@/components/ui/Button";
import styles from "./blog.module.css";
import StorySection from "@/components/shared/StorySection";

import { DEFAULT_PROJECTS, ProjectItem } from "@/data/projects-page-defaults";

interface ProjectsContentProps {
  content?: {
    intro?: {
      title?: string;
      description?: string;
    };
    featured?: {
      badge?: string;
      category?: string;
      title?: string;
      client?: string;
      image?: string;
      imageAlt?: string;
      slug?: string;
    };
    projectsSection?: {
      title?: string;
      description?: string;
      projects?: ProjectItem[];
    };
    storiesSection?: {
      title?: string;
      description?: string;
      stories?: ProjectItem[];
    };
    inquiry?: {
      title?: string;
      subtitle?: string;
      btnText?: string;
      btnLink?: string;
      email?: string;
      videoUrl?: string;
    };
  };
}

function PixelPattern({ right = false }: { right?: boolean }) {
  // 5x5 pixel pattern exactly matching the reference design
  const cells = right
    ? [
        [4, 0],
        [3, 1],
        [4, 2],
        [2, 3],
        [3, 3],
        [0, 4],
        [1, 4],
        [4, 4],
      ]
    : [
        [0, 0],
        [1, 0],
        [3, 0],
        [2, 1],
        [4, 1],
        [1, 2],
        [2, 3],
        [3, 3],
        [4, 4],
      ];

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 5 5"
      className={`absolute pointer-events-none select-none z-0 fill-[#EEF2F5] opacity-90
        top-[145px] xs:top-[160px] sm:top-[190px] md:top-[200px] lg:top-[215px] xl:top-[225px]
        w-[135px] xs:w-[160px] sm:w-[125px] md:w-[125px] lg:max-xl:w-[165px] xl:w-[280px] h-auto
        ${right ? "right-0" : "left-0"}`}
    >
      {cells.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />
      ))}
    </svg>
  );
}

const ITEMS_PER_PAGE = 12; // divisible by 2, 3 and 4 columns so the last row is never ragged

export default function BlogClient({ content }: ProjectsContentProps) {
  const [currentPage, setCurrentPage] = useState(1);

  const introTitle = content?.intro?.title || "Projects";
  const introDescription = content?.intro?.description || "A closer look at the work we create, the projects we take on, and the ideas, creative thinking and craftsmanship that shape every project from start to finish.";

  const projects: ProjectItem[] = (content?.projectsSection?.projects && content.projectsSection.projects.length > 0)
    ? content.projectsSection.projects
    : (content?.storiesSection?.stories && content.storiesSection.stories.length > 0)
      ? content.storiesSection.stories
      : DEFAULT_PROJECTS;

  // Designated spotlight project (only real, admin-entered projects; nothing hard-coded)
  const spotlightFromList: ProjectItem | undefined =
    projects.find(s => s.isFeatured) || (content?.featured?.title ? undefined : projects[0]);
  const spotlightProject: Partial<ProjectItem> | undefined =
    spotlightFromList || (content?.featured?.title ? content.featured : undefined);

  // The spotlight card is shown on top, so it is left out of the grid below
  const gridProjects = spotlightFromList ? projects.filter((p) => p !== spotlightFromList) : projects;

  const featured = spotlightProject
    ? {
        id: "featured",
        title: spotlightProject.title || content?.featured?.title || "",
        category: spotlightProject.category || content?.featured?.category || "",
        client: spotlightProject.client || content?.featured?.client || "",
        image: spotlightProject.image || content?.featured?.image || "",
        imageAlt: spotlightProject.imageAlt || content?.featured?.imageAlt || "",
        slug: spotlightProject.slug || content?.featured?.slug || "",
        badge: spotlightProject.badge || content?.featured?.badge || "",
      }
    : null;

  const projectsSectionTitle = content?.projectsSection?.title || content?.storiesSection?.title || "Latest Projects";
  const projectsSectionDescription = content?.projectsSection?.description || content?.storiesSection?.description || "A visual collection of Pixelogik's latest projects, productions, events and behind-the-scenes work.";

  const totalPages = Math.max(1, Math.ceil(gridProjects.length / ITEMS_PER_PAGE));
  const activePage = Math.min(currentPage, totalPages);
  const pageStart = (activePage - 1) * ITEMS_PER_PAGE;
  const paginatedProjects = gridProjects.slice(pageStart, pageStart + ITEMS_PER_PAGE);

  const handlePageChange = (page: number) => {
    if (page < 1 || page > totalPages) return;
    setCurrentPage(page);
    const el = document.getElementById("projects-grid-section");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  function cardContent(project: { category: string; title: string; client: string; slug?: string }) {
    return (
      <span className={styles.cardContent}>
        <span className={styles.category} dangerouslySetInnerHTML={{ __html: formatRichText(project.category) }} />
        <span className={styles.cardTitle} dangerouslySetInnerHTML={{ __html: formatInlineRichText(project.title) }} />
        <span className={styles.cardBottom}>
          <span dangerouslySetInnerHTML={{ __html: formatRichText(project.client) }} />
          <span className={styles.explore}>
            Explore More <ArrowUpRight strokeWidth={2} />
          </span>
        </span>
      </span>
    );
  }

  const handleScrollToProjects = () => {
    const el = document.getElementById("projects-featured-card") || document.getElementById("projects-grid-section");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className={styles.page}>
      <main className="relative z-10">
        <section
          className="relative w-full flex flex-col justify-center pt-[200px] xs:pt-[215px] sm:pt-[220px] md:pt-[230px] lg:pt-[250px] xl:pt-[275px] pb-16 sm:pb-20 md:pb-24 lg:pb-28 xl:pb-32 bg-white overflow-hidden text-center"
          aria-labelledby="projects-heading"
        >
          {/* Decorative Pixel Grid Accents matching the reference design */}
          <PixelPattern right={false} />
          <PixelPattern right={true} />

          <div className="w-full px-5 sm:px-8 md:px-[50px] relative z-10">
            <div className="text-center max-w-4xl mx-auto">
              {/* Main Headline */}
              <motion.h1
                id="projects-heading"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="text-[28px] xs:text-[32px] sm:text-[31px] md:text-[31px] lg:max-xl:text-[39px] xl:text-[50px] font-schibsted-grotesk tracking-[-0.03em] leading-[1.15] text-[#080808] font-semibold whitespace-normal rich-text-content whitespace-pre-wrap"
              >
                {(() => {
                  if (/[<&]/.test(introTitle)) {
                    return <span dangerouslySetInnerHTML={{ __html: formatInlineRichText(introTitle) }} />;
                  }
                  const parts = introTitle.trim().split(" ");
                  if (parts.length > 1) {
                    return (
                      <>
                        <span className="text-[#1E5A78] font-semibold">{parts[0]}</span>{" "}
                        <span>{parts.slice(1).join(" ")}</span>
                      </>
                    );
                  }
                  return (
                    <span className="text-[#1E5A78] font-semibold">{introTitle}</span>
                  );
                })()}
              </motion.h1>

              {/* Subtitle */}
              <motion.p
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1 }}
                className="mt-4 sm:mt-5 text-[#555555] text-[14px] sm:text-[14px] md:text-[14.5px] lg:max-xl:text-[15px] xl:text-[15.5px] font-dm-sans leading-[1.55] max-w-[585px] md:max-w-[450px] lg:max-xl:max-w-[480px] xl:max-w-[585px] mx-auto px-1 sm:px-0 whitespace-pre-line"
              >
                <span dangerouslySetInnerHTML={{ __html: formatRichText(introDescription) }} />
              </motion.p>

              {/* Explore Projects Pill Button */}
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="mt-6 sm:mt-8 flex justify-center"
              >
                <Button
                  type="button"
                  onClick={handleScrollToProjects}
                  variant="outline-brand"
                  size="md"
                  className="w-auto min-w-[170px] sm:min-w-[190px] lg:min-w-[215px] px-7 sm:px-8 text-[15px] lg:text-[16px]"
                  arrowIcon={
                    <ArrowDown
                      size={14}
                      className="stroke-[1.8] text-current transition-transform duration-300 group-hover:translate-y-0.5"
                    />
                  }
                >
                  Explore Projects
                </Button>
              </motion.div>
            </div>
          </div>
        </section>

        <div id="projects-featured-card" className="w-full px-5 sm:px-8 md:px-[50px] scroll-mt-24 sm:scroll-mt-28">
            {/* Featured Hero Project */}
            {featured && (
            <Link 
              href={featured.slug ? `/projects/${featured.slug}` : "/projects"}
              className={`${styles.card} ${styles.featured}`} 
              aria-label={`Explore latest project: ${featured.title.replace(/<[^>]*>/g, '')}`}
            >
              {featured.image && (
                <Image 
                  src={featured.image} 
                  alt={featured.imageAlt || featured.title.replace(/<[^>]*>/g, '')} 
                  fill 
                  sizes="(max-width: 1440px) 100vw, 1600px" 
                  priority 
                  unoptimized
                  className={styles.cardImage} 
                />
              )}
              <span className={styles.overlay} />
              {featured.badge && (
                <span className={styles.latestBadge}>
                  <Sun size={24} fill="currentColor" />
                  <span dangerouslySetInnerHTML={{ __html: formatRichText(featured.badge) }} />
                </span>
              )}
              {cardContent(featured)}
            </Link>
            )}

            {/* Projects Section Grid */}
            <section id="projects-grid-section" className={styles.storiesSection} aria-labelledby="latest-heading">
              <div className={styles.sectionHeading}>
                <h2 id="latest-heading">
                  <span dangerouslySetInnerHTML={{ __html: formatInlineRichText(projectsSectionTitle) }} />
                </h2>
                <p className="whitespace-pre-line">
                  <span dangerouslySetInnerHTML={{ __html: formatRichText(projectsSectionDescription) }} />
                </p>
              </div>
              <div className={styles.storyGrid}>
                {paginatedProjects.map((project, index) => (
                  <Link 
                    key={project.id || `project-${pageStart + index}`} 
                    href={project.slug ? `/projects/${project.slug}` : "/projects"}
                    className={styles.card} 
                    aria-label={`Explore project: ${project.title.replace(/<[^>]*>/g, '')}`}
                  >
                    {project.image && (
                      <Image 
                        src={project.image} 
                        alt={project.imageAlt || project.title.replace(/<[^>]*>/g, '')} 
                        fill 
                        sizes="(max-width: 640px) 100vw, (max-width: 1440px) 50vw, 800px" 
                        unoptimized
                        className={styles.cardImage} 
                      />
                    )}
                    <span className={styles.overlay} />
                    {cardContent(project)}
                  </Link>
                ))}
              </div>

              {/* Dynamic Pagination */}
              {gridProjects.length > 0 && (
                <nav className={styles.pagination} aria-label="Projects pagination">
                  <button
                    type="button"
                    className={`${styles.navButton} ${styles.arrowButton}`}
                    onClick={() => handlePageChange(Math.max(1, activePage - 1))}
                    disabled={activePage <= 1}
                    aria-label="Previous page"
                  >
                    <ChevronLeft />
                  </button>
                  <div className={styles.dots}>
                    {getVisibleDotIndices(totalPages, activePage - 1).map((idx) => {
                      const pageNum = idx + 1;
                      const isActive = pageNum === activePage;
                      return (
                        <button
                          key={`page-${pageNum}`}
                          type="button"
                          onClick={() => handlePageChange(pageNum)}
                          aria-current={isActive ? "page" : undefined}
                          aria-label={`Page ${pageNum}`}
                          className={`${styles.dot} ${isActive ? styles.dotActive : ""}`}
                        />
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    className={`${styles.navButton} ${styles.arrowButton}`}
                    onClick={() => handlePageChange(Math.min(totalPages, activePage + 1))}
                    disabled={activePage >= totalPages}
                    aria-label="Next page"
                  >
                    <ChevronRight />
                  </button>
                </nav>
              )}
            </section>
        </div>

        {/* Contact / Inquiry Section */}
        <StorySection data={content?.inquiry} />
      </main>
    </div>
  );
}
