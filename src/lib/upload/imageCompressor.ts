import imageCompression from "browser-image-compression";

export interface CompressionOptions {
  /** Maximum file size in MB (e.g. 1 means <= 1MB) */
  maxSizeMB?: number;
  /** Maximum width or height in pixels */
  maxWidthOrHeight?: number;
  /** Use multi-thread web worker for ultra-fast non-blocking compression */
  useWebWorker?: boolean;
  /** Convert format (e.g. 'image/webp' or 'image/jpeg') */
  fileType?: string;
  /** Initial quality between 0.1 and 1.0 */
  initialQuality?: number;
  /** Never shrink the image dimensions while trying to hit maxSizeMB (only lower quality) */
  alwaysKeepResolution?: boolean;
  /**
   * Guarantee the output is `fileType`: always use the converted file (even if
   * it is larger than the original) and throw if the browser can't produce it,
   * instead of falling back to the original file.
   */
  strictFileType?: boolean;
}

export interface CompressionResult {
  file: File;
  originalSize: number;
  compressedSize: number;
  savedPercentage: number;
  wasCompressed: boolean;
}

const DEFAULT_OPTIONS: CompressionOptions = {
  maxSizeMB: 1.2,
  maxWidthOrHeight: 1920,
  useWebWorker: true,
  fileType: "image/webp",
  initialQuality: 0.85,
};

let webpEncodeSupport: Promise<boolean> | null = null;

/**
 * True when this browser can encode WebP from a canvas. Chrome, Edge, Firefox and Android
 * can; Safari on macOS and every iPhone/iPad browser cannot (they silently produce PNG).
 */
export function canEncodeWebp(): Promise<boolean> {
  if (typeof document === "undefined") return Promise.resolve(false);
  if (!webpEncodeSupport) {
    webpEncodeSupport = new Promise<boolean>((resolve) => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 2;
        canvas.height = 2;
        canvas.toBlob((blob) => resolve(Boolean(blob && blob.type === "image/webp")), "image/webp", 0.9);
      } catch {
        resolve(false);
      }
    });
  }
  return webpEncodeSupport;
}

/**
 * Checks whether the file is an image that can/should be compressed.
 * (Skips GIFs to preserve animation and SVGs to preserve vector data)
 */
export function isCompressibleImage(file: File): boolean {
  const isImage = file.type.startsWith("image/");
  const isSvg = file.type === "image/svg+xml" || file.name.toLowerCase().endsWith(".svg");
  const isGif = file.type === "image/gif" || file.name.toLowerCase().endsWith(".gif");
  return isImage && !isSvg && !isGif;
}

/**
 * Compresses an image file before upload.
 * If the file is not an image or is SVG/GIF, returns the original file untouched.
 */
export async function compressImageIfNeeded(
  file: File,
  customOptions?: CompressionOptions
): Promise<CompressionResult> {
  const originalSize = file.size;

  if (!isCompressibleImage(file)) {
    return {
      file,
      originalSize,
      compressedSize: originalSize,
      savedPercentage: 0,
      wasCompressed: false,
    };
  }

  const { strictFileType, ...options } = { ...DEFAULT_OPTIONS, ...customOptions };

  if (strictFileType && options.fileType) {
    return compressToRequiredType(file, options);
  }

  try {
    const compressedBlob = await imageCompression(file, options);

    // Ensure the output is a File instance preserving metadata
    const newFileName = file.name.replace(/\.[^/.]+$/, "") + (options.fileType === "image/webp" ? ".webp" : ".jpg");
    const compressedFile = new File([compressedBlob], newFileName, {
      type: compressedBlob.type || options.fileType || file.type,
      lastModified: Date.now(),
    });

    const compressedSize = compressedFile.size;
    const savedBytes = originalSize - compressedSize;
    const savedPercentage = savedBytes > 0 ? Math.round((savedBytes / originalSize) * 100) : 0;

    return {
      file: compressedSize < originalSize ? compressedFile : file,
      originalSize,
      compressedSize: Math.min(compressedSize, originalSize),
      savedPercentage,
      wasCompressed: compressedSize < originalSize,
    };
  } catch (error) {
    console.warn("Image compression failed or skipped, using original file:", error);
    return {
      file,
      originalSize,
      compressedSize: originalSize,
      savedPercentage: 0,
      wasCompressed: false,
    };
  }
}

/**
 * Strict path: the result is always `options.fileType` (e.g. WebP).
 * Tries browser-image-compression first, re-encodes through a canvas if its
 * output has the wrong type, and throws if the browser can't encode the type
 * (e.g. Safari cannot encode WebP from a canvas).
 */
async function compressToRequiredType(
  file: File,
  options: Omit<CompressionOptions, "strictFileType">
): Promise<CompressionResult> {
  const fileType = options.fileType as string;
  const originalSize = file.size;

  let blob: Blob | null = null;
  try {
    blob = await imageCompression(file, options);
  } catch (error) {
    console.warn("Image compression failed, re-encoding through canvas:", error);
  }

  if (!blob || blob.type !== fileType) {
    blob = await encodeWithCanvas(blob || file, fileType, options.initialQuality ?? 0.85, options.maxWidthOrHeight ?? 1920);
  }

  if (!blob || blob.type !== fileType) {
    throw new Error(
      `This browser can't convert images to ${fileType.replace("image/", "").toUpperCase()}. Please use Chrome, Edge or Firefox.`
    );
  }

  const extension = fileType === "image/webp" ? ".webp" : fileType === "image/png" ? ".png" : ".jpg";
  const convertedFile = new File([blob], file.name.replace(/\.[^/.]+$/, "") + extension, {
    type: fileType,
    lastModified: Date.now(),
  });

  const savedBytes = originalSize - convertedFile.size;
  return {
    file: convertedFile,
    originalSize,
    compressedSize: convertedFile.size,
    savedPercentage: savedBytes > 0 ? Math.round((savedBytes / originalSize) * 100) : 0,
    wasCompressed: true,
  };
}

/** Re-encodes an image to `type` via a canvas, scaling it down to `maxDimension`. */
async function encodeWithCanvas(
  source: Blob,
  type: string,
  quality: number,
  maxDimension: number
): Promise<Blob | null> {
  try {
    const bitmap = await createImageBitmap(source);
    const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
  } catch (error) {
    console.warn("Canvas re-encode failed:", error);
    return null;
  }
}
