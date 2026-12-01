import { shortShareId } from "@/lib/links/shortId";

/**
 * Short share links: /p/<page>            -> a page (project, service, portfolio...)
 *                    /p/<page>-<media>    -> a page with one item open in its lightbox
 *                    /p/<page>-<media>-<scope> -> same, for a specific gallery on the page
 *
 * Every part is a short hash of something that already exists (the page path, the item id,
 * the gallery scope), so nothing has to be stored: new projects and portfolio items work
 * the moment they are published, with no backfill.
 */

/** Gallery scopes used by the lightbox share links (see `shareScope` on the galleries). */
export const KNOWN_SHARE_SCOPES = [
  "work",
  "featured-work",
  "portfolio-all",
  "portfolio-videos",
  "portfolio-photography",
  "portfolio-ai-creatives",
  "portfolio-high-end",
];

export const SHORT_LINK_PREFIX = "/p/";

/** Builds the short link for the current page (and optionally one lightbox item). */
export function buildShortLink(opts: { pathname: string; itemId?: string | number | null; scope?: string }): string {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const pathname = opts.pathname.replace(/\/+$/, "") || "/";
  let code = shortShareId(pathname);
  if (opts.itemId !== undefined && opts.itemId !== null && opts.itemId !== "") {
    code += `-${shortShareId(opts.itemId)}`;
    if (opts.scope) code += `-${shortShareId(opts.scope)}`;
  }
  return `${origin}${SHORT_LINK_PREFIX}${code}`;
}

/** Splits a short code into its parts; returns null when it is malformed. */
export function parseShortCode(code: string): { page: string; media?: string; scope?: string } | null {
  if (!/^[a-z0-9]{1,13}(-[a-z0-9]{1,13}){0,2}$/.test(code)) return null;
  const [page, media, scope] = code.split("-");
  return { page, media, scope };
}

/** Finds the scope name a scope hash stands for. */
export function resolveScope(scopeHash?: string): string | undefined {
  if (!scopeHash) return undefined;
  return KNOWN_SHARE_SCOPES.find((s) => shortShareId(s) === scopeHash);
}
