const plain = (v: unknown): string =>
  (typeof v === "string" ? v : "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

/**
 * A spacer milestone whose subtitle and story are empty or just the word "Blank".
 * It carries no content, so it is hidden in the admin list and skipped on the About timeline.
 */
export function isPlaceholderMilestone(m: any): boolean {
  if (!m) return true;
  const isEmptyish = (s: string) => s === "" || s === "blank";
  const content = Array.isArray(m.content) ? m.content.map(plain).join(" ").trim() : plain(m.content);
  return isEmptyish(plain(m.subtitle)) && isEmptyish(content);
}

export function withoutPlaceholderMilestones<T>(items: T[]): T[] {
  return items.filter((m) => !isPlaceholderMilestone(m));
}
