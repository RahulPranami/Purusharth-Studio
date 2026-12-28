import { Platform } from 'react-native';

import { brand, colors, highlightCategories, radius, spacing } from '../../../../packages/tokens/src';

export { brand, colors, highlightCategories, radius, spacing };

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
    dustyClay: colors.dustyClay,
    deepOxblood: colors.deepOxblood,
    success: colors.success,
    successBg: colors.successBg,
    warning: colors.warning,
    warningBg: colors.warningBg,
    danger: colors.danger,
    dangerBg: colors.dangerBg,
  },
  dark: {
    canvas: '#1A1615',
    surface: '#241F1E',
    surfaceLow: '#2E2826',
    surfaceHigh: '#38312F',
    ink: '#F8F6F1',
    inkSecondary: '#C8BFB9',
    inkMuted: '#998E88',
    border: '#3D3532',
    borderStrong: '#524642',
    primary: '#B87C73',
    primaryHover: '#C98E85',
    primarySoft: '#352623',
    dustyClay: '#B6988F',
    deepOxblood: '#F3B8B2',
    success: '#7BC49D',
    successBg: '#1E2E26',
    warning: '#E6B86C',
    warningBg: '#302719',
    danger: '#E88B95',
    dangerBg: '#341D20',
  },
} as const;

export type AppTheme = typeof ThemeColors.light;

export const Shadows = {
  card: Platform.select({
    ios: {
      shadowColor: '#1A1615',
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
      shadowColor: '#1A1615',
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
      shadowColor: '#1A1615',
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
