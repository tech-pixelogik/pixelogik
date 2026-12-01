"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { formatRichText } from "@/lib/text/richText";
import styles from "./ServiceCards.module.css";

/**
 * Card description clamped to 5 lines on tablet/mobile (see ServiceCards.module.css).
 * A "Read More" toggle appears only when the text is actually truncated, and expands the card.
 */
export default function ServiceCardDescription({
  html,
  className = "",
}: {
  html: string;
  className?: string;
}) {
  const ref = useRef<HTMLParagraphElement>(null);
  const savedSizes = useRef<{ height: string; minHeight: string } | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [truncated, setTruncated] = useState(false);

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el || expanded) return;
    setTruncated(el.scrollHeight - el.clientHeight > 1);
  }, [expanded]);

  useLayoutEffect(() => {
    measure();
  }, [measure, html]);

  useEffect(() => {
    window.addEventListener("resize", measure, { passive: true });
    if (document.fonts) document.fonts.ready.then(measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  const toggle = () => {
    const card = ref.current?.closest<HTMLElement>("[data-service-card]");
    const next = !expanded;
    if (card) {
      if (next) {
        savedSizes.current = { height: card.style.height, minHeight: card.style.minHeight };
        card.style.height = "auto";
        card.style.minHeight = "0";
      } else if (savedSizes.current) {
        card.style.height = savedSizes.current.height;
        card.style.minHeight = savedSizes.current.minHeight;
        savedSizes.current = null;
      }
    }
    setExpanded(next);
    requestAnimationFrame(() => {
      import("gsap/ScrollTrigger").then(({ ScrollTrigger }) => ScrollTrigger.refresh());
    });
  };

  return (
    <>
      <div
        ref={ref}
        data-expanded={expanded}
        className={`rich-text-content ${className}`}
        dangerouslySetInnerHTML={{ __html: formatRichText(html) }}
      />
      {(truncated || expanded) && (
        <button
          type="button"
          className={styles.readMore}
          aria-expanded={expanded}
          onClick={toggle}
        >
          {expanded ? "Read Less" : "Read More"}
        </button>
      )}
    </>
  );
}
