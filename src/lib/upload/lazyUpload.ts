/**
 * Lazy entry points for the upload pipeline.
 *
 * `uploadFileToFirebase` pulls in the Firebase SDK (app + storage) and
 * `browser-image-compression`. Importing it statically puts all of that in the
 * initial JS of every admin page, even though it is only needed once the user
 * actually picks a file. These wrappers keep the same signatures but load the
 * real modules on first call, so the code lands in a separate chunk that is
 * fetched on demand (and cached for later uploads).
 */
import type { UploadFileOptions, UploadResult } from "./uploadFileToFirebase";
import type { UploadExtractedFrameOptions } from "./uploadExtractedFrame";

export type { UploadFileOptions, UploadResult, UploadExtractedFrameOptions };
export type { CompressionOptions } from "./imageCompressor";

export async function uploadFileToFirebase(
  file: File,
  options?: UploadFileOptions
): Promise<UploadResult> {
  const mod = await import("./uploadFileToFirebase");
  return mod.uploadFileToFirebase(file, options);
}

export async function uploadExtractedFrameToFirebase(
  frameSource: string,
  options?: UploadExtractedFrameOptions
): Promise<string> {
  const mod = await import("./uploadExtractedFrame");
  return mod.uploadExtractedFrameToFirebase(frameSource, options);
}
