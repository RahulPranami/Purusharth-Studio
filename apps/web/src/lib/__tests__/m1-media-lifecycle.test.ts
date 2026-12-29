import { describe, expect, it } from "vitest";
import {
  approvePhotoTransition,
  buildApprovedPhotoJobDescriptors,
  calculatePersonalQuotaUsageBytes,
  completeSubmission,
  createPendingSubmissionRow,
  createSubmissionLifecycleRecord,
  createUploadSubmission,
  extractPhotoLifecycleMetadata,
  formatUploadFailureSummary,
  mapDbPhotoToStudioPhoto,
  markNasSyncedTransition,
  markSubmissionFailed,
  markThumbnailGeneratedTransition,
  purgeExpiredPhotoTransition,
  rejectPhotoTransition,
  retrySubmission,
  summarizeLifecycleStorage,
  summarizeStudioStorage,
  type StudioPolicy,
} from "@purusharth/shared";

const BASE_POLICY: Pick<StudioPolicy, "autoApproveStaff" | "quarantineRetentionDays"> = {
  autoApproveStaff: true,
  quarantineRetentionDays: 30,
};

describe("M1 Media Lifecycle & Moderation (Synthetic)", () => {
  it("tracks upload submission metadata, retries, failures, and quota enforcement", () => {
    const guestSub = createUploadSubmission(
      {
        id: "ph-u1",
        eventId: "evt-1",
        filename: "haldi.jpg",
        caption: "Haldi Moment",
        category: "Wedding",
        mimeType: "image/jpeg",
        fileSizeBytes: 2_500_000,
        uploadedBy: "user_guest_1",
        uploadedByRole: "Guest",
        countsTowardUserQuota: true,
      },
      {
        existingPhotos: [],
        quotaBytes: 5_000_000,
        enforceUploadLimits: true,
      }
    );
    expect(guestSub.uploadState).toBe("ready");
    expect(guestSub.retryCount).toBe(0);

    // Over-quota upload is rejected when enforceUploadLimits = true
    expect(() =>
      createUploadSubmission(
        {
          id: "ph-over",
          eventId: "evt-1",
          filename: "huge.jpg",
          caption: "Huge Shot",
          category: "Wedding",
          mimeType: "image/jpeg",
          fileSizeBytes: 6_000_000,
          uploadedBy: "user_guest_1",
          uploadedByRole: "Guest",
          countsTowardUserQuota: true,
        },
        {
          existingPhotos: [],
          quotaBytes: 5_000_000,
          enforceUploadLimits: true,
        }
      )
    ).toThrow("Personal upload quota exceeded");

    // Retry & failure presentation
    expect(() => retrySubmission(guestSub)).toThrow("Only failed submissions");
    const failed1 = markSubmissionFailed(guestSub, "Network reset");
    const retried1 = retrySubmission(failed1);
    expect(retried1.retryCount).toBe(1);
    expect(retried1.uploadState).toBe("uploading");

    const failed2 = markSubmissionFailed(retried1, "Timeout");
    expect(formatUploadFailureSummary([failed2])).toEqual({
      failedCount: 1,
      totalRetries: 1,
      messages: ["haldi.jpg: Timeout"],
    });

    const retried2 = retrySubmission(failed2);
    const done = completeSubmission(retried2);
    expect(done.retryCount).toBe(2);
    expect(done.uploadState).toBe("done");
  });

  it("separates thumbnail generation from NAS sync and preserves deterministic timestamps", () => {
    const guestSub = createUploadSubmission({
      id: "ph-1",
      eventId: "evt-1",
      filename: "sangeet.heic",
      caption: "Sangeet Dance",
      category: "Wedding",
      mimeType: "image/heic",
      fileSizeBytes: 4_000_000,
      uploadedBy: "user_guest_1",
      uploadedByRole: "Guest",
      countsTowardUserQuota: true,
    });

    const pendingRow = createPendingSubmissionRow(guestSub, {
      nowIso: "2026-02-01T10:00:00.000Z",
      policy: BASE_POLICY,
    });
    expect(pendingRow.moderation_status).toBe("pending");
    expect(pendingRow.purge_after).toBe("2026-03-03T10:00:00.000Z");
    expect(pendingRow.storage_key_pending).toBe("pending/evt-1/user_guest_1/ph-1.heic");

    // Invalid transitions before approval
    expect(() => markNasSyncedTransition(pendingRow, "Events/E1/ph-1.heic")).toThrow(
      "Only approved photos"
    );
    expect(() => markThumbnailGeneratedTransition(pendingRow)).toThrow("Only approved photos");

    const { photo: approvedRow, queuedJobs } = approvePhotoTransition(
      pendingRow,
      "user_studio_admin",
      "2026-02-02T12:00:00.000Z"
    );
    expect(approvedRow.moderation_status).toBe("approved");
    expect(approvedRow.purge_after).toBeNull();
    expect(queuedJobs.map((j) => j.jobType)).toEqual([
      "generate_thumb",
      "nas_pull",
      "ai_face_index",
    ]);

    // NAS sync does NOT automatically set storage_key_thumb
    const nasSyncedRow = markNasSyncedTransition(approvedRow, "Events/E1/Wedding/ph-1.heic");
    expect(nasSyncedRow.original_location).toBe("nas_synced");
    expect(nasSyncedRow.storage_key_pending).toBeNull();
    expect(nasSyncedRow.storage_key_thumb).toBeNull();

    // Thumbnail generation runs independently
    const thumbAndNasRow = markThumbnailGeneratedTransition(nasSyncedRow);
    expect(extractPhotoLifecycleMetadata(thumbAndNasRow)).toEqual({
      originalLocation: "nas_synced",
      storageKeyPending: null,
      storageKeyThumb: "events/evt-1/thumbs/ph-1.webp",
      nasRelativePath: "Events/E1/Wedding/ph-1.heic",
      purgeAfter: null,
      aiStatus: "queued",
    });

    // Double approval / rejecting approved photo fail cleanly
    expect(() =>
      approvePhotoTransition(approvedRow, "user_studio_admin", "2026-02-02T12:05:00.000Z")
    ).toThrow("Only pending photos");
    expect(() =>
      rejectPhotoTransition(approvedRow, "user_studio_admin", "Blurry photo", {
        nowIso: "2026-02-02T12:05:00.000Z",
        quarantineRetentionDays: 30,
      })
    ).toThrow("Only pending photos");
  });

  it("enforces rejection reasons, expiry boundaries, cleanup metadata, and storage accounting", () => {
    const guestSub = createUploadSubmission({
      id: "ph-rej",
      eventId: "evt-1",
      filename: "blurry.jpg",
      caption: "Blurry Shot",
      category: "Highlights",
      mimeType: "image/jpeg",
      fileSizeBytes: 3_000_000,
      uploadedBy: "user_guest_1",
      uploadedByRole: "Guest",
      countsTowardUserQuota: true,
    });
    const pendingRow = createPendingSubmissionRow(guestSub, {
      nowIso: "2026-02-01T00:00:00.000Z",
      policy: BASE_POLICY,
    });

    // Studio delivery upload (auto-approved, does NOT count toward user quota)
    const studioSub = createUploadSubmission({
      id: "ph-studio",
      eventId: "evt-1",
      filename: "couple.jpg",
      caption: "Couple Portrait",
      category: "Wedding",
      mimeType: "image/jpeg",
      fileSizeBytes: 8_000_000,
      uploadedBy: "user_staff_1",
      uploadedByRole: "Studio Staff",
      countsTowardUserQuota: false,
    });
    const studioRow = createPendingSubmissionRow(studioSub, {
      nowIso: "2026-02-01T00:00:00.000Z",
      policy: BASE_POLICY,
    });
    expect(studioRow.moderation_status).toBe("approved");

    // Empty / short rejection reason fails
    expect(() =>
      rejectPhotoTransition(pendingRow, "user_staff_1", "no", {
        nowIso: "2026-02-02T00:00:00.000Z",
        quarantineRetentionDays: 30,
      })
    ).toThrow("brief rejection reason");

    const rejectedRow = rejectPhotoTransition(
      pendingRow,
      "user_staff_1",
      "Motion blur on subject",
      {
        nowIso: "2026-02-02T00:00:00.000Z",
        quarantineRetentionDays: 30,
      }
    );
    expect(rejectedRow.moderation_status).toBe("rejected");
    expect(rejectedRow.rejection_reason).toBe("Motion blur on subject");
    expect(rejectedRow.purge_after).toBe("2026-03-04T00:00:00.000Z");

    // Storage accounting: rejected guest upload excluded; studio delivery separated
    expect(summarizeLifecycleStorage([rejectedRow, studioRow])).toEqual({
      personalUploadBytes: 0,
      personalUploadCount: 0,
      studioDeliveryBytes: 8_000_000,
      studioDeliveryCount: 1,
      quarantinedBytes: 0,
    });
    expect(
      calculatePersonalQuotaUsageBytes(
        [
          {
            uploadedBy: rejectedRow.uploaded_by,
            countsTowardUserQuota: rejectedRow.counts_toward_user_quota,
            moderationStatus: rejectedRow.moderation_status,
            sizeBytes: rejectedRow.file_size_bytes,
          },
        ],
        "user_guest_1"
      )
    ).toBe(0);

    // Expiry boundaries: 1ms before purge_after is NOT eligible
    expect(() =>
      purgeExpiredPhotoTransition(rejectedRow, "2026-03-03T23:59:59.999Z")
    ).toThrow("has not reached its purge_after boundary");

    // Approved photo is never eligible for quarantine purge
    expect(() =>
      purgeExpiredPhotoTransition(studioRow, "2026-03-04T00:00:00.000Z")
    ).toThrow("not eligible");

    // Exact boundary IS eligible and returns intended cleanup metadata
    const { photo: purgedRow, cleanup } = purgeExpiredPhotoTransition(
      rejectedRow,
      "2026-03-04T00:00:00.000Z"
    );
    expect(purgedRow.original_location).toBe("purged");
    expect(purgedRow.storage_key_pending).toBeNull();
    expect(cleanup).toEqual({
      photoId: "ph-rej",
      deletedPendingKey: "pending/evt-1/user_guest_1/ph-rej.jpg",
      deletedThumbKey: null,
      reason: "quarantine_expired",
    });

    // Purged photo cannot be purged or approved again
    expect(() =>
      purgeExpiredPhotoTransition(purgedRow, "2026-03-05T00:00:00.000Z")
    ).toThrow("already purged");
    expect(() =>
      approvePhotoTransition(purgedRow, "user_studio_admin", "2026-03-05T00:00:00.000Z")
    ).toThrow("Cannot approve purged photo");

    // Purged pending photo is excluded from active storage & personal quota checks
    // while preserving its historical moderation_status metadata.
    const purgedPending = purgeExpiredPhotoTransition(
      pendingRow,
      "2026-03-04T00:00:00.000Z"
    ).photo;
    expect(purgedPending.moderation_status).toBe("pending");
    expect(purgedPending.original_location).toBe("purged");
    expect(summarizeLifecycleStorage([purgedPending])).toEqual({
      personalUploadBytes: 0,
      personalUploadCount: 0,
      studioDeliveryBytes: 0,
      studioDeliveryCount: 0,
      quarantinedBytes: 0,
    });
    const newUploadAfterPurge = createUploadSubmission(
      {
        id: "ph-after-purge",
        eventId: "evt-1",
        filename: "fresh.jpg",
        caption: "Fresh Upload",
        category: "Wedding",
        mimeType: "image/jpeg",
        fileSizeBytes: 3_000_000,
        uploadedBy: "user_guest_1",
        uploadedByRole: "Guest",
        countsTowardUserQuota: true,
      },
      {
        existingPhotos: [purgedPending],
        quotaBytes: 3_000_000,
        enforceUploadLimits: true,
      }
    );
    expect(newUploadAfterPurge.fileSizeBytes).toBe(3_000_000);

    // Auto-approved staff submission produces identical job descriptors to manual approval
    const staffAutoRecord = createSubmissionLifecycleRecord(studioSub, {
      nowIso: "2026-02-01T00:00:00.000Z",
      policy: BASE_POLICY,
    });
    expect(staffAutoRecord.photo.moderation_status).toBe("approved");
    expect(staffAutoRecord.queuedJobs).toEqual(
      buildApprovedPhotoJobDescriptors("evt-1", "ph-studio")
    );
    const mappedPurged = mapDbPhotoToStudioPhoto(purgedPending);
    expect(mappedPurged.originalLocation).toBe("purged");
    expect(summarizeStudioStorage([mappedPurged])).toEqual({
      personalUploadBytes: 0,
      personalUploadCount: 0,
      studioDeliveryBytes: 0,
      studioDeliveryCount: 0,
      quarantinedBytes: 0,
    });
    expect(calculatePersonalQuotaUsageBytes([mappedPurged], "user_guest_1")).toBe(0);
  });
});
