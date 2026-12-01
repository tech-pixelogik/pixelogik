import { ref, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import { storage } from "@/lib/upload/firebase";
import { compressImageIfNeeded, CompressionOptions, isCompressibleImage } from "./imageCompressor";

export interface UploadFileOptions {
  folder?: string;
  onProgress?: (progress: number) => void;
  onStatusChange?: (status: "idle" | "compressing" | "uploading" | "completed" | "error") => void;
  customFileName?: string;
  /** Automatically compress image files before uploading (default: true) */
  autoCompress?: boolean;
  compressionOptions?: CompressionOptions;
}

export interface UploadResult {
  url: string;
  fullPath: string;
  fileName: string;
  originalSize: number;
  compressedSize: number;
  savedPercentage: number;
  wasCompressed: boolean;
}

/**
 * Compresses the image (if applicable) and uploads it to Firebase Storage,
 * returning the public download URL and compression statistics.
 */
export async function uploadFileToFirebase(
  file: File,
  options: UploadFileOptions = {}
): Promise<UploadResult> {
  const {
    folder = "uploads",
    onProgress,
    onStatusChange,
    customFileName,
    autoCompress = true,
    compressionOptions,
  } = options;

  let fileToUpload = file;
  let originalSize = file.size;
  let compressedSize = file.size;
  let savedPercentage = 0;
  let wasCompressed = false;

  // 1. Image Compression Step
  if (autoCompress && isCompressibleImage(file)) {
    if (onStatusChange) onStatusChange("compressing");
    const compression = await compressImageIfNeeded(file, compressionOptions);
    fileToUpload = compression.file;
    originalSize = compression.originalSize;
    compressedSize = compression.compressedSize;
    savedPercentage = compression.savedPercentage;
    wasCompressed = compression.wasCompressed;
  }

  // 2. Firebase Storage Upload Step
  if (onStatusChange) onStatusChange("uploading");

  // Sanitize filename and create unique timestamped path
  const sanitizedOriginal = fileToUpload.name.replace(/[^a-zA-Z0-9.-]/g, "_");
  const fileName = customFileName || `${Date.now()}_${sanitizedOriginal}`;
  const filePath = `${folder.replace(/\/+$/, "")}/${fileName}`;

  const storageRef = ref(storage, filePath);
  const uploadTask = uploadBytesResumable(storageRef, fileToUpload);

  return new Promise((resolve, reject) => {
    uploadTask.on(
      "state_changed",
      (snapshot) => {
        if (snapshot.totalBytes > 0) {
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          if (onProgress) {
            onProgress(Math.round(progress));
          }
        }
      },
      (error) => {
        console.error("Firebase Storage Upload Error:", error);
        if (onStatusChange) onStatusChange("error");
        reject(error);
      },
      async () => {
        try {
          const downloadUrl = await getDownloadURL(uploadTask.snapshot.ref);
          if (onStatusChange) onStatusChange("completed");
          resolve({
            url: downloadUrl,
            fullPath: uploadTask.snapshot.ref.fullPath,
            fileName: fileToUpload.name,
            originalSize,
            compressedSize,
            savedPercentage,
            wasCompressed,
          });
        } catch (urlErr) {
          if (onStatusChange) onStatusChange("error");
          reject(urlErr);
        }
      }
    );
  });
}
