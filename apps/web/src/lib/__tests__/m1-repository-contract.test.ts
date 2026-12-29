import { describe, expect, it } from "vitest";
import {
  InMemoryStorageAdapter,
  MockRepository,
  SyntheticSqlRepository,
  createStudioRepository,
  formatCaptionFromFilename,
  formatIsoDateLabel,
  mapDbEventToStudioEvent,
  mapDbFavouriteToPhotoId,
  mapDbNotificationToStudioNotification,
  mapDbPhotoToStudioPhoto,
  mapDbPhotosToStorageSummary,
  mapDbPolicyToStudioPolicy,
  mapDbRoleToDomainRole,
  type ProjectedDbEventRow,
  type ProjectedDbNotificationRow,
  type ProjectedDbPhotoRow,
  type RawDbEventRow,
  type RawDbFavouriteRow,
  type RawDbNotificationRow,
  type RawDbPhotoRow,
  type RawDbStudioPolicyRow,
} from "@purusharth/shared";

describe("M1 StudioRepository Contract & SQL-Shaped Data Mappers", () => {
  it("preserves MockRepository behaviour and satisfies expanded StudioRepository contract", async () => {
    const storage = new InMemoryStorageAdapter();
    const repo = new MockRepository(storage);

    const events = await repo.listEvents();
    expect(events.length).toBeGreaterThanOrEqual(2);

    const photos = await repo.listPhotos("vidhi-raj");
    expect(photos).toHaveLength(2);
    expect(photos.every((p) => p.eventId === "vidhi-raj")).toBe(true);

    expect(await repo.listFavouritePhotoIds()).toEqual([]);
    expect(await repo.toggleFavourite("p-seed-1")).toBe(true);
    expect(await repo.listFavouritePhotoIds()).toEqual(["p-seed-1"]);
    expect(await repo.toggleFavourite("p-seed-1")).toBe(false);
    expect(await repo.listFavouritePhotoIds()).toEqual([]);

    const storageSummary = await repo.getStorageSummary();
    expect(storageSummary).toEqual({
      personalUploadBytes: 2_400_000,
      personalUploadCount: 1,
      studioDeliveryBytes: 4_800_000,
      studioDeliveryCount: 1,
      quarantinedBytes: 2_400_000,
    });
  });

  it("maps raw SQL event, photo, favourite, and nullable notification rows deterministically", () => {
    const rawEvent: RawDbEventRow = {
      id: "evt-raw-1",
      slug: "diya-aarav",
      title: "Diya & Aarav",
      event_date: "2026-02-14",
      category: "Wedding",
      invite_code: "diya26",
      allow_guest_uploads: true,
      status: "live",
      cover_photo_id: null,
      nas_relative_path: null,
      created_by: "user_studio_admin",
      created_at: "2026-01-01T10:00:00Z",
      updated_at: "2026-01-01T10:00:00Z",
    };

    const mappedRawEvent = mapDbEventToStudioEvent(rawEvent);
    expect(mappedRawEvent.code).toBe("DIYA26");
    expect(mappedRawEvent.date).toBe("14 Feb 2026");
    expect(mappedRawEvent.coverUrl).toBe("");
    expect(mappedRawEvent.isPublic).toBe(false);

    // Raw SQL photo with nullable folder_id, rejection_reason, quality_flag, captured_at
    const rawPhoto: RawDbPhotoRow = {
      id: "ph-raw-1",
      event_id: "evt-raw-1",
      folder_id: null,
      uploaded_by: "user_guest_1",
      source: "guest",
      filename: "IMG_1042.JPG",
      mime_type: "image/jpeg",
      file_size_bytes: 3_500_000,
      width: null,
      height: null,
      storage_key_pending: "pending/evt-raw-1/user_guest_1/ph-raw-1.jpg",
      storage_key_thumb: null,
      nas_relative_path: null,
      original_location: "r2_pending",
      moderation_status: "pending",
      rejection_reason: null,
      reviewed_by: null,
      reviewed_at: null,
      purge_after: "2026-03-16T10:00:00Z",
      counts_toward_user_quota: true,
      quality_flag: null,
      ai_status: "waiting",
      captured_at: null,
      created_at: "2026-02-14T18:30:00Z",
    };

    const mappedRawPhoto = mapDbPhotoToStudioPhoto(rawPhoto);
    expect(mappedRawPhoto.uploadedBy).toBe("user_guest_1");
    expect(mappedRawPhoto.sizeBytes).toBe(3_500_000);
    expect(mappedRawPhoto.category).toBe("Highlights");
    expect(mappedRawPhoto.caption).toBe("IMG_1042");
    expect(mappedRawPhoto.dateGroup).toBe("14 Feb 2026");
    expect(mappedRawPhoto.rejectionReason).toBeUndefined();
    expect(mappedRawPhoto.qualityFlag).toBeUndefined();

    // Nullable notifications.event_id & body
    const systemNotif: RawDbNotificationRow = {
      id: "notif-sys-1",
      user_id: "user_guest_1",
      event_id: null,
      type: "account.welcome",
      title: "Welcome to Purusharth Studio",
      body: null,
      read_at: null,
      created_at: "2026-02-14T08:00:00Z",
    };
    const mappedSysNotif = mapDbNotificationToStudioNotification(systemNotif);
    expect(mappedSysNotif.eventId).toBeNull();
    expect(mappedSysNotif.eventTitle).toBe("Purusharth Studio");
    expect(mappedSysNotif.timeAgo).toBe("14 Feb 2026");
    expect(mappedSysNotif.unread).toBe(true);

    const favRow: RawDbFavouriteRow = {
      user_id: "user_guest_1",
      photo_id: "ph-raw-1",
      is_album_pick: true,
      created_at: "2026-02-14T19:00:00Z",
    };
    expect(mapDbFavouriteToPhotoId(favRow)).toBe("ph-raw-1");
  });

  it("maps projected rows, ISO/caption helpers, storage summary, and studio policy", () => {
    const projectedEvent: ProjectedDbEventRow = {
      id: "evt-proj-1",
      slug: "kanku-patel",
      title: "Kanku Pagla — Patel Family",
      event_date: "2025-12-02",
      category: "Kanku Pagla",
      invite_code: "KANKU9",
      allow_guest_uploads: true,
      status: "delivered",
      cover_photo_id: "ph-1",
      nas_relative_path: "Events/Kanku-Patel",
      created_by: "user_studio_admin",
      created_at: "2025-12-01T09:00:00Z",
      updated_at: "2025-12-02T09:00:00Z",
      is_public: true,
      cover_url: "https://cdn.example.com/kanku-cover.webp",
      photo_count: 64,
      new_photos_count: 10,
      matched_count: 5,
      destination: "Studio NAS Sync",
      event_date_label: "02 Dec 2025",
    };
    const mappedEvent = mapDbEventToStudioEvent(projectedEvent);
    expect(mappedEvent.photoCount).toBe(64);
    expect(mappedEvent.isPublic).toBe(true);
    expect(mappedEvent.destination).toBe("Studio NAS Sync");

    const projectedPhoto: ProjectedDbPhotoRow = {
      id: "ph-proj-1",
      event_id: "evt-proj-1",
      folder_id: "fld-1",
      uploaded_by: "user_staff_1",
      source: "studio_web",
      filename: "couple-entry.cr3",
      mime_type: "image/webp",
      file_size_bytes: 5_200_000,
      width: 1200,
      height: 800,
      storage_key_pending: null,
      storage_key_thumb: "events/evt-proj-1/thumbs/ph-proj-1.webp",
      nas_relative_path: "Events/Kanku-Patel/Ceremony/ph-proj-1.cr3",
      original_location: "nas_synced",
      moderation_status: "approved",
      rejection_reason: null,
      reviewed_by: "user_studio_admin",
      reviewed_at: "2025-12-02T12:00:00Z",
      purge_after: null,
      counts_toward_user_quota: false,
      quality_flag: "sharp",
      ai_status: "indexed",
      captured_at: "2025-12-02T10:15:00Z",
      created_at: "2025-12-02T11:00:00Z",
      folder_name: "Ceremony",
      caption: "Mandap Entry",
      thumb_url: "https://cdn.example.com/ph-proj-1.webp",
      uploaded_by_role: "staff",
      matched_face: true,
    };
    const mappedPhoto = mapDbPhotoToStudioPhoto(projectedPhoto);
    expect(mappedPhoto.category).toBe("Ceremony");
    expect(mappedPhoto.caption).toBe("Mandap Entry");
    expect(mappedPhoto.uploadedByRole).toBe("Studio Staff");
    expect(mappedPhoto.matchedFace).toBe(true);
    expect(mappedPhoto.dateGroup).toBe("02 Dec 2025");

    const projectedNotif: ProjectedDbNotificationRow = {
      id: "n-proj-1",
      user_id: "user_guest_1",
      event_id: "evt-proj-1",
      type: "photos.matched",
      title: "5 photos of you found",
      body: null,
      read_at: "2025-12-02T14:00:00Z",
      created_at: "2025-12-02T13:00:00Z",
      event_title: "Kanku Pagla — Patel Family",
      time_ago_label: "2h ago",
    };
    const mappedNotif = mapDbNotificationToStudioNotification(projectedNotif);
    expect(mappedNotif.unread).toBe(false);
    expect(mappedNotif.eventTitle).toBe("Kanku Pagla — Patel Family");
    expect(mappedNotif.timeAgo).toBe("2h ago");

    expect(formatIsoDateLabel("2026-02-14")).toBe("14 Feb 2026");
    expect(formatIsoDateLabel("2026-02-14T18:30:00Z")).toBe("14 Feb 2026");
    expect(formatIsoDateLabel("2026-02-14T23:30:00-05:00")).toBe("15 Feb 2026");
    expect(formatIsoDateLabel("2026-02-15T01:00:00+05:30")).toBe("14 Feb 2026");
    expect(formatIsoDateLabel("not-a-date")).toBe("not-a-date");
    expect(formatIsoDateLabel("2026-13-40")).toBe("2026-13-40");
    expect(formatCaptionFromFilename("sangeet_01.heic")).toBe("sangeet_01");

    const summary = mapDbPhotosToStorageSummary([
      { counts_toward_user_quota: false, moderation_status: "approved", file_size_bytes: 10_000 },
      { counts_toward_user_quota: true, moderation_status: "pending", file_size_bytes: 2_500 },
      { counts_toward_user_quota: true, moderation_status: "approved", file_size_bytes: 1_500 },
      { counts_toward_user_quota: true, moderation_status: "rejected", file_size_bytes: 9_000 },
    ]);
    expect(summary).toEqual({
      personalUploadBytes: 4_000,
      personalUploadCount: 2,
      studioDeliveryBytes: 10_000,
      studioDeliveryCount: 1,
      quarantinedBytes: 2_500,
    });

    const policyRow: RawDbStudioPolicyRow = {
      default_guest_quota_bytes: 2 * 1024 * 1024 * 1024,
      enforce_upload_limits: true,
      auto_approve_staff: true,
      auto_flag_blurry: true,
      quarantine_retention_days: 30,
      event_archive_after_months: 12,
      default_download_quality: "original",
    };
    expect(mapDbPolicyToStudioPolicy(policyRow).autoApproveStaff).toBe(true);
    expect(mapDbRoleToDomainRole("owner_admin")).toBe("Studio Admin");
    expect(mapDbRoleToDomainRole("full")).toBe("Guest");

    // Repository factory defaults to MockRepository and supports synthetic-sql
    expect(createStudioRepository()).toBeInstanceOf(MockRepository);
    expect(() => createStudioRepository({ mode: "synthetic-sql" })).toThrow(
      "syntheticState is required"
    );
    expect(
      createStudioRepository({
        mode: "synthetic-sql",
        syntheticState: {
          currentUserId: "u1",
          events: [],
          photos: [],
          favourites: [],
          notifications: [],
        },
      })
    ).toBeInstanceOf(SyntheticSqlRepository);
  });
});
