"use client";

import React, { useEffect, useRef, useMemo } from "react";
import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

interface ScrollRevealTextProps {
  text: string;
  wordByWord?: boolean;
  disableScrollTrigger?: boolean;
  revealAll?: boolean;
  startColor?: string;
  targetColor?: string;
  stagger?: number;
  className?: string;
  lineClassName?: string;
  start?: string;
  end?: string;
  scrub?: number | boolean;
}

export default function ScrollRevealText({
  text,
  wordByWord = true,
  disableScrollTrigger = false,
  revealAll = false,
  startColor = "#a8a8a8",
  targetColor = "#111111",
  stagger,
  className,
  lineClassName,
  start = "top 88%",
  end = "bottom 72%",
  scrub = 0.4,
}: ScrollRevealTextProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const targets = containerRef.current?.querySelectorAll(wordByWord ? ".reveal-word" : ".reveal-letter");
    if (!targets || targets.length === 0) return;

    if (disableScrollTrigger) {
      // Set initial state only. The external timeline will handle the animation.
      gsap.set(targets, { color: startColor });
      return;
    }

    const calcStagger = stagger ?? (wordByWord ? 0.035 : 0.015);

    const ctx = gsap.context(() => {
      gsap.fromTo(
        targets,
        { color: startColor },
        {
          color: targetColor,
          duration: wordByWord ? 0.25 : 0.08,
          stagger: calcStagger,
          ease: "none",
          scrollTrigger: {
            trigger: containerRef.current,
            start,
            end,
            scrub,
          },
        }
      );
    }, containerRef);

    return () => ctx.revert();
  }, [text, startColor, targetColor, wordByWord, disableScrollTrigger, stagger, start, end, scrub]);

  const parsedLines = useMemo(() => {
    if (!text) return [];

    // 1. Normalize line breaks, tabs, pointers, and contenteditable container tags
    // Blocks that carry alignment (toolbar align buttons) or a heading level: tag every line of the
    // block with a marker so that info survives the tag stripping below.
    const marked = text.replace(
      /<(div|p|h[1-6]|blockquote)\b([^>]*)>([\s\S]*?)<\/\1>/gi,
      (match, tag: string, attrs: string, inner: string) => {
        if (!inner.replace(/<br\s*\/?>|&nbsp;|\s/gi, "")) return match;
        const align = (/text-align:\s*(left|center|right|justify)/i.exec(attrs) || /\balign=["']?(left|center|right|justify)/i.exec(attrs))?.[1]?.toLowerCase() || "";
        const level = /^h([1-6])$/i.exec(tag)?.[1] || "";
        if (!align && !level) return match;
        const mk = `\u0001${align}|${level}\u0002`;
        return `<${tag}>${mk}${inner.replace(/<br\s*\/?>/gi, (b) => b + mk)}</${tag}>`;
      }
    );

    let clean = marked
      .replace(/&amp;(nbsp|amp|quot|lt|gt|emsp|ensp|bull|#\d+);/gi, "&$1;")
      .replace(/&nbsp;/gi, " ")
      .replace(/&emsp;/gi, "    ")
      .replace(/&ensp;/gi, "  ")
      .replace(/\t/g, "    ")
      .replace(/&bull;/gi, "•")
      .replace(/<li\b[^>]*>/gi, "• ")
      .replace(/<\/li>/gi, "\n")
      .replace(/<\/?(ul|ol)\b[^>]*>/gi, "")
      // An empty block right after loose text (e.g. "A<div><br></div>B") also ends that text's line
      .replace(/([^\n>])(<(div|p)\b[^>]*>(?:\s*<br\s*\/?>\s*)?<\/\3>)/gi, "$1\n$2")
      .replace(/<(div|p)\b[^>]*><br\s*\/?>\s*<\/\1>/gi, "\n")
      .replace(/<(div|p)\b[^>]*>\s*<\/\1>/gi, "\n")
      .replace(/<br\s*\/?>/gi, "\n")
      // Each closing block tag ends one line. Do NOT merge "</div><div>" into a single "\n", or the
      // empty block that represents a blank line (<div><br></div>) gets swallowed.
      .replace(/<\/(div|p|h[1-6])>/gi, "\n")
      .replace(/([^\n])[ \t]*<(div|p|h[1-6])[^>]*>/gi, "$1\n")
      .replace(/<(div|p|h[1-6])[^>]*>/gi, "")
      .replace(/&amp;/gi, "&")
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'");

    // Clean empty <a> tags and move whitespace outside <a> tags
    clean = clean
      .replace(/<a\b[^>]*>\s*<\/a>/gi, " ")
      .replace(/<a(\s+[^>]*)>([\s\S]*?)(\s+)<\/a>/gi, "<a$1>$2</a>$3")
      .replace(/<a(\s+[^>]*)>(\s+)([\s\S]*?)<\/a>/gi, "$2<a$1>$3</a>");

    // 2. Split into exact lines preserving every newline / Enter
    const MARK = /^\u0001([a-z]*)\|(\d?)\u0002/;
    const plainOf = (l: string) => l.replace(/\u0001[a-z]*\|\d?\u0002/g, "").replace(/<[^>]+>/g, "").trim();
    const rawLines = clean.split("\n");

    // Trim only initial leading and final trailing empty lines
    while (rawLines.length > 0 && plainOf(rawLines[0]) === "") {
      rawLines.shift();
    }
    while (rawLines.length > 0 && plainOf(rawLines[rawLines.length - 1]) === "") {
      rawLines.pop();
    }

    // Inline formatting (bold, italic, colour, highlight...) can span several lines, e.g.
    // "<strong>a<br>b</strong>". Re-open the still-open tags at the start of every line so each
    // line is self-contained when rendered.
    const INLINE = /^(strong|b|em|i|u|s|strike|del|ins|mark|span|font|code|sub|sup|small|big)$/i;
    let open: { name: string; tag: string }[] = [];

    // First contiguous block of text is primary reveal, subsequent lines after blank are secondary if revealAll is false
    let hasEncounteredBlank = false;
    return rawLines.map((line) => {
      const m = MARK.exec(line);
      const align = m?.[1] || "";
      const level = m?.[2] || "";
      const body = line.replace(/\u0001[a-z]*\|\d?\u0002/g, "");
      const isBlank = plainOf(body) === "";
      const lineText = open.map((o) => o.tag).join("") + body;

      for (const t of body.matchAll(/<(\/?)([a-z][a-z0-9]*)\b[^>]*?(\/?)>/gi)) {
        const name = t[2].toLowerCase();
        if (!INLINE.test(name)) continue;
        if (t[1]) {
          const idx = open.map((o) => o.name).lastIndexOf(name);
          if (idx !== -1) open = open.slice(0, idx);
        } else if (!t[3]) {
          open.push({ name, tag: t[0] });
        }
      }

      if (isBlank) {
        hasEncounteredBlank = true;
      }
      return {
        text: lineText,
        isBlank,
        align,
        level,
        isReveal: revealAll ? !isBlank : !hasEncounteredBlank && !isBlank,
      };
    });
  }, [text, revealAll]);

  // Helper to render text with reveal letters/words, keeping the inline formatting set in the admin editor
  const SAFE_PROPS = new Set(["color", "background-color", "background", "font-weight", "font-style", "text-decoration", "text-decoration-line", "font-size"]);
  const styleFromAttr = (attrs: string): React.CSSProperties => {
    const out: Record<string, string> = {};
    const sm = /style\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(attrs);
    (sm?.[1] ?? sm?.[2] ?? "").split(";").forEach((decl) => {
      const i = decl.indexOf(":");
      if (i === -1) return;
      const prop = decl.slice(0, i).trim().toLowerCase();
      const val = decl.slice(i + 1).trim();
      if (!SAFE_PROPS.has(prop) || /url\(|expression/i.test(val)) return;
      out[prop.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())] = val;
    });
    const fc = /\bcolor\s*=\s*["']?([^"'\s>]+)/i.exec(attrs);
    if (fc && !out.color) out.color = fc[1];
    return out as React.CSSProperties;
  };
  const tagStyle = (name: string, attrs: string): React.CSSProperties => {
    const base: React.CSSProperties = {};
    switch (name) {
      case "strong": case "b": base.fontWeight = 700; break;
      case "em": case "i": base.fontStyle = "italic"; break;
      case "u": case "ins": base.textDecoration = "underline"; break;
      case "s": case "strike": case "del": base.textDecoration = "line-through"; break;
      case "mark": base.backgroundColor = "#fde68a"; break;
      case "code": base.fontFamily = "monospace"; break;
      case "small": base.fontSize = "0.85em"; break;
      case "big": base.fontSize = "1.15em"; break;
      case "sub": base.verticalAlign = "sub"; base.fontSize = "0.8em"; break;
      case "sup": base.verticalAlign = "super"; base.fontSize = "0.8em"; break;
    }
    return { ...base, ...styleFromAttr(attrs) };
  };

  // Helper to render text with reveal letters/words
  const renderLineSegment = (str: string, keyPrefix: string, isReveal: boolean) => {
    const tagRegex = /(<a\s+[^>]*href=["'][^"']*["'][^>]*>[\s\S]*?<\/a>|<[^>]+>)/gi;
    const parts = str.split(tagRegex);
    const stack: { name: string; style: React.CSSProperties }[] = [];
    const currentStyle = () => Object.assign({}, ...stack.map((s) => s.style)) as React.CSSProperties;

    const renderWord = (word: string, wIdx: number, style: React.CSSProperties) => {
      const { color, ...wrapStyle } = style;
      const wrap = (node: React.ReactNode) => (color ? <span style={{ color }}>{node}</span> : node);
      return (
        <span key={wIdx} className="inline-block mr-[0.25em]" style={wrapStyle}>
          {isReveal ? (
            wordByWord ? (
              <span className="reveal-word" style={{ color: startColor }}>
                {wrap(word)}
              </span>
            ) : (
              word.split("").map((letter, lIdx) => (
                <span key={lIdx} className="reveal-letter" style={{ color: startColor }}>
                  {wrap(letter)}
                </span>
              ))
            )
          ) : (
            wrap(word)
          )}
        </span>
      );
    };

    return parts.map((part, partIndex) => {
      if (!part) return null;

      // Handle <a> tag
      const aMatch = part.match(/^<a\s+[^>]*href=["']([^"']*)["'][^>]*>([\s\S]*?)<\/a>$/i);
      if (aMatch) {
        const href = aMatch[1];
        const innerText = aMatch[2].replace(/<[^>]+>/g, "").trim();
        if (!innerText) return null;

        const words = innerText.split(/\s+/).filter(Boolean);

        return (
          <a
            key={`${keyPrefix}-a-${partIndex}`}
            href={href}
            target={href.startsWith("http") ? "_blank" : undefined}
            rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
            className="underline hover:text-black transition-colors"
          >
            {words.map((word, wIdx) => renderWord(word, wIdx, currentStyle()))}
          </a>
        );
      }

      // Other tags: track inline formatting tags, ignore the rest so raw tag names don't leak as letters
      if (part.startsWith("<") && part.endsWith(">")) {
        const tm = /^<(\/?)([a-z][a-z0-9]*)\b([^>]*?)(\/?)>$/i.exec(part);
        if (tm) {
          const name = tm[2].toLowerCase();
          if (tm[1]) {
            const idx = stack.map((s) => s.name).lastIndexOf(name);
            if (idx !== -1) stack.length = idx;
          } else if (!tm[4] && name !== "br") {
            stack.push({ name, style: tagStyle(name, tm[3]) });
          }
        }
        return null;
      }

      // Normal text: split into words
      const words = part.split(/\s+/).filter(Boolean);
      const style = currentStyle();
      return (
        <span key={`${keyPrefix}-txt-${partIndex}`}>
          {words.map((word, wIdx) => renderWord(word, wIdx, style))}
        </span>
      );
    });
  };

  return (
    <span ref={containerRef} className={className || "block"}>
      {parsedLines.map((item, index) => {
        if (item.isBlank) {
          return (
            <span key={index} className="block h-[1.25em] select-none" aria-hidden="true">
              &nbsp;
            </span>
          );
        }

        return (
          <span
            key={index}
            className={`block scroll-reveal-line ${item.isReveal ? "" : "opacity-70"} ${lineClassName || "leading-[1.55]"}`}
            style={{
              ...(item.align ? { textAlign: item.align as React.CSSProperties["textAlign"] } : {}),
              ...(item.level ? { fontWeight: 600, fontSize: `${[2, 1.5, 1.25, 1.1, 1, 0.9][Number(item.level) - 1]}em` } : {}),
            }}
          >
            {renderLineSegment(item.text, `l-${index}`, item.isReveal)}
          </span>
        );
      })}
    </span>
  );
}
