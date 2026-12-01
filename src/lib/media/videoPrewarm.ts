/**
 * A Vimeo ".../external/<id>.m3u8" link answers with a redirect to its CDN, which costs about a second
 * before the player can even read the stream. Following it when the visitor hovers or touches a card
 * means the pop-up can start from the CDN address straight away.
 */

/** Kept short because the CDN address is signed and expires */
const TTL_MS = 5 * 60 * 1000;

const warmed = new Map<string, { at: number; finalUrl?: string }>();

export function prewarmVideo(url?: string): void {
  if (!url || typeof window === "undefined" || !/\.m3u8(\?|#|&|$)/i.test(url)) return;
  const existing = warmed.get(url);
  if (existing && Date.now() - existing.at < TTL_MS) return;

  const entry: { at: number; finalUrl?: string } = { at: Date.now() };
  warmed.set(url, entry);

  fetch(url)
    .then((res) => {
      if (!res.ok) throw new Error(String(res.status));
      entry.finalUrl = res.url;
      // Read the body so the connection is released for the player to reuse
      return res.text();
    })
    .catch(() => warmed.delete(url));
}

/** The resolved CDN address if this link was warmed recently, otherwise the link itself */
export function getPrewarmedUrl(url: string): string {
  const entry = warmed.get(url);
  return entry?.finalUrl && Date.now() - entry.at < TTL_MS ? entry.finalUrl : url;
}

/** Forget a warmed address, e.g. after it failed to load */
export function dropPrewarmedUrl(url: string): void {
  warmed.delete(url);
}
