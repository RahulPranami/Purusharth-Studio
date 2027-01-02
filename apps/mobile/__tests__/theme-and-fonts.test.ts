/// <reference types="jest" />

import {
  DEFAULT_TYPOGRAPHY_THEME_ID,
  brand,
  typographyThemes,
} from "@purusharth/tokens";

import {
  DEFAULT_FONT_THEME_ID,
  FONT_THEMES,
  GUJARATI_FONTS,
  getFontTheme,
} from "@/constants/font-themes";
import { ThemeColors } from "@/constants/theme";

describe("font themes and Gujarati fallback", () => {
  it("defaults to bricolage matching @purusharth/tokens modern-studio", () => {
    expect(DEFAULT_FONT_THEME_ID).toBe("bricolage");
    expect(DEFAULT_TYPOGRAPHY_THEME_ID).toBe("modern-studio");

    const defaultTokenTheme = typographyThemes.find(
      (t) => t.id === DEFAULT_TYPOGRAPHY_THEME_ID
    );
    expect(defaultTokenTheme?.legacyId).toBe(DEFAULT_FONT_THEME_ID);
    expect(defaultTokenTheme?.displayFont).toBe("Bricolage Grotesque");
    expect(defaultTokenTheme?.bodyFont).toBe("DM Sans");
  });

  it("exposes all four themes with Noto Sans Gujarati fallback", () => {
    expect(FONT_THEMES).toHaveLength(4);
    for (const theme of FONT_THEMES) {
      expect(getFontTheme(theme.id).id).toBe(theme.id);
      expect(theme.fonts.gujarati).toBe(GUJARATI_FONTS.regular);
      expect(theme.fonts.gujaratiMedium).toBe(GUJARATI_FONTS.medium);
      expect(theme.fonts.gujaratiSemiBold).toBe(GUJARATI_FONTS.semiBold);
      expect(theme.sampleHeading).toBe(brand.name);
      expect(theme.sampleGujarati.length).toBeGreaterThan(0);
    }
  });

  it("falls back to the default font theme for an unknown id", () => {
    const fallback = getFontTheme("unknown" as never);
    expect(fallback.id).toBe(DEFAULT_FONT_THEME_ID);
  });
});

describe("ThemeColors parity and brand invariants", () => {
  it("keeps identical keys between light and dark themes", () => {
    const lightKeys = Object.keys(ThemeColors.light).sort();
    const darkKeys = Object.keys(ThemeColors.dark).sort();
    expect(darkKeys).toEqual(lightKeys);
  });

  it("includes required semantic lightbox, foreground, and form roles", () => {
    const requiredKeys = [
      "onPrimary",
      "lightboxBg",
      "lightboxSurface",
      "lightboxBorder",
      "lightboxInk",
      "lightboxInkMuted",
      "placeholder",
      "onDarkAccent",
    ] as const;

    for (const key of requiredKeys) {
      expect(ThemeColors.light[key]).toBeTruthy();
      expect(ThemeColors.dark[key]).toBeTruthy();
    }
  });

  it("uses Espresso Charcoal instead of pure #000000", () => {
    for (const value of Object.values(ThemeColors.light)) {
      expect(value.toLowerCase()).not.toBe("#000000");
    }
    for (const value of Object.values(ThemeColors.dark)) {
      expect(value.toLowerCase()).not.toBe("#000000");
    }
    expect(ThemeColors.dark.canvas).toBe("#1A1615");
    expect(ThemeColors.light.lightboxBg).toBe("#1A1615");
  });
});
