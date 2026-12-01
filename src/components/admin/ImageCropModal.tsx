"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { X, Check, ZoomIn, Loader2 } from "lucide-react";

export interface ImageCropModalProps {
  file: File;
  /** width / height of the crop frame, e.g. 4 / 5 */
  aspect: number;
  /** pixel width of the exported image; height is derived from aspect */
  outputWidth: number;
  title?: string;
  hint?: string;
  onCancel: () => void;
  onConfirm: (cropped: File) => void;
}

const MAX_ZOOM = 4;

export default function ImageCropModal({
  file,
  aspect,
  outputWidth,
  title = "Crop Image",
  hint,
  onCancel,
  onConfirm,
}: ImageCropModalProps) {
  const [src, setSrc] = useState("");
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [busy, setBusy] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const measure = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const baseScale = natural && box.w ? Math.max(box.w / natural.w, box.h / natural.h) : 1;
  const scale = baseScale * zoom;

  const clampPan = (p: { x: number; y: number }, s = scale) => {
    if (!natural) return p;
    const maxX = Math.max(0, (natural.w * s - box.w) / 2);
    const maxY = Math.max(0, (natural.h * s - box.h) / 2);
    return { x: Math.min(maxX, Math.max(-maxX, p.x)), y: Math.min(maxY, Math.max(-maxY, p.y)) };
  };

  const handleZoom = (z: number) => {
    setZoom(z);
    setPan((p) => clampPan(p, baseScale * z));
  };

  const onPointerDown = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    setPan(clampPan({ x: drag.current.px + e.clientX - drag.current.x, y: drag.current.py + e.clientY - drag.current.y }));
  };
  const onPointerUp = () => {
    drag.current = null;
  };

  const handleConfirm = async () => {
    const img = imgRef.current;
    if (!img || !natural) return;
    setBusy(true);
    const outW = outputWidth;
    const outH = Math.round(outputWidth / aspect);
    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setBusy(false);
      return;
    }
    // Source rectangle that is visible inside the crop frame
    const sw = box.w / scale;
    const sh = box.h / scale;
    const sx = natural.w / 2 - pan.x / scale - sw / 2;
    const sy = natural.h / 2 - pan.y / scale - sh / 2;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
    canvas.toBlob(
      (blob) => {
        setBusy(false);
        if (!blob) return;
        // Safari/iOS cannot encode WebP and silently returns PNG: label the file with what it really is
        const ext = blob.type === "image/webp" ? "webp" : blob.type === "image/jpeg" ? "jpg" : "png";
        const name = file.name.replace(/\.[^.]+$/, "") + `-cropped.${ext}`;
        onConfirm(new File([blob], name, { type: blob.type || "image/png" }));
      },
      "image/webp",
      0.95
    );
  };

  const portrait = aspect < 1;

  return (
    <div className="fixed inset-0 z-[200] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[95vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-200">
          <h3 className="text-sm font-semibold text-zinc-900">{title}</h3>
          <button
            type="button"
            onClick={onCancel}
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          <p className="text-xs text-zinc-500">
            {hint || "Drag the image to position it and use the slider to zoom. Only the area inside the frame will be shown on the website."}
          </p>

          <div className="flex justify-center">
            <div
              ref={boxRef}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              className="relative overflow-hidden rounded-xl border border-zinc-300 bg-[repeating-conic-gradient(#f4f4f5_0%_25%,#fff_0%_50%)] bg-[length:16px_16px] cursor-grab active:cursor-grabbing touch-none select-none"
              style={{ aspectRatio: String(aspect), width: portrait ? "min(100%, 300px)" : "100%" }}
            >
              {src && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  ref={imgRef}
                  src={src}
                  alt="Crop source"
                  draggable={false}
                  onLoad={(e) =>
                    setNatural({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })
                  }
                  className="absolute max-w-none pointer-events-none"
                  style={
                    natural
                      ? {
                          width: natural.w * scale,
                          height: natural.h * scale,
                          left: box.w / 2 + pan.x - (natural.w * scale) / 2,
                          top: box.h / 2 + pan.y - (natural.h * scale) / 2,
                        }
                      : { opacity: 0 }
                  }
                />
              )}
              {/* Rule-of-thirds guides */}
              <div className="absolute inset-0 pointer-events-none">
                <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/60" />
                <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/60" />
                <div className="absolute top-1/3 left-0 right-0 h-px bg-white/60" />
                <div className="absolute top-2/3 left-0 right-0 h-px bg-white/60" />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <ZoomIn size={16} className="text-zinc-400 shrink-0" />
            <input
              type="range"
              min={1}
              max={MAX_ZOOM}
              step={0.01}
              value={zoom}
              onChange={(e) => handleZoom(parseFloat(e.target.value))}
              className="w-full accent-[#267298]"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-zinc-200 bg-zinc-50">
          <button
            type="button"
            onClick={onCancel}
            className="h-9 px-4 rounded-lg border border-zinc-200 bg-white text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={busy || !natural}
            className="h-9 px-4 rounded-lg bg-[#267298] hover:bg-[#1D5172] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            {busy ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
            Crop &amp; Upload
          </button>
        </div>
      </div>
    </div>
  );
}
