import {
  approvePhotoTransition,
  buildApprovedPhotoJobDescriptors,
  calculatePersonalQuotaUsageBytes,
  createPendingSubmissionRow,
  createSubmissionLifecycleRecord,
  createUploadSubmission,
  mapDbPhotoToStudioPhoto,
  markNasSyncedTransition,
  markSubmissionFailed,
  purgeExpiredPhotoTransition,
  rejectPhotoTransition,
  retrySubmission,
  summarizeLifecycleStorage,
  summarizeStudioStorage,
} from "@purusharth/shared";

describe("M1 Media Lifecycle & Moderation (Mobile)", () => {
  it("handles deterministic transitions, retry counts, expiry boundaries, and storage separation", () => {
    const sub = createUploadSubmission({
      id: "m-ph-1",
      eventId: "evt-m1",
      filename: "entry.jpg",
      caption: "Bride Entry",
      category: "Wedding",
      mimeType: "image/jpeg",
      fileSizeBytes: 2_000_000,
      uploadedBy: "user_guest_m",
      uploadedByRole: "Guest",
      countsTowardUserQuota: true,
    });

    const retried = retrySubmission(markSubmissionFailed(sub, "Offline"));
    expect(retried.retryCount).toBe(1);

    const pending = createPendingSubmissionRow(retried, {
      nowIso: "2026-04-01T00:00:00.000Z",
      policy: { autoApproveStaff: true, quarantineRetentionDays: 30 },
    });
    expect(pending.moderation_status).toBe("pending");
    expect(summarizeLifecycleStorage([pending]).personalUploadBytes).toBe(2_000_000);

    const { photo: approved } = approvePhotoTransition(
      pending,
      "user_admin",
      "2026-04-01T02:00:00.000Z"
    );
    const synced = markNasSyncedTransition(approved, "Events/M1/entry.jpg");
    expect(synced.storage_key_thumb).toBeNull();

    const rejected = rejectPhotoTransition(
      { ...pending, id: "m-ph-2" },
      "user_admin",
      "Duplicate frame",
      { nowIso: "2026-04-01T03:00:00.000Z", quarantineRetentionDays: 30 }
    );
    expect(() =>
      purgeExpiredPhotoTransition(rejected, "2026-04-30T23:59:59.999Z")
    ).toThrow("purge_after boundary");

    const { photo: purged, cleanup } = purgeExpiredPhotoTransition(
      rejected,
      "2026-05-01T03:00:00.000Z"
    );
    expect(purged.original_location).toBe("purged");
    expect(cleanup.reason).toBe("quarantine_expired");

    const purgedPending = purgeExpiredPhotoTransition(
      pending,
      "2026-05-01T03:00:00.000Z"
    ).photo;
    expect(purgedPending.moderation_status).toBe("pending");
    expect(summarizeLifecycleStorage([purgedPending]).personalUploadBytes).toBe(0);

    const staffSub = createUploadSubmission({
      id: "m-ph-staff",
      eventId: "evt-m1",
      filename: "staff.jpg",
      caption: "Staff Shot",
      category: "Wedding",
      mimeType: "image/jpeg",
      fileSizeBytes: 4_000_000,
      uploadedBy: "user_staff",
      uploadedByRole: "Studio Staff",
      countsTowardUserQuota: false,
    });
    const staffRecord = createSubmissionLifecycleRecord(staffSub, {
      nowIso: "2026-04-01T00:00:00.000Z",
      policy: { autoApproveStaff: true, quarantineRetentionDays: 30 },
    });
    expect(staffRecord.queuedJobs).toEqual(
      buildApprovedPhotoJobDescriptors("evt-m1", "m-ph-staff")
    );
    const mappedPurged = mapDbPhotoToStudioPhoto(purgedPending);
    expect(mappedPurged.originalLocation).toBe("purged");
    expect(summarizeStudioStorage([mappedPurged]).personalUploadBytes).toBe(0);
    expect(calculatePersonalQuotaUsageBytes([mappedPurged], "user_guest_m")).toBe(0);
  });
});
