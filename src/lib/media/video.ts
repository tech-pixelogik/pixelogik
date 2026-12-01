/**
 * Universal Video Source Resolver
 * Identifies whether a video URL/path is:
 * 1. YouTube video (standard, youtu.be, embed, shorts, live, timestamped)
 * 2. Vimeo video (standard, player.vimeo.com, channels, showcases, privacy hashes)
 * 3. Project video (/videos/..., public/..., /high/..., /vid/..., local files)
 * 4. Direct video stream (remote .mp4, .webm, etc.)
 */

export type VideoSourceType = "youtube" | "vimeo" | "instagram" | "project" | "direct" | "unknown";

export interface VideoSourceInfo {
  type: VideoSourceType;
  raw: string;
  normalizedUrl: string;
  videoId?: string;
  vimeoHash?: string;
  embedUrl: string;
  backgroundEmbedUrl: string;
  interactiveEmbedUrl: string;
  thumbnailUrl?: string;
  label: string;
  isIframe: boolean;
  badge: {
    label: string;
    bg: string;
    text: string;
    border: string;
  };
}

/**
 * Normalizes local project paths (e.g. "public/videos/hero.mp4" -> "/videos/hero.mp4", "videos/hero.mp4" -> "/videos/hero.mp4")
 */
export function normalizeProjectPath(path: string): string {
  if (!path) return "";
  let clean = path.trim().replace(/\\/g, "/");

  // Remove leading "public/" if pasted directly from project folder
  if (clean.toLowerCase().startsWith("public/")) {
    clean = "/" + clean.slice(7);
  } else if (!clean.startsWith("/") && !clean.startsWith("http://") && !clean.startsWith("https://") && !clean.startsWith("blob:")) {
    // If it looks like a local folder path, ensure leading slash
    clean = "/" + clean;
  }
  return clean;
}

/**
 * Resolves any video URL or path to a structured VideoSourceInfo object
 */
