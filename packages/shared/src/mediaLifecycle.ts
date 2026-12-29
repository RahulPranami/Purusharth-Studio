import type { RawDbPhotoRow } from "./mappers";
import {
  calculatePersonalQuotaUsageBytes,
  canUploadWithinQuota,
  summarizeStudioStorage,
  type StudioStorageSummary,
} from "./quotas";
import { rejectPhotoSchema, uploadPhotoSchema } from "./schemas";
import type { Role, StudioPolicy } from "./types";

export type UploadState = "ready" | "uploading" | "done" | "error";

export interface UploadSubmissionMetadata {
  id: string;
  eventId: string;
  folderId: string | null;
  filename: string;
  caption: string;
  category: string;
  mimeType: string;
  fileSizeBytes: number;
  uploadedBy: string;
  uploadedByRole: Role;
  countsTowardUserQuota: boolean;
  uploadState: UploadState;
  retryCount: number;
  errorMessage?: string;
}

export interface PhotoLifecycleMetadata {
  originalLocation: RawDbPhotoRow["original_location"];
  storageKeyPending: string | null;
  storageKeyThumb: string | null;
  nasRelativePath: string | null;
  purgeAfter: string | null;
  aiStatus: RawDbPhotoRow["ai_status"];
}

export interface QueuedLifecycleJobDescriptor {
  jobType: "generate_thumb" | "nas_pull" | "ai_face_index";
  eventId: string;
  photoId: string;
}

export interface IntendedPurgeCleanup {
  photoId: string;
  deletedPendingKey: string | null;
  deletedThumbKey: string | null;
  reason: "quarantine_expired";
}

const MS_PER_DAY = 86_400_000;

function parseValidIsoMs(iso: string, label: string): number {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) {
    throw new Error(`Invalid ISO timestamp for ${label}: ${iso}`);
  }
  return ms;
}

function addDaysIso(baseIso: string, days: number): string {
  if (!Number.isInteger(days) || days <= 0) {
    throw new Error(`Retention days must be a positive integer (got ${days}).`);
  }
  const baseMs = parseValidIsoMs(baseIso, "nowIso");
  return new Date(baseMs + days * MS_PER_DAY).toISOString();
}

function extractExtension(filename: string, mimeType: string): string {
  const dotIdx = filename.lastIndexOf(".");
  if (dotIdx > 0 && dotIdx < filename.length - 1) {
    return filename.slice(dotIdx + 1).toLowerCase();
  }
  const slashIdx = mimeType.indexOf("/");
  if (slashIdx > 0) {
    const sub = mimeType.slice(slashIdx + 1).toLowerCase();
    return sub === "jpeg" ? "jpg" : sub;
  }
  return "jpg";
}

export function buildPendingStorageKey(
  eventId: string,
  uploadedBy: string,
  photoId: string,
  filename: string,
  mimeType: string
): string {
  const ext = extractExtension(filename, mimeType);
  return `pending/${eventId}/${uploadedBy}/${photoId}.${ext}`;
}

export function buildThumbStorageKey(eventId: string, photoId: string): string {
  return `events/${eventId}/thumbs/${photoId}.webp`;
}

export function extractPhotoLifecycleMetadata(
  row: Pick<
    RawDbPhotoRow,
    | "original_location"
    | "storage_key_pending"
    | "storage_key_thumb"
    | "nas_relative_path"
    | "purge_after"
    | "ai_status"
  >
): PhotoLifecycleMetadata {
  return {
    originalLocation: row.original_location,
    storageKeyPending: row.storage_key_pending,
    storageKeyThumb: row.storage_key_thumb,
    nasRelativePath: row.nas_relative_path,
    purgeAfter: row.purge_after,
    aiStatus: row.ai_status,
  };
}

