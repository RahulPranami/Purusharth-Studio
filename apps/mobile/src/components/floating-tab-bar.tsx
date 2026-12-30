import { useAuth } from '@clerk/expo';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Shadows } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const TAB_CONFIG: Record<
  string,
  { label: string; icon: keyof typeof Ionicons.glyphMap; activeIcon: keyof typeof Ionicons.glyphMap }
> = {
  index: {
    label: 'Events',
    icon: 'images-outline',
    activeIcon: 'images',
  },
  favourites: {
    label: 'Favourites',
    icon: 'heart-outline',
    activeIcon: 'heart',
  },
  profile: {
    label: 'Profile',
    icon: 'person-outline',
    activeIcon: 'person',
  },
};

export function FloatingTabBar({ state, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const { isSignedIn } = useAuth();
  const { colors, fonts, isDark } = useTheme();

  if (!isSignedIn) {
    return null;
  }

  const useGlass = Platform.OS === 'ios' && isLiquidGlassAvailable();
  const pillContent = state.routes.map((route, index) => {
    const isFocused = state.index === index;
    const config = TAB_CONFIG[route.name];
    if (!config) return null;

    const onPress = () => {
      const event = emitter.emit({
        type: 'tabPress',
        target: route.key,
        canPreventDefault: true,
      });
      if (!isFocused && !event.defaultPrevented) {
        navigateToTab(route.key);
      }
    };

    const tint = isFocused ? colors.primary : colors.inkSecondary;

    return (
      <Pressable
        key={route.key}
        accessibilityRole="tab"
        accessibilityState={{ selected: isFocused }}
        onPress={onPress}
        style={({ pressed }) => [styles.tab, pressed && styles.tabPressed]}>
        <Ionicons
          name={isFocused ? config.activeIcon : config.icon}
          size={21}
          color={tint}
        />
        <Text
          style={[
            styles.label,
            {
              color: tint,
              fontFamily: isFocused ? fonts.bodySemiBold : fonts.bodyMedium,
            },
          ]}>
          {config.label}
        </Text>
      </Pressable>
    );
  });

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrapper, { bottom: Math.max(insets.bottom, 12) }]}>
      {useGlass ? (
        <GlassView
          glassEffectStyle="regular"
          style={[
            styles.pill,
            Shadows.floatingNav,
            {
              borderColor: isDark ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.55)',
              overflow: 'hidden',
            },
          ]}>
          {pillContent}
        </GlassView>
      ) : (
        <BlurView
          intensity={65}
          tint={isDark ? 'dark' : 'light'}
          style={[
            styles.pill,
            Shadows.floatingNav,
            {
              backgroundColor: isDark ? 'rgba(26, 22, 21, 0.72)' : 'rgba(255, 255, 255, 0.76)',
              borderColor: isDark ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.6)',
              overflow: 'hidden',
            },
          ]}>
          {pillContent}
        </BlurView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  pill: {
    width: '100%',
    maxWidth: 420,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  tab: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    minWidth: 72,
    paddingVertical: 2,
  },
  tabPressed: {
    opacity: 0.72,
    transform: [{ scale: 0.96 }],
  },
  label: {
    fontSize: 11,
    letterSpacing: 0.2,
  },
});
