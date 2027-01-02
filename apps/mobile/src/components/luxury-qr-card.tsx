import { Image } from 'expo-image';
import QRCode from 'qrcode';
import { useEffect, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { STUDIO_LOGO } from '@/components/brand-mark';
import { brand, colors as tokenColors, darkColors, Shadows } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type LuxuryQRCardProps = {
  value: string;
  eventTitle: string;
  eventCode: string;
  accessLabel: string;
  size?: number;
  darkMode?: boolean;
};

function isFinderModule(r: number, c: number, count: number): 'outer' | 'inner' | 'gap' | null {
  const inTL = r < 7 && c < 7;
  const inTR = r < 7 && c >= count - 7;
  const inBL = r >= count - 7 && c < 7;
  if (!inTL && !inTR && !inBL) return null;

  const lr = r >= count - 7 ? r - (count - 7) : r;
  const lc = c >= count - 7 ? c - (count - 7) : c;
  if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return 'outer';
  if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return 'inner';
  return 'gap';
}

function isInCenterLogo(r: number, c: number, count: number): boolean {
  const mid = (count - 1) / 2;
  const radius = count * 0.145;
  return Math.abs(r - mid) < radius && Math.abs(c - mid) < radius;
}

export function LuxuryQRCard({
  value,
  eventTitle,
  eventCode,
  accessLabel,
  size = 212,
  darkMode = false,
}: LuxuryQRCardProps) {
  const { fonts } = useTheme();

  // Compute real scannable QR matrix (High error correction lets us place the logo in center safely)
  const { matrix, count } = useMemo(() => {
    const qr = QRCode.create(value, { errorCorrectionLevel: 'H' });
    const sizeCount = qr.modules.size;
    const rows: boolean[][] = [];
    for (let r = 0; r < sizeCount; r++) {
      const row: boolean[] = [];
      for (let c = 0; c < sizeCount; c++) {
        row.push(Boolean(qr.modules.get(r, c)));
      }
      rows.push(row);
    }
    return { matrix: rows, count: sizeCount };
  }, [value]);

  const moduleSize = size / count;
  const logoSize = Math.round(size * 0.22);

  // Subtle GPU-accelerated entrance + gentle border pulse (respects reduced motion)
  const scale = useSharedValue(0.95);
  const opacity = useSharedValue(0);
  const sheen = useSharedValue(0);

  useEffect(() => {
    opacity.set(
      withTiming(1, {
        duration: 280,
        easing: Easing.bezier(0.23, 1, 0.32, 1),
        reduceMotion: ReduceMotion.System,
      })
    );
    scale.set(
      withTiming(1, {
        duration: 320,
        easing: Easing.bezier(0.23, 1, 0.32, 1),
        reduceMotion: ReduceMotion.System,
      })
    );
    sheen.set(
      withRepeat(
        withTiming(1, {
          duration: 3200,
          easing: Easing.inOut(Easing.ease),
          reduceMotion: ReduceMotion.System,
        }),
        -1,
        true
      )
    );
  }, [opacity, scale, sheen]);

  const cardAnimStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ scale: scale.get() }],
  }));

  const glowAnimStyle = useAnimatedStyle(() => ({
    opacity: 0.25 + sheen.get() * 0.45,
  }));

  const surfaceBg = darkMode ? darkColors.surface : tokenColors.surface;
  const borderColor = darkMode ? 'rgba(248, 246, 241, 0.16)' : tokenColors.borderStrong;
  const titleColor = darkMode ? tokenColors.lightboxInk : tokenColors.ink;
  const mutedColor = darkMode ? tokenColors.lightboxInkMuted : tokenColors.inkSecondary;

  return (
    <Animated.View
      style={[
        styles.outerFrame,
        Shadows.floatingNav,
        cardAnimStyle,
        {
          backgroundColor: surfaceBg,
          borderColor,
        },
      ]}>
      {/* Decorative rosewood corner accents */}
      <View style={[styles.corner, styles.cornerTL, { borderColor: tokenColors.primary }]} />
      <View style={[styles.corner, styles.cornerTR, { borderColor: tokenColors.primary }]} />
      <View style={[styles.corner, styles.cornerBL, { borderColor: tokenColors.primary }]} />
      <View style={[styles.corner, styles.cornerBR, { borderColor: tokenColors.primary }]} />

      {/* Top Pass Header */}
      <View style={styles.passHeader}>
        <Text style={[styles.studioEyebrow, { color: tokenColors.primary, fontFamily: fonts.bodySemiBold }]}>
          {brand.name.toUpperCase()}
        </Text>
        <View style={[styles.accessPill, { backgroundColor: tokenColors.primarySoft }]}>
          <Text style={[styles.accessPillText, { color: tokenColors.primary, fontFamily: fonts.bodySemiBold }]}>
            {accessLabel.toUpperCase()}
          </Text>
        </View>
      </View>

      <Text style={[styles.eventTitle, { color: titleColor, fontFamily: fonts.display }]}>
        {eventTitle}
      </Text>

      {/* Pure White Quiet-Zone QR Stage (required for reliable camera scanning even in dark mode) */}
      <View style={styles.qrStageWrap}>
        <Animated.View
          pointerEvents="none"
          style={[styles.qrGlowRing, glowAnimStyle, { borderColor: tokenColors.primary }]}
        />
        <View style={styles.qrQuietZone}>
          <View style={{ width: size, height: size, position: 'relative' }}>
            {matrix.map((row, r) => (
              <View key={r} style={styles.qrRow}>
                {row.map((dark, c) => {
                  const finder = isFinderModule(r, c, count);
                  const hideForLogo = isInCenterLogo(r, c, count);
                  if (!dark || hideForLogo) {
                    return <View key={c} style={{ width: moduleSize, height: moduleSize }} />;
                  }

                  const isFinderEye = finder === 'outer' || finder === 'inner';
                  const cellColor = isFinderEye ? tokenColors.primary : tokenColors.ink;
                  const cellRadius = finder === 'inner' ? moduleSize * 0.42 : moduleSize * 0.28;

                  return (
                    <View
                      key={c}
                      style={{
                        width: moduleSize,
                        height: moduleSize,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                      <View
                        style={{
                          width: moduleSize * (isFinderEye ? 0.98 : 0.88),
                          height: moduleSize * (isFinderEye ? 0.98 : 0.88),
                          borderRadius: cellRadius,
                          backgroundColor: cellColor,
                        }}
                      />
                    </View>
                  );
                })}
              </View>
            ))}

            {/* Center Official Studio Logo Badge */}
            <View
              style={[
                styles.centerLogoHalo,
                {
                  width: logoSize + 10,
                  height: logoSize + 10,
                  borderRadius: (logoSize + 10) / 2,
                  left: (size - (logoSize + 10)) / 2,
                  top: (size - (logoSize + 10)) / 2,
                },
              ]}>
              <Image
                source={STUDIO_LOGO}
                style={{
                  width: logoSize,
                  height: logoSize,
                  borderRadius: logoSize / 2,
                }}
                contentFit="cover"
              />
            </View>
          </View>
        </View>
      </View>

      {/* Bottom Event Code Pass Strip */}
      <View
        style={[
          styles.codeFooter,
          {
            borderTopColor: darkMode ? 'rgba(248, 246, 241, 0.12)' : tokenColors.border,
          },
        ]}>
        <Text style={[styles.codeCaption, { color: mutedColor, fontFamily: fonts.bodyMedium }]}>
          EVENT CODE
        </Text>
        <Text style={[styles.codeValue, { color: titleColor, fontFamily: fonts.bodyBold }]}>
          {eventCode.split('').join(' ')}
        </Text>
        <Text style={[styles.scanHint, { color: mutedColor, fontFamily: fonts.body }]}>
          Scan with any phone camera · {brand.tagline}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  outerFrame: {
    width: '100%',
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingVertical: 22,
    alignItems: 'center',
    gap: 10,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 18,
    height: 18,
  },
  cornerTL: {
    top: 10,
    left: 10,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderTopLeftRadius: 6,
  },
  cornerTR: {
    top: 10,
    right: 10,
    borderTopWidth: 2,
    borderRightWidth: 2,
    borderTopRightRadius: 6,
  },
  cornerBL: {
    bottom: 10,
    left: 10,
    borderBottomWidth: 2,
    borderLeftWidth: 2,
    borderBottomLeftRadius: 6,
  },
  cornerBR: {
    bottom: 10,
    right: 10,
    borderBottomWidth: 2,
    borderRightWidth: 2,
    borderBottomRightRadius: 6,
  },
  passHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  studioEyebrow: {
    fontSize: 10.5,
    letterSpacing: 1.8,
  },
  accessPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  accessPillText: {
    fontSize: 9.5,
    letterSpacing: 0.9,
  },
  eventTitle: {
    fontSize: 26,
    letterSpacing: -0.4,
    textAlign: 'center',
    marginBottom: 4,
  },
  qrStageWrap: {
    position: 'relative',
    padding: 4,
    borderRadius: 22,
  },
  qrGlowRing: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 22,
    borderWidth: 1.5,
  },
  qrQuietZone: {
    // Intentional fixed white quiet zone for reliable camera QR scanning in dark mode.
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrRow: {
    flexDirection: 'row',
  },
  centerLogoHalo: {
    position: 'absolute',
    // Intentional fixed white halo for contrast behind center studio emblem in QR code.
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(140, 88, 81, 0.22)',
  },
  codeFooter: {
    width: '100%',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 14,
    marginTop: 6,
    alignItems: 'center',
    gap: 4,
  },
  codeCaption: {
    fontSize: 10,
    letterSpacing: 1.8,
  },
  codeValue: {
    fontSize: 22,
    letterSpacing: 2.5,
  },
  scanHint: {
    fontSize: 11.5,
    marginTop: 2,
    textAlign: 'center',
  },
});
