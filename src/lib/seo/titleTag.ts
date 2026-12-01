/** HTML tags the admin can pick for the homepage intro title. */
export const TITLE_TAGS = ["h1", "h2", "h3", "h4", "h5", "h6", "p"] as const;

export type TitleTag = (typeof TITLE_TAGS)[number];

/** Falls back to H1 for content saved before the tag was selectable, or for unknown values. */
export function toTitleTag(value: unknown): TitleTag {
  return TITLE_TAGS.includes(value as TitleTag) ? (value as TitleTag) : "h1";
}
