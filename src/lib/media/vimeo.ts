export interface VimeoPlaybackData {
  videoId: string;
  hlsUrl: string | null;
  /** Media playlist of the highest-resolution HLS variant (lets any player, incl. native Safari/iOS, lock to the top quality) */
  hlsTopVariantUrl?: string | null;
  hlsTopWidth?: number;
  hlsTopHeight?: number;
  mp4Url: string | null;
  allMp4s: Array<{ rendition: string; link: string; width?: number; height?: number }>;
  posterUrl: string | null;
  title?: string;
  duration?: number;
  expiresAt: number;
}

// In-memory cache for SSR calls and API route calls
const serverMemoryCache = new Map<string, VimeoPlaybackData>();

export function extractVimeoId(input?: string): string | null {
  if (!input) return null;
  const clean = input.trim().replace(/^#|^id:\s*/i, "").trim();

  // Pure numeric ID (e.g. "1229589744" or "1192975907")
  if (/^\d{6,12}$/.test(clean)) {
    return clean;
  }

  // Vimeo URLs
  const match = clean.match(
    /(?:vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/[^\/]*\/videos\/|album\/(?:\d+\/)?video\/|video\/|manage\/videos\/|showcase\/(?:\d+\/)?video\/|)(\d+)|player\.vimeo\.com\/video\/(\d+))/i
  );
  if (match) {
    return match[1] || match[2] || null;
  }

  const digitsMatch = clean.match(/\b\d{6,12}\b/);
  return digitsMatch ? digitsMatch[0] : null;
}

/**
 * Parses an HLS master playlist and returns the highest-resolution video variant
 * (ties broken by bandwidth) as an absolute media-playlist URL.
 */
async function resolveTopHlsVariant(
  masterUrl: string
): Promise<{ url: string; width: number; height: number } | null> {
  try {
    const res = await fetch(masterUrl, { cache: "no-store", signal: AbortSignal.timeout(6000) });
    if (!res.ok) return null;
    const text = await res.text();
    const lines = text.split(/\r?\n/);

    let best: { url: string; width: number; height: number; bandwidth: number } | null = null;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line.startsWith("#EXT-X-STREAM-INF:")) continue;

      const resolution = line.match(/RESOLUTION=(\d+)x(\d+)/i);
      const bandwidth = parseInt(line.match(/(?:^|[,:])BANDWIDTH=(\d+)/i)?.[1] || "0", 10);
      const width = resolution ? parseInt(resolution[1], 10) : 0;
      const height = resolution ? parseInt(resolution[2], 10) : 0;

      // The variant URI is the next non-empty, non-comment line
      let uri = "";
      for (let j = i + 1; j < lines.length; j++) {
        const next = lines[j].trim();
        if (next && !next.startsWith("#")) {
          uri = next;
          break;
        }
      }
      if (!uri) continue;

      let absolute: string;
      try {
        absolute = new URL(uri, masterUrl).toString();
      } catch {
        continue;
      }

      if (!best || height > best.height || (height === best.height && bandwidth > best.bandwidth)) {
        best = { url: absolute, width, height, bandwidth };
      }
    }
    return best ? { url: best.url, width: best.width, height: best.height } : null;
  } catch {
    return null;
  }
}

/**
 * Server-Side Prefetch:
 * Fetches adaptive HLS stream, 1080p MP4 fallback, and high-res poster from Vimeo API.
 * Uses in-memory caching and Next.js fetch revalidation.
 */
export async function getVimeoPlayback(videoIdOrUrl?: string): Promise<VimeoPlaybackData | null> {
  if (!videoIdOrUrl) return null;

  const videoId = extractVimeoId(videoIdOrUrl);
  if (!videoId) return null;

  const token = process.env.VIMEO_ACCESS_TOKEN;
  if (!token) {
    return null;
  }

  const now = Date.now();

  // 1. Check in-memory cache (refresh 5 mins before expiration)
  const cached = serverMemoryCache.get(videoId);
  if (cached && now < cached.expiresAt - 5 * 60 * 1000) {
    return cached;
  }

  try {
    const vimeoUrl = `https://api.vimeo.com/videos/${videoId}?fields=play,pictures,name,duration`;
    const res = await fetch(vimeoUrl, {
      method: "GET",
      headers: {
        Authorization: `bearer ${token.trim()}`,
        Accept: "application/vnd.vimeo.*+json;version=3.4",
      },
      next: { revalidate: 300 }, // Cache server-side fetch for 5 minutes
    });

    if (!res.ok) {
      return null;
    }

    const data = await res.json();
    const play = data.play;
    if (!play) {
      return null;
    }

    // HLS Stream link (.m3u8)
    const hlsUrl: string | null = play.hls?.link || null;

    // Progressive MP4 files
    const progressive: any[] = Array.isArray(play.progressive) ? play.progressive : [];
    const formattedMp4s = progressive.map((item) => ({
      rendition: item.rendition || `${item.height || 0}p`,
      link: item.link,
      width: item.width,
      height: item.height,
    }));

    // Find 1080p fallback or best available
    const preferred1080p = formattedMp4s.find(
      (p) => p.rendition === "1080p" || p.height === 1080
    );
    const preferred720p = formattedMp4s.find(
      (p) => p.rendition === "720p" || p.height === 720
    );
    const bestMp4 = preferred1080p || preferred720p || formattedMp4s[0] || null;
    const mp4Url: string | null = bestMp4 ? bestMp4.link : null;

    // Poster thumbnail
    let posterUrl: string | null = null;
    if (data.pictures?.base_link) {
      posterUrl = `${data.pictures.base_link}_1920x1080`;
    } else if (Array.isArray(data.pictures?.sizes) && data.pictures.sizes.length > 0) {
      const largest = data.pictures.sizes[data.pictures.sizes.length - 1];
      posterUrl = largest.link || null;
    }

    // Highest-quality HLS variant (used for full-resolution frame capture)
    const topVariant = hlsUrl ? await resolveTopHlsVariant(hlsUrl) : null;

    // Expiry timestamp
    let expiresAt = now + 45 * 60 * 1000;
    if (play.hls?.link_expiration_time) {
      const parsedExp = new Date(play.hls.link_expiration_time).getTime();
      if (!isNaN(parsedExp) && parsedExp > now) {
        expiresAt = parsedExp;
      }
    }

    const result: VimeoPlaybackData = {
      videoId,
      hlsUrl,
      hlsTopVariantUrl: topVariant?.url ?? null,
      hlsTopWidth: topVariant?.width,
      hlsTopHeight: topVariant?.height,
      mp4Url,
      allMp4s: formattedMp4s,
      posterUrl,
      title: data.name || undefined,
      duration: data.duration || undefined,
      expiresAt,
    };

    serverMemoryCache.set(videoId, result);
    return result;
  } catch (err) {
    console.error("Vimeo playback prefetch error:", err);
    return null;
  }
}