export function resolveVideoSource(rawUrl?: string): VideoSourceInfo {
  let raw = (rawUrl || "").trim();

  // If user pasted an entire <iframe> embed code snippet, extract the src URL
  const iframeSrcMatch = raw.match(/<iframe[^>]+src=["']([^"']+)["']/i);
  if (iframeSrcMatch && iframeSrcMatch[1]) {
    raw = iframeSrcMatch[1].trim();
  } else {
    raw = raw.replace(/<[^>]*>/g, "").trim();
  }

  const isPlaceholderDummy =
    !raw ||
    raw === "/videos/hero-bg.mp4" ||
    raw === "/videos/vid2.mp4" ||
    raw.startsWith("/vid/video-");

  if (isPlaceholderDummy) {
    return {
      type: "vimeo",
      raw: "",
      normalizedUrl: "https://vimeo.com/1192975907",
      videoId: "1192975907",
      embedUrl: "https://player.vimeo.com/video/1192975907",
      backgroundEmbedUrl: "https://player.vimeo.com/video/1192975907?background=1&autoplay=1&muted=1&loop=1&autopause=0&playsinline=1&dnt=1&quality=auto",
      interactiveEmbedUrl: "https://player.vimeo.com/video/1192975907?autoplay=1&controls=1&byline=0&title=0&dnt=1&autopause=0&playsinline=1&quality=auto",
      thumbnailUrl: "https://i.vimeocdn.com/video/2158354916-cbcd49b457f168b58f00016b18c41e80f4943cd7ccc3142cff8d50443db4ac84-d_1920x1080?region=us",
      label: "Vimeo Video",
      isIframe: true,
      badge: {
        label: "Vimeo Video",
        bg: "bg-sky-50",
        text: "text-sky-700",
        border: "border-sky-200",
      },
    };
  }

  // 1. Check Direct Remote Video Stream FIRST (Vimeo progressive_redirect, direct MP4, webm, HLS stream)
  const isHttp = raw.startsWith("http://") || raw.startsWith("https://") || raw.startsWith("//");
  const isDirectVimeoProgressive = raw.includes("player.vimeo.com/progressive_redirect/") || raw.includes("player.vimeo.com/external/");
  const isDirectVideoExt = isDirectVimeoProgressive || /\.(mp4|webm|ogg|mov|m4v|m3u8)(\?.*)?$/i.test(raw) || raw.includes(".mp4?") || raw.includes(".webm?");

  if (isHttp && isDirectVideoExt) {
    return {
      type: "direct",
      raw,
      normalizedUrl: raw,
      embedUrl: raw,
      backgroundEmbedUrl: raw,
      interactiveEmbedUrl: raw,
      label: "Direct Video Stream",
      isIframe: false,
      badge: {
        label: raw.includes(".m3u8") ? "HLS Stream (.m3u8)" : "Direct Stream (.mp4)",
        bg: "bg-indigo-50",
        text: "text-indigo-700",
        border: "border-indigo-200",
      },
    };
  }

  // 2. Check YouTube
  // Matches:
  // - https://www.youtube.com/watch?v=VIDEO_ID
  // - https://m.youtube.com/watch?v=VIDEO_ID
  // - https://youtu.be/VIDEO_ID
  // - https://www.youtube.com/embed/VIDEO_ID
  // - https://www.youtube.com/shorts/VIDEO_ID
  // - https://www.youtube.com/v/VIDEO_ID
  // - youtube.com/watch?v=VIDEO_ID
  const youtubeRegex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?|shorts|live)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i;
  const ytMatch = raw.match(youtubeRegex);

  if (ytMatch && ytMatch[1]) {
    const videoId = ytMatch[1];
    return {
      type: "youtube",
      raw,
      normalizedUrl: `https://www.youtube.com/watch?v=${videoId}`,
      videoId,
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
      backgroundEmbedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&mute=1&loop=1&playlist=${videoId}&controls=0&showinfo=0&rel=0&iv_load_policy=3&modestbranding=1&disablekb=1&playsinline=1&enablejsapi=1`,
      interactiveEmbedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&controls=1&rel=0&playsinline=1`,
      thumbnailUrl: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
      label: "YouTube Video",
      isIframe: true,
      badge: {
        label: "YouTube Video",
        bg: "bg-red-50",
        text: "text-red-700",
        border: "border-red-200",
      },
    };
  }

  // 3. Check Instagram Reel / Post / TV
  // Matches:
  // - https://www.instagram.com/reel/C3x9.../
  // - https://www.instagram.com/p/C3x9.../
  // - https://www.instagram.com/tv/C3x9.../
  // - https://instagram.com/reel/C3x9...
  // - https://www.instagram.com/share/reel/C3x9...
  const instagramRegex = /(?:instagram\.com|instagr\.am)\/(?:(?:share\/)?(?:reel|reels|p|tv))\s*\/([a-zA-Z0-9_.-]+)/i;
  const igMatch = raw.match(instagramRegex);

  if (igMatch && igMatch[1]) {
    const shortcode = igMatch[1];
    const isReel = raw.toLowerCase().includes("reel");
    const embedBase = isReel
      ? `https://www.instagram.com/reel/${shortcode}/embed/`
      : `https://www.instagram.com/p/${shortcode}/embed/`;
    return {
      type: "instagram",
      raw,
      normalizedUrl: isReel ? `https://www.instagram.com/reel/${shortcode}/` : `https://www.instagram.com/p/${shortcode}/`,
      videoId: shortcode,
      embedUrl: embedBase,
      backgroundEmbedUrl: embedBase,
      interactiveEmbedUrl: embedBase,
      label: "Instagram Reel",
      isIframe: true,
      badge: {
        label: "Instagram Reel",
        bg: "bg-pink-50",
        text: "text-pink-700",
        border: "border-pink-200",
      },
    };
  }

  // 4. Check Vimeo Standard Iframe Embed or Direct Vimeo ID
  // Matches:
  // - Pure ID: 123456789
  // - https://vimeo.com/123456789
  // - https://vimeo.com/123456789/abcdef123
  // - https://player.vimeo.com/video/123456789
  // - https://player.vimeo.com/video/123456789?h=abcdef123
  // - https://vimeo.com/manage/videos/123456789
  // - https://vimeo.com/channels/.../123456789
  // - https://vimeo.com/groups/.../videos/123456789
  const cleanRaw = raw.replace(/^#|^id:\s*/i, "").trim();
  const isPureVimeoId = /^\d{6,12}$/.test(cleanRaw);
  const vimeoRegex = /(?:vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/[^\/]*\/videos\/|album\/(?:\d+\/)?video\/|video\/|manage\/videos\/|showcase\/(?:\d+\/)?video\/|)(\d+)(?:\/([a-zA-Z0-9]+))?|player\.vimeo\.com\/video\/(\d+)(?:\?.*h=([a-zA-Z0-9]+))?)/i;
  const vimeoMatch = !isPureVimeoId ? raw.match(vimeoRegex) : null;

  if (isPureVimeoId || vimeoMatch) {
    const videoId = isPureVimeoId ? cleanRaw : (vimeoMatch![1] || vimeoMatch![3]);
    const hash = !isPureVimeoId && vimeoMatch ? (vimeoMatch[2] || vimeoMatch[4]) : undefined;
    const hashParam = hash ? `&h=${hash}` : "";
    const hashQuery = hash ? `?h=${hash}` : "";

    return {
      type: "vimeo",
      raw,
      normalizedUrl: `https://vimeo.com/${videoId}${hash ? `/${hash}` : ""}`,
      videoId,
      vimeoHash: hash,
      embedUrl: `https://player.vimeo.com/video/${videoId}${hashQuery}`,
      backgroundEmbedUrl: `https://player.vimeo.com/video/${videoId}?background=1&autoplay=1&muted=1&loop=1&autopause=0&playsinline=1&dnt=1&quality=auto${hashParam}`,
      interactiveEmbedUrl: `https://player.vimeo.com/video/${videoId}?autoplay=1&controls=1&byline=0&title=0&dnt=1&autopause=0&playsinline=1&quality=auto${hashParam}`,
      thumbnailUrl: `https://vumbnail.com/${videoId}.jpg`,
      label: "Vimeo Video",
      isIframe: true,
      badge: {
        label: "Vimeo Video",
        bg: "bg-sky-50",
        text: "text-sky-700",
        border: "border-sky-200",
      },
    };
  }

  // 4. Project Video Folder Path
  const normalizedProjectUrl = normalizeProjectPath(raw);
  const isKnownProjectFolder =
    normalizedProjectUrl.startsWith("/videos/") ||
    normalizedProjectUrl.startsWith("/high/") ||
    normalizedProjectUrl.startsWith("/vid/") ||
    isDirectVideoExt;

  if (isKnownProjectFolder) {
    return {
      type: "project",
      raw,
      normalizedUrl: normalizedProjectUrl,
      embedUrl: normalizedProjectUrl,
      backgroundEmbedUrl: normalizedProjectUrl,
      interactiveEmbedUrl: normalizedProjectUrl,
      label: "Project Video",
      isIframe: false,
      badge: {
        label: "Project Video",
        bg: "bg-emerald-50",
        text: "text-emerald-700",
        border: "border-emerald-200",
      },
    };
  }

  // Fallback direct URL if it looks like a video
  if (isDirectVideoExt) {
    return {
      type: "direct",
      raw,
      normalizedUrl: raw,
      embedUrl: raw,
      backgroundEmbedUrl: raw,
      interactiveEmbedUrl: raw,
      label: "Direct Video Stream",
      isIframe: false,
      badge: {
        label: "Video Stream",
        bg: "bg-indigo-50",
        text: "text-indigo-700",
        border: "border-indigo-200",
      },
    };
  }

  return {
    type: "unknown",
    raw,
    normalizedUrl: raw,
    embedUrl: raw,
    backgroundEmbedUrl: raw,
    interactiveEmbedUrl: raw,
    label: "Media",
    isIframe: false,
    badge: {
      label: "Media",
      bg: "bg-zinc-100",
      text: "text-zinc-700",
      border: "border-zinc-200",
    },
  };
}

