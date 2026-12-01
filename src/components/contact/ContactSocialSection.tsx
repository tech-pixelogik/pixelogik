"use client";

import { formatRichText } from "@/lib/text/richText";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { Heart, MessageCircle, Send, Bookmark, X, ExternalLink, Plus } from "lucide-react";
import { ContactSocialItem } from "@/types/contact";

interface ContactSocialSectionProps {
  data?: {
    titlePrefix?: string;
    title?: string;
    subtitle?: string;
    instagramCard?: {
      tag?: string;
      image?: string;
      handle?: string;
      caption?: string;
      likes?: string;
      comments?: string;
      postUrl?: string;
    };
    socials?: ContactSocialItem[];
  };
}

type PlatformKey =
  | "instagram"
  | "vimeo"
  | "facebook"
  | "youtube"
  | "linkedin"
  | "tiktok"
  | "twitter"
  | "threads";

const PLATFORM_CYCLE_ORDER: PlatformKey[] = [
  "linkedin",
  "instagram",
  "threads",
  "facebook",
  "twitter",
  "tiktok",
  "youtube",
  "vimeo",
];

interface PlatformPostData {
  platform: PlatformKey;
  name: string;
  tag: string;
  image: string;
  imageAlt?: string;
  url: string;
  handle: string;
  avatar?: string;
  avatarAlt?: string;
  likes: string;
  comments: string;
  caption: string;
}

const DEFAULT_POSTS: Record<PlatformKey, PlatformPostData> = {
  instagram: {
    platform: "instagram",
    name: "Instagram",
    tag: "[ Instagram ]",
    image: "/images/contact/team-instagram.jpg",
    url: "https://www.instagram.com/pixelogik",
    handle: "@pixelogik",
    likes: "1.2k",
    comments: "48",
    caption:
      "Behind the scenes with our production crew on set in Abu Dhabi. Capturing authentic visual narratives.",
  },
  vimeo: {
    platform: "vimeo",
    name: "Vimeo",
    tag: "[ Vimeo ]",
    image: "/images/contact/desert-card.jpg",
    url: "https://vimeo.com/pixelogik",
    handle: "Pixelogik",
    likes: "640",
    comments: "22",
    caption:
      "Cinematic Desert Showcase 4K – Official Pixelogik Showreel & Commercial Film Production.",
  },
  facebook: {
    platform: "facebook",
    name: "Facebook",
    tag: "[ Facebook ]",
    image: "/images/blog/detail/brand.jpg",
    url: "https://www.facebook.com/pixelogik",
    handle: "Pixelogik Media & Advertising",
    likes: "1.1k",
    comments: "64",
    caption:
      "Excited to partner with leading government and regional brands across the UAE on high-impact visual storytelling and commercial campaigns.",
  },
  twitter: {
    platform: "twitter",
    name: "Twitter / X",
    tag: "[ X / Twitter ]",
    image: "/images/contact/desert-card.jpg",
    url: "https://x.com/pixelogik",
    handle: "@pixelogik",
    likes: "412",
    comments: "34",
    caption:
      "Just wrapped up an incredible commercial shoot in the Abu Dhabi desert dunes 🎥✨ 4K showreel coming soon. Built with cinema-grade craft.",
  },
  youtube: {
    platform: "youtube",
    name: "YouTube",
    tag: "[ YouTube ]",
    image: "/images/blog/detail/bts-camera.jpg",
    url: "https://www.youtube.com/@pixelogik",
    handle: "@pixelogik",
    likes: "4.8k",
    comments: "156",
    caption:
      "Full Documentary & Commercial Film Highlights: Building High-Impact Visual Stories across the UAE.",
  },
  linkedin: {
    platform: "linkedin",
    name: "LinkedIn",
    tag: "[ LinkedIn ]",
    image: "/images/contact/office-building.jpg",
    url: "https://www.linkedin.com/company/pixelogik/",
    handle: "Pixelogik",
    likes: "890",
    comments: "42",
    caption:
      "Expanding our creative media infrastructure at Lamar Tower, Al Nahyan, Abu Dhabi. Delivering cinematic storytelling for forward-thinking brands across the UAE.",
  },
  tiktok: {
    platform: "tiktok",
    name: "TikTok",
    tag: "[ TikTok ]",
    image: "/images/contact/team-instagram.jpg",
    url: "https://tiktok.com/@pixelogik",
    handle: "@pixelogik",
    likes: "14.2k",
    comments: "430",
    caption: "Quick camera setup tips on set today! 🎬 #production #bts",
  },
  threads: {
    platform: "threads",
    name: "Threads",
    tag: "[ Threads ]",
    image: "/images/contact/desert-card.jpg",
    url: "https://www.threads.net/@pixelogik",
    handle: "@pixelogik",
    likes: "312",
    comments: "48",
    caption:
      "Behind the scenes with our production crew on set in Abu Dhabi. Capturing authentic visual narratives across the dunes 🎥✨",
  },
};

// Official Brand Logos using uploaded high-resolution assets & vector marks
const OfficialBrandLogos = {
  instagram: () => (
    <Image
      src="/images/social/instagram.svg"
      alt="Instagram"
      width={40}
      height={40}
      className="w-8 h-8 sm:w-10 sm:h-10 object-contain shrink-0"
    />
  ),

  vimeo: () => (
    <Image
      src="/images/social/vimeo.png"
      alt="Vimeo"
      width={40}
      height={40}
      className="w-8 h-8 sm:w-10 sm:h-10 object-contain shrink-0"
    />
  ),

  facebook: () => (
    <Image
      src="/images/social/facebook.png"
      alt="Facebook"
      width={40}
      height={40}
      className="w-8 h-8 sm:w-10 sm:h-10 object-contain shrink-0"
    />
  ),

  twitter: () => (
    <div className="w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center shrink-0">
      <svg
        viewBox="0 0 24 24"
        className="w-5 h-5 sm:w-6 sm:h-6 fill-slate-900"
        aria-hidden="true"
      >
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    </div>
  ),

  youtube: () => (
    <Image
      src="/images/social/youtube.svg"
      alt="YouTube"
      width={46}
      height={32}
      className="w-[34px] sm:w-[46px] h-auto object-contain shrink-0"
    />
  ),

  linkedin: () => (
    <Image
      src="/images/social/linkedin.svg"
      alt="LinkedIn"
      width={40}
      height={40}
      className="w-8 h-8 sm:w-10 sm:h-10 object-contain shrink-0"
    />
  ),

  tiktok: () => (
    <Image
      src="/images/social/tiktok.png"
      alt="TikTok"
      width={40}
      height={40}
      className="w-8 h-8 sm:w-10 sm:h-10 object-contain shrink-0"
    />
  ),
  threads: () => (
    <div className="w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center shrink-0">
      <svg
        viewBox="0 0 192 192"
        className="w-5 h-5 sm:w-6 sm:h-6 fill-slate-900"
        aria-hidden="true"
      >
        <path d="M141.537 88.9883C140.71 88.5919 139.87 88.2104 139.019 87.8451C137.537 60.5382 122.616 44.905 97.5619 44.745C97.4484 44.7443 97.3355 44.7443 97.222 44.7443C82.2364 44.7443 69.7731 51.1409 62.102 62.7807L75.881 72.2328C81.6116 63.5383 90.6052 61.6848 97.2286 61.6848C97.3051 61.6848 97.3819 61.6848 97.4576 61.6855C105.707 61.7381 111.932 64.1366 115.961 68.814C118.893 72.2193 120.854 76.925 121.825 82.8638C114.511 81.6207 106.601 81.2385 98.145 81.7233C74.3247 83.0954 59.0111 96.9879 60.0396 116.292C60.5615 126.084 65.4397 134.508 73.775 140.011C80.8224 144.663 89.899 146.938 99.3323 146.423C111.79 145.74 121.563 140.987 128.381 132.296C133.559 125.696 136.834 117.143 138.28 106.366C144.217 109.949 148.617 114.664 151.047 120.332C155.179 129.967 155.42 145.8 142.501 158.708C131.182 170.016 117.576 174.908 97.0135 175.059C74.2042 174.89 56.9538 167.575 45.7381 153.317C35.2355 139.966 29.8077 120.682 29.6052 96C29.8077 71.3178 35.2355 52.0336 45.7381 38.6827C56.9538 24.4249 74.2039 17.11 97.0132 16.9405C119.988 17.1113 137.539 24.4614 149.184 38.788C154.894 45.8136 159.199 54.6488 162.037 64.9503L178.184 60.6422C174.744 47.9622 169.331 37.0357 161.965 27.974C147.036 9.60668 125.202 0.195148 97.0695 0H96.9569C68.8816 0.19447 47.2921 9.6418 32.7883 28.0793C19.8819 44.4864 13.2244 67.3157 13.0007 95.9325L13 96L13.0007 96.0675C13.2244 124.684 19.8819 147.514 32.7883 163.921C47.2921 182.358 68.8816 191.806 96.9569 192H97.0695C122.03 191.827 139.624 185.292 154.118 170.811C173.081 151.866 172.51 128.119 166.26 113.541C161.776 103.087 153.227 94.5962 141.537 88.9883ZM98.4405 129.507C88.0005 130.095 77.1544 125.409 76.6196 115.372C76.2232 107.93 81.9158 99.626 99.0812 98.6368C101.047 98.5234 102.976 98.468 104.871 98.468C111.106 98.468 116.939 99.0737 122.242 100.233C120.264 124.935 108.662 128.946 98.4405 129.507Z" />
      </svg>
    </div>
  ),
};

// Subtle scattered background square tiles (13 cols x 7 rows) with sharp square corners
const SCATTERED_GRID_TILES: [number, number][] = [
  // Top-left area
  [0, 1], [0, 2], [1, 2], [0, 4], [1, 4],
  // Center cluster
  [1, 6], [2, 6], [3, 6], [1, 8], [3, 8],
  // Right-hand area
  [1, 10], [1, 11], [3, 10], [3, 11],
  // Lower cluster
  [4, 4], [4, 7], [5, 6], [5, 8],
];

