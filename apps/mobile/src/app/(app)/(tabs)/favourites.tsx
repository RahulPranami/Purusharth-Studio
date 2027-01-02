import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomTabInset, MaxContentWidth } from '@/constants/theme';
import { useStudio } from '@/context/studio-context';
import { useTheme } from '@/hooks/use-theme';
import { savePhotosToDevice } from '@/lib/bulk-save';

export default function FavouritesScreen() {
  const { colors, fonts } = useTheme();
  const { events, photos, faceMatchPhotos, favouriteIds, toggleFavourite } = useStudio();
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [eventFilter, setEventFilter] = useState<string>('ALL');
  const [saving, setSaving] = useState(false);

  const favouritePhotos = useMemo(() => {
    const all = [...photos, ...faceMatchPhotos];
    return all.filter((photo) => favouriteIds.includes(photo.id));
  }, [photos, faceMatchPhotos, favouriteIds]);

  const favouriteEvents = useMemo(() => {
    const ids = new Set(favouritePhotos.map((p) => p.eventId));
    return events.filter((e) => ids.has(e.id));
  }, [events, favouritePhotos]);

  const visibleFavourites = useMemo(
    () => (eventFilter === 'ALL' ? favouritePhotos : favouritePhotos.filter((p) => p.eventId === eventFilter)),
    [favouritePhotos, eventFilter]
  );

  const groupedByEvent = useMemo(() => {
    const map = new Map<string, typeof visibleFavourites>();
    for (const p of visibleFavourites) {
      const list = map.get(p.eventId) ?? [];
      list.push(p);
      map.set(p.eventId, list);
    }
    return Array.from(map.entries()).map(([eventId, items]) => ({
      eventId,
      title: events.find((e) => e.id === eventId)?.title ?? 'Event Gallery',
      items,
    }));
  }, [visibleFavourites, events]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleBulkSave = async () => {
    const targets =
      selectMode && selectedIds.length > 0
        ? visibleFavourites.filter((p) => selectedIds.includes(p.id))
        : visibleFavourites;
    setSaving(true);
    try {
      const res = await savePhotosToDevice(targets, { downloadOriginal: true });
      if (res.status === 'saved') {
        setSelectMode(false);
        setSelectedIds([]);
        Alert.alert('Saved to Photos', res.message);
      } else if (res.status === 'permission-denied') {
        Alert.alert('Permission Required', res.message);
      } else if (res.status === 'cancelled') {
        Alert.alert('Cancelled', res.message);
      } else {
        Alert.alert('Save Failed', res.message);
      }
    } finally {
      setSaving(false);
    }
  };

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

          {favouritePhotos.length > 0 && (
            <View style={{ gap: 10 }}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                <Pressable
                  onPress={() => setEventFilter('ALL')}
                  style={{
                    borderColor: eventFilter === 'ALL' ? colors.primary : colors.border,
                    borderWidth: 1,
                    backgroundColor: eventFilter === 'ALL' ? colors.primarySoft : colors.surface,
                    borderRadius: 999,
                    paddingHorizontal: 12,
                    paddingVertical: 7,
                  }}>
                  <Text style={{ fontFamily: fonts.bodySemiBold, fontSize: 12, color: eventFilter === 'ALL' ? colors.primary : colors.inkSecondary }}>
                    All Events
                  </Text>
                </Pressable>
                {favouriteEvents.map((ev) => (
                  <Pressable
                    key={ev.id}
                    onPress={() => setEventFilter(ev.id)}
                    style={{
                      borderColor: eventFilter === ev.id ? colors.primary : colors.border,
                      borderWidth: 1,
                      backgroundColor: eventFilter === ev.id ? colors.primarySoft : colors.surface,
                      borderRadius: 999,
                      paddingHorizontal: 12,
                      paddingVertical: 7,
                    }}>
                    <Text style={{ fontFamily: fonts.bodySemiBold, fontSize: 12, color: eventFilter === ev.id ? colors.primary : colors.inkSecondary }}>
                      {ev.title}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                <Pressable
                  onPress={() => {
                    setSelectMode((prev) => !prev);
                    setSelectedIds([]);
                  }}
                  style={{
                    borderColor: selectMode ? colors.primary : colors.border,
                    borderWidth: 1,
                    backgroundColor: selectMode ? colors.primarySoft : colors.surface,
                    borderRadius: 999,
                    paddingHorizontal: 12,
                    paddingVertical: 7,
                  }}>
                  <Text style={{ fontFamily: fonts.bodySemiBold, fontSize: 12, color: selectMode ? colors.primary : colors.ink }}>
                    {selectMode ? `Done (${selectedIds.length})` : 'Select'}
                  </Text>
                </Pressable>
                <Pressable
                  disabled={saving}
                  onPress={handleBulkSave}
                  style={{
                    backgroundColor: colors.primary,
                    borderRadius: 999,
                    paddingHorizontal: 14,
                    paddingVertical: 7,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                  }}>
                  <Ionicons name="download-outline" size={14} color={colors.onPrimary} />
                  <Text style={{ fontFamily: fonts.bodySemiBold, fontSize: 12, color: colors.onPrimary }}>
                    {saving ? 'Saving...' : selectMode && selectedIds.length > 0 ? `Save (${selectedIds.length})` : 'Save All'}
                  </Text>
                </Pressable>
              </View>
            </View>
          )}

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
                <Text style={[styles.ctaText, { fontFamily: fonts.bodyMedium, color: colors.onPrimary }]}>Browse Galleries</Text>
              </Pressable>
            </View>
          ) : (
            <View style={{ gap: 20 }}>
              {groupedByEvent.map((group) => (
                <View key={group.eventId} style={{ gap: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Text style={{ fontFamily: fonts.display, fontSize: 18, color: colors.ink }}>
                      {group.title}
                    </Text>
                    <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 11.5, color: colors.inkSecondary }}>
                      {group.items.length} {group.items.length === 1 ? 'PHOTO' : 'PHOTOS'}
                    </Text>
                  </View>
                  <View style={styles.grid}>
                    {group.items.map((photo) => {
                      const isSelected = selectedIds.includes(photo.id);
                      return (
                        <Pressable
                          key={photo.id}
                          onPress={() =>
                            selectMode
                              ? toggleSelect(photo.id)
                              : router.push({
                                  pathname: '/(app)/photo/[id]',
                                  params: {
                                    id: photo.id,
                                    scope: 'favourites',
                                    ...(eventFilter !== 'ALL' ? { eventId: eventFilter } : {}),
                                  },
                                })
                          }
                          style={[styles.tile, { backgroundColor: colors.surfaceHigh }]}>
                          <Image
                            source={{ uri: photo.url }}
                            style={styles.tileImg}
                            contentFit="cover"
                            transition={200}
                          />
                          {selectMode ? (
                            <Pressable
                              accessibilityLabel={isSelected ? 'Deselect photo' : 'Select photo'}
                              onPress={() => toggleSelect(photo.id)}
                              style={[
                                styles.heartBtn,
                                { backgroundColor: isSelected ? colors.primary : 'rgba(26, 22, 21, 0.48)' },
                              ]}>
                              {isSelected ? <Ionicons name="checkmark" size={16} color={colors.onPrimary} /> : null}
                            </Pressable>
                          ) : (
                            <Pressable
                              accessibilityLabel="Remove from favourites"
                              onPress={() => toggleFavourite(photo.id)}
                              style={styles.heartBtn}>
                              <Ionicons name="heart" size={16} color={colors.lightboxInk} />
                            </Pressable>
                          )}
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ))}
            </View>
          )}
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
    fontSize: 14,
  },
  footerWrap: {
    paddingTop: 12,
  },
});
