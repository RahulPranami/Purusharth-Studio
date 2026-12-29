import {
  InMemoryStorageAdapter,
  MockRepository,
  SyntheticSqlRepository,
  createStudioRepository,
  formatIsoDateLabel,
  mapDbEventToStudioEvent,
  mapDbNotificationToStudioNotification,
  mapDbPhotoToStudioPhoto,
  mapDbPhotosToStorageSummary,
  mapDbRoleToDomainRole,
  type RawDbNotificationRow,
  type RawDbPhotoRow,
} from "@purusharth/shared";

describe("M1 StudioRepository Contract (Mobile)", () => {
  it("supports photos, favourites persistence, and storage summary on MockRepository", async () => {
    const repo = new MockRepository(new InMemoryStorageAdapter());

    const photos = await repo.listPhotos("vidhi-raj");
    expect(photos).toHaveLength(2);

    await repo.toggleFavourite("p-seed-1");
    expect(await repo.listFavouritePhotoIds()).toEqual(["p-seed-1"]);

    const summary = await repo.getStorageSummary();
    expect(summary.studioDeliveryBytes).toBe(4_800_000);
    expect(summary.personalUploadBytes).toBe(2_400_000);
  });

  it("maps raw SQL-shaped rows with nullable fields to domain contracts", () => {
    expect(mapDbRoleToDomainRole("owner_admin")).toBe("Studio Admin");
    expect(mapDbRoleToDomainRole("full")).toBe("Guest");

    const event = mapDbEventToStudioEvent({
      id: "e-1",
      slug: "meera-kunal",
      invite_code: "mk2026",
      title: "Meera & Kunal",
      event_date: "2026-01-05",
      category: "Wedding",
      allow_guest_uploads: true,
      status: "live",
      cover_photo_id: null,
      nas_relative_path: null,
      created_by: "user_admin",
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    });
    expect(event.code).toBe("MK2026");
    expect(event.date).toBe("05 Jan 2026");

    const rawPhoto: RawDbPhotoRow = {
      id: "p-1",
      event_id: "e-1",
      folder_id: null,
      uploaded_by: "user_guest_1",
      source: "guest",
      filename: "haldi_photo.png",
      mime_type: "image/png",
      file_size_bytes: 1024,
      width: null,
      height: null,
      storage_key_pending: "pending/e-1/user_guest_1/p-1.png",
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
      created_at: "2026-01-05T10:00:00Z",
    };
    const mappedPhoto = mapDbPhotoToStudioPhoto(rawPhoto);
    expect(mappedPhoto.caption).toBe("haldi_photo");
    expect(mappedPhoto.category).toBe("Highlights");
    expect(mappedPhoto.sizeBytes).toBe(1024);

    const rawNotif: RawDbNotificationRow = {
      id: "n-1",
      user_id: "user_guest_1",
      event_id: null,
      type: "system.info",
      title: "Quota updated",
      body: null,
      read_at: null,
      created_at: "2026-01-05T12:00:00Z",
    };
    const mappedNotif = mapDbNotificationToStudioNotification(rawNotif);
    expect(mappedNotif.eventId).toBeNull();
    expect(mappedNotif.eventTitle).toBe("Purusharth Studio");

    const summary = mapDbPhotosToStorageSummary([
      { counts_toward_user_quota: true, moderation_status: "pending", file_size_bytes: 1024 },
      { counts_toward_user_quota: false, moderation_status: "approved", file_size_bytes: 4096 },
    ]);
    expect(summary.quarantinedBytes).toBe(1024);
    expect(summary.studioDeliveryBytes).toBe(4096);

    expect(formatIsoDateLabel("2026-02-14")).toBe("14 Feb 2026");
    expect(formatIsoDateLabel("2026-02-14T18:30:00Z")).toBe("14 Feb 2026");
    expect(formatIsoDateLabel("2026-02-14T23:30:00-05:00")).toBe("15 Feb 2026");
    expect(formatIsoDateLabel("2026-02-15T01:00:00+05:30")).toBe("14 Feb 2026");
    expect(formatIsoDateLabel("not-a-date")).toBe("not-a-date");
    expect(formatIsoDateLabel("2026-13-40")).toBe("2026-13-40");

    expect(createStudioRepository()).toBeInstanceOf(MockRepository);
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
