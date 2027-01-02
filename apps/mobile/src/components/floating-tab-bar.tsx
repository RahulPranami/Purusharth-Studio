import { useSupabaseAuth } from '@/context/auth-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { LiquidGlassSurface } from '@/components/liquid-glass';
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
  const { isSignedIn } = useSupabaseAuth();
  const { colors, fonts } = useTheme();
  const [trackWidth, setTrackWidth] = useState(0);

  const visibleRoutes = state.routes.filter((route) => Boolean(TAB_CONFIG[route.name]));
  const activeVisibleIndex = Math.max(
    0,
    visibleRoutes.findIndex((route) => route.key === state.routes[state.index]?.key)
  );
  const tabCount = Math.max(visibleRoutes.length, 1);
  const slotWidth = trackWidth > 0 ? trackWidth / tabCount : 0;

  const indicatorX = useSharedValue(0);
  const pressScale = useSharedValue(1);

  useEffect(() => {
    if (slotWidth <= 0) return;
    indicatorX.set(
      withSpring(activeVisibleIndex * slotWidth, {
        duration: 280,
        dampingRatio: 0.85,
        reduceMotion: ReduceMotion.System,
      })
    );
  }, [activeVisibleIndex, slotWidth, indicatorX]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.get() }, { scale: pressScale.get() }],
  }));

  if (!isSignedIn) {
    return null;
  }

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrapper, { bottom: Math.max(insets.bottom, 12) }]}>
      <LiquidGlassSurface intensity={70} style={[styles.pill, Shadows.floatingNav]}>
        <View
          style={styles.track}
          onLayout={(event) => {
            const width = event.nativeEvent.layout.width;
            if (width > 0 && width !== trackWidth) {
              setTrackWidth(width);
            }
          }}>
          {slotWidth > 0 && (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.activeIndicator,
                {
                  width: slotWidth,
                  backgroundColor: colors.primarySoft,
                  borderColor: colors.borderStrong,
                },
                indicatorStyle,
              ]}
            />
          )}

          {visibleRoutes.map((route) => {
            const isFocused = state.routes[state.index]?.key === route.key;
            const config = TAB_CONFIG[route.name];
            if (!config) return null;

            const onPressIn = () => {
              if (isFocused) {
                pressScale.set(
                  withSpring(0.95, {
                    duration: 140,
                    dampingRatio: 1,
                    reduceMotion: ReduceMotion.System,
                  })
                );
              }
            };

            const onPressOut = () => {
              pressScale.set(
                withSpring(1, {
                  duration: 200,
                  dampingRatio: 0.85,
                  reduceMotion: ReduceMotion.System,
                })
              );
            };

            const onPress = () => {
              const event = emitter.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!isFocused && !event.defaultPrevented) {
                if (Platform.OS !== 'web') {
                  void Haptics.selectionAsync();
                }
                navigateToTab(route.key);
              }
            };

            const tint = isFocused ? colors.primary : colors.inkSecondary;

            return (
              <Pressable
                key={route.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: isFocused }}
                onPressIn={onPressIn}
                onPressOut={onPressOut}
                onPress={onPress}
                style={({ pressed }) => [styles.tab, pressed && styles.tabPressed]}>
                <Ionicons
                  name={isFocused ? config.activeIcon : config.icon}
                  size={21}
                  color={tint}
                />
                <Text
                  numberOfLines={1}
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
          })}
        </View>
      </LiquidGlassSurface>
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
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 6,
  },
  track: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  activeIndicator: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    minHeight: 48,
    paddingVertical: 4,
    paddingHorizontal: 6,
    zIndex: 1,
  },
  tabPressed: {
    opacity: 0.78,
    transform: [{ scale: 0.96 }],
  },
  label: {
    fontSize: 11,
    letterSpacing: 0.2,
  },
});
