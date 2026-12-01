import { useEffect } from "react";
import { shortShareId } from "@/lib/links/shortId";

export { shortShareId };

export { LIGHTBOX_SHARE_PARAM, LIGHTBOX_SCOPE_PARAM } from "@/lib/links/shortId";
import { LIGHTBOX_SHARE_PARAM, LIGHTBOX_SCOPE_PARAM } from "@/lib/links/shortId";

/**
 * Builds a link to the current page that reopens the given item in the lightbox.
 * `scope` names the gallery (usually its section id) so only that gallery reacts.
 */
export function buildLightboxShareUrl(id: string | number, scope?: string): string {
  const url = new URL(window.location.href);
  url.hash = "";
  url.searchParams.set(LIGHTBOX_SHARE_PARAM, shortShareId(id));
  if (scope) url.searchParams.set(LIGHTBOX_SCOPE_PARAM, scope);
  else url.searchParams.delete(LIGHTBOX_SCOPE_PARAM);
  return url.toString();
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to legacy path
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

/** Removes the share params from the address bar (used when the lightbox closes). */
export function clearLightboxShareParam() {
  const url = new URL(window.location.href);
  if (!url.searchParams.has(LIGHTBOX_SHARE_PARAM) && !url.searchParams.has(LIGHTBOX_SCOPE_PARAM)) return;
  url.searchParams.delete(LIGHTBOX_SHARE_PARAM);
  url.searchParams.delete(LIGHTBOX_SCOPE_PARAM);
  window.history.replaceState(window.history.state, "", url.toString());
}

/**
 * Opens the lightbox on first load when the URL carries ?media=<id> (and a matching ?from=<scope>).
 * `onFound` receives the index of the matching item.
 */
export function useLightboxDeepLink(
  items: { id?: string | number }[],
  onFound: (index: number) => void,
  scope?: string
) {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const media = params.get(LIGHTBOX_SHARE_PARAM);
    if (!media) return;
    if ((params.get(LIGHTBOX_SCOPE_PARAM) ?? undefined) !== scope) return;
    // Matches the short code, and still the full id so links copied earlier keep working
    const index = items.findIndex(
      (item) => item.id !== undefined && (String(item.id) === media || shortShareId(item.id) === media)
    );
    if (index === -1) return;
    onFound(index);
    // Run once on mount; items arrive as server props.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
