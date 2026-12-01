import { uploadFileToFirebase } from "./uploadFileToFirebase";
import { canEncodeWebp } from "./imageCompressor";

/**
 * Converts a base64 Data URL to a File object.
 */
export function dataURLtoFile(dataUrl: string, filename = "video-frame.jpg"): File {
  const arr = dataUrl.split(",");
  const mimeMatch = arr[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : "image/jpeg";
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new File([u8arr], filename, { type: mime });
}

export interface UploadExtractedFrameOptions {
  folder?: string;
  filename?: string;
  onProgress?: (progress: number) => void;
  onStatusChange?: (status: "idle" | "compressing" | "uploading" | "completed" | "error") => void;
}

/**
 * Takes an extracted video frame (base64 dataUrl or remote image URL),
 * runs it through the website's image compression pipeline (WebP, max 1920px, high quality),
 * uploads it directly to Firebase Storage, and returns the public CDN URL.
 */
export async function uploadExtractedFrameToFirebase(
  frameSource: string,
  options: UploadExtractedFrameOptions = {}
): Promise<string> {
  if (!frameSource || !frameSource.trim()) {
    throw new Error("No frame image provided to upload");
  }

  const clean = frameSource.trim();

  // If already a Firebase Storage URL, return as is
  if (clean.includes("firebasestorage.googleapis.com")) {
    return clean;
  }

  const folder = options.folder || "posters";
  const filename = options.filename || `frame-${Date.now()}.jpg`;

  let file: File;

  if (clean.startsWith("data:image/")) {
    file = dataURLtoFile(clean, filename);
  } else if (clean.startsWith("http://") || clean.startsWith("https://")) {
    // For external URLs (like YouTube maxresdefault), fetch and host on Firebase
    try {
      const resp = await fetch(clean);
      if (!resp.ok) return clean;
      const blob = await resp.blob();
      file = new File([blob], filename, { type: blob.type || "image/jpeg" });
    } catch {
      // If cross-origin prevents fetching, return original URL
      return clean;
    }
  } else {
    return clean;
  }

  // WebP where the browser can encode it (Windows, Android, Chrome, Edge, Firefox).
  // Safari on Mac and every iPhone/iPad browser cannot, so they store a high-quality JPEG instead of failing.
  const useWebp = await canEncodeWebp();

  // Upload to Firebase using the website's image compressor
  const result = await uploadFileToFirebase(file, {
    folder,
    autoCompress: true,
    compressionOptions: {
      // The compressor shrinks RESOLUTION when a file exceeds maxSizeMB, so the budget is
      // set high enough that a 4K frame is never downscaled to fit it. Quality stays 0.95.
      maxSizeMB: 12,
      maxWidthOrHeight: 3840,
      alwaysKeepResolution: true,
      fileType: useWebp ? "image/webp" : "image/jpeg",
      initialQuality: 0.95,
      useWebWorker: true,
      // Always store exactly the requested format, never the raw capture
      strictFileType: true,
    },
    onProgress: options.onProgress,
    onStatusChange: options.onStatusChange,
  });

  return result.url;
}
