import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import type { ReactNode } from 'react';
import { Platform, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

export type LiquidGlassSurfaceProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  tone?: 'auto' | 'light' | 'dark';
  intensity?: number;
  tintColor?: string;
  borderColor?: string;
};

/**
 * Shared Liquid Glass surface: uses native iOS UIGlassEffect when available
 * and frosted BlurView with specular rim on Android / older OS versions.
 */
export function LiquidGlassSurface({
  children,
  style,
  tone = 'auto',
  intensity = 65,
  tintColor,
  borderColor,
}: LiquidGlassSurfaceProps) {
  const { isDark } = useTheme();
  const darkSurface = tone === 'dark' ? true : tone === 'light' ? false : isDark;
  const useNativeGlass = Platform.OS === 'ios' && isLiquidGlassAvailable();

  const resolvedBorder =
    borderColor ?? (darkSurface ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.65)');
  const resolvedTint =
    tintColor ?? (darkSurface ? 'rgba(26, 22, 21, 0.62)' : 'rgba(255, 255, 255, 0.72)');

  if (useNativeGlass) {
    return (
      <GlassView
        glassEffectStyle="regular"
        style={[
          {
            borderWidth: 1,
            borderColor: resolvedBorder,
            overflow: 'hidden',
          },
          style,
        ]}>
        {children}
      </GlassView>
    );
  }

  return (
    <BlurView
      intensity={intensity}
      tint={darkSurface ? 'dark' : 'light'}
      experimentalBlurMethod={Platform.OS === 'android' ? 'dimezisBlurView' : undefined}
      style={[
        {
          backgroundColor: resolvedTint,
          borderWidth: 1,
          borderColor: resolvedBorder,
          overflow: 'hidden',
        },
        style,
      ]}>
      {children}
    </BlurView>
  );
}