// Desktop dynamic coordinates for the popup card based on active logo
// Guaranteed 0% overlap and view-safe bounds (places popups strictly where space is available; never overflows bottom/top)
// Sits just right of the logo (78%) but never lets the card (min 210px / max 260px wide) run past the canvas edge,
// so on narrower desktop/tablet widths such as the 13-inch iPad Pro it moves closer to the logo instead of overflowing.
const POPUP_LEFT_CLAMPED_78 = "min(78%, calc(100% - clamp(210px, 21.2%, 260px)))";

const DESKTOP_POPUP_POSITIONS: Record<
  PlatformKey,
  { top: string; left: string; width: string }
> = {
  linkedin: { top: "4%", left: "0.5%", width: "21.5%" },
  twitter: { top: "38%", left: "0.5%", width: "21.5%" },
  instagram: { top: "1%", left: "31.5%", width: "21.5%" },
  facebook: { top: "1%", left: "31.5%", width: "21.5%" },
  youtube: { top: "50%", left: POPUP_LEFT_CLAMPED_78, width: "21.2%" },
  vimeo: { top: "1%", left: POPUP_LEFT_CLAMPED_78, width: "21.2%" },
  tiktok: { top: "36%", left: "70.5%", width: "21.2%" },
  threads: { top: "2%", left: "31.5%", width: "21.5%" },
};

// 3 Distinct Instagram Desktop Card Slots:
// Slot 0: Left side of Instagram logo (Rows 2-3, Cols 0-2) -> 0% logo overlap
// Slot 1: Top of Instagram logo (Rows 0-2, Cols 4-6) -> 0% logo overlap
// Slot 2: Right side of Instagram logo (Rows 3-5, Cols 10-12) -> 0% logo overlap
const DESKTOP_INSTA_SLOTS = [
  {
    initial: { opacity: 0, scale: 0.92, x: -12, y: 0 },
    animate: { opacity: 1, scale: 1, x: 0, y: 0 },
    exit: { opacity: 0, scale: 0.92, x: -8 },
    style: { top: "20%", left: "0.5%", width: "21.5%", zIndex: 60 },
    delay: 0.04,
    shadow: "shadow-[0_20px_45px_-12px_rgba(0,0,0,0.18)]",
  },
  {
    initial: { opacity: 0, scale: 0.92, y: -12 },
    animate: { opacity: 1, scale: 1, y: 0 },
    exit: { opacity: 0, scale: 0.92, y: -8 },
    style: { top: "1%", left: "31.5%", width: "21.5%", zIndex: 60 },
    delay: 0,
    shadow: "shadow-[0_24px_50px_-12px_rgba(0,0,0,0.20)]",
  },
  {
    initial: { opacity: 0, scale: 0.92, y: 12 },
    animate: { opacity: 1, scale: 1, x: 0, y: 0 },
    exit: { opacity: 0, scale: 0.92, y: 8 },
    style: { top: "56%", left: "46%", width: "21.2%", zIndex: 60 },
    delay: 0.08,
    shadow: "shadow-[0_20px_45px_-12px_rgba(0,0,0,0.18)]",
  },
];

// Social icon configuration with grid coordinates (row, col)
const SOCIAL_MEDIA_ICONS = [
  {
    key: "linkedin" as PlatformKey,
    name: "LinkedIn",
    row: 1, // Row 2 (0-indexed) -> Top-left offset (Col 4)
    col: 3, // Col 4
    logo: OfficialBrandLogos.linkedin,
  },
  {
    key: "twitter" as PlatformKey,
    name: "Twitter / X",
    row: 4, // Row 5 -> Bottom-left (Col 4)
    col: 3, // Col 4
    logo: OfficialBrandLogos.twitter,
  },
  {
    key: "instagram" as PlatformKey,
    name: "Instagram",
    row: 3, // Row 4 -> Middle-left (Col 6)
    col: 5, // Col 6
    logo: OfficialBrandLogos.instagram,
  },
  {
    key: "facebook" as PlatformKey,
    name: "Facebook",
    row: 2, // Row 3 -> Center (Col 8)
    col: 7, // Col 8
    logo: OfficialBrandLogos.facebook,
  },
  {
    key: "tiktok" as PlatformKey,
    name: "TikTok",
    row: 4, // Row 5 -> Bottom-center (Col 9)
    col: 8, // Col 9
    logo: OfficialBrandLogos.tiktok,
  },
  {
    key: "threads" as PlatformKey,
    name: "Threads",
    row: 4, // Row 5 -> Bottom-Center (Col 7)
    col: 6, // Col 7
    logo: OfficialBrandLogos.threads,
  },
  {
    key: "youtube" as PlatformKey,
    name: "YouTube",
    row: 2, // Row 3 -> Center-right (Col 10)
    col: 9, // Col 10
    logo: OfficialBrandLogos.youtube,
  },
  {
    key: "vimeo" as PlatformKey,
    name: "Vimeo",
    row: 0, // Row 1 -> Top-right (Col 10)
    col: 9, // Col 10
    logo: OfficialBrandLogos.vimeo,
  },
];

/* ─────────────────────────────────────────────────────────────
    AUTHENTIC INDIVIDUAL PLATFORM PREVIEW CARDS
───────────────────────────────────────────────────────────── */

/** 1. INSTAGRAM POST CARD */
interface InstagramCardProps {
  post: PlatformPostData;
  handle?: string;
  url?: string;
  image?: string;
  imageAlt?: string;
  avatar?: string;
  avatarAlt?: string;
  likes?: string;
  comments?: string;
  caption?: string;
  totalCards?: number;
  currentCardIndex?: number;
  onDotClick?: (index: number) => void;
  onClose?: () => void;
}

