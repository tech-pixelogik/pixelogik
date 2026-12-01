"use client";

import { useEffect, useRef, useState, type DragEvent } from "react";

/**
 * Auto-scrolls the page (or the scrollable container under the pointer) while `active` is true,
 * i.e. while a row is being dragged: the closer the pointer is to the top/bottom edge, the faster it scrolls.
 */
export function useDragAutoScroll(active: boolean) {
  // Auto-scroll while something is dragged: the nearer the pointer is to the top/bottom edge of the
  // scrollable area (a wide band, so a small move is enough), the faster it scrolls.
  useEffect(() => {
    if (!active) return;
    let pointerY: number | null = null;
    let scroller: HTMLElement | null = null;
    let raf = 0;

    const findScroller = (start: EventTarget | null): HTMLElement | null => {
      let el = start instanceof HTMLElement ? start : null;
      while (el && el !== document.body && el !== document.documentElement) {
        const oy = getComputedStyle(el).overflowY;
        if ((oy === "auto" || oy === "scroll" || oy === "overlay") && el.scrollHeight > el.clientHeight + 1) return el;
        el = el.parentElement;
      }
      return null;
    };

    const onDragOver = (e: globalThis.DragEvent) => {
      pointerY = e.clientY;
      scroller = findScroller(e.target);
    };

    const step = () => {
      raf = requestAnimationFrame(step);
      if (pointerY === null) return;
      const rect = scroller
        ? scroller.getBoundingClientRect()
        : { top: 0, bottom: window.innerHeight };
      const top = Math.max(rect.top, 0);
      const bottom = Math.min(rect.bottom, window.innerHeight);
      const zone = Math.min(160, (bottom - top) / 3);
      let speed = 0;
      if (pointerY < top + zone) speed = -Math.min(1, (top + zone - pointerY) / zone);
      else if (pointerY > bottom - zone) speed = Math.min(1, (pointerY - (bottom - zone)) / zone);
      if (speed === 0) return;
      // Ease the speed (gentle near the band's inner edge) and cap it so scrolling stays controllable.
      const delta = Math.sign(speed) * (2 + Math.pow(Math.abs(speed), 1.5) * 22);
      if (scroller) scroller.scrollTop += delta;
      else window.scrollBy(0, delta);
    };

    window.addEventListener("dragover", onDragOver);
    raf = requestAnimationFrame(step);
    return () => {
      window.removeEventListener("dragover", onDragOver);
      cancelAnimationFrame(raf);
    };
  }, [active]);
}

/**
 * Drag-and-drop reordering for admin lists.
 * Spread `getRowProps(index)` on each row: the dragged row takes the place of the row it is dropped on.
 *
 * For paginated lists, `getFlipZoneProps("prev" | "next")` returns drag handlers for a drop zone:
 * holding a dragged row over it for a moment calls `onFlipPage`, so rows can be dropped on any page.
 */
export function useDragReorder(
  onMove: (from: number, to: number) => void,
  onFlipPage?: (dir: "prev" | "next") => void
) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const [flipHover, setFlipHover] = useState<"prev" | "next" | null>(null);
  const flipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flipRef = useRef(onFlipPage);
  flipRef.current = onFlipPage;

  const clearFlipTimer = () => {
    if (flipTimerRef.current) {
      clearTimeout(flipTimerRef.current);
      flipTimerRef.current = null;
    }
    setFlipHover(null);
  };

  const end = () => {
    setDragIndex(null);
    setDropIndex(null);
    setArmedIndex(null);
    clearFlipTimer();
  };

  // The dragged row can unmount when the page flips, so its dragend never reaches React.
  // Native drags emit no mouse moves, so the first one after the drag ends resets the state.
  useEffect(() => {
    if (dragIndex === null) return;
    const reset = () => end();
    window.addEventListener("mousemove", reset, { once: true });
    window.addEventListener("keydown", reset, { once: true });
    return () => {
      window.removeEventListener("mousemove", reset);
      window.removeEventListener("keydown", reset);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragIndex]);

  useDragAutoScroll(dragIndex !== null);

  useEffect(
    () => () => {
      if (flipTimerRef.current) clearTimeout(flipTimerRef.current);
    },
    []
  );

  // For rows holding editable text: the row is only draggable while the grip icon is pressed
  // (otherwise selecting text inside the row would start dragging it).
  const [armedIndex, setArmedIndex] = useState<number | null>(null);

  const getHandleProps = (index: number) => ({
    onMouseDown: () => setArmedIndex(index),
    onMouseUp: () => setArmedIndex(null),
    onTouchStart: () => setArmedIndex(index),
    className: "cursor-grab active:cursor-grabbing",
  });

  const getFlipZoneProps = (dir: "prev" | "next") => ({
    onDragEnter: (e: DragEvent) => {
      if (dragIndex === null) return;
      e.preventDefault();
      setFlipHover(dir);
    },
    onDragOver: (e: DragEvent) => {
      if (dragIndex === null) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      if (flipTimerRef.current) return;
      flipTimerRef.current = setTimeout(() => {
        flipTimerRef.current = null;
        flipRef.current?.(dir);
      }, 700);
    },
    onDragLeave: (e: DragEvent) => {
      // Moving between a zone's own children (icon/text) is not leaving the zone.
      const next = e.relatedTarget as Node | null;
      if (next && (e.currentTarget as Node).contains(next)) return;
      clearFlipTimer();
    },
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      end();
    },
  });

  /** Extra classes for a pagination button: it lights up while a row is dragged, and more when hovered. */
  const getFlipButtonClass = (dir: "prev" | "next") =>
    dragIndex === null
      ? ""
      : flipHover === dir
        ? "!bg-[#267298] !text-white !border-[#267298] scale-110 shadow-md ring-4 ring-[#267298]/25"
        : "!border-[#267298] !text-[#267298] ring-2 ring-[#267298]/20 animate-pulse";

  const getRowProps = (index: number, opts?: { handleOnly?: boolean }) => {
    const isOver = dragIndex !== null && dropIndex === index && dragIndex !== index;
    const marker = isOver
      ? dragIndex! < index
        ? "shadow-[inset_0_-2px_0_0_#267298]"
        : "shadow-[inset_0_2px_0_0_#267298]"
      : "";
    return {
      draggable: opts?.handleOnly ? armedIndex === index : true,
      onDragStart: (e: DragEvent) => {
        e.stopPropagation();
        setDragIndex(index);
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", String(index));
      },
      onDragOver: (e: DragEvent) => {
        if (dragIndex === null) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        if (dropIndex !== index) setDropIndex(index);
      },
      onDrop: (e: DragEvent) => {
        e.preventDefault();
        if (dragIndex !== null) onMove(dragIndex, index);
        end();
      },
      onDragEnd: end,
      className: `${opts?.handleOnly ? "" : "cursor-grab active:cursor-grabbing"} ${dragIndex === index ? "opacity-40" : ""} ${marker}`,
    };
  };

  return {
    getRowProps,
    getHandleProps,
    getFlipZoneProps,
    getFlipButtonClass,
    isDragging: dragIndex !== null,
    flipHover,
  };
}

/** Moves one item of an array to a new position (returns a new array). */
export function arrayMove<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const next = [...list];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}
