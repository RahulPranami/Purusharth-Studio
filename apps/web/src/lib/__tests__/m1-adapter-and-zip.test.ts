import { describe, expect, it } from "vitest";
import {
  InMemoryStorageAdapter,
  MAX_ZIP_BYTES,
  MAX_ZIP_PHOTOS,
  MockRepository,
  SyntheticSqlRepository,
  validateZipSelection,
  type StudioRepository,
  type SyntheticSqlState,
} from "@purusharth/shared";

function createSampleSqlState(): SyntheticSqlState {
  return {
    currentUserId: "user_guest_1",
    events: [
      {
        id: "evt-1",
        slug: "aarav-diya",
        title: "Aarav & Diya",
        event_date: "2026-02-14",
        category: "Wedding",
        invite_code: "AARAV6",
        allow_guest_uploads: true,
        status: "live",
        cover_photo_id: null,
        nas_relative_path: null,
        created_by: "user_admin_1",
        created_at: "2026-02-01T10:00:00Z",
        updated_at: "2026-02-01T10:00:00Z",
        is_public: true,
        cover_url: null,
        photo_count: 2,
      },
      {
        id: "evt-2",
        slug: "kanku-patel",
        title: "Kanku Pagla",
        event_date: "2026-03-01",
        category: "Kanku Pagla",
        invite_code: "KANKU9",
        allow_guest_uploads: false,
        status: "delivered",
        cover_photo_id: null,
        nas_relative_path: null,
        created_by: "user_admin_1",
        created_at: "2026-02-20T10:00:00Z",
        updated_at: "2026-02-20T10:00:00Z",
        is_public: false,
      },
    ],
    photos: [
      {
        id: "ph-1",
        event_id: "evt-1",
        folder_id: null,
        uploaded_by: "user_guest_1",
        source: "guest",
        filename: "haldi_moment.jpg",
        mime_type: "image/jpeg",
        file_size_bytes: 2_000_000,
        width: null,
        height: null,
        storage_key_pending: "pending/evt-1/user_guest_1/ph-1.jpg",
        storage_key_thumb: null,
        nas_relative_path: null,
        original_location: "r2_pending",
        moderation_status: "pending",
        rejection_reason: null,
        reviewed_by: null,
        reviewed_at: null,
        purge_after: null,
        counts_toward_user_quota: true,
        quality_flag: null,
        ai_status: "waiting",
        captured_at: null,
        created_at: "2026-02-14T18:30:00Z",
      },
      {
        id: "ph-2",
        event_id: "evt-1",
        folder_id: "fld-1",
        uploaded_by: "user_staff_1",
        source: "studio_web",
        filename: "mandap.webp",
        mime_type: "image/webp",
        file_size_bytes: 5_000_000,
        width: 1200,
        height: 800,
        storage_key_pending: null,
        storage_key_thumb: "events/evt-1/thumbs/ph-2.webp",
        nas_relative_path: "Events/Aarav-Diya/ph-2.cr3",
        original_location: "nas_synced",
        moderation_status: "approved",
        rejection_reason: null,
        reviewed_by: "user_admin_1",
        reviewed_at: "2026-02-15T09:00:00Z",
        purge_after: null,
        counts_toward_user_quota: false,
        quality_flag: "sharp",
        ai_status: "indexed",
        captured_at: "2026-02-14T23:30:00-05:00",
        created_at: "2026-02-15T08:00:00Z",
        folder_name: "Wedding",
        uploaded_by_role: "staff",
        thumb_url: "https://cdn.example.com/ph-2.webp",
      },
    ],
    favourites: [],
    notifications: [
      {
        id: "n-sys",
        user_id: "user_guest_1",
        event_id: null,
        type: "system.welcome",
        title: "Welcome to Purusharth Studio",
        body: null,
        read_at: null,
        created_at: "2026-02-14T08:00:00Z",
      },
      {
        id: "n-evt",
        user_id: "user_guest_1",
        event_id: "evt-1",
        type: "photos.added",
        title: "New photos added",
        body: null,
        read_at: null,
        created_at: "2026-02-15T08:00:00Z",
      },
      {
        id: "n-other-user",
        user_id: "user_other",
        event_id: "evt-1",
        type: "photos.added",
        title: "Should not appear for user_guest_1",
        body: null,
        read_at: null,
        created_at: "2026-02-15T08:00:00Z",
      },
    ],
  };
}

