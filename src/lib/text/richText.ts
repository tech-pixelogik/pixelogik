/**
 * Universal Rich Text Utility
 * Ensures that formatting from the rich text editor (Enter/newlines, Tab indentation,
 * Bullet pointers/lists, colors, highlights, links, spacing, and symbols) renders faithfully
 * across the website without displaying raw HTML tags, entities, or escaped symbols.
 */

/**
 * Removes junk inline styles that get carried along when styled web content is pasted into the
 * editor: Tailwind `--tw-*` custom-property dumps (and any style attribute left empty by that).
 */
function stripPastedStyleJunk(html: string): string {
  return html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<meta\b[^>]*>/gi, "")
    .replace(/mso-[\w-]+\s*:[^;"']*;?\s*/gi, "")
    .replace(/--tw-[\w-]+\s*:[^;"']*;?\s*/g, "")
    .replace(/\s+style=(?:"\s*"|'\s*')/gi, "");
}

/**
 * Removes inline `font-size` declarations so text inherits the size of the slot it sits in
 * (used for headings where a pasted font-size would otherwise shrink part of the title).
 */
export function stripInlineFontSize(html: string | undefined | null): string {
  if (!html || typeof html !== "string") return "";
  return stripPastedStyleJunk(html)
    .replace(/font-size\s*:[^;"']*;?\s*/gi, "")
    .replace(/\s+style=(?:"\s*"|'\s*')/gi, "");
}

/**
 * Prepares rich HTML for rendering in React elements via `dangerouslySetInnerHTML`.
 * Resolves newlines, spaces, tabs, entities, and prevents literal symbol leakage.
 */
export function formatRichText(html: string | undefined | null): string {
  if (!html || typeof html !== "string") return "";

  // Drop editor-internal ProseMirror bookkeeping attributes (e.g. data-pm-slice="11 []")
  let str = stripPastedStyleJunk(html.replace(/\s+data-pm-slice=(?:"[^"]*"|'[^']*')/gi, ""));

  // 1. Unescape double-escaped entities (e.g., &amp;nbsp; -> &nbsp;, &amp;#39; -> &#39;)
  str = str.replace(/&amp;(nbsp|amp|quot|lt|gt|emsp|ensp|bull|#\d+|#[xX][0-9a-fA-F]+);/gi, "&$1;");

  // 2. Unescape accidental double-escaped HTML tags (e.g., &lt;div&gt; -> <div>)
  str = str.replace(/&lt;(\/?(?:div|p|br|span|ul|ol|li|strong|b|em|i|u|s|code|blockquote|a|h[1-6])(?:\s+[^>]*)?)&gt;/gi, "<$1>");

  // 3. Convert literal tab characters to em-spaces (consistent tab stop width)
  str = str.replace(/\t/g, "&emsp;");

  // 4. Preserve multiple consecutive spaces so HTML doesn't collapse them.
  // First space is a regular space (allows text wrap), subsequent spaces are &nbsp;
  str = str.replace(/ {2,}/g, (match) => " " + "&nbsp;".repeat(match.length - 1));

  // Preserve leading spaces at line starts or block boundaries
  str = str.replace(/(^|>)( +)/gm, (_match, prefix, spaces) => prefix + "&nbsp;".repeat(spaces.length));

  // 5. Clean up redundant empty spacer blocks (e.g., <p><br></p>, <p><span><br></span></p>)
  str = str.replace(/<p\b[^>]*>(?:[\s\u00a0]|&nbsp;|<br\s*\/?>|<span\b[^>]*>(?:[\s\u00a0]|&nbsp;|<br\s*\/?>)*<\/span>)*<\/p>/gi, "");
  str = str.replace(/(?:<br\s*\/?>|<div>\s*<br\s*\/?>\s*<\/div>|<div>\s*<\/div>|<p>\s*<br\s*\/?>\s*<\/p>|<p>\s*<\/p>)+$/gi, "");

  // 6. Handle newline characters (\r?\n):
  // If adjacent to block tags, avoid creating redundant double breaks
  str = str.replace(/<\/(div|p|li|h[1-6]|ul|ol)>\s*\r?\n\s*/gi, "</$1>");
  str = str.replace(/\r?\n\s*<(div|p|ul|ol|li|h[1-6])/gi, "<$1");

  // If text is plain or has inline newlines, turn them into <br />
  str = str.replace(/\r?\n/g, "<br />");

  return str;
}

/**
 * Like `formatRichText`, but for inline-only slots (headings, buttons, labels, spans) where
 * block tags (<h2>, <p>, <div>) must not appear. Block wrappers are removed and consecutive
 * blocks are joined with a line break; inline formatting (bold, color, links) is kept.
 */
export function formatInlineRichText(html: string | undefined | null): string {
  if (!html || typeof html !== "string") return "";

  const inline = html
    .replace(/\s+data-pm-slice=(?:"[^"]*"|'[^']*')/gi, "")
    .replace(/&amp;(nbsp|amp|quot|lt|gt|emsp|ensp|bull|#\d+|#[xX][0-9a-fA-F]+);/gi, "&$1;")
    .replace(/&lt;(\/?(?:div|p|br|span|ul|ol|li|strong|b|em|i|u|s|code|blockquote|a|h[1-6])(?:\s+[^>]*)?)&gt;/gi, "<$1>")
    .replace(/<\/(?:p|div|h[1-6]|li|blockquote)>\s*<(?:p|div|h[1-6]|li|blockquote)\b[^>]*>/gi, "<br />")
    .replace(/<\/?(?:p|div|h[1-6]|ul|ol|li|blockquote)\b[^>]*>/gi, "")
    .replace(/^(?:\s|<br\s*\/?>)+|(?:\s|<br\s*\/?>)+$/gi, "");

  return formatRichText(inline);
}

/**
 * Decodes HTML entities (including double-escaped ones like `&amp;amp;`) in text that will be
 * rendered as a plain React string, where the browser will NOT decode them for us.
 * Tags are untouched; run after stripping tags. `&amp;` is decoded last to avoid re-decoding.
 */
export function decodeHtmlEntities(text: string | undefined | null): string {
  if (!text || typeof text !== "string") return "";
  let out = text;
  for (let i = 0; i < 3 && /&(?:amp|nbsp|quot|lt|gt|emsp|ensp|bull|apos|#\d+|#[xX][0-9a-fA-F]+);/i.test(out); i++) {
    out = out
      .replace(/&nbsp;/gi, " ")
      .replace(/&emsp;/gi, "    ")
      .replace(/&ensp;/gi, "  ")
      .replace(/&bull;/gi, "•")
      .replace(/&#x([0-9a-f]+);/gi, (_m, h) => String.fromCodePoint(parseInt(h, 16)))
      .replace(/&#(\d+);/g, (_m, d) => String.fromCodePoint(parseInt(d, 10)))
      .replace(/&quot;/gi, '"')
      .replace(/&apos;/gi, "'")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&amp;/gi, "&");
  }
  return out;
}

/**
 * Strips all HTML tags and decodes entities for attributes like `alt`, `aria-label`,
 * plain text cards, or preview descriptions where tags should never appear.
 */
export function stripHtmlAndEntities(html: string | undefined | null): string {
  if (!html || typeof html !== "string") return "";

  return html
    .replace(/&amp;(nbsp|amp|quot|lt|gt|emsp|ensp|bull|#\d+|#[xX][0-9a-fA-F]+);/gi, "&$1;")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&emsp;/gi, "    ")
    .replace(/&ensp;/gi, "  ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&bull;/gi, "•")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Sanitizes rich HTML before database persistence (preserves formatting, tabs, pointers,
 * cleans empty links, and trims trailing empty paragraphs).
 */
export function cleanRichHtml(str: string): string {
  if (!str || typeof str !== "string") return "";

  return str
    .replace(/\s+data-pm-slice=(?:"[^"]*"|'[^']*')/gi, "")
    .replace(/<a\b[^>]*>\s*<\/a>/gi, " ")
    .replace(/<a(\s+[^>]*)>([\s\S]*?)(\s+)<\/a>/gi, "<a$1>$2</a>$3")
    .replace(/<a(\s+[^>]*)>(\s+)([\s\S]*?)<\/a>/gi, "$2<a$1>$3</a>")
    .replace(/(?:<div>\s*<br\s*\/?>\s*<\/div>|<p>\s*<br\s*\/?>\s*<\/p>|<br\s*\/?>)+$/gi, "");
}

/**
 * Splits a text string into the main body, an explicit non-collapsible spacer,
 * and the final token/word (such as "UAE") so that a media pill can be glued to it
 * without losing spaces or dropping onto an empty line.
 */
export function splitLastWordForPill(
  text: string | undefined | null,
  preferredKeyword: string = "UAE"
): { beforeHtml: string; spacerHtml: string; lastWordHtml: string } | null {
  if (!text || typeof text !== "string") return null;

  let splitIndex = -1;

  // Check for preferred keyword first (case-sensitive or fallback)
  if (preferredKeyword) {
    const kwIdx = text.lastIndexOf(preferredKeyword);
    if (kwIdx !== -1) {
      splitIndex = kwIdx;
    }
  }

  // If preferred keyword wasn't found, find the last word from the text
  if (splitIndex === -1) {
    const plain = text.replace(/<[^>]+>/g, " ");
    const match = plain.trim().match(/(\S+)$/);
    if (match) {
      splitIndex = text.lastIndexOf(match[1]);
    }
  }

  if (splitIndex <= 0) {
    return null;
  }

  const rawBefore = text.slice(0, splitIndex);
  const rawAfter = text.slice(splitIndex);

  // Capture whatever whitespace/spacing was typed between before and after
  const trailingSpaceMatch = rawBefore.match(/\s+$/);
  const spacerHtml = trailingSpaceMatch
    ? trailingSpaceMatch[0].replace(/ /g, "&nbsp;").replace(/\t/g, "&emsp;")
    : "&nbsp;";
  const beforeText = rawBefore.replace(/\s+$/, "");

  return {
    beforeHtml: formatRichText(beforeText),
    spacerHtml,
    lastWordHtml: formatRichText(rawAfter),
  };
}

/** Plain text from rich-editor HTML (tags removed, common entities decoded, whitespace collapsed). */
export function stripHtml(html: string | undefined | null): string {
  if (!html || typeof html !== "string") return "";
  return html
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;|&apos;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}
