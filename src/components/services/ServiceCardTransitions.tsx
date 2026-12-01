"use client";

import { useLayoutEffect, useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

function applyCardLayout(cards: HTMLElement[]) {
  // 1. Reset explicit heights to measure natural content
  cards.forEach((card) => {
    card.style.removeProperty("--card-uniform-height");
    card.style.height = "";
    card.style.minHeight = "";
  });

  // 2. Measure tallest card
  let maxCardHeight = 0;
  cards.forEach((card) => {
    const h = card.getBoundingClientRect().height || card.scrollHeight || card.offsetHeight;
    if (h > maxCardHeight) {
      maxCardHeight = h;
    }
  });

  const isMobile = window.innerWidth < 640;
  const isTablet = window.innerWidth < 960;

  if (isTablet) {
    maxCardHeight = Math.max(maxCardHeight, isMobile ? 340 : 365);
  }

  const uniformHeight = Math.ceil(maxCardHeight);

  // Sticky top sits comfortably below the fixed header (title scrolls away naturally):
  // - Mobile (< 640px): cards stick at ~86px below mobile header
  // - Tablet (< 960px): cards stick at ~100px below tablet header
  // - Desktop (>= 960px): cards stick at ~108px comfortable margin
  const topVal = isMobile
    ? Math.min(86, Math.max(74, window.innerHeight - uniformHeight - 16))
    : isTablet
    ? Math.min(100, Math.max(86, window.innerHeight - uniformHeight - 20))
    : Math.min(108, Math.max(70, window.innerHeight - uniformHeight - 24));

  // 3. Set uniform height and sticky top for each card
  cards.forEach((card) => {
    card.style.setProperty("--card-uniform-height", `${uniformHeight}px`);
    if (isTablet) {
      card.style.height = `${uniformHeight}px`;
      card.style.minHeight = `${uniformHeight}px`;
    }
    card.style.setProperty("--card-top", `${topVal}px`);
  });
}

export default function ServiceCardTransitions({ children, className }: { children: ReactNode; className?: string }) {
  const container = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({
      ignoreMobileResize: true,
      autoRefreshEvents: "DOMContentLoaded,load,visibilitychange",
    });
    const root = container.current;
    if (!root) return;
    const cards = Array.from(root.querySelectorAll<HTMLElement>("[data-service-card]"));
    
    let lastWidth = window.innerWidth;
    const measure = () => {
      applyCardLayout(cards);
    };
    measure();

    const onResize = () => {
      if (window.innerWidth !== lastWidth) {
        lastWidth = window.innerWidth;
        measure();
        ScrollTrigger.refresh();
      }
    };
    window.addEventListener("resize", onResize, { passive: true });

    const context = gsap.context(() => {
      cards.forEach((card) => {
        const copy = card.querySelector<HTMLElement>("[data-card-copy]");
        if (copy) {
          gsap.fromTo(
            copy,
            { opacity: 0.35, y: 12 },
            {
              opacity: 1,
              y: 0,
              duration: 0.45,
              ease: "power2.out",
              scrollTrigger: {
                trigger: card,
                start: "top 85%",
                once: true,
              },
            }
          );
        }

        const letters = card.querySelectorAll<HTMLElement>("[data-card-letter]");
        if (letters.length > 0) {
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: card,
              start: "top 85%",
              end: "top 35%",
              scrub: 0.3,
              fastScrollEnd: true,
              // Reveal once: after the card has passed the end point, lock the text
              // fully visible so scrolling back up never dims it again.
              onLeave: (self) => {
                tl.progress(1);
                self.kill();
                gsap.set(letters, { opacity: 1 });
              },
            },
          });
          tl.fromTo(
            letters,
            {
              opacity: 0.15,
            },
            {
              opacity: 1,
              stagger: 0.08,
              ease: "none",
            }
          );
        }

        const cardLink = card.querySelector<HTMLElement>("[data-card-link]");
        if (cardLink) {
          gsap.fromTo(
            cardLink,
            {
              opacity: 0.2,
            },
            {
              opacity: 1,
              duration: 0.4,
              ease: "power1.out",
              scrollTrigger: {
                trigger: card,
                start: "top 75%",
                once: true,
              },
            }
          );
        }
      });
    }, root);

    // Refresh triggers and uniform heights once layout settles
    requestAnimationFrame(() => {
      measure();
      ScrollTrigger.refresh();
    });

    if (typeof document !== "undefined" && document.fonts) {
      document.fonts.ready.then(() => {
        measure();
        ScrollTrigger.refresh();
      });
    }

    return () => {
      window.removeEventListener("resize", onResize);
      context.revert();
    };
  }, []);

  useEffect(() => {
    const root = container.current;
    if (!root) return;
    const cards = Array.from(root.querySelectorAll<HTMLElement>("[data-service-card]"));
    const measureAgain = () => {
      applyCardLayout(cards);
      ScrollTrigger.refresh();
    };

    const t1 = setTimeout(measureAgain, 100);
    const t2 = setTimeout(measureAgain, 350);
    const t3 = setTimeout(measureAgain, 800);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, []);

  return <div ref={container} className={className}>{children}</div>;
}
