"use client";

import { useState } from "react";
import { Check, Link2, Share2 } from "lucide-react";
import { copyTextToClipboard } from "@/lib/links/lightboxShare";
import { buildShortLink } from "@/lib/links/shortLinks";

// Copy-link and share buttons for a project page. Share uses the native share
// sheet when the device has one, otherwise it falls back to copying the link.
export default function ProjectShareButtons({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);

  const pageUrl = () => buildShortLink({ pathname: window.location.pathname });

  const flashCopied = () => {
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopy = async () => {
    if (await copyTextToClipboard(pageUrl())) flashCopied();
  };

  const handleShare = async () => {
    const url = pageUrl();
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title, url });
        return;
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
      }
    }
    if (await copyTextToClipboard(url)) flashCopied();
  };

  const btn =
    "inline-flex items-center gap-2 rounded-full border border-[#1E5A78] text-[#1E5A78] bg-transparent px-4 py-[6px] text-[15px] font-medium leading-none transition-colors hover:bg-[#1E5A78] hover:text-white cursor-pointer active:scale-95";

  return (
    <div className="flex items-center gap-2.5" role="group" aria-label="Share this project">
      <button type="button" onClick={handleCopy} className={btn} aria-label="Copy link to this project">
        {copied ? <Check size={16} /> : <Link2 size={16} />}
        <span>{copied ? "Copied" : "Copy link"}</span>
      </button>
      <button type="button" onClick={handleShare} className={btn} aria-label="Share this project">
        <Share2 size={16} />
        <span>Share</span>
      </button>
    </div>
  );
}
