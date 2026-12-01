"use client";

import { formatRichText, stripHtmlAndEntities } from "@/lib/text/richText";

import React, { useRef, useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import ParticlesBackground from "./ParticlesBackground";
import ServiceCardTransitions from "./ServiceCardTransitions";
import ServiceCardDescription from "./ServiceCardDescription";
import styles from "./ServiceCards.module.css";
import UniversalVideoPlayer from "@/components/media/UniversalVideoPlayer";

import { SERVICES } from "@/data/services";

interface ServicesListProps {
  title?: string;
  services?: Array<{
    id: string;
    titlePrimary: string;
    titleSecondary?: string;
    description: string;
    highlightPhrase?: string;
    tags: string[];
    image?: string;
    imageAlt?: string;
    video?: string;
  }>;
}

function ServiceCardMedia({
  videoUrl,
  image,
  alt,
  priority = false,
}: {
  videoUrl?: string;
  image?: string;
  alt: string;
  priority?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(priority);

  useEffect(() => {
    if (priority || inView) return;
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "300px 0px" } // Preload when 300px from viewport
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [priority, inView]);

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden">
      {image ? (
        // The card image always wins over the video: iOS swaps a <video> poster for the video's own
        // (old) first frame once metadata loads, and these cards never play (no autoplay/controls).
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image}
          alt={alt}
          className="w-full h-full object-cover"
          loading={priority ? "eager" : "lazy"}
        />
      ) : videoUrl && inView ? (
        <UniversalVideoPlayer
          src={videoUrl}
          variant="fill"
          preload="metadata"
          className="w-full h-full"
        />
      ) : videoUrl ? (
        <div className="w-full h-full bg-neutral-900" />
      ) : (
        <div className="w-full h-full bg-neutral-900" />
      )}
    </div>
  );
}

export default function ServicesList({ title: customTitle, services: customServices }: ServicesListProps = {}) {
  const items = customServices && customServices.length > 0 ? customServices : SERVICES;
  const sectionTitle = customTitle || "What We Do";

  return (
    <section className={styles.listSection}>
      <ParticlesBackground />
      <div className={styles.listContent}>
        <h2 
          className={`font-schibsted-grotesk font-medium text-[26px] sm:text-3xl md:text-[38px] leading-[122%] tracking-[-0.02em] text-[#111111] mb-8 sm:mb-12 ${styles.listTitle}`}
          style={{
            fontFamily: "var(--font-schibsted-grotesk), sans-serif",
            fontWeight: 500,
            lineHeight: "122%",
            letterSpacing: "-0.02em",
          }}
          dangerouslySetInnerHTML={{ __html: formatRichText(sectionTitle) }} 
        />
        <ServiceCardTransitions className={styles.cards}>
          {items.map((service, index) => {
            const rawTitle = [service.titlePrimary, service.titleSecondary].filter(Boolean).join(" ");
            // Strip HTML tags for aria labels and letter animation
            const plainTitle = stripHtmlAndEntities(rawTitle);
            const plainDesc = stripHtmlAndEntities(service.description || '');
            const plainPrimary = stripHtmlAndEntities(service.titlePrimary || '');
            const videoUrl = service.video || undefined;
            const imageUrl = service.image;

            return (
              <article key={service.id || index} id={service.id} data-service-card style={{ zIndex: index }} className={[styles.card, styles["tone" + index % 3], index % 2 ? styles.imageRight : ""].join(" ")}>
                <Link href={"/services/" + service.id} aria-label={"Explore " + plainPrimary} className={styles.cardOverlay} />
                <div className={styles.cardImage}>
                  <ServiceCardMedia
                    videoUrl={videoUrl}
                    image={imageUrl}
                    alt={service.imageAlt || plainPrimary}
                    priority={index === 0}
                  />
                </div>
                <div className={styles.cardCopy} data-card-copy>
                  <h3 aria-label={plainTitle}>
                    {plainTitle.split(" ").map((word, wordIndex) => (
                      <span key={wordIndex} aria-hidden="true">
                        <span style={{ display: "inline-block" }}>
                          {Array.from(word).map((letter, letterIndex) => (
                            <span key={letterIndex} data-card-letter style={{ display: "inline-block" }}>
                              {letter}
                            </span>
                          ))}
                        </span>{" "}
                      </span>
                    ))}
                    <span aria-hidden="true" className={styles.cardLink} data-card-link>
                      <ArrowUpRight size={18} strokeWidth={1.5} />
                    </span>
                  </h3>
                  <ServiceCardDescription html={service.description || ""} />
                  {service.tags && service.tags.length > 0 && (
                    <div className={styles.includes}>
                      <h4>Includes:</h4>
                      <ul>{service.tags.map((tag) => <li key={tag}>{tag}</li>)}</ul>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </ServiceCardTransitions>
      </div>
    </section>
  );
}
