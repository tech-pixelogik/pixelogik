import type { ClipboardEvent } from "react";

/**
 * onPaste handler for contentEditable fields: inserts only the clipboard's plain text so
 * fonts, colors and backgrounds from the copy source (Google Sheets, web pages, Word) are dropped.
 */
export function handlePlainTextPaste(e: ClipboardEvent<HTMLElement>) {
  e.preventDefault();
  const text = e.clipboardData.getData("text/plain") || "";
  document.execCommand("insertText", false, text);
}