export function createUploadSubmission(
  input: {
    id: string;
    eventId: string;
    folderId?: string | null;
    filename: string;
    caption: string;
    category: string;
    mimeType: string;
    fileSizeBytes: number;
    uploadedBy: string;
    uploadedByRole: Role;
    countsTowardUserQuota: boolean;
  },
  quotaContext?: {
    existingPhotos: readonly Pick<
      RawDbPhotoRow,
      | "uploaded_by"
      | "counts_toward_user_quota"
      | "moderation_status"
      | "file_size_bytes"
      | "original_location"
    >[];
    quotaBytes: number | null;
    enforceUploadLimits: boolean;
  }
): UploadSubmissionMetadata {
  const parsed = uploadPhotoSchema.safeParse({
    eventId: input.eventId,
    caption: input.caption,
    category: input.category,
    fileSizeBytes: input.fileSizeBytes,
    mimeType: input.mimeType,
  });
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Invalid upload metadata.");
  }

  if (quotaContext && input.countsTowardUserQuota) {
    const usedBytes = calculatePersonalQuotaUsageBytes(
      quotaContext.existingPhotos.map((p) => ({
        uploadedBy: p.uploaded_by,
        countsTowardUserQuota: p.counts_toward_user_quota,
        moderationStatus: p.moderation_status,
        sizeBytes: p.file_size_bytes,
        originalLocation: p.original_location,
      })),
      input.uploadedBy
    );
    const allowed = canUploadWithinQuota(
      usedBytes,
      input.fileSizeBytes,
      quotaContext.quotaBytes,
      quotaContext.enforceUploadLimits
    );
    if (!allowed) {
      throw new Error("Personal upload quota exceeded.");
    }
  }

  return {
    id: input.id,
    eventId: input.eventId,
    folderId: input.folderId ?? null,
    filename: input.filename,
    caption: parsed.data.caption,
    category: parsed.data.category,
    mimeType: parsed.data.mimeType,
    fileSizeBytes: parsed.data.fileSizeBytes,
    uploadedBy: input.uploadedBy,
    uploadedByRole: input.uploadedByRole,
    countsTowardUserQuota: input.countsTowardUserQuota,
    uploadState: "ready",
    retryCount: 0,
  };
}

export function markSubmissionFailed(
  submission: UploadSubmissionMetadata,
  errorMessage: string
): UploadSubmissionMetadata {
  return {
    ...submission,
    uploadState: "error",
    errorMessage: errorMessage.trim() || "Upload failed.",
  };
}

export function retrySubmission(
  submission: UploadSubmissionMetadata
): UploadSubmissionMetadata {
  if (submission.uploadState !== "error") {
    throw new Error(
      `Only failed submissions can be retried (current state: ${submission.uploadState}).`
    );
  }
  return {
    ...submission,
    uploadState: "uploading",
    retryCount: submission.retryCount + 1,
    errorMessage: undefined,
  };
}

export function completeSubmission(
  submission: UploadSubmissionMetadata
): UploadSubmissionMetadata {
  if (submission.uploadState === "error") {
    throw new Error("Cannot complete a failed submission without retrying.");
  }
  return {
    ...submission,
    uploadState: "done",
    errorMessage: undefined,
  };
}

export function formatUploadFailureSummary(
  submissions: readonly UploadSubmissionMetadata[]
): {
  failedCount: number;
  totalRetries: number;
  messages: string[];
} {
  let failedCount = 0;
  let totalRetries = 0;
  const messages: string[] = [];
  for (const item of submissions) {
    totalRetries += item.retryCount;
    if (item.uploadState === "error") {
      failedCount += 1;
      if (item.errorMessage) {
        messages.push(`${item.filename}: ${item.errorMessage}`);
      }
    }
  }
  return { failedCount, totalRetries, messages };
}

export function buildApprovedPhotoJobDescriptors(
  eventId: string,
  photoId: string
): QueuedLifecycleJobDescriptor[] {
  return [
    { jobType: "generate_thumb", eventId, photoId },
    { jobType: "nas_pull", eventId, photoId },
    { jobType: "ai_face_index", eventId, photoId },
  ];
}

/**
 * Converts an upload submission into a raw SQL photo row plus any queued
 * processing job descriptors (for auto-approved staff uploads).
 */
