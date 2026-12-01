"use client";

import { formatRichText } from "@/lib/text/richText";

import Image from "next/image";
import { MapPin, Clock, ArrowUpRight } from "lucide-react";
import Button from "@/components/ui/Button";
import { resolveFormIdForRole } from "@/lib/forms/customFormSchemas";

export interface CareerRoleItem {
  id: string;
  title: string;
  location: string;
  type: string;
  description: string;
  image: string;
  imageAlt?: string;
  isActive?: boolean;
  googleFormUrl?: string;
  formId?: string;
}

interface CareersOpenRolesProps {
  data?: {
    titlePrefix?: string;
    title?: string;
    subtitle?: string;
    roles?: CareerRoleItem[];
  };
  onApplyClick?: (roleTitle: string, googleFormUrl?: string, formId?: string) => void;
}

export const defaultRoles: CareerRoleItem[] = [
  {
    id: "producer-director",
    title: "Producer / Creative Director",
    location: "Abu Dhabi",
    type: "Full Time",
    description:
      "We're looking for a passionate Producer / Creative Director to lead our media projects across the region.",
    image: "/images/careers/role-producer.jpg",
    googleFormUrl: "https://forms.gle/Byx3i6hCbRUaois88",
    isActive: true,
  },
  {
    id: "videographer",
    title: "Videographer",
    location: "Abu Dhabi",
    type: "Full Time",
    description:
      "Join our creative team as a videographer filming high-end commercials, brand stories, and documentary projects.",
    image: "/images/careers/role-videographer.png",
    googleFormUrl: "https://forms.gle/8FyywHqUBR57EAwB8",
    isActive: true,
  },
  {
    id: "photographer",
    title: "Photographer",
    location: "Abu Dhabi",
    type: "Full Time",
    description:
      "Looking for an eye for detail and creative framing to capture striking commercial, event, and portrait photography.",
    image: "/images/careers/role-photographer.png",
    googleFormUrl: "https://forms.gle/8FyywHqUBR57EAwB8",
    isActive: true,
  },
  {
    id: "video-editor",
    title: "Video Editor",
    location: "Abu Dhabi",
    type: "Full Time",
    description:
      "Join our post-production crew editing cinematic brand films, high-energy reels, and broadcast-ready content.",
    image: "/images/careers/role-editor.png",
    googleFormUrl: "https://forms.gle/wiMoYCzS9C7U96op6",
    isActive: true,
  },
];