function InstagramCardPreview({
  post,
  handle,
  url,
  image,
  imageAlt,
  avatar,
  avatarAlt,
  likes,
  caption,
  totalCards,
  currentCardIndex,
  onDotClick,
  onClose,
}: InstagramCardProps) {
  const displayHandle = handle || post.handle || "@pixelogik";
  const displayUrl = url || post.url || "https://www.instagram.com/pixelogik";
  const displayImage = image || post.image || "/images/contact/team-instagram.jpg";
  const displayLikes = likes || post.likes || "1.2k";
  const displayCaption = caption || post.caption || "";

  return (
    <div className="w-full bg-white text-slate-900 select-none">
      {/* Instagram Header */}
      <div className="px-3 py-2 bg-white border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-1.5 min-w-0">
          {/* Gradient Story Ring Avatar */}
          <div className="p-[1.5px] rounded-full bg-gradient-to-tr from-[#f09433] via-[#dc2743] to-[#cc2366] shrink-0">
            <div className="w-6 h-6 rounded-full bg-white p-[1px] overflow-hidden">
              <Image
                src={avatar || post.avatar || "/images/icon.webp"}
                unoptimized
                loading="eager"
                alt={post.avatarAlt || "Pixelogik"}
                width={24}
                height={24}
                className="w-full h-full object-contain"
              />
            </div>
          </div>
          <div className="flex items-center gap-1 min-w-0">
            <span className="text-[12px] font-semibold text-slate-900 truncate max-w-[95px] sm:max-w-[110px]">
              {displayHandle.replace("@", "")}
            </span>
            {/* Instagram Blue Verified Badge */}
            <svg
              className="w-3 h-3 text-[#0095F6] fill-current shrink-0"
              viewBox="0 0 24 24"
            >
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1.2 14.2l-3.5-3.5 1.4-1.4 2.1 2.1 5.6-5.6 1.4 1.4-7 7z" />
            </svg>
            <span className="text-slate-400 text-[11px]">•</span>
            <a
              href={displayUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#0095F6] text-[11px] font-semibold hover:text-[#0077b5] transition-colors shrink-0"
            >
              Follow
            </a>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <a
            href={displayUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-slate-400 hover:text-slate-700 p-1 rounded hover:bg-slate-100 transition-colors"
            title="Open on Instagram"
          >
            <ExternalLink size={11} />
          </a>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="text-slate-400 hover:text-slate-700 p-1 rounded hover:bg-slate-100 transition-colors"
              title="Dismiss"
            >
              <X size={12} />
            </button>
          )}
        </div>
      </div>

      {/* Media Image */}
      <a
        href={displayUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="block relative w-full h-[240px] sm:h-[320px] md:h-[360px] lg:h-[145px] bg-slate-100 overflow-hidden group cursor-pointer"
      >
        <Image
          src={displayImage}
          alt={imageAlt || post.imageAlt || displayCaption}
          fill
          className="object-cover group-hover:scale-105 transition-transform duration-500"
          loading="eager" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 700px, 320px"
        />
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />

        {/* Carousel Multi-card indicator (e.g. 1/3) */}
        {totalCards && totalCards > 1 && (
          <div className="absolute top-2 right-2 bg-black/60 backdrop-blur-xs text-white text-[9.5px] font-semibold px-1.5 py-0.5 rounded-full z-10 pointer-events-none">
            {(currentCardIndex ?? 0) + 1}/{totalCards}
          </div>
        )}
      </a>

      {/* Instagram Action Bar */}
      <div className="px-3 py-2.5 bg-white space-y-1.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Heart
              size={16}
              className="fill-red-500 text-red-500 hover:scale-110 transition-transform cursor-pointer"
            />
            <MessageCircle
              size={16}
              className="text-slate-800 hover:text-slate-500 hover:scale-110 transition-transform cursor-pointer -scale-x-100"
            />
            <Send
              size={15}
              className="text-slate-800 hover:text-slate-500 hover:scale-110 transition-transform cursor-pointer -rotate-12"
            />
          </div>

          <Bookmark
            size={16}
            className="text-slate-800 hover:text-slate-500 cursor-pointer"
          />
        </div>

        {/* Likes Count & Optional Carousel Dots */}
        <div className="flex items-center justify-between pt-0.5">
          <p className="text-[11.5px] font-semibold text-slate-900 leading-tight">
            {displayLikes} likes
          </p>
          {totalCards && totalCards > 1 && onDotClick && (
            <div className="flex items-center gap-1">
              {Array.from({ length: totalCards }).map((_, dotIdx) => (
                <button
                  key={`insta-card-dot-${dotIdx}`}
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onDotClick(dotIdx);
                  }}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    currentCardIndex === dotIdx
                      ? "w-3 bg-[#1E5A78]"
                      : "w-1.5 bg-slate-300 hover:bg-slate-400"
                  }`}
                  aria-label={`Slide ${dotIdx + 1}`}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** 2. FACEBOOK POST CARD */
function FacebookCardPreview({
  post,
  onClose,
}: {
  post: PlatformPostData;
  onClose?: () => void;
}) {
  return (
    <div className="w-full bg-white text-slate-900 select-none">
      {/* Facebook Header */}
      <div className="p-3 pb-2 bg-white flex items-start justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <div className="relative shrink-0">
            <div className="w-8 h-8 rounded-full border border-slate-200 bg-white p-1 overflow-hidden">
              <Image
                src={post.avatar || "/images/icon.webp"}
                unoptimized
                loading="eager"
                alt={post.avatarAlt || "Pixelogik"}
                width={32}
                height={32}
                className="w-full h-full object-contain"
              />
            </div>
            {/* Small Facebook Badge */}
            <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#1877F2] flex items-center justify-center text-white ring-1 ring-white">
              <svg viewBox="0 0 24 24" className="w-2 h-2 fill-current">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
              </svg>
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1">
              <span className="text-[13px] sm:text-[12px] font-bold text-slate-900 leading-tight truncate">
                {post.handle || "Pixelogik Media & Advertising"}
              </span>
              <svg
                className="w-3.5 h-3.5 text-[#1877F2] fill-current shrink-0"
                viewBox="0 0 24 24"
              >
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1.2 14.2l-3.5-3.5 1.4-1.4 2.1 2.1 5.6-5.6 1.4 1.4-7 7z" />
              </svg>
            </div>
            <div className="flex items-center gap-1 text-[11px] sm:text-[10px] text-slate-500 font-dm-sans">
              <span>Yesterday at 3:45 PM</span>
              <span>•</span>
              {/* Facebook Globe Public Icon */}
              <svg viewBox="0 0 16 16" className="w-2.5 h-2.5 fill-slate-400">
                <path d="M8 0a8 8 0 1 0 0 16A8 8 0 0 0 8 0zm5.93 7h-2.46a13.3 13.3 0 0 0-.96-3.87A6.97 6.97 0 0 1 13.93 7zM8 1.07c.88 1.4 1.5 3.32 1.68 5.93H6.32C6.5 4.39 7.12 2.47 8 1.07zM3.49 3.13A13.3 13.3 0 0 0 2.53 7H.07a6.97 6.97 0 0 1 3.42-3.87zm-3.42 5.87h2.46c.18 1.48.52 2.84.96 3.87A6.97 6.97 0 0 1 .07 9zm7.93 5.93c-.88-1.4-1.5-3.32-1.68-5.93h3.36c-.18 2.61-.8 4.53-1.68 5.93zm2.51-2.06c.44-1.03.78-2.39.96-3.87h2.46a6.97 6.97 0 0 1-3.42 3.87z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <a
            href={post.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-slate-400 hover:text-slate-700 p-1 rounded hover:bg-slate-100"
            title="Open on Facebook"
          >
            <ExternalLink size={12} />
          </a>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="text-slate-400 hover:text-slate-700 p-1 rounded hover:bg-slate-100"
              title="Dismiss"
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Media Image */}
      <a
        href={post.url}
        target="_blank"
        rel="noopener noreferrer"
        className="block relative w-full h-[230px] sm:h-[310px] md:h-[350px] lg:h-[155px] bg-slate-100 overflow-hidden group cursor-pointer"
      >
        <Image
          src={post.image}
          alt={post.imageAlt || post.caption}
          fill
          className="object-cover group-hover:scale-105 transition-transform duration-500"
          loading="eager" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 700px, 320px"
        />
      </a>

      {/* Facebook Reactions & Metrics Bar */}
      <div className="px-3 py-1.5 flex items-center justify-between text-[12px] sm:text-[10.5px] text-slate-500 border-b border-slate-100">
        <div className="flex items-center gap-1.5">
          <div className="flex items-center -space-x-1">
            {/* Thumbs Up Blue Bubble */}
            <span className="w-4 h-4 rounded-full bg-[#1877F2] flex items-center justify-center text-white ring-1 ring-white">
              <svg viewBox="0 0 16 16" className="w-2.5 h-2.5 fill-current">
                <path d="M4.5 7.5V14H2a1 1 0 0 1-1-1V8.5a1 1 0 0 1 1-1h2.5zm1.5 6.5h5.8a1.5 1.5 0 0 0 1.46-1.15l1.2-5A1.5 1.5 0 0 0 13 6h-3.5V3.5a1.5 1.5 0 0 0-1.5-1.5c-.7 0-1.15.5-1.35 1.25L5.7 6.75A1 1 0 0 0 6 7.5v6.5z" />
              </svg>
            </span>
            {/* Heart Red Bubble */}
            <span className="w-4 h-4 rounded-full bg-[#FA3E3E] flex items-center justify-center text-white ring-1 ring-white">
              <svg viewBox="0 0 16 16" className="w-2.5 h-2.5 fill-current">
                <path d="M8 13.5l-5.5-5.5a3.5 3.5 0 0 1 5-5L8 3.5l.5-.5a3.5 3.5 0 0 1 5 5L8 13.5z" />
              </svg>
            </span>
          </div>
          <span className="font-medium text-slate-700">{post.likes}</span>
        </div>
        <div className="text-[11px] sm:text-[10px] text-slate-500">
          <span>{post.comments} comments</span>
          <span className="mx-1">•</span>
          <span>18 shares</span>
        </div>
      </div>

      {/* Facebook 3-Action Bar: Like / Comment / Share */}
      <div className="px-1.5 py-1 flex items-center justify-around text-slate-600 font-medium text-[12px] sm:text-[10.5px]">
        <button
          type="button"
          className="flex-1 py-1 flex items-center justify-center gap-1 hover:bg-slate-100 rounded-md transition-colors"
        >
          <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 fill-slate-600">
            <path d="M4.5 7.5V14H2a1 1 0 0 1-1-1V8.5a1 1 0 0 1 1-1h2.5zm1.5 6.5h5.8a1.5 1.5 0 0 0 1.46-1.15l1.2-5A1.5 1.5 0 0 0 13 6h-3.5V3.5a1.5 1.5 0 0 0-1.5-1.5c-.7 0-1.15.5-1.35 1.25L5.7 6.75A1 1 0 0 0 6 7.5v6.5z" />
          </svg>
          <span>Like</span>
        </button>
        <button
          type="button"
          className="flex-1 py-1 flex items-center justify-center gap-1 hover:bg-slate-100 rounded-md transition-colors"
        >
          <MessageCircle size={13} className="text-slate-600" />
          <span>Comment</span>
        </button>
        <button
          type="button"
          className="flex-1 py-1 flex items-center justify-center gap-1 hover:bg-slate-100 rounded-md transition-colors"
        >
          <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 fill-slate-600">
            <path d="M12.5 8L8 3.5V6C4 6.5 2 9 1 12.5c1.5-1.5 3.5-2 7-2v2.5L12.5 8z" />
          </svg>
          <span>Share</span>
        </button>
      </div>
    </div>
  );
}

/** 3. TWITTER / X TWEET CARD */
function TwitterCardPreview({
  post,
  onClose,
}: {
  post: PlatformPostData;
  onClose?: () => void;
}) {
  return (
    <div className="w-full bg-white text-slate-900 select-none">
      {/* Twitter Header */}
      <div className="p-3 pb-2.5 bg-white flex items-start justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-full border border-slate-200 bg-white p-1 overflow-hidden shrink-0">
            <Image
              src={post.avatar || "/images/icon.webp"}
                unoptimized
                loading="eager"
              alt={post.avatarAlt || "Pixelogik"}
              width={32}
              height={32}
              className="w-full h-full object-contain"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1">
              <span className="text-[13px] sm:text-[12px] font-bold text-slate-950 truncate">
                Pixelogik
              </span>
              {/* Twitter Blue Checkmark Badge */}
              <svg
                viewBox="0 0 22 22"
                className="w-3.5 h-3.5 text-[#1D9BF0] fill-current shrink-0"
              >
                <path d="M20.396 11c-.018-.646-.215-1.275-.57-1.816-.354-.54-.852-.972-1.438-1.246.223-.607.27-1.264.14-1.897-.131-.634-.437-1.218-.882-1.687-.47-.445-1.053-.75-1.687-.882-.633-.13-1.29-.083-1.897.14-.273-.587-.704-1.086-1.245-1.44S11.647 1.62 11 1.604c-.646.017-1.273.213-1.813.568s-.969.854-1.24 1.44c-.608-.223-1.267-.272-1.902-.14-.635.13-1.22.436-1.69.882-.445.47-.749 1.055-.878 1.688-.13.633-.08 1.29.144 1.896-.587.274-1.087.705-1.443 1.245-.356.54-.555 1.17-.574 1.817.02.647.218 1.276.574 1.817.356.54.856.972 1.443 1.245-.224.606-.274 1.263-.144 1.896.13.634.433 1.218.877 1.688.47.443 1.054.747 1.687.878.633.132 1.29.084 1.897-.136.274.586.705 1.084 1.246 1.439.54.354 1.17.551 1.816.569.647-.016 1.276-.213 1.817-.567s.972-.854 1.245-1.44c.604.239 1.266.296 1.903.164.636-.132 1.22-.447 1.68-.907.46-.46.776-1.044.908-1.681s.075-1.299-.165-1.903c.586-.274 1.084-.705 1.439-1.246.354-.54.551-1.17.569-1.816zM9.662 14.85l-3.429-3.428 1.293-1.302 2.136 2.136 5.438-5.438 1.293 1.302-6.731 6.73z" />
              </svg>
            </div>
            <div className="text-[12px] sm:text-[10.5px] text-slate-500 font-dm-sans truncate">
              <span>{post.handle || "@pixelogik"}</span>
              <span className="mx-1">·</span>
              <span>3h</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-slate-900">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
          </svg>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="text-slate-400 hover:text-slate-700 p-0.5 rounded hover:bg-slate-100"
              title="Dismiss"
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Embedded Media Box */}
      <div className="px-3 pb-2">
        <a
          href={post.url}
          target="_blank"
          rel="noopener noreferrer"
          className="block relative w-full h-[220px] sm:h-[300px] md:h-[340px] lg:h-[145px] rounded-xl overflow-hidden border border-slate-200 group cursor-pointer"
        >
          <Image
            src={post.image}
            alt={post.imageAlt || post.caption}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-500"
            loading="eager" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 700px, 320px"
          />
          <span className="absolute bottom-1.5 left-1.5 bg-black/70 text-white text-[10px] sm:text-[9px] font-bold px-1 py-0.5 rounded">
            ALT
          </span>
        </a>
      </div>

      {/* Timestamp & Views */}
      <div className="px-3 py-1 text-[11px] sm:text-[10px] text-slate-500 font-dm-sans border-b border-slate-100">
        <span>11:42 AM · Sep 24, 2026 · </span>
        <span className="font-semibold text-slate-900">42.5K</span> Views
      </div>

      {/* Twitter 5-Action Interaction Bar */}
      <div className="px-3 py-1.5 flex items-center justify-between text-slate-500 text-[12px] sm:text-[10.5px]">
        <div className="flex items-center gap-1 hover:text-[#1D9BF0] cursor-pointer">
          <MessageCircle size={13} />
          <span>{post.comments}</span>
        </div>
        <div className="flex items-center gap-1 hover:text-[#00BA7C] cursor-pointer">
          <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current">
            <path d="M4.5 3.88l4.432 4.14-1.364 1.46L5.5 7.55V16c0 1.1.9 2 2 2H12v2H7.5c-2.21 0-4-1.79-4-4V7.55L1.432 9.48.068 8.02 4.5 3.88zM16.5 6H12V4h4.5c2.21 0 4 1.79 4 4v8.45l2.068-1.93 1.364 1.46-4.432 4.14-4.432-4.14 1.364-1.46 2.068 1.93V8c0-1.1-.9-2-2-2z" />
          </svg>
          <span>89</span>
        </div>
        <div className="flex items-center gap-1 hover:text-[#F91880] cursor-pointer">
          <Heart size={13} />
          <span>{post.likes}</span>
        </div>
        <div className="flex items-center gap-1 hover:text-[#1D9BF0] cursor-pointer">
          <Bookmark size={13} />
          <span>58</span>
        </div>
        <a
          href={post.url}
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-[#1D9BF0] cursor-pointer"
        >
          <Send size={12} className="-rotate-12" />
        </a>
      </div>
    </div>
  );
}

/** 4. LINKEDIN POST CARD */
function LinkedInCardPreview({
  post,
  onClose,
}: {
  post: PlatformPostData;
  onClose?: () => void;
}) {
  return (
    <div className="w-full bg-white text-slate-900 select-none">
      {/* LinkedIn Header */}
      <div className="p-3 pb-2 bg-white flex items-start justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-lg border border-slate-200 bg-white p-1 overflow-hidden shrink-0">
            <Image
              src={post.avatar || "/images/icon.webp"}
                unoptimized
                loading="eager"
              alt={post.avatarAlt || "Pixelogik"}
              width={32}
              height={32}
              className="w-full h-full object-contain"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1">
              <span className="text-[13px] sm:text-[12px] font-bold text-slate-900 leading-tight truncate">
                Pixelogik
              </span>
              <span className="text-[11px] sm:text-[10px] text-slate-400">• 1st</span>
            </div>
            <p className="text-[10px] sm:text-[9.5px] text-slate-500 leading-tight truncate">
              Media Production & Commercial Advertising · UAE
            </p>
            <div className="flex items-center gap-1 text-[10px] sm:text-[9px] text-slate-400 mt-0.5">
              <span>3d • Edited •</span>
              <svg viewBox="0 0 16 16" className="w-2.5 h-2.5 fill-slate-400">
                <path d="M8 0a8 8 0 1 0 0 16A8 8 0 0 0 8 0zm5.93 7h-2.46a13.3 13.3 0 0 0-.96-3.87A6.97 6.97 0 0 1 13.93 7zM8 1.07c.88 1.4 1.5 3.32 1.68 5.93H6.32C6.5 4.39 7.12 2.47 8 1.07zM3.49 3.13A13.3 13.3 0 0 0 2.53 7H.07a6.97 6.97 0 0 1 3.42-3.87zm-3.42 5.87h2.46c.18 1.48.52 2.84.96 3.87A6.97 6.97 0 0 1 .07 9zm7.93 5.93c-.88-1.4-1.5-3.32-1.68-5.93h3.36c-.18 2.61-.8 4.53-1.68 5.93zm2.51-2.06c.44-1.03.78-2.39.96-3.87h2.46a6.97 6.97 0 0 1-3.42 3.87z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <a
            href={post.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[12px] sm:text-[10.5px] font-semibold text-[#0A66C2] hover:bg-[#0A66C2]/10 px-2 py-0.5 rounded-full border border-[#0A66C2] transition-colors"
          >
            <Plus size={10} />
            <span>Follow</span>
          </a>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="text-slate-400 hover:text-slate-700 p-0.5 rounded hover:bg-slate-100"
              title="Dismiss"
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Media Image */}
      <a
        href={post.url}
        target="_blank"
        rel="noopener noreferrer"
        className="block relative w-full h-[230px] sm:h-[310px] md:h-[350px] lg:h-[155px] bg-slate-100 overflow-hidden group cursor-pointer"
      >
        <Image
          src={post.image}
          alt={post.imageAlt || post.caption}
          fill
          className="object-cover group-hover:scale-105 transition-transform duration-500"
          loading="eager" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 700px, 320px"
        />
      </a>

      {/* LinkedIn Reactions & Stats Row */}
      <div className="px-3 py-1.5 flex items-center justify-between text-[11px] sm:text-[10px] text-slate-500 border-b border-slate-100">
        <div className="flex items-center gap-1">
          <div className="flex items-center -space-x-1">
            {/* Blue Like */}
            <span className="w-3.5 h-3.5 rounded-full bg-[#0A66C2] flex items-center justify-center text-white ring-1 ring-white">
              <svg viewBox="0 0 16 16" className="w-2 h-2 fill-current">
                <path d="M4.5 7.5V14H2a1 1 0 0 1-1-1V8.5a1 1 0 0 1 1-1h2.5zm1.5 6.5h5.8a1.5 1.5 0 0 0 1.46-1.15l1.2-5A1.5 1.5 0 0 0 13 6h-3.5V3.5a1.5 1.5 0 0 0-1.5-1.5c-.7 0-1.15.5-1.35 1.25L5.7 6.75A1 1 0 0 0 6 7.5v6.5z" />
              </svg>
            </span>
            {/* Green Clap */}
            <span className="w-3.5 h-3.5 rounded-full bg-[#44712e] flex items-center justify-center text-white ring-1 ring-white">
              <svg viewBox="0 0 16 16" className="w-2 h-2 fill-current">
                <path d="M5.5 2a1.5 1.5 0 0 0-1.5 1.5v6l-1.5-1.5a1.5 1.5 0 0 0-2.12 2.12l4 4A3 3 0 0 0 6.5 15h4a3 3 0 0 0 3-3V6.5a1.5 1.5 0 0 0-3 0V8H9V3.5A1.5 1.5 0 0 0 7.5 2h-2z" />
              </svg>
            </span>
            {/* Red Heart */}
            <span className="w-3.5 h-3.5 rounded-full bg-[#df704d] flex items-center justify-center text-white ring-1 ring-white">
              <Heart size={8} className="fill-current text-white" />
            </span>
          </div>
          <span className="font-medium text-slate-700 ml-1">{post.likes}</span>
        </div>
        <div className="text-slate-500">
          <span>{post.comments} comments</span>
          <span className="mx-1">•</span>
          <span>15 reposts</span>
        </div>
      </div>

      {/* LinkedIn 4-Action Bar: Like / Comment / Repost / Send */}
      <div className="px-1 py-1 flex items-center justify-around text-slate-600 font-medium text-[11px] sm:text-[10px]">
        <button
          type="button"
          className="flex-1 py-1 flex items-center justify-center gap-1 hover:bg-slate-100 rounded transition-colors"
        >
          <svg viewBox="0 0 16 16" className="w-3 h-3 fill-slate-600">
            <path d="M4.5 7.5V14H2a1 1 0 0 1-1-1V8.5a1 1 0 0 1 1-1h2.5zm1.5 6.5h5.8a1.5 1.5 0 0 0 1.46-1.15l1.2-5A1.5 1.5 0 0 0 13 6h-3.5V3.5a1.5 1.5 0 0 0-1.5-1.5c-.7 0-1.15.5-1.35 1.25L5.7 6.75A1 1 0 0 0 6 7.5v6.5z" />
          </svg>
          <span>Like</span>
        </button>
        <button
          type="button"
          className="flex-1 py-1 flex items-center justify-center gap-1 hover:bg-slate-100 rounded transition-colors"
        >
          <MessageCircle size={12} />
          <span>Comment</span>
        </button>
        <button
          type="button"
          className="flex-1 py-1 flex items-center justify-center gap-1 hover:bg-slate-100 rounded transition-colors"
        >
          <svg viewBox="0 0 24 24" className="w-3 h-3 fill-current">
            <path d="M4.5 3.88l4.432 4.14-1.364 1.46L5.5 7.55V16c0 1.1.9 2 2 2H12v2H7.5c-2.21 0-4-1.79-4-4V7.55L1.432 9.48.068 8.02 4.5 3.88zM16.5 6H12V4h4.5c2.21 0 4 1.79 4 4v8.45l2.068-1.93 1.364 1.46-4.432 4.14-4.432-4.14 1.364-1.46 2.068 1.93V8c0-1.1-.9-2-2-2z" />
          </svg>
          <span>Repost</span>
        </button>
        <button
          type="button"
          className="flex-1 py-1 flex items-center justify-center gap-1 hover:bg-slate-100 rounded transition-colors"
        >
          <Send size={11} className="-rotate-12" />
          <span>Send</span>
        </button>
      </div>
    </div>
  );
}

/** 5. VIMEO VIDEO PLAYER CARD */
function VimeoCardPreview({
  post,
  onClose,
}: {
  post: PlatformPostData;
  onClose?: () => void;
}) {
  return (
    <div className="w-full bg-white text-slate-900 select-none overflow-hidden">
      {/* Vimeo Video Player Viewport */}
      <a
        href={post.url}
        target="_blank"
        rel="noopener noreferrer"
        className="block relative w-full h-[240px] sm:h-[320px] md:h-[360px] lg:h-[180px] bg-black overflow-hidden group cursor-pointer"
      >
        <Image
          src={post.image}
          alt={post.imageAlt || post.caption}
          fill
          className="object-cover opacity-85 group-hover:scale-105 group-hover:opacity-95 transition-all duration-500"
          loading="eager" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 700px, 320px"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/70" />

        {/* Top Header Overlay */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between z-10">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-6 h-6 rounded-full bg-white p-0.5 shadow-sm shrink-0">
              <Image
                src={post.avatar || "/images/icon.webp"}
                unoptimized
                loading="eager"
                alt={post.avatarAlt || "Pixelogik"}
                width={24}
                height={24}
                className="w-full h-full object-contain"
              />
            </div>
            <span className="text-white text-[13px] sm:text-[11.5px] font-semibold drop-shadow-md truncate">
              Pixelogik
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <span className="px-1.5 py-0.5 rounded bg-[#00ADEF] text-white text-[10px] sm:text-[9px] font-bold tracking-wider uppercase">
              Vimeo
            </span>
            {onClose && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onClose();
                }}
                className="text-white/70 hover:text-white p-1 rounded hover:bg-white/20"
                title="Dismiss"
              >
                <X size={12} />
              </button>
            )}
          </div>
        </div>

        {/* Center Vimeo Cyan Play Button */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-11 h-11 rounded-full bg-[#00ADEF] shadow-lg flex items-center justify-center pl-1 group-hover:scale-115 transition-transform duration-300 text-white ring-4 ring-white/20">
            <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current">
              <path d="M8 5v14l11-7z" />
            </svg>
          </div>
        </div>

        {/* Bottom Scrubber Overlay */}
        <div className="absolute bottom-2 left-2.5 right-2.5 space-y-1 z-10">
          <div className="w-full h-1 bg-white/30 rounded-full overflow-hidden flex">
            <div className="w-2/5 h-full bg-[#00ADEF]" />
          </div>
          <div className="flex items-center justify-between text-white/90 text-[10px] sm:text-[9.5px] font-mono">
            <div className="flex items-center gap-1.5">
              <span className="text-[#00ADEF] font-semibold">▶</span>
              <span>01:24 / 03:45</span>
            </div>
            <div className="flex items-center gap-2 text-[10px] sm:text-[9px]">
              <span className="font-bold border border-white/60 px-1 py-0.2 rounded text-[9px] sm:text-[8px]">
                HD
              </span>
              <span>1080p</span>
            </div>
          </div>
        </div>
      </a>

      {/* Vimeo Metadata & CTA */}
      <div className="p-3 bg-white space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#00ADEF]/10 text-[#00ADEF] text-[11px] sm:text-[10px] font-bold">
            <span>★</span> Staff Showcase
          </span>
          <span className="text-[12px] sm:text-[10.5px] font-semibold text-slate-500">
            ❤️ {post.likes} likes
          </span>
        </div>
        <a
          href={post.url}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full py-1.5 bg-[#00ADEF] hover:bg-[#0092c8] text-white text-[13px] sm:text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-colors shadow-xs"
        >
          <span>Watch on Vimeo</span>
          <ExternalLink size={11} />
        </a>
      </div>
    </div>
  );
}

/** 6. YOUTUBE VIDEO CARD */
function YouTubeCardPreview({
  post,
  onClose,
}: {
  post: PlatformPostData;
  onClose?: () => void;
}) {
  return (
    <div className="w-full bg-white text-slate-900 select-none overflow-hidden">
      {/* YouTube Thumbnail Viewport */}
      <a
        href={post.url}
        target="_blank"
        rel="noopener noreferrer"
        className="block relative w-full h-[230px] sm:h-[320px] md:h-[360px] lg:h-[160px] bg-slate-900 overflow-hidden group cursor-pointer"
      >
        <Image
          src={post.image}
          alt={post.imageAlt || post.caption}
          fill
          className="object-cover group-hover:scale-105 transition-transform duration-500"
          loading="eager" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 700px, 320px"
        />
        <div className="absolute inset-0 bg-black/10 group-hover:bg-black/25 transition-colors" />

        {/* Center Red YouTube Play Button */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-14 h-[39px] drop-shadow-[0_4px_14px_rgba(0,0,0,0.4)] group-hover:scale-110 transition-transform duration-300">
            <svg
              viewBox="0 0 68 48"
              className="w-full h-full"
              aria-hidden="true"
            >
              <path
                d="M66.52,7.74c-0.78-2.93-2.49-5.41-5.42-6.19C55.79,.13,34,0,34,0S12.21,.13,6.9,1.55 C3.97,2.33,2.27,4.81,1.48,7.74C0.06,13.05,0,24,0,24s0.06,10.95,1.48,16.26c0.78,2.93,2.49,5.41,5.42,6.19 C12.21,47.87,34,48,34,48s21.79-0.13,27.1-1.55c2.93-0.78,4.64-3.26,5.42-6.19C67.94,34.95,68,24,68,24S67.94,13.05,66.52,7.74z"
                fill="#FF0000"
              />
              <path d="M 45,24 27,14 27,34" fill="#FFFFFF" />
            </svg>
          </div>
        </div>

        {/* Duration Badge Bottom Right */}
        <div className="absolute bottom-2 right-2 bg-black/85 text-white text-[11px] sm:text-[10px] font-mono px-1.5 py-0.5 rounded font-medium">
          03:48
        </div>

        {/* 4K Badge Top Left */}
        <div className="absolute top-2 left-2 bg-black/70 backdrop-blur-xs text-white text-[10px] sm:text-[9px] font-bold px-1.5 py-0.5 rounded">
          4K UHD
        </div>

        {onClose && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onClose();
            }}
            className="absolute top-2 right-2 text-white/80 hover:text-white bg-black/50 p-1 rounded-full hover:bg-black/80"
            title="Dismiss"
          >
            <X size={12} />
          </button>
        )}
      </a>

      {/* YouTube Interactive Action Bar */}
      <div className="p-3 bg-white flex items-center justify-between">
        <div className="inline-flex items-center bg-slate-100 rounded-full text-slate-700 text-[12px] sm:text-[10.5px] font-medium divide-x divide-slate-200">
          <span className="px-2.5 py-1 flex items-center gap-1 hover:bg-slate-200 rounded-l-full cursor-pointer">
            <svg viewBox="0 0 16 16" className="w-3 h-3 fill-current">
              <path d="M4.5 7.5V14H2a1 1 0 0 1-1-1V8.5a1 1 0 0 1 1-1h2.5zm1.5 6.5h5.8a1.5 1.5 0 0 0 1.46-1.15l1.2-5A1.5 1.5 0 0 0 13 6h-3.5V3.5a1.5 1.5 0 0 0-1.5-1.5c-.7 0-1.15.5-1.35 1.25L5.7 6.75A1 1 0 0 0 6 7.5v6.5z" />
            </svg>
            <span>{post.likes}</span>
          </span>
          <span className="px-2 py-1 hover:bg-slate-200 rounded-r-full cursor-pointer">
            <svg
              viewBox="0 0 16 16"
              className="w-3 h-3 fill-current rotate-180"
            >
              <path d="M4.5 7.5V14H2a1 1 0 0 1-1-1V8.5a1 1 0 0 1 1-1h2.5zm1.5 6.5h5.8a1.5 1.5 0 0 0 1.46-1.15l1.2-5A1.5 1.5 0 0 0 13 6h-3.5V3.5a1.5 1.5 0 0 0-1.5-1.5c-.7 0-1.15.5-1.35 1.25L5.7 6.75A1 1 0 0 0 6 7.5v6.5z" />
            </svg>
          </span>
        </div>

        <a
          href={post.url}
          target="_blank"
          rel="noopener noreferrer"
          className="px-3 py-1 rounded-full bg-[#0F0F0F] text-white hover:bg-[#272727] text-[13px] sm:text-xs font-semibold transition-colors shadow-xs"
        >
          Subscribe
        </a>
      </div>
    </div>
  );
}

/** 7. TIKTOK VIDEO CARD */
function TikTokCardPreview({
  post,
  onClose,
}: {
  post: PlatformPostData;
  onClose?: () => void;
}) {
  return (
    <div className="w-full bg-white text-slate-900 select-none overflow-hidden">
      {/* TikTok Header */}
      <div className="p-3 pb-2.5 bg-white flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          {/* Avatar with subtle TikTok cyan/pink border */}
          <div className="relative shrink-0">
            <div className="w-8 h-8 rounded-full border border-slate-200 bg-white p-0.5 overflow-hidden shadow-xs">
              <Image
                src={post.avatar || "/images/icon.webp"}
                unoptimized
                loading="eager"
                alt={post.avatarAlt || "Pixelogik"}
                width={32}
                height={32}
                className="w-full h-full object-contain"
              />
            </div>
            {/* Small TikTok Icon Badge */}
            <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-black flex items-center justify-center text-white ring-1 ring-white">
              <svg viewBox="0 0 24 24" className="w-2 h-2 fill-current">
                <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-1.01-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.24 1.07-.14 1.61.24 1.64 1.82 2.89 3.5 2.75 1.58-.02 2.98-1.18 3.25-2.73.08-.43.09-.87.09-1.31.02-3.88.01-7.77.01-11.66z" />
              </svg>
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1">
              <span className="text-[13px] sm:text-[12px] font-bold text-slate-900 leading-tight truncate">
                Pixelogik
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-[#25F4EE]" />
            </div>
            <p className="text-[11px] sm:text-[10px] text-slate-500 font-dm-sans leading-tight truncate">
              {post.handle || "@pixelogik"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <a
            href={post.url}
            target="_blank"
            rel="noopener noreferrer"
            className="px-2.5 py-1 rounded bg-[#FE2C55] hover:bg-[#e0264b] text-white text-[12px] sm:text-[10.5px] font-semibold transition-colors shadow-xs"
          >
            Follow
          </a>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="text-slate-400 hover:text-slate-700 p-0.5 rounded hover:bg-slate-100 transition-colors"
              title="Dismiss"
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Video Viewport with subtle overlay and center play button */}
      <a
        href={post.url}
        target="_blank"
        rel="noopener noreferrer"
        className="block relative w-full h-[280px] sm:h-[360px] md:h-[420px] lg:h-[185px] bg-black overflow-hidden group cursor-pointer"
      >
        <Image
          src={post.image}
          alt={post.imageAlt || post.caption || "Pixelogik TikTok"}
          fill
          className="object-cover group-hover:scale-105 transition-transform duration-500 opacity-95"
          loading="eager" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 700px, 320px"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />

        {/* Center Frosted Glass Play Button */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-11 h-11 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center pl-0.5 text-white ring-1 ring-white/30 group-hover:scale-115 group-hover:bg-[#FE2C55] transition-all duration-300 shadow-lg">
            <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current">
              <path d="M8 5v14l11-7z" />
            </svg>
          </div>
        </div>

        {/* Corner TikTok Watermark Badge */}
        <div className="absolute bottom-2 left-2.5 flex items-center gap-1 bg-black/60 backdrop-blur-xs px-2 py-0.5 rounded-full text-white text-[10px] sm:text-[9.5px] font-medium ring-1 ring-white/10">
          <svg viewBox="0 0 24 24" className="w-2.5 h-2.5 fill-white">
            <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-1.01-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.24 1.07-.14 1.61.24 1.64 1.82 2.89 3.5 2.75 1.58-.02 2.98-1.18 3.25-2.73.08-.43.09-.87.09-1.31.02-3.88.01-7.77.01-11.66z" />
          </svg>
          <span>TikTok</span>
        </div>

        {/* Sound badge bottom right */}
        <div className="absolute bottom-2 right-2.5 flex items-center gap-1 bg-black/60 backdrop-blur-xs px-2 py-0.5 rounded-full text-white/90 text-[10px] sm:text-[9px] font-dm-sans">
          <span>♫</span>
          <span className="truncate max-w-[90px]">Original audio</span>
        </div>
      </a>

      {/* TikTok 4-Action Engagement Bar */}
      <div className="px-3 py-2 flex items-center justify-between text-slate-600 text-[12px] sm:text-[11px] font-medium border-t border-slate-100">
        <div className="flex items-center gap-1 text-slate-700 hover:text-[#FE2C55] transition-colors cursor-pointer">
          <Heart size={15} className="fill-[#FE2C55] text-[#FE2C55]" />
          <span>{post.likes}</span>
        </div>
        <div className="flex items-center gap-1 hover:text-slate-900 transition-colors cursor-pointer">
          <MessageCircle size={15} />
          <span>{post.comments}</span>
        </div>
        <div className="flex items-center gap-1 hover:text-amber-500 transition-colors cursor-pointer">
          <Bookmark size={15} className="fill-amber-400 text-amber-400" />
          <span>1.2k</span>
        </div>
        <a
          href={post.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 text-slate-600 hover:text-slate-900 transition-colors"
          title="Share"
        >
          <Send size={14} className="-rotate-12" />
          <span>380</span>
        </a>
      </div>
    </div>
  );
}


/** 8. THREADS POST CARD */
function ThreadsCardPreview({
  post,
  onClose,
}: {
  post: PlatformPostData;
  onClose?: () => void;
}) {
  return (
    <div className="w-full bg-white text-slate-900 select-none">
      {/* Threads Header */}
      <div className="p-3 pb-1.5 bg-white flex items-start justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-full border border-slate-200 bg-white p-1 overflow-hidden shrink-0">
            <Image
              src={post.avatar || "/images/icon.webp"}
                unoptimized
                loading="eager"
              alt={post.avatarAlt || "Pixelogik"}
              width={32}
              height={32}
              className="w-full h-full object-contain"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1">
              <span className="text-[13px] sm:text-[12px] font-bold text-slate-950 truncate">
                Pixelogik
              </span>
              <svg className="w-3.5 h-3.5 text-[#0095F6] fill-current shrink-0" viewBox="0 0 24 24">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1.2 14.2l-3.5-3.5 1.4-1.4 2.1 2.1 5.6-5.6 1.4 1.4-7 7z" />
              </svg>
            </div>
            <div className="text-[12px] sm:text-[10.5px] text-slate-500 font-dm-sans truncate">
              <span>{post.handle || "@pixelogik"}</span>
              <span className="mx-1">·</span>
              <span>2h</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <a
            href={post.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-slate-400 hover:text-slate-700 p-0.5 rounded hover:bg-slate-100 transition-colors"
            title="Open on Threads"
          >
            <ExternalLink size={12} />
          </a>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="text-slate-400 hover:text-slate-700 p-0.5 rounded hover:bg-slate-100"
              title="Dismiss"
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      
      {/* Media Image Box */}
      <div className="px-3 pb-2">
        <a
          href={post.url}
          target="_blank"
          rel="noopener noreferrer"
          className="block relative w-full h-[180px] sm:h-[240px] md:h-[280px] lg:h-[135px] rounded-xl overflow-hidden border border-slate-100 group cursor-pointer"
        >
          <Image
            src={post.image}
            alt={post.imageAlt || post.caption}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-500"
            loading="eager" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 700px, 320px"
          />
        </a>
      </div>

      {/* Threads 4-Action Bar */}
      <div className="px-3 py-1.5 flex items-center justify-between text-slate-600 text-[12px] sm:text-[10.5px] border-b border-slate-100">
        <div className="flex items-center gap-4">
          <Heart size={14} className="hover:text-red-500 hover:fill-red-500 cursor-pointer transition-colors" />
          <MessageCircle size={14} className="hover:text-slate-900 cursor-pointer transition-colors -scale-x-100" />
          <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current hover:text-emerald-500 cursor-pointer transition-colors">
            <path d="M4.5 3.88l4.432 4.14-1.364 1.46L5.5 7.55V16c0 1.1.9 2 2 2H12v2H7.5c-2.21 0-4-1.79-4-4V7.55L1.432 9.48.068 8.02 4.5 3.88zM16.5 6H12V4h4.5c2.21 0 4 1.79 4 4v8.45l2.068-1.93 1.364 1.46-4.432 4.14-4.432-4.14 1.364-1.46 2.068 1.93V8c0-1.1-.9-2-2-2z" />
          </svg>
          <Send size={13} className="hover:text-slate-900 cursor-pointer transition-colors -rotate-12" />
        </div>
      </div>

      {/* Sub-footer Activity */}
      <div className="px-3 py-1.5 flex items-center justify-between text-[11px] sm:text-[10px] text-slate-500 font-dm-sans">
        <span>{post.comments} replies · {post.likes} likes</span>
        <a
          href={post.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-slate-900 font-semibold hover:underline"
        >
          Open Thread
        </a>
      </div>
    </div>
  );
}

/** MASTER COMPONENT: Renders the exact authentic card for whichever platform is active */
function PlatformCardPreview({
  platform,
  post,
  onClose,
}: {
  platform: PlatformKey;
  post: PlatformPostData;
  onClose?: () => void;
}) {
  switch (platform) {
    case "instagram":
      return <InstagramCardPreview post={post} onClose={onClose} />;
    case "facebook":
      return <FacebookCardPreview post={post} onClose={onClose} />;
    case "twitter":
      return <TwitterCardPreview post={post} onClose={onClose} />;
    case "linkedin":
      return <LinkedInCardPreview post={post} onClose={onClose} />;
    case "vimeo":
      return <VimeoCardPreview post={post} onClose={onClose} />;
    case "youtube":
      return <YouTubeCardPreview post={post} onClose={onClose} />;
    case "tiktok":
      return <TikTokCardPreview post={post} onClose={onClose} />;
    case "threads":
      return <ThreadsCardPreview post={post} onClose={onClose} />;
    default:
      return <InstagramCardPreview post={post} onClose={onClose} />;
  }
}

/* ─────────────────────────────────────────────────────────────
    MAIN CONTACT SOCIAL SECTION COMPONENT
───────────────────────────────────────────────────────────── */
export default function ContactSocialSection({
  data,
}: ContactSocialSectionProps) {
  const [activePlatform, setActivePlatform] = useState<PlatformKey>("instagram");
  const [isCardVisible, setIsCardVisible] = useState(true);
  const [dismissedPlatforms, setDismissedPlatforms] = useState<Record<string, boolean>>({});
  const [dismissedInstaCards, setDismissedInstaCards] = useState<Record<number, boolean>>({});
  const [isUserInteracting, setIsUserInteracting] = useState(false);
  const [mobileInstaIndex, setMobileInstaIndex] = useState(0);
  const [mobileSlideDirection, setMobileSlideDirection] = useState(1);
  const userResumeTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const instagramSocials = (data?.socials || []).filter((s) => s.platform === "instagram");

  const defaultInstagramPresets = [
    {
      handle: data?.instagramCard?.handle || "@pixelogik",
      url: data?.instagramCard?.postUrl || "https://www.instagram.com/pixelogik",
      image: data?.instagramCard?.image || "/images/contact/team-instagram.jpg",
      avatar: instagramSocials[0]?.avatar || "",
      likes: data?.instagramCard?.likes || "1.2k",
      caption:
        data?.instagramCard?.caption ||
        "Behind the scenes with our production crew on set in Abu Dhabi. Capturing authentic visual narratives.",
    },
    {
      handle: "@pixelogik.films",
      url: "https://www.instagram.com/pixelogik.films",
      image: "/images/contact/desert-card.jpg",
      likes: "2.8k",
      caption:
        "Cinematic Desert Showcase 4K – Official Pixelogik Showreel & Commercial Film Production.",
    },
    {
      handle: "@pixelogik.studios",
      url: "https://www.instagram.com/pixelogik.studios",
      image: "/images/blog/detail/brand.jpg",
      likes: "3.4k",
      caption:
        "Excited to partner on high-impact visual storytelling and commercial campaigns across the UAE.",
    },
  ];

  // Always populate all 3 Instagram showcase slots (using configured CMS items or preset fallbacks)
  const instagramCards = defaultInstagramPresets.map((preset, idx) => {
    const item = instagramSocials[idx];
    if (!item) return { ...preset, id: `insta-preset-${idx}` };
    return {
      id: item.id || `insta-${idx}`,
      handle: item.handle || preset.handle,
      url: item.url || preset.url,
      image: item.image || preset.image,
      avatar: item.avatar || "",
      imageAlt: item.imageAlt || "",
      avatarAlt: item.avatarAlt || "",
      likes: item.likes || preset.likes,
      caption: item.caption || preset.caption,
    };
  });

  const totalInstaCards = 3;

  // Unified Auto-Advance Timer:
  // Each platform popup card appears for exactly 3 seconds before advancing to the next social media.
  useEffect(() => {
    if (isUserInteracting) return;

    const timer = setTimeout(() => {
      setActivePlatform((prev) => {
        const currentIndex = PLATFORM_CYCLE_ORDER.indexOf(prev);
        const nextIndex = (currentIndex + 1) % PLATFORM_CYCLE_ORDER.length;
        return PLATFORM_CYCLE_ORDER[nextIndex];
      });
      setMobileInstaIndex(0);
      setIsCardVisible(true);
    }, 3000);

    return () => clearTimeout(timer);
  }, [activePlatform, isUserInteracting]);

  const handleUserHoverStart = (key: PlatformKey) => {
    if (userResumeTimeoutRef.current) clearTimeout(userResumeTimeoutRef.current);
    setIsUserInteracting(true);
    setActivePlatform(key);
    setDismissedPlatforms((prev) => ({ ...prev, [key]: false }));
    if (key === "instagram") {
      setDismissedInstaCards({});
    } else {
      setMobileInstaIndex(0);
    }
    setIsCardVisible(true);
  };

  const handleUserHoverEnd = () => {
    if (userResumeTimeoutRef.current) clearTimeout(userResumeTimeoutRef.current);
    // Resume auto animation after 3s of mouse leaving
    userResumeTimeoutRef.current = setTimeout(() => {
      setIsUserInteracting(false);
    }, 3000);
  };

  // Desktop: clicking anywhere outside a popup card or a social icon hides the popup.
  useEffect(() => {
    const handleOutsidePointerDown = (e: PointerEvent) => {
      if (window.innerWidth < 1024) return;
      const target = e.target as Element | null;
      if (target?.closest?.("[data-social-card], [data-social-icon]")) return;
      if (userResumeTimeoutRef.current) clearTimeout(userResumeTimeoutRef.current);
      setIsUserInteracting(true); // pause auto-cycling while the card is hidden
      setIsCardVisible(false);
      // After 3s, bring the cards back and resume the automatic cycle
      userResumeTimeoutRef.current = setTimeout(() => {
        setIsCardVisible(true);
        setIsUserInteracting(false);
      }, 3000);
    };
    document.addEventListener("pointerdown", handleOutsidePointerDown);
    return () => document.removeEventListener("pointerdown", handleOutsidePointerDown);
  }, []);

  const titlePrefix = data?.titlePrefix ?? "Follow";
  const title = data?.title ?? "Pixelogik";
  const subtitle =
    data?.subtitle ??
    "Follow our latest productions, projects and creative work.";

  const getPlatformPost = (platform: PlatformKey): PlatformPostData => {
    const base = DEFAULT_POSTS[platform] || DEFAULT_POSTS.instagram;
    const socialItem = data?.socials?.find((s) => s.platform === platform);

    if (platform === "instagram" && data?.instagramCard) {
      return {
        ...base,
        tag: data.instagramCard.tag || base.tag,
        image: data.instagramCard.image || base.image,
        url: socialItem?.url || data.instagramCard.postUrl || base.url,
        handle: socialItem?.handle || data.instagramCard.handle || base.handle,
        avatar: socialItem?.avatar || base.avatar,
        imageAlt: socialItem?.imageAlt || base.imageAlt,
        avatarAlt: socialItem?.avatarAlt || base.avatarAlt,
        likes: data.instagramCard.likes || base.likes,
        comments: data.instagramCard.comments || base.comments,
        caption: data.instagramCard.caption || base.caption,
      };
    }

    if (socialItem) {
      return {
        ...base,
        url: socialItem.url || base.url,
        handle: socialItem.handle || base.handle,
        image: socialItem.image || base.image,
        avatar: socialItem.avatar || base.avatar,
        imageAlt: socialItem.imageAlt || base.imageAlt,
        avatarAlt: socialItem.avatarAlt || base.avatarAlt,
      };
    }
    return base;
  };


  return (
    <section className="w-full py-14 sm:py-20 md:py-24 min-[960px]:py-20 lg:py-28 xl:py-36 bg-gradient-to-b from-[#F8F9FA] via-[#F3F6F9]/80 to-[#F8F9FA] relative overflow-hidden border-t border-slate-200/60">
      <div className="w-full px-5 sm:px-8 md:px-[50px] relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-12 min-[960px]:mb-12 lg:mb-16 xl:mb-20">
          <h2 className="text-[26px] sm:text-[36px] md:text-[40px] font-schibsted-grotesk tracking-[-0.04em] leading-[1.15] text-slate-950">
            <span
              className="font-normal"
              dangerouslySetInnerHTML={{ __html: formatRichText(titlePrefix) }}
            />{" "}
            <span
              className="text-[#1E5A78] font-semibold"
              dangerouslySetInnerHTML={{ __html: formatRichText(title) }}
            />
          </h2>
          <div
            className="mt-2.5 sm:mt-3 text-[14px] sm:text-base md:text-lg text-slate-600 font-dm-sans leading-relaxed"
            dangerouslySetInnerHTML={{ __html: formatRichText(subtitle) }}
          />
        </div>

        {/* ── 1. MOBILE & TABLET VIEW (< 1024px): Responsive Sharp Equal Square Grid ── */}
        <div className="block lg:hidden space-y-4 max-w-[340px] sm:max-w-xl md:max-w-2xl min-[960px]:max-w-3xl mx-auto">
          {/* Responsive Equal Square Social Platform Selection Grid */}
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5 sm:gap-2.5">
            {SOCIAL_MEDIA_ICONS.map((item) => {
              const isActive = activePlatform === item.key;
              const LogoComp = item.logo;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    handleUserHoverStart(item.key);
                  }}
                  onTouchStart={() => handleUserHoverStart(item.key)}
                  onTouchEnd={handleUserHoverEnd}
                  className={`aspect-square w-full rounded-none flex flex-col items-center justify-center p-1 sm:p-2 bg-white transition-all duration-300 cursor-pointer active:scale-95 touch-manipulation outline-none focus:outline-none focus-visible:outline-none border-0 ${
                    isActive
                      ? "ring-2 ring-[#1E5A78]/30 shadow-md bg-white z-10 scale-[1.04]"
                      : "shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:shadow-md hover:bg-slate-50/30 opacity-80"
                  }`}
                >
                  <div className="w-5 h-5 sm:w-8 sm:h-8 flex items-center justify-center">
                    <LogoComp />
                  </div>
                  <span
                    className={`mt-1 text-[9px] sm:text-[10px] font-dm-sans font-medium transition-colors truncate max-w-full px-0.5 ${
                      isActive
                        ? "text-[#1E5A78] font-semibold"
                        : "text-slate-700"
                    }`}
                  >
                    {item.name}
                  </span>
                  {isActive && (
                    <span className="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-none bg-[#1E5A78] mt-0.5 sm:mt-1" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Mobile Platform Preview Card with Swipe Support and 3 Dots Below */}
          <div className="space-y-3">
            {/* Every card stays mounted so its image loads with the page; only the active one is displayed.
                Re-mounting a card re-requests the image (the storage host sends max-age=0) and flashes blank. */}
            {PLATFORM_CYCLE_ORDER.flatMap((platform) =>
              (platform === "instagram" ? instagramCards.slice(0, totalInstaCards) : [null]).map((card, idx) => {
                const isInsta = platform === "instagram";
                const isShown =
                  isCardVisible &&
                  activePlatform === platform &&
                  (!isInsta || mobileInstaIndex === idx);

                return (
                  <motion.div
                    key={isInsta ? `mobile-insta-${idx}` : `mobile-${platform}`}
                    drag={isInsta ? "x" : false}
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={0.2}
                    onDragEnd={(e, { offset, velocity }) => {
                      if (!isInsta) return;
                      if (userResumeTimeoutRef.current) clearTimeout(userResumeTimeoutRef.current);
                      setIsUserInteracting(true);
                      if (offset.x < -25 || velocity.x < -150) {
                        setMobileSlideDirection(1);
                        setMobileInstaIndex((prev) => (prev + 1) % totalInstaCards);
                      } else if (offset.x > 25 || velocity.x > 150) {
                        setMobileSlideDirection(-1);
                        setMobileInstaIndex((prev) => (prev - 1 + totalInstaCards) % totalInstaCards);
                      }
                      userResumeTimeoutRef.current = setTimeout(() => {
                        setIsUserInteracting(false);
                      }, 4000);
                    }}
                    initial={false}
                    animate={
                      isShown
                        ? { opacity: 1, x: 0, y: 0 }
                        : {
                            opacity: 0,
                            x: isInsta ? (mobileSlideDirection > 0 ? 30 : -30) : 0,
                            y: isInsta ? 0 : 12,
                          }
                    }
                    transition={{ duration: isShown ? 0.28 : 0, ease: "easeOut" }}
                    className={`${isShown ? "block" : "hidden"} w-full bg-white rounded-xl shadow-xl border border-[#EAEAEA] overflow-hidden select-none touch-pan-y`}
                  >
                    {card ? (
                      <InstagramCardPreview
                        post={getPlatformPost("instagram")}
                        handle={card.handle}
                        url={card.url}
                        image={card.image}
                        avatar={card.avatar}
                        imageAlt={card.imageAlt}
                        avatarAlt={card.avatarAlt}
                        likes={card.likes}
                        caption={card.caption}
                        totalCards={totalInstaCards}
                        currentCardIndex={idx}
                        onClose={() =>
                          setDismissedPlatforms((prev) => ({
                            ...prev,
                            instagram: true,
                          }))
                        }
                      />
                    ) : (
                      <PlatformCardPreview
                        platform={platform}
                        post={getPlatformPost(platform)}
                        onClose={() =>
                          setDismissedPlatforms((prev) => ({
                            ...prev,
                            [platform]: true,
                          }))
                        }
                      />
                    )}
                  </motion.div>
                );
              })
            )}

            {/* DOTS PAGINATION: Positioned Below the Card */}
            {activePlatform === "instagram" && isCardVisible && !dismissedPlatforms["instagram"] && totalInstaCards > 1 && (
              <div className="flex items-center justify-center gap-2 pt-1 pb-1">
                {instagramCards.map((item, idx) => (
                  <button
                    key={`dot-${idx}`}
                    type="button"
                    onClick={() => {
                      if (userResumeTimeoutRef.current) clearTimeout(userResumeTimeoutRef.current);
                      setIsUserInteracting(true);
                      setMobileSlideDirection(idx > mobileInstaIndex ? 1 : -1);
                      setMobileInstaIndex(idx);
                      userResumeTimeoutRef.current = setTimeout(() => {
                        setIsUserInteracting(false);
                      }, 4000);
                    }}
                    aria-label={`Go to Instagram slide ${idx + 1} (${item.handle})`}
                    className={`transition-all duration-300 rounded-full cursor-pointer touch-manipulation outline-none focus:outline-none ${
                      mobileInstaIndex === idx
                        ? "w-6 h-2 bg-[#1E5A78] rounded-full shadow-xs"
                        : "w-2 h-2 bg-slate-300 hover:bg-slate-400 rounded-full"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── 2. DESKTOP VIEW (>= 1024px): 13x7 Pixel Canvas with Exact 1:1 Equal Squares & Sharp Corners ── */}
        <div className="hidden lg:block w-full">
          {/* aspect-[13/7] guarantees every grid cell in 13 cols x 7 rows is a mathematically equal 1:1 square! */}
          <div className="relative mx-auto w-full max-w-[1170px] aspect-[13/7]">
            {/* 2.1 CSS Grid Canvas (13 cols x 7 rows, 0px gap so squares connect flush) */}
            <div className="w-full h-full grid grid-cols-13 grid-rows-7 gap-0">
              {/* Scattered Translucent Subtle Background Sharp Square Tiles */}
              {SCATTERED_GRID_TILES.map(([row, col], idx) => (
                <div
                  key={`scattered-tile-${row}-${col}-${idx}`}
                  style={{
                    gridRowStart: row + 1,
                    gridColumnStart: col + 1,
                  }}
                  className="w-full h-full aspect-square bg-[#EEF2F5]/80 pointer-events-none select-none rounded-none"
                />
              ))}

              {/* Interactive Social Media Brand Cards at Exact Coordinates */}
              {SOCIAL_MEDIA_ICONS.map((item) => {
                const isActive = activePlatform === item.key;
                const LogoComp = item.logo;

                return (
                  <div
                    key={`social-card-${item.key}`}
                    data-social-icon
                    style={{
                      gridRowStart: item.row + 1,
                      gridColumnStart: item.col + 1,
                    }}
                    className="w-full h-full aspect-square relative z-20"
                  >
                    <motion.div
                      animate={{
                        scale: isActive ? 1.1 : 1,
                        y: isActive ? -3 : 0,
                      }}
                      whileHover={{
                        scale: 1.14,
                        y: -5,
                        transition: { duration: 0.2, ease: "easeOut" },
                      }}
                      transition={{ duration: 0.35, ease: "easeOut" }}
                      className="w-full h-full aspect-square"
                    >
                      <a
                        href={getPlatformPost(item.key).url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onMouseEnter={() => handleUserHoverStart(item.key)}
                        onMouseLeave={handleUserHoverEnd}
                        onClick={(e) => {
                          e.preventDefault();
                          handleUserHoverStart(item.key);
                        }}
                        className={`w-full h-full aspect-square rounded-none bg-white flex items-center justify-center transition-all duration-300 cursor-pointer outline-none focus:outline-none focus-visible:outline-none select-none border-0 ${
                          isActive
                            ? "shadow-[0_12px_28px_rgba(0,0,0,0.12)] ring-2 ring-[#1E5A78]/35 z-30"
                            : "shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:shadow-[0_8px_20px_rgba(0,0,0,0.08)] opacity-90 hover:opacity-100"
                        }`}
                        title={item.name}
                      >
                        <LogoComp />
                      </a>
                    </motion.div>
                  </div>
                );
              })}
            </div>

            {/* ── 3. Dedicated Platform Post Preview Cards ── */}
            {/* All cards stay mounted (hidden with visibility) so their images are ready before they open. */}

            {/* 3 DISTINCT INSTAGRAM POPUP CARDS: Left, Top, Right with individual closing */}
            {instagramCards.slice(0, 3).map((card, idx) => {
              const slot = DESKTOP_INSTA_SLOTS[idx] || DESKTOP_INSTA_SLOTS[0];
              const isShown =
                isCardVisible && activePlatform === "instagram" && !dismissedInstaCards[idx];
              return (
                <motion.div
                  key={`desktop-insta-card-${card.id || card.handle || idx}`}
                  initial={{ ...slot.initial, visibility: "hidden" }}
                  animate={
                    isShown
                      ? { ...slot.animate, visibility: "visible" }
                      : { ...slot.initial, ...slot.exit, visibility: "hidden" }
                  }
                  whileHover={{ scale: 1.04, zIndex: 70 }}
                  transition={{
                    duration: 0.28,
                    delay: isShown ? slot.delay : 0,
                    ease: "easeOut",
                  }}
                  onMouseEnter={() => {
                    if (userResumeTimeoutRef.current)
                      clearTimeout(userResumeTimeoutRef.current);
                    setIsUserInteracting(true);
                  }}
                  onMouseLeave={handleUserHoverEnd}
                  data-social-card
                  style={slot.style as React.CSSProperties}
                  className={`absolute z-[60] w-[21.5%] min-w-[210px] max-w-[260px] bg-white rounded-xl ${slot.shadow} border border-[#EAEAEA] overflow-hidden transition-shadow ${isShown ? "" : "pointer-events-none"}`}
                >
                  <InstagramCardPreview
                    post={getPlatformPost("instagram")}
                    handle={card.handle}
                    url={card.url}
                    image={card.image}
                    avatar={card.avatar}
                    imageAlt={card.imageAlt}
                    avatarAlt={card.avatarAlt}
                    likes={card.likes}
                    caption={card.caption}
                    totalCards={3}
                    currentCardIndex={idx}
                    onClose={() =>
                      setDismissedInstaCards((prev) => ({
                        ...prev,
                        [idx]: true,
                      }))
                    }
                  />
                </motion.div>
              );
            })}

            {/* SINGLE POPUP CARD FOR OTHER PLATFORMS */}
            {PLATFORM_CYCLE_ORDER.filter((platform) => platform !== "instagram").map((platform) => {
              const isShown =
                isCardVisible && activePlatform === platform && !dismissedPlatforms[platform];
              return (
                <motion.div
                  key={`desktop-${platform}`}
                  data-social-card
                  initial={{ opacity: 0, scale: 0.95, y: 6, visibility: "hidden" }}
                  animate={
                    isShown
                      ? { opacity: 1, scale: 1, y: 0, visibility: "visible" }
                      : { opacity: 0, scale: 0.95, y: 6, visibility: "hidden" }
                  }
                  transition={{ duration: 0.22, ease: "easeOut" }}
                  onMouseEnter={() => {
                    if (userResumeTimeoutRef.current)
                      clearTimeout(userResumeTimeoutRef.current);
                    setIsUserInteracting(true);
                  }}
                  onMouseLeave={handleUserHoverEnd}
                  style={{
                    top: DESKTOP_POPUP_POSITIONS[platform]?.top || "24%",
                    left: DESKTOP_POPUP_POSITIONS[platform]?.left || "0.5%",
                    width: DESKTOP_POPUP_POSITIONS[platform]?.width || "21.5%",
                    zIndex: 60,
                  }}
                  className={`absolute z-[60] w-[21.5%] min-w-[210px] max-w-[260px] bg-white rounded-xl shadow-[0_20px_45px_-12px_rgba(0,0,0,0.16)] border border-[#EAEAEA] overflow-hidden ${isShown ? "" : "pointer-events-none"}`}
                >
                  <PlatformCardPreview
                    platform={platform}
                    post={getPlatformPost(platform)}
                    onClose={() =>
                      setDismissedPlatforms((prev) => ({
                        ...prev,
                        [platform]: true,
                      }))
                    }
                  />
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
