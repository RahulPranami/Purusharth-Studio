/// <reference types="jest" />
import {
  canUploadWithinQuota,
  isNearQuotaWarning,
  summarizeStudioStorage,
} from "@purusharth/shared";

describe("Mobile Slice 7 storage reporting & quota boundaries", () => {
  it("separates personal uploads from studio delivery storage", () => {
    const summary = summarizeStudioStorage([
      { countsTowardUserQuota: true, moderationStatus: "approved", sizeBytes: 4_000_000 },
      { countsTowardUserQuota: false, moderationStatus: "approved", sizeBytes: 25_000_000 },
    ]);
    expect(summary.personalUploadBytes).toBe(4_000_000);
    expect(summary.studioDeliveryBytes).toBe(25_000_000);
  });

  it("detects >=80% quota warnings and enforces upload limits when toggled on", () => {
    expect(isNearQuotaWarning(1650, 2048)).toBe(true);
    expect(isNearQuotaWarning(1000, 2048)).toBe(false);
    expect(canUploadWithinQuota(1900, 300, 2048, false)).toBe(true);
    expect(canUploadWithinQuota(1900, 300, 2048, true)).toBe(false);
  });
});