export function createSubmissionLifecycleRecord(
  submission: UploadSubmissionMetadata,
  options: {
    nowIso: string;
    policy: Pick<StudioPolicy, "autoApproveStaff" | "quarantineRetentionDays">;
    source?: RawDbPhotoRow["source"];
  }
): {
  photo: RawDbPhotoRow;
  queuedJobs: QueuedLifecycleJobDescriptor[];
} {
  parseValidIsoMs(options.nowIso, "nowIso");
  const isStaff =
    submission.uploadedByRole === "Studio Staff" ||
    submission.uploadedByRole === "Studio Admin";
  const autoApprove = isStaff && options.policy.autoApproveStaff;

  const photo: RawDbPhotoRow = {
    id: submission.id,
    event_id: submission.eventId,
    folder_id: submission.folderId,
    uploaded_by: submission.uploadedBy,
    source: options.source ?? (isStaff ? "studio_web" : "guest"),
    filename: submission.filename,
    mime_type: submission.mimeType,
    file_size_bytes: submission.fileSizeBytes,
    width: null,
    height: null,
    storage_key_pending: buildPendingStorageKey(
      submission.eventId,
      submission.uploadedBy,
      submission.id,
      submission.filename,
      submission.mimeType
    ),
    storage_key_thumb: null,
    nas_relative_path: null,
    original_location: "r2_pending",
    moderation_status: autoApprove ? "approved" : "pending",
    rejection_reason: null,
    reviewed_by: autoApprove ? submission.uploadedBy : null,
    reviewed_at: autoApprove ? options.nowIso : null,
    purge_after: autoApprove
      ? null
      : addDaysIso(options.nowIso, options.policy.quarantineRetentionDays),
    counts_toward_user_quota: submission.countsTowardUserQuota,
    quality_flag: null,
    ai_status: autoApprove ? "queued" : "waiting",
    captured_at: null,
    created_at: options.nowIso,
  };

  return {
    photo,
    queuedJobs: autoApprove
      ? buildApprovedPhotoJobDescriptors(submission.eventId, submission.id)
      : [],
  };
}

/**
 * Convenience wrapper returning only the created SQL photo row.
 */
export function createPendingSubmissionRow(
  submission: UploadSubmissionMetadata,
  options: {
    nowIso: string;
    policy: Pick<StudioPolicy, "autoApproveStaff" | "quarantineRetentionDays">;
    source?: RawDbPhotoRow["source"];
  }
): RawDbPhotoRow {
  return createSubmissionLifecycleRecord(submission, options).photo;
}

export function approvePhotoTransition(
  row: RawDbPhotoRow,
  reviewedBy: string,
  nowIso: string
): {
  photo: RawDbPhotoRow;
  queuedJobs: QueuedLifecycleJobDescriptor[];
} {
  parseValidIsoMs(nowIso, "nowIso");
  if (row.original_location === "purged") {
    throw new Error(`Cannot approve purged photo ${row.id}.`);
  }
  if (row.moderation_status !== "pending") {
    throw new Error(
      `Only pending photos can be approved (current status: ${row.moderation_status}).`
    );
  }
  if (!reviewedBy.trim()) {
    throw new Error("Reviewer ID is required to approve a photo.");
  }

  const photo: RawDbPhotoRow = {
    ...row,
    moderation_status: "approved",
    rejection_reason: null,
    reviewed_by: reviewedBy,
    reviewed_at: nowIso,
    purge_after: null,
    ai_status: "queued",
  };

  return {
    photo,
    queuedJobs: buildApprovedPhotoJobDescriptors(row.event_id, row.id),
  };
}

export function rejectPhotoTransition(
  row: RawDbPhotoRow,
  reviewedBy: string,
  reason: string,
  options: {
    nowIso: string;
    quarantineRetentionDays: number;
  }
): RawDbPhotoRow {
  parseValidIsoMs(options.nowIso, "nowIso");
  if (row.original_location === "purged") {
    throw new Error(`Cannot reject purged photo ${row.id}.`);
  }
  if (row.moderation_status !== "pending") {
    throw new Error(
      `Only pending photos can be rejected (current status: ${row.moderation_status}).`
    );
  }
  if (!reviewedBy.trim()) {
    throw new Error("Reviewer ID is required to reject a photo.");
  }

  const parsedReason = rejectPhotoSchema.safeParse({
    photoId: row.id,
    reason,
  });
  if (!parsedReason.success) {
    throw new Error(
      parsedReason.error.issues[0]?.message ?? "Invalid rejection reason."
    );
  }

  return {
    ...row,
    moderation_status: "rejected",
    rejection_reason: parsedReason.data.reason,
    reviewed_by: reviewedBy,
    reviewed_at: options.nowIso,
    purge_after: addDaysIso(options.nowIso, options.quarantineRetentionDays),
    ai_status: "waiting",
  };
}

/**
 * Records thumbnail generation independently of NAS sync.
 * Does not alter `original_location` or `nas_relative_path`.
 */
