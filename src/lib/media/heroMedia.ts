import { getVimeoPlayback, VimeoPlaybackData } from "@/lib/media/vimeo";

export const DEFAULT_ABOUT_HERO_VIDEO = "/videos/hero-bg.mp4";
export const DEFAULT_SERVICES_HERO_VIDEO = "https://vimeo.com/1192975907";

export interface HeroMedia {
  videoUrl: string;
  playback: VimeoPlaybackData | null;
  poster?: string;
}

/**
 * Resolves the hero video, its Vimeo playback info and the poster thumbnail exactly the way the
 * About / Services pages render it, so the homepage can preload the very same poster URL.
 */
export async function getHeroMedia(hero: any, defaultVideoUrl: string): Promise<HeroMedia> {
  const videoUrl = hero?.videoUrl || defaultVideoUrl;
  const playback = await getVimeoPlayback(videoUrl);
  const poster =
    hero?.poster || hero?.heroPoster || hero?.heroImg || hero?.posterUrl || hero?.imageUrl || playback?.posterUrl || undefined;
  return { videoUrl, playback, poster };
}
