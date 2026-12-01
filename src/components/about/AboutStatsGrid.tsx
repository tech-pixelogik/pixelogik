"use client";

import { formatRichText } from "@/lib/text/richText";

import { useEffect, useRef, useState } from "react";
import { motion, useInView, type Variants } from "framer-motion";
import AnimatedCounter from "@/components/shared/AnimatedCounter";

export interface AboutStatsGridProps {
  stats: Array<{
    value: string;
    label: string;
  }>;
  className?: string;
  bgColor?: string;
}

export default function AboutStatsGrid({
  stats,
  className = "",
  bgColor = "#f9f9f9",
}: AboutStatsGridProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once: false, amount: 0.15 });

  // Animation cycle step: 0 -> 1 -> 2 -> 3 -> 0 ...
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    if (!isInView) return;

    const interval = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % 4);
    }, 3200);

    return () => clearInterval(interval);
  }, [isInView]);

  // Coordinates for the 4 positions
  const posCoords = [
    { x: "0%", y: "0%" },          // Pos 0: Top-Left
    { x: "85.755%", y: "0%" },     // Pos 1: Top-Right
    { x: "0%", y: "91.304%" },     // Pos 2: Bottom-Left
    { x: "85.755%", y: "91.304%" },// Pos 3: Bottom-Right
  ];

  const boxAPosOrder = [0, 1, 3, 2];
  const boxBPosOrder = [3, 2, 0, 1];

  const currentBoxAPos = boxAPosOrder[activeStep];
  const currentBoxBPos = boxBPosOrder[activeStep];

  const transitionConfig = {
    type: "spring" as const,
    stiffness: 85,
    damping: 18,
    mass: 0.9,
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.12,
        delayChildren: 0.1,
      },
    },
  };

  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 40, scale: 0.95, filter: "blur(10px)" },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      filter: "blur(0px)",
      transition: {
        type: "spring" as const,
        damping: 25,
        stiffness: 120,
        mass: 1,
      },
    },
  };

  return (
    <motion.div
      ref={containerRef}
      className={`relative w-full aspect-[652/440] select-none ${className}`}
      variants={containerVariants}
      initial="hidden"
      animate={isInView ? "visible" : "hidden"}
    >
      {/* ── UNIFIED ANIMATED BACKGROUND SQUARES LAYER ── */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        {/* Moving Square A */}
        <motion.div
          className="absolute top-0 left-0 w-[53.834%] h-[52.273%] bg-[#2E7498]/[0.08]"
          animate={{
            x: posCoords[currentBoxAPos].x,
            y: posCoords[currentBoxAPos].y,
          }}
          transition={transitionConfig}
        />

        {/* Moving Square B */}
        <motion.div
          className="absolute top-0 left-0 w-[53.834%] h-[52.273%] bg-[#2E7498]/[0.08]"
          animate={{
            x: posCoords[currentBoxBPos].x,
            y: posCoords[currentBoxBPos].y,
          }}
          transition={transitionConfig}
        />

        {/* Center Masking Rectangle matching section background */}
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[5] pointer-events-none"
          style={{ width: "12.883%", height: "18.636%", backgroundColor: bgColor }}
        />
      </div>

      {/* ── 4 STAT COUNTERS CONTENT (FOREGROUND) ── */}
      <div className="absolute inset-0 z-10 w-full h-full pointer-events-none">
        {stats.map((stat, index) => {
          const positions = [
            "top-0 left-0",
            "top-0 right-0",
            "bottom-0 left-0",
            "bottom-0 right-0",
          ];

          return (
            <motion.div
              key={index}
              variants={itemVariants}
              whileHover={{ scale: 1.02 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              className={`absolute ${positions[index]} flex flex-col items-center justify-center text-center p-2 xs:p-3 sm:p-4 md:p-6 lg:p-7 xl:p-8 2xl:p-10 w-[53.834%] h-[52.273%] pointer-events-auto rounded-none`}
            >
              <div
                className="font-schibsted-grotesk font-medium text-[#2E7498] text-[28px] xs:text-[34px] sm:text-5xl md:text-[68px] lg:text-[76px] xl:text-[76px] 2xl:text-[83.54px] leading-[1.1] md:leading-[123%] tracking-[-0.03em] transition-transform duration-300"
                style={{
                  fontFamily: "var(--font-schibsted-grotesk), sans-serif",
                  fontWeight: 500,
                }}
              >
                <AnimatedCounter value={stat.value} />
              </div>
              <div
                className="font-dm-sans font-normal text-[#000000] text-[11px] xs:text-[12px] sm:text-sm md:text-[15px] lg:text-[17px] xl:text-[16.32px] leading-[1.23] tracking-[-0.03em] mt-0.5 sm:mt-1 rich-text-content whitespace-pre-wrap"
                dangerouslySetInnerHTML={{ __html: formatRichText(stat.label) }}
              />
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}
