export const colors = {
  // Brand
  primary: "#8C5851",
  primaryHover: "#73453E",
  primarySoft: "#FAF0ED",
  primaryFixed: "#FFDAD5",
  dustyClay: "#B6988F",
  deepOxblood: "#500103",

  // Surfaces
  canvas: "#F8F6F1",
  surface: "#FFFFFF",
  surfaceLow: "#F2EEE8",
  surfaceHigh: "#EAE5DE",

  // Ink & Borders
  ink: "#1A1615",
  inkSecondary: "#6E6561",
  inkMuted: "#9A908B",
  border: "#E5DFD8",
  borderStrong: "#D6C2BF",

  // Semantic
  success: "#2E5240",
  successBg: "#EDF3F0",
  warning: "#8C621C",
  warningBg: "#FAF3E6",
  danger: "#7A1F28",
  dangerBg: "#FBECEE",

  // Dark Lightbox (Espresso Charcoal, never pure #000000)
  lightboxBg: "#1A1615",
  lightboxSurface: "#262120",
  lightboxBorder: "rgba(248, 246, 241, 0.14)",
  lightboxInk: "#F8F6F1",
  lightboxInkMuted: "rgba(248, 246, 241, 0.72)",

  // Semantic foregrounds & form states
  onPrimary: "#FFFFFF",
  placeholder: "#9A908B",
  onDarkAccent: "#FFDAD5",
} as const;

export const darkColors = {
  // Surfaces (Espresso Charcoal, never pure #000000)
  canvas: "#1A1615",
  surface: "#241F1E",
  surfaceLow: "#2E2826",
  surfaceHigh: "#38312F",

  // Ink & Borders
  ink: "#F8F6F1",
  inkSecondary: "#C8BFB9",
  inkMuted: "#998E88",
  border: "#3D3532",
  borderStrong: "#524642",

  // Brand
  primary: "#B87C73",
  primaryHover: "#C98E85",
  primarySoft: "#352623",
  dustyClay: "#B6988F",
  deepOxblood: "#F3B8B2",

  // Semantic
  success: "#7BC49D",
  successBg: "#1E2E26",
  warning: "#E6B86C",
  warningBg: "#302719",
  danger: "#E88B95",
  dangerBg: "#341D20",

  // Dark Lightbox
  lightboxBg: colors.lightboxBg,
  lightboxSurface: colors.lightboxSurface,
  lightboxBorder: colors.lightboxBorder,
  lightboxInk: colors.lightboxInk,
  lightboxInkMuted: colors.lightboxInkMuted,

  // Semantic foregrounds & form states
  onPrimary: "#1A1615",
  placeholder: "#998E88",
  onDarkAccent: colors.primaryFixed,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 9999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const brand = {
  name: "Purusharth Studio",
  monogram: "PS",
  tagline: "",
  attribution: "Purusharth Studio",
  deliveredBy: "Delivered by Purusharth Studio",
} as const;

export const highlightCategories = [
  "Wedding",
  "Engagement",
  "Brides",
  "Kanku Pagla",
  "Baby Shower",
  "Stories",
  "BTS",
  "Panchmasi",
] as const;

export type HighlightCategory = (typeof highlightCategories)[number];

export type TypographyThemeId =
  | "quiet-luxury"
  | "romantic-warm"
  | "modern-studio"
  | "classic-heritage";

export type LegacyFontThemeId = "instrument" | "fraunces" | "bricolage" | "playfair";

export interface TypographyTheme {
  id: TypographyThemeId;
  legacyId: LegacyFontThemeId;
  label: string;
  displayFont: string;
  bodyFont: string;
  fallbackFont: string;
  vibe: string;
}

export const DEFAULT_TYPOGRAPHY_THEME_ID: TypographyThemeId = "modern-studio";

export const typographyThemes: readonly TypographyTheme[] = [
  {
    id: "quiet-luxury",
    legacyId: "instrument",
    label: "Quiet Luxury",
    displayFont: "Instrument Serif",
    bodyFont: "DM Sans",
    fallbackFont: "Noto Sans Gujarati",
    vibe: "Contemporary editorial luxury",
  },
  {
    id: "romantic-warm",
    legacyId: "fraunces",
    label: "Romantic Warm",
    displayFont: "Fraunces",
    bodyFont: "Manrope",
    fallbackFont: "Noto Sans Gujarati",
    vibe: "Soft, warm, couple-focused",
  },
  {
    id: "modern-studio",
    legacyId: "bricolage",
    label: "Modern Studio",
    displayFont: "Bricolage Grotesque",
    bodyFont: "DM Sans",
    fallbackFont: "Noto Sans Gujarati",
    vibe: "Fresh modern consumer app",
  },
  {
    id: "classic-heritage",
    legacyId: "playfair",
    label: "Classic Heritage",
    displayFont: "Playfair Display",
    bodyFont: "Lato",
    fallbackFont: "Noto Sans Gujarati",
    vibe: "Timeless traditional elegance",
  },
] as const;