export default function CareersOpenRoles({
  data,
  onApplyClick,
}: CareersOpenRolesProps) {
  const titlePrefix = data?.titlePrefix ?? "Open";
  const title = data?.title ?? "Roles";
  const roles = data?.roles?.length ? data.roles : defaultRoles;
  const activeRoles = roles.filter((r) => r.isActive !== false);

  return (
    <section className="w-full pt-12 sm:pt-10 md:pt-8 pb-14 sm:pb-20 md:pb-24 bg-white" id="roles">
      <div className="w-full px-4 sm:px-8 md:px-[50px]">
        {/* Section Heading */}
        <div className="pt-2 sm:pt-0 mb-8 sm:mb-12 md:mb-14 text-center sm:text-left">
          <h2 className="text-[26px] sm:text-4xl md:text-[44px] font-schibsted-grotesk tracking-[-0.03em] leading-tight text-[#080808]">
            <span
              className="font-normal text-[#080808]"
              dangerouslySetInnerHTML={{ __html: formatRichText(titlePrefix) }}
            />{" "}
            <strong
              className="font-bold text-[#1E5A78]"
              dangerouslySetInnerHTML={{ __html: formatRichText(title) }}
            />
          </h2>
        </div>

        {/* 2x2 Grid of Roles */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6 md:gap-8">
          {activeRoles.map((role, idx) => (
            <div
              key={role.id || idx}
              className="group relative rounded-[16px] sm:rounded-[20px] overflow-hidden bg-black border border-white/10 shadow-xl hover:shadow-2xl transition-all duration-500 min-h-[350px] sm:min-h-[380px] md:min-h-[410px] flex flex-col justify-end p-5 sm:p-6 md:p-6 lg:p-7 xl:p-8"
            >
              {/* Card Background Image with Smooth Hover Scale */}
              <div className="absolute inset-0 z-0 rounded-[16px] sm:rounded-[20px] overflow-hidden">
                <Image
                  src={role.image || "/images/careers/role-producer.jpg"}
                  alt={role.imageAlt || role.title}
                  fill
                  priority
                  sizes="(min-width: 768px) 50vw, 100vw"
                  className="object-cover object-center grayscale contrast-110 group-hover:scale-105 transition-transform duration-700 ease-out"
                />
                {/* Multi-layered Vignette Overlay for High Readability */}
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/80 via-55% to-black/25 group-hover:via-black/70 transition-colors duration-500" />
                <div className="absolute inset-0 bg-black/20" />
              </div>

              {/* Card Content */}
              <div className="relative z-10 w-full space-y-3 sm:space-y-3.5">
                {/* Title & Badges */}
                <div className="space-y-2 sm:space-y-3">
                  {/* Card Heading: DM Sans, Weight 500 (Medium) */}
                  <h3
                    className="font-dm-sans font-medium text-[19px] sm:text-[22px] md:text-[23px] lg:text-[26px] xl:text-[30px] leading-[1.22] tracking-[-0.04em] text-white"
                    style={{
                      fontFamily: "var(--font-dm-sans), sans-serif",
                      fontWeight: 500,
                      lineHeight: "122%",
                      letterSpacing: "-0.04em",
                    }}
                  >
                    <span dangerouslySetInnerHTML={{ __html: formatRichText(role.title) }} />
                  </h3>

                  {/* Badges Row */}
                  <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                    <div className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-full bg-white/[0.07] backdrop-blur-md border border-white/40 text-[12px] sm:text-[13px] font-dm-sans text-white">
                      <MapPin size={12} className="text-white/90 shrink-0 stroke-[1.75]" />
                      <span dangerouslySetInnerHTML={{ __html: formatRichText(role.location) }} />
                    </div>
                    <div className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-full bg-white/[0.07] backdrop-blur-md border border-white/40 text-[12px] sm:text-[13px] font-dm-sans text-white">
                      <Clock size={12} className="text-white/90 shrink-0 stroke-[1.75]" />
                      <span dangerouslySetInnerHTML={{ __html: formatRichText(role.type) }} />
                    </div>
                  </div>
                </div>

                {/* Horizontal Divider Line */}
                <div className="w-full h-px bg-white/20" />

                {/* Card Bottom: Description & Apply Button */}
                <div className="flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3 sm:gap-3.5 xl:gap-4 pt-0.5">
                  <p
                    className="font-dm-sans font-normal text-[14px] sm:text-[15px] md:text-[15px] lg:text-[16px] leading-[1.35] tracking-[-0.03em] text-white/90 w-full xl:max-w-md line-clamp-3 xl:line-clamp-2 rich-text-content whitespace-pre-wrap"
                    style={{
                      fontFamily: "var(--font-dm-sans), sans-serif",
                      fontWeight: 400,
                      lineHeight: "135%",
                      letterSpacing: "-0.03em",
                    }}
                  >
                    <span className="text-white/60">Role: </span>
                    <span dangerouslySetInnerHTML={{ __html: formatRichText((role.description || "").replace(/^Role:\s*/i, "")) }} />
                  </p>

                  <Button
                    type="button"
                    onClick={() =>
                      onApplyClick &&
                      onApplyClick(
                        role.title,
                        role.googleFormUrl,
                        role.formId || resolveFormIdForRole(role.title || role.id)
                      )
                    }
                    variant="solid-light"
                    size="sm"
                    className="w-full sm:w-auto shrink-0 shadow-md self-start sm:self-auto"
                  >
                    Apply Now
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
