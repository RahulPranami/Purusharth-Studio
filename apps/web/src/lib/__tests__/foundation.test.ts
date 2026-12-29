import { describe, expect, it } from "vitest";
import {
  DEFAULT_TYPOGRAPHY_THEME_ID,
  brand,
  colors,
  typographyThemes,
} from "@purusharth/tokens";
import {
  calculatePersonalQuotaUsageBytes,
  canApproveUploads,
  canDeleteEvent,
  canDeletePhoto,
  canManageParticipants,
  canManagePoliciesAndQuotas,
  canShareElevatedInvites,
  canUploadWithinQuota,
  canViewStudioConsole,
  eventCodeSchema,
  isDistinctSelfie,
  isNearQuotaWarning,
  rejectPhotoSchema,
  shouldAutoApproveUpload,
} from "@purusharth/shared";

describe("Purusharth Studio tokens", () => {
  it("uses exact Rosewood & Espresso palette and Quiet Luxury default typography", () => {
    expect(brand.name).toBe("Purusharth Studio");
    expect(colors.primary).toBe("#8C5851");
    expect(colors.canvas).toBe("#F8F6F1");
    expect(colors.lightboxBg).toBe("#1A1615");
    expect(DEFAULT_TYPOGRAPHY_THEME_ID).toBe("quiet-luxury");
    expect(typographyThemes[0].displayFont).toBe("Instrument Serif");
    expect(typographyThemes[0].fallbackFont).toBe("Noto Sans Gujarati");
  });
});

describe("4-role permission boundaries", () => {
  it("gates Studio Console and policy/event deletion", () => {
    expect(canViewStudioConsole("Guest")).toBe(false);
    expect(canViewStudioConsole("Admin")).toBe(false);
    expect(canViewStudioConsole("Studio Staff")).toBe(true);
    expect(canViewStudioConsole("Studio Admin")).toBe(true);

    expect(canManagePoliciesAndQuotas("Studio Staff")).toBe(false);
    expect(canManagePoliciesAndQuotas("Studio Admin")).toBe(true);
    expect(canDeleteEvent("Admin")).toBe(false);
    expect(canDeleteEvent("Studio Admin")).toBe(true);
  });

  it("allows Admin to delete Guest-uploaded photos but not studio originals", () => {
    const guestPhoto = { uploadedByRole: "Guest" as const, countsTowardUserQuota: true };
    const studioPhoto = { uploadedByRole: "Studio Admin" as const, countsTowardUserQuota: false };

    expect(canDeletePhoto("Guest", guestPhoto)).toBe(false);
    expect(canDeletePhoto("Admin", guestPhoto)).toBe(true);
    expect(canDeletePhoto("Admin", studioPhoto)).toBe(false);
    expect(canDeletePhoto("Studio Staff", guestPhoto)).toBe(false);
    expect(canDeletePhoto("Studio Admin", studioPhoto)).toBe(true);
  });

  it("enforces moderation quarantine and participant/invite guards", () => {
    expect(shouldAutoApproveUpload("Guest", true)).toBe(false);
    expect(shouldAutoApproveUpload("Admin", true)).toBe(false);
    expect(shouldAutoApproveUpload("Studio Staff", true)).toBe(true);
    expect(shouldAutoApproveUpload("Studio Staff", false)).toBe(false);
    expect(shouldAutoApproveUpload("Studio Admin", false)).toBe(true);

    expect(canApproveUploads("Admin")).toBe(false);
    expect(canApproveUploads("Studio Staff")).toBe(true);
    expect(canManageParticipants("Guest")).toBe(false);
    expect(canManageParticipants("Admin")).toBe(true);
    expect(canShareElevatedInvites("Guest")).toBe(false);
    expect(canShareElevatedInvites("Admin")).toBe(true);
  });
});

describe("Zod schemas and quota math", () => {
  it("normalises Event Code and validates rejection reasons", () => {
    expect(eventCodeSchema.parse("oxsub0")).toBe("OXSUB0");
    expect(() => eventCodeSchema.parse("ab")).toThrow();
    expect(() => rejectPhotoSchema.parse({ photoId: "p1", reason: "ok" })).toThrow();
    expect(rejectPhotoSchema.parse({ photoId: "p1", reason: "Blurry frame" }).reason).toBe(
      "Blurry frame"
    );
  });

  it("counts only personal uploads (pending/approved) toward user quota", () => {
    const photos = [
      { uploadedBy: "u1", countsTowardUserQuota: true, moderationStatus: "pending" as const, sizeBytes: 500 },
      { uploadedBy: "u1", countsTowardUserQuota: true, moderationStatus: "approved" as const, sizeBytes: 500 },
      { uploadedBy: "u1", countsTowardUserQuota: true, moderationStatus: "rejected" as const, sizeBytes: 900 },
      { uploadedBy: "u1", countsTowardUserQuota: false, moderationStatus: "approved" as const, sizeBytes: 5000 },
    ];

    const used = calculatePersonalQuotaUsageBytes(photos, "u1");
    expect(used).toBe(1000);
    expect(isNearQuotaWarning(800, 1000)).toBe(true);
    expect(isNearQuotaWarning(700, 1000)).toBe(false);
    expect(canUploadWithinQuota(900, 200, 1000, false)).toBe(true);
    expect(canUploadWithinQuota(900, 200, 1000, true)).toBe(false);
  });

  it("rejects duplicate family face selfie signatures", () => {
    expect(isDistinctSelfie("hash-a", ["hash-b"])).toBe(true);
    expect(isDistinctSelfie("hash-a", ["hash-a", "hash-b"])).toBe(false);
  });
});
