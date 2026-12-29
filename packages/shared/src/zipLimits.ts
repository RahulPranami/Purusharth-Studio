import type { StudioPhoto } from "./types";

/** Approved client-side ZIP download caps (whichever is reached first). */
export const MAX_ZIP_PHOTOS = 50;
export const MAX_ZIP_BYTES = 500_000_000; // 500 MB (decimal)

export type ZipLimitErrorCode =
  | "EMPTY_SELECTION"
  | "INVALID_SIZE"
  | "TOO_MANY_PHOTOS"
  | "SIZE_EXCEEDED";

export type ZipLimitValidationResult =
  | {
      ok: true;
      photoCount: number;
      totalBytes: number;
    }
  | {
      ok: false;
      code: ZipLimitErrorCode;
      photoCount: number;
      totalBytes: number;
      reason: string;
    };

/**
 * Validates a bulk ZIP selection against the approved 50-photo / 500 MB (500,000,000 bytes)
 * limits and rejects invalid file sizes (negative, NaN, Infinity, or fractional bytes).
 */
export function validateZipSelection(
  photos: readonly Pick<StudioPhoto, "id" | "sizeBytes">[]
): ZipLimitValidationResult {
  const photoCount = photos.length;

  if (photoCount === 0) {
    return {
      ok: false,
      code: "EMPTY_SELECTION",
      photoCount,
      totalBytes: 0,
      reason: "Select at least one photo to download as a ZIP.",
    };
  }

  let totalBytes = 0;
  for (const photo of photos) {
    if (!Number.isSafeInteger(photo.sizeBytes) || photo.sizeBytes < 0) {
      return {
        ok: false,
        code: "INVALID_SIZE",
        photoCount,
        totalBytes,
        reason: `Photo ${photo.id} has an invalid byte size.`,
      };
    }
    totalBytes += photo.sizeBytes;
  }

  if (photoCount > MAX_ZIP_PHOTOS) {
    return {
      ok: false,
      code: "TOO_MANY_PHOTOS",
      photoCount,
      totalBytes,
      reason: `ZIP download supports up to ${MAX_ZIP_PHOTOS} photos at a time (${photoCount} selected).`,
    };
  }

  if (totalBytes > MAX_ZIP_BYTES) {
    return {
      ok: false,
      code: "SIZE_EXCEEDED",
      photoCount,
      totalBytes,
      reason: "ZIP download supports up to 500 MB (500,000,000 bytes) at a time.",
    };
  }

  return {
    ok: true,
    photoCount,
    totalBytes,
  };
}
