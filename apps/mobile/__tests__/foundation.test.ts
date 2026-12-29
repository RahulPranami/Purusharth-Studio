/// <reference types="jest" />
import { DEFAULT_TYPOGRAPHY_THEME_ID, colors } from "@purusharth/tokens";
import {
  canDeletePhoto,
  canViewStudioConsole,
  eventCodeSchema,
  shouldAutoApproveUpload,
} from "@purusharth/shared";
import { DEFAULT_FONT_THEME_ID } from "../src/constants/font-themes";

describe("Mobile foundation", () => {
  it("aligns default font theme with Quiet Luxury (instrument)", () => {
    expect(DEFAULT_TYPOGRAPHY_THEME_ID).toBe("quiet-luxury");
    expect(DEFAULT_FONT_THEME_ID).toBe("instrument");
    expect(colors.primary).toBe("#8C5851");
  });

  it("uses shared 4-role permissions and Event Code schema", () => {
    expect(eventCodeSchema.parse("prth25")).toBe("PRTH25");
    expect(canViewStudioConsole("Guest")).toBe(false);
    expect(canViewStudioConsole("Studio Staff")).toBe(true);
    expect(shouldAutoApproveUpload("Guest", true)).toBe(false);
    expect(
      canDeletePhoto("Admin", { uploadedByRole: "Guest", countsTowardUserQuota: true })
    ).toBe(true);
  });
});
