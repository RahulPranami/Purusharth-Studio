import { Platform } from 'react-native';

import {
  brand,
  colors,
  darkColors,
  highlightCategories,
  radius,
  spacing,
} from '@purusharth/tokens';

export { brand, colors, darkColors, highlightCategories, radius, spacing };

export const ThemeColors = {
  light: {
    canvas: colors.canvas,
    surface: colors.surface,
    surfaceLow: colors.surfaceLow,
    surfaceHigh: colors.surfaceHigh,
    ink: colors.ink,
    inkSecondary: colors.inkSecondary,
    inkMuted: colors.inkMuted,
    border: colors.border,
    borderStrong: colors.borderStrong,
    primary: colors.primary,
    primaryHover: colors.primaryHover,
    primarySoft: colors.primarySoft,
    onPrimary: colors.onPrimary,
    dustyClay: colors.dustyClay,
    deepOxblood: colors.deepOxblood,
    success: colors.success,
    successBg: colors.successBg,
    warning: colors.warning,
    warningBg: colors.warningBg,
    danger: colors.danger,
    dangerBg: colors.dangerBg,
    lightboxBg: colors.lightboxBg,
    lightboxSurface: colors.lightboxSurface,
    lightboxBorder: colors.lightboxBorder,
    lightboxInk: colors.lightboxInk,
    lightboxInkMuted: colors.lightboxInkMuted,
    placeholder: colors.placeholder,
    onDarkAccent: colors.onDarkAccent,
  },
  dark: {
    canvas: darkColors.canvas,
    surface: darkColors.surface,
    surfaceLow: darkColors.surfaceLow,
    surfaceHigh: darkColors.surfaceHigh,
    ink: darkColors.ink,
    inkSecondary: darkColors.inkSecondary,
    inkMuted: darkColors.inkMuted,
    border: darkColors.border,
    borderStrong: darkColors.borderStrong,
    primary: darkColors.primary,
    primaryHover: darkColors.primaryHover,
    primarySoft: darkColors.primarySoft,
    onPrimary: darkColors.onPrimary,
    dustyClay: darkColors.dustyClay,
    deepOxblood: darkColors.deepOxblood,
    success: darkColors.success,
    successBg: darkColors.successBg,
    warning: darkColors.warning,
    warningBg: darkColors.warningBg,
    danger: darkColors.danger,
    dangerBg: darkColors.dangerBg,
    lightboxBg: darkColors.lightboxBg,
    lightboxSurface: darkColors.lightboxSurface,
    lightboxBorder: darkColors.lightboxBorder,
    lightboxInk: darkColors.lightboxInk,
    lightboxInkMuted: darkColors.lightboxInkMuted,
    placeholder: darkColors.placeholder,
    onDarkAccent: darkColors.onDarkAccent,
  },
} as const;

export type AppTheme = { [K in keyof typeof ThemeColors.light]: string };

export const Shadows = {
  card: Platform.select({
    ios: {
      shadowColor: colors.ink,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
    },
    android: {
      elevation: 2,
    },
    web: {
      boxShadow: '0 1px 3px rgba(26,22,21,0.05)',
    },
    default: {},
  }),
  floatingNav: Platform.select({
    ios: {
      shadowColor: colors.ink,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.1,
      shadowRadius: 24,
    },
    android: {
      elevation: 8,
    },
    web: {
      boxShadow: '0 8px 24px rgba(26,22,21,0.1)',
    },
    default: {},
  }),
  fab: Platform.select({
    ios: {
      shadowColor: colors.ink,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.18,
      shadowRadius: 14,
    },
    android: {
      elevation: 6,
    },
    web: {
      boxShadow: '0 6px 16px rgba(26,22,21,0.18)',
    },
    default: {},
  }),
};

export const BottomTabInset = 92;
export const MaxContentWidth = 480;
