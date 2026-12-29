import {
  MAX_ZIP_BYTES,
  MAX_ZIP_PHOTOS,
  SyntheticSqlRepository,
  validateZipSelection,
  type SyntheticSqlState,
} from "@purusharth/shared";

describe("SyntheticSqlRepository & ZIP Limits (Mobile Contract)", () => {
  it("supports persistence, empty state, nullable fields, and error handling", async () => {
    const state: SyntheticSqlState = {
      currentUserId: "user_1",
      events: [],
      photos: [
        {
          id: "ph-1",
          event_id: "evt-1",
          folder_id: null,
          uploaded_by: "user_1",
          source: "guest",
          filename: "candid.heic",
          mime_type: "image/heic",
          file_size_bytes: 2048,
          width: null,
          height: null,
          storage_key_pending: null,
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
          created_at: "2026-02-14T10:00:00Z",
        },
      ],
      favourites: [],
      notifications: [
        {
          id: "n-1",
          user_id: "user_1",
          event_id: null,
          type: "system.info",
          title: "Notice",
          body: null,
          read_at: null,
          created_at: "2026-02-14T10:00:00Z",
        },
      ],
    };

    const repo = new SyntheticSqlRepository(state);
    expect(await repo.listEvents()).toEqual([]);
    expect((await repo.listPhotos())[0].caption).toBe("candid");
    expect((await repo.listNotifications())[0].eventId).toBeNull();

    await repo.toggleFavourite("ph-1");
    expect(await new SyntheticSqlRepository(state).listFavouritePhotoIds()).toEqual(["ph-1"]);
    await expect(repo.toggleFavourite("missing")).rejects.toThrow("Photo not found");
  });

  it("enforces 50-photo, 500,000,000-byte boundaries and rejects invalid sizes", () => {
    expect(MAX_ZIP_BYTES).toBe(500_000_000);

    for (const invalidSize of [-1, Number.NaN, Number.POSITIVE_INFINITY, 10.5]) {
      expect(
        validateZipSelection([{ id: "bad", sizeBytes: invalidSize }])
      ).toMatchObject({ ok: false, code: "INVALID_SIZE" });
    }

    const atCountLimit = Array.from({ length: MAX_ZIP_PHOTOS }, (_, i) => ({
      id: `p-${i}`,
      sizeBytes: 512,
    }));
    expect(validateZipSelection(atCountLimit).ok).toBe(true);
    expect(
      validateZipSelection([...atCountLimit, { id: "extra", sizeBytes: 512 }])
    ).toMatchObject({ ok: false, code: "TOO_MANY_PHOTOS" });

    expect(
      validateZipSelection([{ id: "max-bytes", sizeBytes: MAX_ZIP_BYTES }])
    ).toEqual({ ok: true, photoCount: 1, totalBytes: 500_000_000 });
    expect(
      validateZipSelection([{ id: "over-bytes", sizeBytes: MAX_ZIP_BYTES + 1 }])
    ).toMatchObject({ ok: false, code: "SIZE_EXCEEDED" });
  });
});
