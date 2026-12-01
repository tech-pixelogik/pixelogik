"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";

/** Same 5x5 pixel-grid accent used by the Contact and Careers heroes. */
function PixelPattern({ right = false }: { right?: boolean }) {
  const cells = right
    ? [[4, 0], [3, 1], [4, 2], [2, 3], [3, 3], [0, 4], [1, 4], [4, 4]]
    : [[0, 0], [1, 0], [3, 0], [2, 1], [4, 1], [1, 2], [2, 3], [3, 3], [4, 4]];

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

interface LegalHeroProps {
  titlePrefix: string;
  title: string;
  subtitle: string;
  updated: string;
}

export function LegalHero({ titlePrefix, title, subtitle, updated }: LegalHeroProps) {
  return (
    <section className="relative w-full flex flex-col justify-center pt-[200px] xs:pt-[215px] sm:pt-[220px] md:pt-[230px] lg:pt-[250px] xl:pt-[275px] pb-14 sm:pb-16 md:pb-20 xl:pb-24 bg-white overflow-hidden">
      <PixelPattern right={false} />
      <PixelPattern right={true} />

      <div className="w-full px-5 sm:px-8 md:px-[50px] relative z-10">
        <div className="text-center max-w-4xl mx-auto">
          <motion.h1
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-[28px] xs:text-[32px] sm:text-[31px] md:text-[31px] lg:max-xl:text-[39px] xl:text-[50px] font-schibsted-grotesk tracking-[-0.03em] leading-[1.15] text-[#080808] font-semibold"
          >
            <span className="text-[#1E5A78] font-semibold">{titlePrefix}</span> {title}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mt-4 sm:mt-5 text-[#555555] text-[14px] sm:text-[14px] md:text-[14.5px] lg:max-xl:text-[15px] xl:text-[15.5px] font-dm-sans leading-[1.55] max-w-[585px] md:max-w-[450px] lg:max-xl:max-w-[480px] xl:max-w-[585px] mx-auto px-1 sm:px-0"
          >
            {subtitle}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mt-6 sm:mt-8 flex justify-center"
          >
            <span className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full border border-[#1E5A78]/40 text-[#1E5A78] text-[12px] sm:text-[13px] font-mono tracking-widest uppercase">
              <span className="w-2 h-2 rounded-full bg-[#2E7498] animate-pulse" />
              Last updated // {updated}
            </span>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/** Fade-up on scroll, matching the homepage entrance animations. */
export function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}
