import { useColorScheme } from 'react-native';

import {
  DEFAULT_FONT_THEME_ID,
  FontThemeId,
  getFontTheme,
} from '@/constants/font-themes';
import { ThemeColors } from '@/constants/theme';
import { useStudio } from '@/context/studio-context';

export function useTheme() {
  const systemScheme = useColorScheme();
  let mode: 'light' | 'dark' = systemScheme === 'dark' ? 'dark' : 'light';
  let fontThemeId: FontThemeId = DEFAULT_FONT_THEME_ID;
  try {
    const studio = useStudio();
    mode =
      studio.galleryTheme === 'system'
        ? systemScheme === 'dark'
          ? 'dark'
          : 'light'
        : studio.galleryTheme;
    fontThemeId = studio.fontThemeId;
  } catch {
    mode = systemScheme === 'dark' ? 'dark' : 'light';
    fontThemeId = DEFAULT_FONT_THEME_ID;
  }

  const fontTheme = getFontTheme(fontThemeId);

  return {
    mode,
    isDark: mode === 'dark',
    colors: ThemeColors[mode],
    fonts: fontTheme.fonts,
    fontTheme,
  };
}
