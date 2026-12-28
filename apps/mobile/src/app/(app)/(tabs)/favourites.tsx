import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandAttribution } from '@/components/brand-mark';
import { BottomTabInset, MaxContentWidth } from '@/constants/theme';
import { useStudio } from '@/context/studio-context';
import { useTheme } from '@/hooks/use-theme';

export default function FavouritesScreen() {
  const { colors, fonts } = useTheme();
  const { photos, faceMatchPhotos, favouriteIds, toggleFavourite } = useStudio();

  const favouritePhotos = useMemo(() => {
    const all = [...photos, ...faceMatchPhotos];
    return all.filter((photo) => favouriteIds.includes(photo.id));
  }, [photos, faceMatchPhotos, favouriteIds]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        <View style={styles.inner}>
          <View style={styles.header}>
            <Text style={[styles.title, { fontFamily: fonts.display }, { color: colors.ink }]}>Favourites</Text>
            <Text style={[styles.meta, { fontFamily: fonts.bodyMedium }, { color: colors.inkSecondary }]}>
              {favouritePhotos.length} {favouritePhotos.length === 1 ? 'PHOTO' : 'PHOTOS'}
            </Text>
          </View>

          {favouritePhotos.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}>
              <View style={[styles.heartCircle, { backgroundColor: colors.primarySoft }]}>
                <Ionicons name="heart-outline" size={24} color={colors.primary} />
              </View>
              <Text style={[styles.emptyTitle, { fontFamily: fonts.display }, { color: colors.ink }]}>No saved moments yet</Text>
              <Text style={[styles.emptySub, { fontFamily: fonts.body }, { color: colors.inkSecondary }]}>
                Tap the heart on any photo in your wedding galleries to save it here for album
                selection.
              </Text>
              <Pressable
                onPress={() => router.push('/(app)/(tabs)')}
                style={[styles.cta, { backgroundColor: colors.primary }]}>
                <Text style={[styles.ctaText, { fontFamily: fonts.bodyMedium }]}>Browse Galleries</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.grid}>
              {favouritePhotos.map((photo) => (
                <Pressable
                  key={photo.id}
                  onPress={() => router.push(`/(app)/photo/${photo.id}`)}
                  style={styles.tile}>
                  <Image
                    source={{ uri: photo.url }}
                    style={styles.tileImg}
                    contentFit="cover"
                    transition={200}
                  />
                  <Pressable
                    accessibilityLabel="Remove from favourites"
                    onPress={() => toggleFavourite(photo.id)}
                    style={styles.heartBtn}>
                    <Ionicons name="heart" size={16} color="#FFFFFF" />
                  </Pressable>
                </Pressable>
              ))}
            </View>
          )}

          <View style={styles.footerWrap}>
            <BrandAttribution />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scrollContent: {
    alignItems: 'center',
    paddingBottom: BottomTabInset + 24,
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingHorizontal: 16,
    paddingTop: 14,
    gap: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 30,
    letterSpacing: -0.4,
  },
  meta: {
    fontSize: 11,
    letterSpacing: 1.2,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tile: {
    width: '32.2%',
    aspectRatio: 1,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#EAE5DE',
  },
  tileImg: {
    width: '100%',
    height: '100%',
  },
  heartBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(140, 88, 81, 0.88)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },
  heartCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 22,
  },
  emptySub: {
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
  },
  cta: {
    marginTop: 8,
    paddingHorizontal: 22,
    minHeight: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 14,
  },
  footerWrap: {
    paddingTop: 12,
  },
});
