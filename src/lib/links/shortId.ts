export const LIGHTBOX_SHARE_PARAM = "media";
/** Identifies which gallery on the page the link was copied from (pages can hold several). */
export const LIGHTBOX_SCOPE_PARAM = "from";

/**
 * Short, stable code for an item id (6-7 characters instead of ids like "bs-pg-105-1790308500323").
 * The same id always gives the same code, so a shared link can be matched back to its item.
 */
export function shortShareId(id: string | number): string {
  const s = String(id);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}
