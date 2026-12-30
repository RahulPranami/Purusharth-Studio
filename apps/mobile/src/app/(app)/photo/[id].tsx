import { Ionicons } from '@expo/vector-icons';
import { File, Paths } from 'expo-file-system';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useMemo, useState } from 'react';
import { Alert, Modal, Platform, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { colors as tokenColors } from '@/constants/theme';
import { useStudio } from '@/context/studio-context';
import { useTheme } from '@/hooks/use-theme';
import { savePhotosToDevice } from '@/lib/bulk-save';

export default function PhotoLightboxScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { fonts } = useTheme();
  const {
    events,
    photos,
    faceMatchPhotos,
    favouriteIds,
    albumPickIds,
    toggleFavourite,
    toggleAlbumPick,
    deletePhoto,
  } = useStudio();
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [sharingBusy, setSharingBusy] = useState(false);

  const allPhotos = useMemo(
    () => [...photos.filter((p) => p.moderationStatus === 'approved'), ...faceMatchPhotos],
    [photos, faceMatchPhotos]
  );

  const initialIndex = Math.max(
    0,
    allPhotos.findIndex((p) => p.id === id)
  );
  const [currentIndex, setCurrentIndex] = useState(initialIndex);

  const photo = allPhotos[currentIndex] ?? allPhotos[0];
  const event = events.find((e) => e.id === photo?.eventId) ?? events[0];
  const isFav = photo ? favouriteIds.includes(photo.id) : false;
  const isAlbumPick = photo ? albumPickIds.includes(photo.id) : false;

  // UI-thread gesture shared values (never read/write during render!)
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);

  const goPrev = () => setCurrentIndex((prev) => (prev > 0 ? prev - 1 : allPhotos.length - 1));
  const goNext = () => setCurrentIndex((prev) => (prev < allPhotos.length - 1 ? prev + 1 : 0));
  const dismiss = () => router.back();

  const pinchGesture = Gesture.Pinch()
    .onUpdate((e) => {
      const next = Math.max(1, Math.min(3.2, savedScale.get() * e.scale));
      scale.set(next);
    })
    .onEnd(() => {
      if (scale.get() < 1.05) {
        scale.set(withSpring(1, { duration: 280, dampingRatio: 0.9, reduceMotion: ReduceMotion.System }));
        savedScale.set(1);
      } else {
        savedScale.set(scale.get());
      }
    });

  const doubleTapGesture = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      if (scale.get() > 1.2) {
        scale.set(withSpring(1, { duration: 260, dampingRatio: 0.9, reduceMotion: ReduceMotion.System }));
        savedScale.set(1);
        translateX.set(withSpring(0, { duration: 260, dampingRatio: 0.9 }));
        translateY.set(withSpring(0, { duration: 260, dampingRatio: 0.9 }));
      } else {
        scale.set(withSpring(2.1, { duration: 260, dampingRatio: 0.9, reduceMotion: ReduceMotion.System }));
        savedScale.set(2.1);
      }
    });

  const panGesture = Gesture.Pan()
    .onUpdate((e) => {
      if (scale.get() > 1.05) {
        translateX.set(e.translationX * 0.5);
        translateY.set(e.translationY * 0.5);
        return;
      }
      if (Math.abs(e.translationY) > Math.abs(e.translationX)) {
        translateY.set(e.translationY);
      } else {
        translateX.set(e.translationX * 0.65);
      }
    })
    .onEnd((e) => {
      if (scale.get() > 1.05) {
        translateX.set(withSpring(0, { duration: 260, dampingRatio: 0.9 }));
        translateY.set(withSpring(0, { duration: 260, dampingRatio: 0.9 }));
        return;
      }

      // Vertical flick or pull-down dismisses lightbox
      if (e.translationY > 110 || e.velocityY > 750) {
        scheduleOnRN(dismiss);
        return;
      }

      // Horizontal swipe changes photo
      if (e.translationX < -70 || e.velocityX < -600) {
        translateX.set(withTiming(0, { duration: 180 }));
        scheduleOnRN(goNext);
        return;
      }
      if (e.translationX > 70 || e.velocityX > 600) {
        translateX.set(withTiming(0, { duration: 180 }));
        scheduleOnRN(goPrev);
        return;
      }

      translateX.set(withSpring(0, { duration: 280, dampingRatio: 0.85, velocity: e.velocityX }));
      translateY.set(withSpring(0, { duration: 280, dampingRatio: 0.85, velocity: e.velocityY }));
    });

  const composed = Gesture.Simultaneous(pinchGesture, Gesture.Exclusive(doubleTapGesture, panGesture));

  const stageAnimStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.get() },
      { translateY: translateY.get() },
      { scale: scale.get() },
    ],
  }));

  const backdropAnimStyle = useAnimatedStyle(() => ({
    opacity: Math.max(0.45, 1 - Math.abs(translateY.get()) / 420),
  }));

  const onShare = async () => {
    if (!photo || sharingBusy) return;
    setSharingBusy(true);
    try {
      if (Platform.OS === 'web') {
        await Share.share({
          message: `${event.title} — ${photo.caption} · Purusharth Studio`,
          url: photo.url,
        });
        return;
      }
      const canShareFile = await Sharing.isAvailableAsync();
      if (canShareFile && photo.url) {
        const dest = new File(Paths.cache, `purusharth-share-${photo.id}.jpg`);
        const downloaded = await File.downloadFileAsync(photo.url, dest, { idempotent: true });
        await Sharing.shareAsync(downloaded.uri, {
          mimeType: 'image/jpeg',
          dialogTitle: `${event.title} — Purusharth Studio`,
        });
      } else {
        await Share.share({
          message: `${event.title} — ${photo.caption} · Purusharth Studio`,
          url: photo.url,
        });
      }
    } catch {
      // dismissed
    } finally {
      setSharingBusy(false);
    }
  };

  const onDelete = () => {
    if (!photo) return;
    setDeleteModalOpen(true);
  };

  if (!photo) return null;

  return (
    <Animated.View style={[styles.outer, backdropAnimStyle]}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        {/* Top Bar */}
        <View style={styles.topBar}>
          <Pressable onPress={() => router.back()} style={styles.roundBtn}>
            <Ionicons name="arrow-back" size={20} color={tokenColors.lightboxInk} />
          </Pressable>

          <View style={styles.topMeta}>
            <Image source={{ uri: event.avatarUrl }} style={styles.topAvatar} contentFit="cover" />
            <View>
              <Text style={[styles.eventTitle, { fontFamily: fonts.display }]}>{event.title}</Text>
              <Text style={[styles.counter, { fontFamily: fonts.body }]}>
                {currentIndex + 1} / {allPhotos.length} · Swipe or pinch
              </Text>
            </View>
          </View>

          <Pressable
            onPress={async () => {
              const res = await savePhotosToDevice([photo], { downloadOriginal: true });
              if (res.status === 'saved') {
                Alert.alert('Saved to Photos', res.message);
              } else if (res.status === 'permission-denied') {
                Alert.alert('Permission Required', res.message);
              } else if (res.status === 'cancelled') {
                Alert.alert('Cancelled', res.message);
              } else {
                Alert.alert('Save Failed', res.message);
              }
            }}
            style={styles.downloadBtn}>
            <Ionicons name="download-outline" size={16} color={tokenColors.ink} />
            <Text style={[styles.downloadText, { fontFamily: fonts.bodySemiBold }]}>
              Save
            </Text>
          </Pressable>
        </View>

        {/* Gesture-driven Photo Stage */}
        <GestureDetector gesture={composed}>
          <Animated.View style={[styles.stage, stageAnimStyle]}>
            <Image
              source={{ uri: photo.url }}
              style={styles.photo}
              contentFit="contain"
              transition={180}
            />
          </Animated.View>
        </GestureDetector>

        {/* Side Arrows (helpful on web / quick taps) */}
        <Pressable onPress={goPrev} style={[styles.navArrow, styles.navLeft]}>
          <Ionicons name="chevron-back" size={20} color={tokenColors.lightboxInk} />
        </Pressable>
        <Pressable onPress={goNext} style={[styles.navArrow, styles.navRight]}>
          <Ionicons name="chevron-forward" size={20} color={tokenColors.lightboxInk} />
        </Pressable>

        {/* Bottom Controls */}
        <View style={styles.bottomArea}>
          {/* Horizontal Photo Thumbnail Ribbon */}
          {allPhotos.length > 1 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 6, paddingHorizontal: 4 }}>
              {allPhotos.map((item) => {
                const isActive = item.id === photo.id;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => router.replace(`/(app)/photo/${item.id}`)}
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 8,
                      overflow: 'hidden',
                      borderWidth: isActive ? 2 : 1,
                      borderColor: isActive ? '#FFFFFF' : 'rgba(255,255,255,0.22)',
                      opacity: isActive ? 1 : 0.65,
                    }}>
                    <Image source={{ uri: item.url }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
                  </Pressable>
                );
              })}
            </ScrollView>
          )}

          <View style={styles.metaRow}>
            {photo.category ? (
              <View style={styles.categoryTag}>
                <Text style={[styles.categoryTagText, { fontFamily: fonts.bodySemiBold }]}>
                  {photo.category.toUpperCase()}
                </Text>
              </View>
            ) : <View />}
            <Text style={[styles.metaText, { fontFamily: fonts.body }]}>
              Purusharth Studio
            </Text>
          </View>

          <View style={styles.actionPill}>
            <Pressable onPress={() => void onShare()} style={styles.actionItem}>
              <Ionicons name="share-social-outline" size={20} color={tokenColors.lightboxInk} />
              <Text style={[styles.actionLabel, { fontFamily: fonts.bodyMedium }]}>
                {sharingBusy ? 'Sharing…' : 'Share'}
              </Text>
            </Pressable>

            <Pressable onPress={() => toggleFavourite(photo.id)} style={styles.actionItem}>
              <Ionicons
                name={isFav ? 'heart' : 'heart-outline'}
                size={20}
                color={isFav ? '#F2A69D' : tokenColors.lightboxInk}
              />
              <Text
                style={[
                  styles.actionLabel,
                  { fontFamily: fonts.bodyMedium },
                  isFav && { color: '#F2A69D' },
                ]}>
                Favourite
              </Text>
            </Pressable>

            <Pressable onPress={() => toggleAlbumPick(photo.id)} style={styles.actionItem}>
              <Ionicons
                name={isAlbumPick ? 'albums' : 'albums-outline'}
                size={20}
                color={isAlbumPick ? '#F2A69D' : tokenColors.lightboxInk}
              />
              <Text
                style={[
                  styles.actionLabel,
                  { fontFamily: fonts.bodyMedium },
                  isAlbumPick && { color: '#F2A69D' },
                ]}>
                Album Pick
              </Text>
            </Pressable>

            {event.accessLabel === 'Admin' || event.accessLabel === 'Studio Admin' ? (
              <Pressable onPress={onDelete} style={styles.actionItem}>
                <Ionicons name="trash-outline" size={20} color="#F2A69D" />
                <Text
                  style={[
                    styles.actionLabel,
                    { fontFamily: fonts.bodyMedium, color: '#F2A69D' },
                  ]}>
                  Delete
                </Text>
              </Pressable>
            ) : (
              <Pressable
                onPress={() => Alert.alert(photo.caption, `${event.title} · ${photo.dateGroup}`)}
                style={styles.actionItem}>
                <Ionicons name="ellipsis-horizontal" size={20} color={tokenColors.lightboxInk} />
                <Text style={[styles.actionLabel, { fontFamily: fonts.bodyMedium }]}>Info</Text>
              </Pressable>
            )}
          </View>
        </View>
      </SafeAreaView>

      {/* Custom Permanent Delete Confirmation Modal */}
      <Modal
        visible={deleteModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteModalOpen(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(26,22,21,0.72)', justifyContent: 'center', padding: 22 }}>
          <View style={{ backgroundColor: '#241F1E', borderRadius: 22, padding: 20, gap: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' }}>
            <Text style={{ fontFamily: fonts.display, fontSize: 20, color: '#F8F6F1' }}>
              Permanently Delete Photo?
            </Text>
            <Text style={{ fontFamily: fonts.body, fontSize: 13.5, color: '#C7BFB9', lineHeight: 20 }}>
              This photo will be permanently deleted right away and will not be moved to a trash bin.
            </Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
              <Pressable
                onPress={() => setDeleteModalOpen(false)}
                style={{ flex: 1, height: 44, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: fonts.bodySemiBold, color: '#F8F6F1' }}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setDeleteModalOpen(false);
                  deletePhoto(photo.id);
                  router.back();
                }}
                style={{ flex: 1, height: 44, borderRadius: 12, backgroundColor: '#C94A4A', alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: fonts.bodySemiBold, color: '#FFFFFF' }}>Delete Forever</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  outer: {
    flex: 1,
    backgroundColor: tokenColors.lightboxBg,
  },
  safe: {
    flex: 1,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 10,
    zIndex: 10,
  },
  roundBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: tokenColors.lightboxSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topMeta: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  topAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  eventTitle: {
    color: tokenColors.lightboxInk,
    fontSize: 18,
  },
  counter: {
    color: tokenColors.lightboxInkMuted,
    fontSize: 11.5,
  },
  downloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
  },
  downloadText: {
    color: tokenColors.ink,
    fontSize: 13,
  },
  stage: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  navArrow: {
    position: 'absolute',
    top: '48%',
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(26, 22, 21, 0.56)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 5,
  },
  navLeft: { left: 10 },
  navRight: { right: 10 },
  bottomArea: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    paddingTop: 10,
    gap: 12,
    alignItems: 'center',
    zIndex: 10,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  categoryTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: tokenColors.lightboxBorder,
    backgroundColor: tokenColors.lightboxSurface,
  },
  categoryTagText: {
    color: tokenColors.lightboxInk,
    fontSize: 10,
    letterSpacing: 1,
  },
  metaText: {
    color: tokenColors.lightboxInkMuted,
    fontSize: 12,
  },
  actionPill: {
    width: '100%',
    maxWidth: 420,
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: tokenColors.lightboxSurface,
    borderWidth: 1,
    borderColor: tokenColors.lightboxBorder,
  },
  actionItem: {
    alignItems: 'center',
    gap: 4,
    minWidth: 64,
  },
  actionLabel: {
    color: tokenColors.lightboxInk,
    fontSize: 11,
  },
});
