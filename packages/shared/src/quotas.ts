import type { StudioPhoto } from "./types";

export const DEFAULT_GUEST_QUOTA_BYTES = 2 * 1024 * 1024 * 1024; // 2 GB
export const QUOTA_WARNING_RATIO = 0.8;

export type QuotaPhotoInput = Pick<
  StudioPhoto,
  "uploadedBy" | "countsTowardUserQuota" | "moderationStatus" | "sizeBytes"
> & {
  originalLocation?: "r2_pending" | "nas_synced" | "purged";
};

/**
 * Sums personal upload bytes for a user.
 * Studio-delivered photos (`countsTowardUserQuota === false`), rejected photos,
 * and purged photos (`originalLocation === "purged"`) are excluded.
 */
export function calculatePersonalQuotaUsageBytes(
  photos: readonly QuotaPhotoInput[],
  userId: string
): number {
  let total = 0;
  for (const photo of photos) {
    if (
      photo.originalLocation !== "purged" &&
      photo.uploadedBy === userId &&
      photo.countsTowardUserQuota &&
      (photo.moderationStatus === "pending" || photo.moderationStatus === "approved")
    ) {
      total += photo.sizeBytes;
    }
  }
  return total;
}

/** Returns true when usage reaches or exceeds 80% of a finite quota. */
export function isNearQuotaWarning(usedBytes: number, quotaBytes: number | null): boolean {
  if (quotaBytes === null || quotaBytes <= 0) return false;
  return usedBytes / quotaBytes >= QUOTA_WARNING_RATIO;
}

/** Checks whether a new upload is allowed under the current quota enforcement policy. */
export function canUploadWithinQuota(
  usedBytes: number,
  newFileBytes: number,
  quotaBytes: number | null,
  enforceUploadLimits: boolean
): boolean {
  if (!enforceUploadLimits || quotaBytes === null) return true;
  return usedBytes + newFileBytes <= quotaBytes;
}

export interface StudioStorageSummary {
  personalUploadBytes: number;
  personalUploadCount: number;
  studioDeliveryBytes: number;
  studioDeliveryCount: number;
  quarantinedBytes: number;
}

export type StorageSummaryPhotoInput = Pick<
  StudioPhoto,
  "countsTowardUserQuota" | "moderationStatus" | "sizeBytes"
> & {
  originalLocation?: "r2_pending" | "nas_synced" | "purged";
};

/**
 * Separates personal user uploads (`countsTowardUserQuota = true`)
 * from studio delivery storage (`countsTowardUserQuota = false`).
 * Excludes purged originals (`originalLocation === "purged"`) from active storage totals.
 */
export function summarizeStudioStorage(
  photos: readonly StorageSummaryPhotoInput[]
): StudioStorageSummary {
  let personalUploadBytes = 0;
  let personalUploadCount = 0;
  let studioDeliveryBytes = 0;
  let studioDeliveryCount = 0;
  let quarantinedBytes = 0;

  for (const photo of photos) {
    if (photo.originalLocation === "purged") {
      continue;
    }
    if (photo.moderationStatus === "pending") {
      quarantinedBytes += photo.sizeBytes;
    }
    if (photo.countsTowardUserQuota) {
      if (photo.moderationStatus === "pending" || photo.moderationStatus === "approved") {
        personalUploadBytes += photo.sizeBytes;
        personalUploadCount += 1;
      }
    } else if (photo.moderationStatus === "approved") {
      studioDeliveryBytes += photo.sizeBytes;
      studioDeliveryCount += 1;
    }
  }

  return {
    personalUploadBytes,
    personalUploadCount,
    studioDeliveryBytes,
    studioDeliveryCount,
    quarantinedBytes,
  };
}