/**
 * Checks whether a given string is any form of video (YouTube, Vimeo, Project, or Direct stream)
 */
export function isVideoSource(url?: string): boolean {
  if (!url) return false;
  const clean = url.trim().toLowerCase();
  if (clean.startsWith("data:image/")) return false;
  if (
    (clean.includes("instagram.com") || clean.includes("instagr.am")) &&
    (/(?:reel|reels|p|tv)\/([a-zA-Z0-9_.-]+)/i.test(clean))
  ) {
    return true;
  }
  if (clean.includes("youtube.com") || clean.includes("youtu.be") || clean.includes("vimeo.com") || /^\d{6,12}$/.test(clean)) return true;
  if (/\.(mp4|webm|ogg|mov|m4v|m3u8)(\?.*)?$/i.test(clean)) return true;
  if (clean.startsWith("/videos/") || clean.startsWith("/vid/") || clean.startsWith("/high/")) return true;
  return false;
}

/**
 * Checks whether a given string is a direct video file (MP4, WebM, local path) that can be loaded into an HTML5 <video> tag.
 * Excludes YouTube, Vimeo IDs/URLs, etc. which cannot be loaded directly into <video src="...">.
 */
export function isDirectVideoFile(url?: string): boolean {
  if (!url) return false;
  const clean = url.trim().toLowerCase();
  if (/^\d{6,12}$/.test(clean)) return false;
  if (clean.includes("youtube.com") || clean.includes("youtu.be") || clean.includes("vimeo.com")) return false;
  if (clean.includes(".m3u8")) return false;
  if (/\.(mp4|webm|ogg|mov|m4v)(\?.*)?$/i.test(clean)) return true;
  if (clean.startsWith("/videos/") || clean.startsWith("/vid/") || clean.startsWith("/high/") || clean.startsWith("public/videos/")) return true;
  return false;
}

