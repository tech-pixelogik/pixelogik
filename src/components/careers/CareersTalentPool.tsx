"use client";

import { formatRichText } from "@/lib/text/richText";

import { motion } from "framer-motion";
import { ArrowUpRight, Mail } from "lucide-react";
import Button from "@/components/ui/Button";

interface CareersTalentPoolProps {
  data?: {
    titlePrefix?: string;
    title?: string;
    subtitle?: string;
    email?: string;
  };
  onApplyClick?: (role?: string) => void;
}

function TalentPixelPattern() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 5 5"
      className="absolute bottom-0 left-0 w-24 sm:w-36 md:w-52 lg:w-64 h-auto pointer-events-none select-none z-0 fill-[#267298] opacity-20"
    >
      <rect x="0" y="0" width="1.96" height="0.96" />
      <rect x="3" y="0" width="0.96" height="0.96" />
      <rect x="2" y="1" width="0.96" height="0.96" />
      <rect x="4" y="1" width="0.96" height="0.96" />
      <rect x="1" y="2" width="0.96" height="0.96" />
      <rect x="2" y="3" width="1.96" height="0.96" />
      <rect x="4" y="4" width="0.96" height="0.96" />
    </svg>
  );
}

export default function CareersTalentPool({
  data,
}: CareersTalentPoolProps) {
  const titlePrefix = data?.titlePrefix ?? "Don't See";
  const title = data?.title ?? "the Right Role?";
  const subtitle =
    data?.subtitle ??
    "We're always interested in meeting talented people who could contribute to our team.";
  const email = data?.email || "Careers@Pixelogik.ae";

  return (
    <section className="relative w-full bg-[#0a0e12] text-white py-20 sm:py-24 md:py-28 overflow-hidden">
      {/* Decorative Pixel Grid Accent (Left Side Only) */}
      <TalentPixelPattern />

      <div className="w-full px-5 sm:px-8 md:px-[50px] relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 xl:gap-16 items-center">
          
          {/* Left Column: Title, Subtitle, and Email Capsule Card */}
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-6 xl:col-span-6 space-y-5 sm:space-y-6 md:space-y-8"
          >
            {/* Heading */}
            <h2 className="text-[26px] sm:text-4xl md:text-[42px] lg:text-[46px] font-schibsted-grotesk tracking-tight leading-[1.18] [text-wrap:balance]">
              <span
                className="inline-block bg-gradient-to-r from-[#2684A4] via-[#38BDF8] via-[#E0F2FE] via-[#38BDF8] to-[#2684A4] bg-[length:200%_auto] bg-clip-text text-transparent animate-text-shimmer font-medium"
                style={{
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                }}
                dangerouslySetInnerHTML={{ __html: formatRichText(titlePrefix) }}
              />{" "}
              <span 
                className="text-white font-medium"
                dangerouslySetInnerHTML={{ __html: formatRichText(title) }} 
              />
            </h2>

            {/* Subtitle */}
            <div
              className="text-[#A0AAB5] text-[15px] sm:text-base md:text-[16px] font-dm-sans leading-relaxed max-w-xl md:max-w-2xl"
              dangerouslySetInnerHTML={{ __html: formatRichText(subtitle) }}
            />

            {/* Email Capsule Pill Bar */}
            <div className="pt-2 sm:pt-4">
              <div className="inline-flex items-center justify-between gap-3 sm:gap-6 bg-[#161c22] border border-white/15 rounded-[12px] p-2 pl-4 sm:pl-5 max-w-md w-full sm:w-auto shadow-2xl">
                <div className="flex items-center gap-3 text-white/90 text-[13px] sm:text-sm font-dm-sans min-w-0">
                  <Mail size={17} className="text-white/70 shrink-0" />
                  <span className="truncate tracking-wide">{email}</span>
                </div>
                <Button
                  href={`mailto:${email}`}
                  variant="solid-light"
                  size="sm"
                  className="!px-4 !py-1.5 !rounded-[9px] shadow-md shrink-0"
                >
                  Email Us
                </Button>
              </div>
            </div>
          </motion.div>

          {/* Right Column: 2-Tier Application Card */}
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="lg:col-span-6 xl:col-span-6 lg:pl-4 max-w-xl md:max-w-2xl lg:max-w-none"
          >
            <div className="border border-white/15 rounded-[12px] bg-[#11171d]/80 backdrop-blur-md overflow-hidden shadow-2xl">
              {/* Top Compartment: Send us as heading + 3 labels in one line */}
              <div className="p-5 sm:p-7 md:p-8 flex flex-col gap-3 sm:gap-3.5">
                <span className="text-white text-[15px] sm:text-base font-dm-sans font-medium">
                  Send us :
                </span>
                <div className="flex items-center gap-2 sm:gap-3 flex-wrap sm:flex-nowrap overflow-x-auto no-scrollbar">
                  <span className="px-2.5 sm:px-3.5 py-1.5 rounded-[6px] border border-white/25 text-white/90 font-dm-sans text-[12px] sm:text-[13px] tracking-wider uppercase bg-white/[0.04] font-medium whitespace-nowrap text-center shrink-0">
                    CV
                  </span>
                  <span className="px-2.5 sm:px-3.5 py-1.5 rounded-[6px] border border-white/25 text-white/90 font-dm-sans text-[12px] sm:text-[13px] tracking-wider uppercase bg-white/[0.04] font-medium whitespace-nowrap text-center shrink-0">
                    PORTFOLIO
                  </span>
                  <span className="px-2.5 sm:px-3.5 py-1.5 rounded-[6px] border border-white/25 text-white/90 font-dm-sans text-[12px] sm:text-[13px] tracking-wider uppercase bg-white/[0.04] font-medium whitespace-nowrap text-center shrink-0">
                    INTERESTED ROLE
                  </span>
                </div>
              </div>

              {/* Horizontal Divider Line */}
              <div className="border-t border-white/10 w-full" />

              {/* Bottom Compartment: Consideration message */}
              <div className="p-6 sm:p-7 md:p-8">
                <p className="text-[#A0AAB5] text-[15px] sm:text-base md:text-[16px] leading-relaxed font-dm-sans">
                  We&apos;ll keep your details in consideration for relevant future opportunities.
                </p>
              </div>
            </div>
          </motion.div>

        </div>
      </div>
    </section>
  );
}

