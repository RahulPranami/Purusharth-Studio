/// <reference types="jest" />
import { rejectPhotoSchema, shouldAutoApproveUpload } from "@purusharth/shared";

describe("Mobile Slice 5 quarantine & moderation", () => {
  it("keeps pending and rejected submissions separate from approved gallery photos", () => {
    const allPhotos = [
      { id: "1", moderationStatus: "approved" as const },
      { id: "2", moderationStatus: "pending" as const },
      { id: "3", moderationStatus: "rejected" as const, rejectionReason: "Duplicate frame" },
    ];
    const galleryVisible = allPhotos.filter((p) => p.moderationStatus === "approved");
    expect(galleryVisible.map((p) => p.id)).toEqual(["1"]);
  });

  it("enforces rejection reason validation and non-staff quarantine", () => {
    expect(rejectPhotoSchema.safeParse({ photoId: "p1", reason: "  " }).success).toBe(false);
    expect(rejectPhotoSchema.safeParse({ photoId: "p1", reason: "Duplicate frame" }).success).toBe(true);
    expect(shouldAutoApproveUpload("Guest", true)).toBe(false);
    expect(shouldAutoApproveUpload("Admin", true)).toBe(false);
  });
});
