/**
 * Server-side guard against storing base64 (data:) images or videos in
 * page_content. Media must be uploaded to Firebase Storage first and only the
 * URL saved; inline data URLs bloat every page load and save.
 */

const INLINE_MEDIA = /data:(image|video)\//i;

/** Returns the JSON path of the first inline data: image/video in `content`, or null. */
export function findInlineMedia(content: unknown, path = ""): string | null {
  if (typeof content === "string") {
    return INLINE_MEDIA.test(content) ? path || "(root)" : null;
  }
  if (Array.isArray(content)) {
    for (let i = 0; i < content.length; i++) {
      const found = findInlineMedia(content[i], `${path}[${i}]`);
      if (found) return found;
    }
    return null;
  }
  if (content && typeof content === "object") {
    for (const [key, value] of Object.entries(content)) {
      const found = findInlineMedia(value, path ? `${path}.${key}` : key);
      if (found) return found;
    }
  }
  return null;
}

/** Error message for a save rejected by the guard, or null when `content` is clean. */
export function inlineMediaError(content: unknown): string | null {
  const path = findInlineMedia(content);
  if (!path) return null;
  console.error(`Rejected save: inline base64 media at "${path}"`);
  return `An image at "${path}" wasn't uploaded (it is still embedded as base64). Please re-upload or re-capture it and save again.`;
}
