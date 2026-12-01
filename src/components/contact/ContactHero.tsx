"use client";

import { formatRichText } from "@/lib/text/richText";

import { motion } from "framer-motion";
import { ArrowDown } from "lucide-react";
import Button from "@/components/ui/Button";

interface ContactHeroProps {
  data?: {
    titlePrefix?: string;
    title?: string;
    subtitle?: string;
    btnText?: string;
  };
}

function ContactPixelPattern({ right = false }: { right?: boolean }) {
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

export default function ContactHero({ data }: ContactHeroProps) {
  const titlePrefix = data?.titlePrefix ?? "Let's";
  const title = data?.title ?? "Create Something Together";
  const subtitle =
    data?.subtitle ??
    "Tell us what you're looking to create. From video production and photography to event coverage and digital content, our team is ready to discuss your project.";
  const btnText = data?.btnText ?? "Get In Touch";

  const handleScrollToForm = () => {
    const el = document.getElementById("contact-form");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <section className="relative w-full flex flex-col justify-center pt-[200px] xs:pt-[215px] sm:pt-[220px] md:pt-[230px] lg:pt-[250px] xl:pt-[275px] pb-16 sm:pb-20 md:pb-24 lg:pb-28 xl:pb-32 bg-white overflow-hidden">
      {/* Decorative Pixel Grid Accents on Left & Right */}
      <ContactPixelPattern right={false} />
      <ContactPixelPattern right={true} />

      <div className="w-full px-5 sm:px-8 md:px-[50px] relative z-10">
        <div className="text-center max-w-4xl mx-auto">
          {/* Main Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-[28px] xs:text-[32px] sm:text-[31px] md:text-[31px] lg:max-xl:text-[39px] xl:text-[50px] font-schibsted-grotesk tracking-[-0.03em] leading-[1.15] text-[#080808] font-semibold whitespace-normal rich-text-content whitespace-pre-wrap"
          >
            <span
              className="text-[#1E5A78] font-semibold"
              dangerouslySetInnerHTML={{ __html: formatRichText(titlePrefix) }}
            />{" "}
            <span dangerouslySetInnerHTML={{ __html: formatRichText(title) }} />
          </motion.h1>

          {/* Subtitle */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mt-4 sm:mt-5 text-[#555555] text-[14px] sm:text-[14px] md:text-[14.5px] lg:max-xl:text-[15px] xl:text-[15.5px] font-dm-sans leading-[1.55] max-w-[585px] md:max-w-[450px] lg:max-xl:max-w-[480px] xl:max-w-[585px] mx-auto px-1 sm:px-0"
            dangerouslySetInnerHTML={{ __html: formatRichText(subtitle) }}
          />

          {/* Get In Touch Pill Button */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mt-6 sm:mt-8 flex justify-center"
          >
            <Button
              type="button"
              onClick={handleScrollToForm}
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
              <span dangerouslySetInnerHTML={{ __html: formatRichText(btnText) }} />
            </Button>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
