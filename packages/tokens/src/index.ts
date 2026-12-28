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
  tagline: "Rajkot",
  attribution: "Purusharth Studio · Rajkot",
  deliveredBy: "Delivered by Purusharth Studio · Rajkot",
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
