"use client";

import { formatRichText } from "@/lib/text/richText";

import React, { useState } from "react";
import Image from "next/image";
import { ArrowUpRight, MapPin, Navigation, ExternalLink, Layers } from "lucide-react";
import Button from "@/components/ui/Button";
import type { ContactPageData } from "@/types/contact";

interface ContactMapSectionProps {
  data: ContactPageData["mapSection"];
}

export default function ContactMapSection({ data }: ContactMapSectionProps) {
  const [mapType, setMapType] = useState<"m" | "k">("m"); // 'm' for standard roadmap, 'k' for satellite

  const directionsUrl =
    data.directionsUrl ||
    "https://maps.app.goo.gl/ZZquess5cxijQZdLA";

  // Clean Embedded Google Maps URL centered on Lamar Tower without intrusive place popup infobox
  const embedUrl = `https://maps.google.com/maps?q=24.4669316,54.384752&ll=24.4669316,54.384752&t=${mapType}&z=16&ie=UTF8&iwloc=&output=embed`;

  // Render title in a single line
  const rawPrefix = (data?.titlePrefix || "").trim();
  const rawTitle = (data?.title || "").trim();

  let line1 = rawPrefix || "Find Us in";
  let line2 = rawTitle || "Abu Dhabi";

  if (rawPrefix === "Find Us" && rawTitle.toLowerCase() === "in abu dhabi") {
    line1 = "Find Us in";
    line2 = "Abu Dhabi";
  } else if (rawTitle.toLowerCase().startsWith("in ") && !rawPrefix.toLowerCase().endsWith(" in")) {
    line1 = `${rawPrefix} in`.trim();
    line2 = rawTitle.slice(3).trim();
  }

  return (
    <section className="w-full bg-[#f8fafc] py-8 sm:py-10 md:py-12 lg:py-14 border-t border-slate-200/60">
      <div className="w-full px-5 sm:px-8 md:px-[50px] space-y-4 sm:space-y-5">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div>
            <h2 className="text-[20px] sm:text-[28px] md:text-[32px] font-schibsted-grotesk tracking-[-0.04em] leading-[1.15] text-slate-950 rich-text-content whitespace-pre-wrap">
              <span
                className="font-normal"
                dangerouslySetInnerHTML={{ __html: formatRichText(line1) }}
              />{" "}
              <span
                className="text-[#1E5A78] font-semibold"
                dangerouslySetInnerHTML={{ __html: formatRichText(line2) }}
              />
            </h2>
          </div>

          <div className="flex items-center justify-between sm:justify-start gap-2 sm:gap-3 w-full sm:w-auto">
            {/* Satellite / Map View Toggle */}
            <div className="inline-flex items-center p-0.5 sm:p-1 bg-white border border-slate-200/90 rounded-full shadow-sm h-[32px] sm:h-[40px]">
              <button
                type="button"
                onClick={() => setMapType("m")}
                className={`h-full px-2.5 sm:px-4 rounded-full transition-all cursor-pointer text-[12px] sm:text-[13px] font-dm-sans flex items-center justify-center ${
                  mapType === "m"
                    ? "bg-[#1E5A78] text-white shadow-sm font-semibold"
                    : "text-slate-600 hover:text-slate-900 font-medium"
                }`}
              >
                Map
              </button>
              <button
                type="button"
                onClick={() => setMapType("k")}
                className={`h-full px-2.5 sm:px-4 rounded-full transition-all cursor-pointer flex items-center justify-center gap-1 sm:gap-1.5 text-[12px] sm:text-[13px] font-dm-sans ${
                  mapType === "k"
                    ? "bg-[#1E5A78] text-white shadow-sm font-semibold"
                    : "text-slate-600 hover:text-slate-900 font-medium"
                }`}
              >
                <Layers size={11} className="sm:w-3.5 sm:h-3.5" />
                <span>Satellite</span>
              </button>
            </div>

            {/* Direct Google Maps Directions Button */}
            <Button
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              variant="outline-dark"
              size="sm"
              className="bg-white hover:bg-slate-50 !border-slate-200/90 shadow-sm !h-[32px] sm:!h-[40px] text-xs sm:text-sm"
            >
              {data.btnText || "Get Directions"}
            </Button>
          </div>
        </div>

        {/* Live Interactive Google Map Container */}
        <div className="relative w-full rounded-2xl sm:rounded-3xl overflow-hidden bg-slate-100 border border-slate-300/80 shadow-lg h-[360px] sm:h-[440px] md:h-[480px] lg:h-[530px] xl:h-[550px]">
          
          {/* 1. Google Maps Live Iframe */}
          <iframe
            src={embedUrl}
            title="Pixelogik Lamar Tower Abu Dhabi Google Map"
            width="100%"
            height="100%"
            loading="lazy"
            allowFullScreen
            referrerPolicy="no-referrer-when-downgrade"
            className="w-full h-full border-0 outline-none"
          />

          {/* 2. Lamar Tower Office Card (Hidden on mobile < 640px, visible on tablet/desktop >= sm) */}
          <div className="hidden sm:block absolute sm:left-5 sm:bottom-5 md:left-6 md:bottom-6 lg:left-7 lg:bottom-7 z-20 max-w-[270px] sm:max-w-[290px] md:max-w-[310px] bg-white/95 backdrop-blur-md rounded-xl sm:rounded-2xl p-3 sm:p-3.5 shadow-xl border border-slate-200/80 hover:border-slate-300 transition-all pointer-events-auto">
            {/* Card Header */}
            <div className="flex items-start justify-between gap-2 mb-2 sm:mb-2.5">
              <div>
                <h3 className="text-[13px] sm:text-[14px] font-bold text-slate-900 font-schibsted-grotesk leading-snug">
                  {data.locationCard?.companyName || "Pixelogik Media & Advertising"}
                </h3>
                <p className="text-[11px] sm:text-xs text-slate-500 font-dm-sans mt-0.5 leading-relaxed line-clamp-1">
                  {data.locationCard?.address || "Lamar Tower, Level 08, Al Nahyan (E25), Abu Dhabi"}
                </p>
              </div>

              <a
                href={data.locationCard?.mapsUrl || directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 w-7 h-7 sm:w-7.5 sm:h-7.5 rounded-lg bg-slate-100 hover:bg-[#1E5A78] text-slate-600 hover:text-white flex items-center justify-center transition-colors shadow-sm"
                title="Open in Google Maps"
              >
                <Navigation size={12} />
              </a>
            </div>

            {/* Studio / Location Image with Full Aspect Ratio Visibility */}
            <div className="relative w-full aspect-[16/10] rounded-lg sm:rounded-xl overflow-hidden border border-slate-200/60 group bg-slate-100">
              <Image
                src={data.locationCard?.image || "/images/blog/detail/bts-studio.jpg"}
                alt={data.locationCard?.imageAlt || data.locationCard?.buildingName || "Lamar Tower Abu Dhabi"}
                fill
                className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
                sizes="(max-width: 640px) 100vw, 320px"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none" />

              <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-white text-[11px] sm:text-xs font-medium drop-shadow-md">
                <span className="flex items-center gap-1.5 font-semibold">
                  <MapPin size={11} className="text-emerald-400" />
                  {data.locationCard?.buildingName || "Lamar Tower"}
                </span>
                <span className="text-white/90 text-[10.5px]">Al Nahyan - E25</span>
              </div>
            </div>

            {/* Direct Open Link */}
            <div className="pt-2 sm:pt-2.5 flex items-center justify-between text-[11px] sm:text-xs font-dm-sans">
              <span className="text-slate-400 font-medium">Headquarters</span>
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#1E5A78] hover:text-[#15435b] font-semibold transition-colors"
              >
                <span>Open in Google Maps</span>
                <ExternalLink size={11} />
              </a>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