/**
 * Checks whether a given string is an image file URL
 */
export function isImageSource(url?: string): boolean {
  if (!url) return false;
  if (isVideoSource(url)) return false;
  const clean = url.trim().toLowerCase();
  if (clean.startsWith("data:image/")) return true;
  if (/\.(jpg|jpeg|png|webp|gif|svg|avif|bmp|tiff)(\?.*)?$/i.test(clean)) return true;
  if (clean.includes("/img/") || clean.includes("/ai/") || clean.includes("/images/") || clean.includes("/photos/") || clean.includes("/uploads/")) return true;
  if (clean.includes("images.unsplash.com") || clean.includes("photo-") || clean.includes("image-") || clean.startsWith("http://") || clean.startsWith("https://")) {
    return true;
  }
  return false;
}

/**
 * Resolves an item's media sources into clean isVideo, videoUrl, and imageUrl.
 * Handles cases where image URLs were mistakenly placed into videoUrl, or video URLs into image,
 * or relative/local path variations.
 */
export function resolveItemMedia(item?: {
  id?: string | number;
  title?: string;
  image?: string;
  videoUrl?: string;
}): {
  isVideo: boolean;
  videoUrl: string;
  imageUrl: string;
} {
  let rawImg = (item?.image || "").trim();
  let rawVid = (item?.videoUrl || "").trim();

  // If rawImg is actually a video and rawVid is empty
  if (rawImg && isVideoSource(rawImg) && !rawVid) {
    rawVid = rawImg;
    rawImg = "";
  }

  // If rawVid is actually an image and not a video
  if (rawVid && (isImageSource(rawVid) || !isVideoSource(rawVid))) {
    if (!rawImg) rawImg = rawVid;
    rawVid = "";
  }

  const isVideo = Boolean(rawVid && isVideoSource(rawVid));

  return {
    isVideo,
    videoUrl: isVideo ? rawVid : "",
    imageUrl: rawImg,
  };
}