export function markThumbnailGeneratedTransition(
  row: RawDbPhotoRow,
  thumbKey: string = buildThumbStorageKey(row.event_id, row.id)
): RawDbPhotoRow {
  if (row.original_location === "purged") {
    throw new Error(`Cannot generate thumbnail for purged photo ${row.id}.`);
  }
  if (row.moderation_status !== "approved") {
    throw new Error(
      `Only approved photos can have thumbnails generated (status: ${row.moderation_status}).`
    );
  }
  return {
    ...row,
    storage_key_thumb: thumbKey,
  };
}

/**
 * Records original file sync to Studio NAS independently of thumbnail generation.
 * Clears `storage_key_pending` but never marks `storage_key_thumb` ready automatically.
 */
export function markNasSyncedTransition(
  row: RawDbPhotoRow,
  nasRelativePath: string
): RawDbPhotoRow {
  if (row.moderation_status !== "approved") {
    throw new Error(
      `Only approved photos can be synced to NAS (status: ${row.moderation_status}).`
    );
  }
  if (row.original_location !== "r2_pending") {
    throw new Error(
      `Only r2_pending originals can transition to nas_synced (location: ${row.original_location}).`
    );
  }
  if (!nasRelativePath.trim()) {
    throw new Error("NAS relative path is required.");
  }
  return {
    ...row,
    original_location: "nas_synced",
    nas_relative_path: nasRelativePath.trim(),
    storage_key_pending: null,
  };
}

/**
 * Purges an eligible expired quarantine photo (`pending` or `rejected` with `purge_after <= nowIso`).
 * Returns intended cleanup metadata without performing real file deletion.
 */
export function purgeExpiredPhotoTransition(
  row: RawDbPhotoRow,
  nowIso: string
): {
  photo: RawDbPhotoRow;
  cleanup: IntendedPurgeCleanup;
} {
  const nowMs = parseValidIsoMs(nowIso, "nowIso");
  if (row.original_location === "purged") {
    throw new Error(`Photo ${row.id} is already purged.`);
  }
  if (row.moderation_status === "approved") {
    throw new Error(`Approved photo ${row.id} is not eligible for quarantine purge.`);
  }
  if (!row.purge_after) {
    throw new Error(`Photo ${row.id} has no purge_after timestamp.`);
  }
  const purgeAtMs = parseValidIsoMs(row.purge_after, "purge_after");
  if (nowMs < purgeAtMs) {
    throw new Error(
      `Photo ${row.id} has not reached its purge_after boundary (${row.purge_after}).`
    );
  }

  return {
    photo: {
      ...row,
      original_location: "purged",
      storage_key_pending: null,
      storage_key_thumb: null,
    },
    cleanup: {
      photoId: row.id,
      deletedPendingKey: row.storage_key_pending,
      deletedThumbKey: row.storage_key_thumb,
      reason: "quarantine_expired",
    },
  };
}

export function summarizeLifecycleStorage(
  rows: readonly Pick<
    RawDbPhotoRow,
    "counts_toward_user_quota" | "moderation_status" | "file_size_bytes" | "original_location"
  >[]
): StudioStorageSummary {
  return summarizeStudioStorage(
    rows.map((row) => ({
      countsTowardUserQuota: row.counts_toward_user_quota,
      moderationStatus: row.moderation_status,
      sizeBytes: row.file_size_bytes,
      originalLocation: row.original_location,
    }))
  );
}

/**
 * Returns display badges strictly from present lifecycle metadata.
 * Returns `[]` when lifecycle metadata is absent so UI never fabricates status badges.
 */
export function getLifecycleBadgeLabels(
  meta?: Partial<PhotoLifecycleMetadata> | null
): string[] {
  if (!meta) return [];
  if (meta.originalLocation === "purged") {
    return ["Purged"];
  }
  const labels: string[] = [];
  if (meta.originalLocation === "nas_synced") {
    labels.push("NAS Synced");
  } else if (meta.originalLocation === "r2_pending") {
    labels.push("Pending R2");
  }
  if (meta.storageKeyThumb) {
    labels.push("Thumb Ready");
  }
  if (meta.aiStatus === "queued") {
    labels.push("Simulated: AI Queued");
  } else if (meta.aiStatus === "indexed") {
    labels.push("AI Indexed");
  }
  return labels;
}
