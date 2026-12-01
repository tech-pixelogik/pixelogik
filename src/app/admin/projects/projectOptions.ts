// Dropdown choices offered for a project's Category field.
// Services choices are loaded dynamically from the Services page (/admin/services).
export interface ProjectOptions {
  categories: string[];
  services?: string[];
}

export const DEFAULT_CATEGORY_OPTIONS = [
  "Projects",
  "Productions",
  "Events",
  "Exhibitions",
  "Documentary",
  "Ai Creatives",
  "Commercial",
  "Corporate",
];

// Starting list for a project's Services dropdown. It is a standalone copy: it is NOT linked to the
// main Services page, so editing services there never changes these (and vice versa).
export const DEFAULT_PROJECT_SERVICE_OPTIONS = [
  "Video Production in UAE",
  "Commercial Photography in UAE",
  "Commercial Productions in UAE",
  "Events & Exhibitions in UAE",
  "Live Streaming in Abu Dhabi",
  "Post Production in Abu Dhabi",
  "Podcast Production in Abu Dhabi",
  "Motion Graphics & Animation",
  "Social Media Content Creation in UAE",
  "AI Visual Production in Abu Dhabi",
];

const decodeEntities = (s: string) =>
  s
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/ /g, " ")
    .replace(/\s+/g, " ");

const stripTags = (s: string) => decodeEntities((s || "").replace(/<[^>]*>?/gm, "")).trim();

// Service names taken from the Services page: exactly one option per service, using the title
// exactly as saved in the database (only stray HTML tags / &nbsp; are cleaned out),
// e.g. "Video Production in UAE".
export function deriveServiceOptions(
  items: { titlePrimary?: string; titleSecondary?: string; shortTitle?: string }[]
): string[] {
  const options = new Map<string, string>();
  items.forEach((item) => {
    // A service's title is its primary title plus the optional secondary part (e.g. "in UAE")
    const title =
      `${stripTags(item.titlePrimary || "")} ${stripTags(item.titleSecondary || "")}`.trim() ||
      stripTags(item.shortTitle || "");
    if (!title) return;
    const key = title.toLowerCase();
    if (!options.has(key)) options.set(key, title);
  });
  return Array.from(options.values());
}

// A project can have several services. They are stored in one text field, joined with ", ".
export const SERVICE_SEPARATOR = ", ";

export function joinServiceList(list: string[]): string {
  return list.map((s) => s.trim()).filter(Boolean).join(SERVICE_SEPARATOR);
}

// Splits the stored text back into services. Known service titles are matched first (so a title that
// itself contains a comma stays whole); anything left over (e.g. an old title that no longer exists)
// is split on commas so it can still be shown and removed.
export function parseServiceList(value: string, knownOptions: string[]): string[] {
  let rest = stripTags(value || "");
  if (!rest) return [];
  const found: { index: number; text: string }[] = [];
  [...knownOptions]
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .forEach((opt) => {
      const index = rest.indexOf(opt);
      if (index >= 0) {
        found.push({ index, text: opt });
        rest = rest.slice(0, index) + "\u0000".repeat(opt.length) + rest.slice(index + opt.length);
      }
    });
  let cursor = 0;
  rest.split("\u0000").forEach((segment) => {
    segment.split(/\s*,\s*/).forEach((part) => {
      const text = part.trim();
      if (text) found.push({ index: cursor + segment.indexOf(part), text });
    });
    cursor += segment.length + 1;
  });
  return found.sort((a, b) => a.index - b.index).map((f) => f.text);
}

export function cleanOptionList(list: unknown): string[] {
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of list) {
    const v = typeof raw === "string" ? stripTags(raw) : "";
    const key = v.toLowerCase();
    if (v && !seen.has(key)) {
      seen.add(key);
      out.push(v);
    }
  }
  return out;
}