describe("SyntheticSqlRepository Contract Tests", () => {
  it("persists favourites and notification reads across repository instances sharing state", async () => {
    const sharedState = createSampleSqlState();
    const repo1: StudioRepository = new SyntheticSqlRepository(sharedState);

    expect(await repo1.listPublicEvents()).toHaveLength(1);
    expect((await repo1.joinEventByCode("aarav6"))?.id).toBe("evt-1");
    expect(await repo1.joinEventByCode("INVALID")).toBeNull();

    // Nullable photo fields
    const photos = await repo1.listPhotos("evt-1");
    expect(photos).toHaveLength(2);
    expect(photos[0].category).toBe("Highlights");
    expect(photos[0].caption).toBe("haldi_moment");
    expect(photos[0].url).toBe("");
    expect(photos[1].dateGroup).toBe("15 Feb 2026");

    // Toggle favourite & verify persistence on a fresh adapter instance
    expect(await repo1.toggleFavourite("ph-2")).toBe(true);
    const repo2: StudioRepository = new SyntheticSqlRepository(sharedState);
    expect(await repo2.listFavouritePhotoIds()).toEqual(["ph-2"]);

    // Notifications scoped to currentUserId + nullable event_id
    const notifs = await repo2.listNotifications();
    expect(notifs).toHaveLength(2);
    expect(notifs[0].eventId).toBeNull();
    expect(notifs[0].eventTitle).toBe("Purusharth Studio");
    expect(notifs[1].eventTitle).toBe("Aarav & Diya");

    await repo2.markNotificationRead("n-sys");
    const repo3 = new SyntheticSqlRepository(sharedState);
    const afterOne = await repo3.listNotifications();
    expect(afterOne.find((n) => n.id === "n-sys")?.unread).toBe(false);
    expect(afterOne.find((n) => n.id === "n-evt")?.unread).toBe(true);

    await repo3.markAllNotificationsRead();
    expect((await repo3.listNotifications()).every((n) => !n.unread)).toBe(true);

    // Storage summary separates personal uploads from studio delivery
    expect(await repo3.getStorageSummary()).toEqual({
      personalUploadBytes: 2_000_000,
      personalUploadCount: 1,
      studioDeliveryBytes: 5_000_000,
      studioDeliveryCount: 1,
      quarantinedBytes: 2_000_000,
    });
  });

  it("handles empty datasets cleanly", async () => {
    const emptyRepo = new SyntheticSqlRepository({
      currentUserId: "user_empty",
      events: [],
      photos: [],
      favourites: [],
      notifications: [],
    });

    expect(await emptyRepo.listEvents()).toEqual([]);
    expect(await emptyRepo.listPublicEvents()).toEqual([]);
    expect(await emptyRepo.joinEventByCode("OXSUB0")).toBeNull();
    expect(await emptyRepo.listPhotos()).toEqual([]);
    expect(await emptyRepo.listFavouritePhotoIds()).toEqual([]);
    expect(await emptyRepo.listNotifications()).toEqual([]);
    expect(await emptyRepo.getStorageSummary()).toEqual({
      personalUploadBytes: 0,
      personalUploadCount: 0,
      studioDeliveryBytes: 0,
      studioDeliveryCount: 0,
      quarantinedBytes: 0,
    });
  });

  it("propagates errors for missing targets and simulated failures", async () => {
    const state = createSampleSqlState();
    const repo = new SyntheticSqlRepository(state);

    await expect(repo.toggleFavourite("missing-photo")).rejects.toThrow("Photo not found");
    await expect(repo.markNotificationRead("missing-notif")).rejects.toThrow(
      "Notification not found"
    );

    const failingRepo = new SyntheticSqlRepository(state, {
      beforeOperation: (op) => {
        if (op === "listPhotos") {
          throw new Error("Synthetic DB connection timeout");
        }
      },
    });
    await expect(failingRepo.listPhotos()).rejects.toThrow("Synthetic DB connection timeout");
  });

  it("preserves MockRepository behaviour alongside SyntheticSqlRepository", async () => {
    const mock = new MockRepository(new InMemoryStorageAdapter());
    expect((await mock.listEvents()).length).toBeGreaterThanOrEqual(2);
    expect(await mock.toggleFavourite("p-seed-1")).toBe(true);
    expect(await mock.listFavouritePhotoIds()).toEqual(["p-seed-1"]);
  });
});

describe("ZIP Bulk Download Limits (50 photos / 500 MB = 500,000,000 bytes)", () => {
  it("accepts exact boundaries and rejects empty, invalid, or oversized selections", () => {
    expect(MAX_ZIP_BYTES).toBe(500_000_000);
    expect(validateZipSelection([])).toMatchObject({
      ok: false,
      code: "EMPTY_SELECTION",
    });

    // Rejects invalid sizes: negative, NaN, Infinity, -Infinity, fractional bytes
    for (const invalidSize of [-1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, 12.5]) {
      expect(
        validateZipSelection([{ id: "bad-size", sizeBytes: invalidSize }])
      ).toMatchObject({
        ok: false,
        code: "INVALID_SIZE",
      });
    }

    // Exactly 50 photos within 500,000,000 bytes -> allowed
    const fiftyPhotos = Array.from({ length: MAX_ZIP_PHOTOS }, (_, idx) => ({
      id: `p-${idx}`,
      sizeBytes: 1_000_000,
    }));
    expect(validateZipSelection(fiftyPhotos)).toEqual({
      ok: true,
      photoCount: 50,
      totalBytes: 50_000_000,
    });

    // 51 photos -> rejected even if tiny
    const fiftyOnePhotos = [
      ...fiftyPhotos,
      { id: "p-51", sizeBytes: 1_000 },
    ];
    expect(validateZipSelection(fiftyOnePhotos)).toMatchObject({
      ok: false,
      code: "TOO_MANY_PHOTOS",
      photoCount: 51,
    });

    // Exactly 500,000,000 bytes -> allowed
    expect(
      validateZipSelection([{ id: "exact-max", sizeBytes: MAX_ZIP_BYTES }])
    ).toEqual({
      ok: true,
      photoCount: 1,
      totalBytes: 500_000_000,
    });

    // 500,000,001 bytes -> rejected
    expect(
      validateZipSelection([{ id: "over-max", sizeBytes: MAX_ZIP_BYTES + 1 }])
    ).toMatchObject({
      ok: false,
      code: "SIZE_EXCEEDED",
      totalBytes: 500_000_001,
    });
  });
});
