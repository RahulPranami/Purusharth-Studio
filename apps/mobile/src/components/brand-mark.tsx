import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { brand } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export const STUDIO_LOGO = require('@/assets/images/purusharth-logo.jpg');

export function BrandAttribution({ variant = 'short' }: { variant?: 'short' | 'delivered' }) {
  const { colors, fonts } = useTheme();
  return (
    <Text
      style={[
        styles.attribution,
        {
          color: colors.inkMuted,
          fontFamily: fonts.bodyMedium,
        },
      ]}>
      {variant === 'delivered' ? brand.deliveredBy : brand.attribution.toUpperCase()}
    </Text>
  );
}

export function StudioLogo({ size = 32 }: { size?: number }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.logoWrap,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderColor: colors.border,
          backgroundColor: colors.primary,
        },
      ]}>
      <Image source={STUDIO_LOGO} style={styles.logoImage} contentFit="cover" />
    </View>
  );
}

export function MonogramBadge({ size = 28 }: { size?: number }) {
  return <StudioLogo size={size} />;
}

const styles = StyleSheet.create({
  logoWrap: {
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  attribution: {
    fontSize: 10.5,
    letterSpacing: 1.2,
    textAlign: 'center',
  },
});
