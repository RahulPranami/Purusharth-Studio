import { useSupabaseAuth } from '@/context/auth-context';
import { Ionicons } from '@expo/vector-icons';
import { canManageParticipants } from '@purusharth/shared';
import { File } from 'expo-file-system';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeInDown, FadeOutDown, ReduceMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LiquidGlassSurface } from '@/components/liquid-glass';
import { MaxContentWidth, Shadows } from '@/constants/theme';
import { useStudio } from '@/context/studio-context';
import { normalizeToFourRole, type StudioEvent } from '@/data/mock-data';
import { useTheme } from '@/hooks/use-theme';
import { isAnalyzerConfigured } from '@/lib/analyzer';
import { savePhotosToDevice } from '@/lib/bulk-save';

export default function EventGalleryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { events, dataLoading, dataError, refreshData } = useStudio();
  const event = events.find((item) => item.id === id);
  if (!event) {
    return (
      <SafeAreaView style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 }}>
        <Text>{dataLoading ? 'Loading event…' : dataError || 'Event not found.'}</Text>
        {!dataLoading && dataError ? <Text onPress={() => void refreshData()}>Retry</Text> : null}
        <Text onPress={() => router.back()}>Go back</Text>
      </SafeAreaView>
    );
  }
  return <EventGalleryContent event={event} />;
}

function EventGalleryContent({ event }: { event: StudioEvent }) {
  const { isSignedIn } = useSupabaseAuth();
  const { colors, fonts } = useTheme();
  const {
    photos,
    favouriteIds,
    uploadQueue,
    toggleFavourite,
    bulkFavourite,
    bulkAlbumPick,
    bulkDeletePhotos,
    startBackgroundUpload,
    approvePhoto,
    rejectPhoto,
  } = useStudio();

  const actorRole = normalizeToFourRole(event.accessLabel);
  const isEventAdmin = canManageParticipants(actorRole);
  const eventTags = useMemo(
    () => (event.tags && event.tags.length > 0 ? event.tags : ['Highlights', 'Wedding', 'Engagement']),
    [event.tags]
  );
  const filters = useMemo(
    () => [
      'All Photos',
      ...(isSignedIn && !event.isPublic ? ['My Photos'] : []),
      ...(isSignedIn ? ['Favourites'] : []),
      ...eventTags,
    ],
    [isSignedIn, event.isPublic, eventTags]
  );

  const [activeFilter, setActiveFilter] = useState('All Photos');
  const [sortNewest, setSortNewest] = useState(true);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadCaption, setUploadCaption] = useState('');
  const [uploadCategory, setUploadCategory] = useState('');
  const [savingBulk, setSavingBulk] = useState(false);
  const [submissionsOpen, setSubmissionsOpen] = useState(false);
  const [queuedUploads, setQueuedUploads] = useState<
    { id: string; name: string; uri: string; sizeBytes: number; sizeMb: number; status: 'ready' | 'uploading' | 'done' | 'error' }[]
  >([]);
  const [uploadError, setUploadError] = useState('');

  const activeUploads = useMemo(
    () => uploadQueue.filter((q) => q.status === 'queued' || q.status === 'uploading'),
    [uploadQueue]
  );

  const eventSubmissions = useMemo(
    () =>
      photos.filter(
        (p) =>
          p.eventId === event.id &&
          (p.countsTowardUserQuota || p.moderationStatus !== 'approved')
      ),
    [photos, event.id]
  );

  const totalQueueSizeMb = useMemo(
    () => queuedUploads.reduce((sum, item) => sum + item.sizeMb, 0).toFixed(2),
    [queuedUploads]
  );

  // Strict moderation quarantine: ONLY approved photos appear in the gallery!
  const eventPhotos = useMemo(() => {
    const approved = photos.filter(
      (p) => p.eventId === event.id && p.moderationStatus === 'approved'
    );
    const base = approved;
    const filtered =
      activeFilter === 'All Photos'
        ? base
        : activeFilter === 'My Photos'
          ? base.filter((p) => p.matchedFace)
          : activeFilter === 'Favourites'
            ? base.filter((p) => favouriteIds.includes(p.id))
            : base.filter((p) => p.category === activeFilter);
    return sortNewest ? filtered : [...filtered].reverse();
  }, [photos, event.id, activeFilter, favouriteIds, sortNewest]);

  const grouped = useMemo(() => {
    const map = new Map<string, typeof eventPhotos>();
    for (const p of eventPhotos) {
      const list = map.get(p.dateGroup) ?? [];
      list.push(p);
      map.set(p.dateGroup, list);
    }
    return Array.from(map.entries());
  }, [eventPhotos]);

  const toggleSelect = (photoId: string) => {
    setSelectedIds((prev) =>
      prev.includes(photoId) ? prev.filter((item) => item !== photoId) : [...prev, photoId]
    );
  };

  const handlePickMobilePhotos = async () => {
    setUploadError('');
    try {
      const picked = await File.pickFileAsync({
        multipleFiles: true,
        mimeTypes: ['image/*'],
      });
      if (picked.canceled || !picked.result?.length) return;
      const next = picked.result.map((file, idx) => ({
        id: `mq-${Date.now()}-${idx}`,
        name: file.name || `Photo ${idx + 1}`,
        uri: file.uri,
        sizeBytes: file.size ?? 0,
        sizeMb: (file.size ?? 0) / 1_000_000,
        status: 'ready' as const,
      }));
      setQueuedUploads((prev) => [...prev, ...next]);
    } catch {
      setUploadError('Could not open the photo picker. Please try again.');
    }
  };

  const handleUploadSubmit = () => {
    const targets = queuedUploads.filter((q) => q.status === 'ready' || q.status === 'error');
    if (targets.length === 0) {
      setUploadError('Select at least one photo.');
      return;
    }
    if (!isAnalyzerConfigured()) {
      setUploadError('Photo upload service is not configured.');
      return;
    }

    const files = targets.map((item) => {
      const ext = item.name.split('.').pop()?.toLowerCase();
      const mimeType =
        ext === 'png' ? 'image/png' : ext === 'heic' ? 'image/heic' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
      return {
        id: item.id,
        name: item.name,
        uri: item.uri,
        sizeBytes: item.sizeBytes,
        sizeMb: item.sizeMb,
        mimeType,
      };
    });

    startBackgroundUpload(event.id, files, {
      caption: uploadCaption.trim(),
      tag: uploadCategory,
      uploaderName: isEventAdmin ? 'Event Admin' : 'Guest Upload',
    });
    setQueuedUploads([]);
    setUploadCaption('');
    setUploadError('');
    setUploadOpen(false);
  };

  if (!event.isPublic && !isSignedIn) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]} edges={['top']}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 14 }}>
          <View
            style={{
              width: 60,
              height: 60,
              borderRadius: 30,
              backgroundColor: colors.primarySoft,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Ionicons name="lock-closed" size={26} color={colors.primary} />
          </View>
          <Text style={{ fontFamily: fonts.display, fontSize: 26, color: colors.ink, textAlign: 'center' }}>
            Private Gallery
          </Text>
          <Text style={{ fontFamily: fonts.body, fontSize: 14, color: colors.inkSecondary, textAlign: 'center', maxWidth: 300 }}>
            Sign in with Google or email to view {event.title}.
          </Text>
          <Pressable
            onPress={() => router.push('/(auth)/sign-in')}
            style={{
              marginTop: 4,
              backgroundColor: colors.primary,
              paddingHorizontal: 28,
              paddingVertical: 14,
              borderRadius: 999,
            }}>
            <Text style={{ fontFamily: fonts.bodySemiBold, fontSize: 14.5, color: colors.onPrimary }}>
              Sign In to Unlock
            </Text>
          </Pressable>
          <Pressable onPress={() => router.replace('/(app)/(tabs)')} style={{ paddingVertical: 8 }}>
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13.5, color: colors.inkSecondary }}>
              Back to Public Portfolios
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]} edges={['top']}>
      <View style={styles.flex}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          <View style={styles.inner}>
            {/* Header */}
            <View style={styles.header}>
              <Pressable onPress={() => router.back()} style={styles.backBtn}>
                <Ionicons name="arrow-back" size={22} color={colors.ink} />
              </Pressable>

              <Image source={{ uri: event.avatarUrl }} style={[styles.avatar, { backgroundColor: colors.surfaceHigh }]} contentFit="cover" />

              <View style={styles.headerMeta}>
                <Text
                  numberOfLines={1}
                  style={[styles.title, { color: colors.ink, fontFamily: fonts.display }]}>
                  {event.title}
                </Text>
                <Text style={[styles.subtitle, { color: colors.inkSecondary, fontFamily: fonts.body }]}>
                  {event.lastUpdated}
                </Text>
              </View>

              {isSignedIn && (
                <>
                  <Pressable
                    accessibilityLabel="Invite guests with QR code"
                    onPress={() => router.push(`/(app)/event/${event.id}/invite`)}
                    style={styles.headerIconBtn}>
                    <Ionicons name="qr-code-outline" size={20} color={colors.primary} />
                  </Pressable>

                  <Pressable
                    accessibilityLabel="Participants"
                    onPress={() => router.push(`/(app)/event/${event.id}/participants`)}
                    style={styles.headerIconBtn}>
                    <Ionicons name="people-outline" size={20} color={colors.ink} />
                  </Pressable>

                  {isEventAdmin && (
                    <Pressable
                      accessibilityLabel="Event settings"
                      onPress={() => router.push(`/(app)/event/${event.id}/settings`)}
                      style={styles.headerIconBtn}>
                      <Ionicons name="settings-outline" size={19} color={colors.ink} />
                    </Pressable>
                  )}
                </>
              )}
            </View>

            {/* Event Cover Photo Hero */}
            {event.coverUrl ? (
              <View
                style={[
                  Shadows.card,
                  {
                    height: 196,
                    borderRadius: 20,
                    overflow: 'hidden',
                    borderWidth: 1,
                    borderColor: colors.border,
                    backgroundColor: colors.surfaceLow,
                    position: 'relative',
                  },
                ]}>
                <Image
                  source={{ uri: event.coverUrl }}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                  transition={250}
                />
                <LinearGradient
                  colors={['rgba(26,22,21,0)', 'rgba(26,22,21,0.72)']}
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: 0,
                    paddingHorizontal: 16,
                    paddingVertical: 14,
                    flexDirection: 'row',
                    alignItems: 'flex-end',
                    justifyContent: 'space-between',
                  }}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text numberOfLines={1} style={{ fontFamily: fonts.display, fontSize: 22, color: colors.lightboxInk }}>
                      {event.title}
                    </Text>
                    <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.lightboxInkMuted }}>
                      {event.date} · {eventPhotos.length} {eventPhotos.length === 1 ? 'Photo' : 'Photos'}
                    </Text>
                  </View>
                </LinearGradient>
              </View>
            ) : null}

            {/* Background Upload Progress Banner */}
            {activeUploads.length > 0 && (
              <View
                style={[
                  Shadows.card,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderWidth: 1,
                    borderRadius: 14,
                    padding: 12,
                    gap: 6,
                  },
                ]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text style={{ fontFamily: fonts.bodySemiBold, fontSize: 12.5, color: colors.ink }}>
                    Uploading {activeUploads.length} photo{activeUploads.length === 1 ? '' : 's'} in background…
                  </Text>
                  <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 11.5, color: colors.primary }}>
                    {activeUploads[0]?.progress ?? 0}%
                  </Text>
                </View>
                <View style={{ height: 5, borderRadius: 3, backgroundColor: colors.surfaceLow, overflow: 'hidden' }}>
                  <View
                    style={{
                      height: '100%',
                      width: `${activeUploads[0]?.progress ?? 20}%`,
                      backgroundColor: colors.primary,
                    }}
                  />
                </View>
              </View>
            )}

            {/* Photos of You AI Card (signed-in only) */}
            {isSignedIn && (
            <Pressable
              onPress={() => router.push(`/(app)/event/${event.id}/face-match`)}
              style={({ pressed }) => [
                styles.faceCard,
                Shadows.card,
                { backgroundColor: colors.surface, borderColor: colors.border },
                pressed && { opacity: 0.9 },
              ]}>
              <View style={styles.faceAvatarWrap}>
                {event.avatarUrl ? (
                  <Image
                    source={{ uri: event.avatarUrl }}
                    style={styles.faceAvatar}
                    contentFit="cover"
                  />
                ) : (
                  <View style={[styles.faceAvatar, { backgroundColor: colors.surfaceLow, alignItems: 'center', justifyContent: 'center' }]}>
                    <Ionicons name="person-outline" size={20} color={colors.inkMuted} />
                  </View>
                )}
                <View style={[styles.faceMiniBadge, { backgroundColor: colors.primary, borderColor: colors.surface }]}>
                  <Ionicons name="sparkles" size={10} color={colors.onPrimary} />
                </View>
              </View>
              <View style={styles.faceInfo}>
                <View style={styles.faceTitleRow}>
                  <Text style={[styles.faceTitle, { color: colors.ink, fontFamily: fonts.bodySemiBold }]}>
                    Photos of You
                  </Text>
                  <View style={[styles.matchedPill, { backgroundColor: colors.primary }]}>
                    <Text style={[styles.matchedPillText, { fontFamily: fonts.bodySemiBold, color: colors.onPrimary }]}>
                      {event.matchedCount} MATCHED
                    </Text>
                  </View>
                </View>
                <Text style={[styles.faceSub, { color: colors.inkSecondary, fontFamily: fonts.body }]}>
                  AI matched · Tap to review
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={19} color={colors.inkSecondary} />
            </Pressable>
            )}

            {/* Filter Chips */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsRow}>
              {filters.map((filter) => {
                const active = activeFilter === filter;
                return (
                  <Pressable
                    key={filter}
                    onPress={() => setActiveFilter(filter)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? colors.ink : colors.surface,
                        borderColor: active ? colors.ink : colors.border,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? colors.canvas : colors.ink, fontFamily: fonts.bodyMedium },
                      ]}>
                      {filter}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Sort & Select row */}
            <View style={styles.toolbar}>
              <Pressable onPress={() => setSortNewest((prev) => !prev)} style={styles.sortBtn}>
                <Text style={[styles.sortText, { color: colors.inkSecondary, fontFamily: fonts.bodyMedium }]}>
                  Sort: {sortNewest ? 'Newest' : 'Oldest'}
                </Text>
                <Ionicons name="chevron-down" size={15} color={colors.inkSecondary} />
              </Pressable>

              {isSignedIn && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Pressable onPress={() => setSubmissionsOpen(true)}>
                    <Text style={{ color: colors.inkSecondary, fontFamily: fonts.bodyMedium, fontSize: 12.5 }}>
                      Submissions ({eventSubmissions.length})
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      setSelectMode((prev) => !prev);
                      setSelectedIds([]);
                    }}>
                    <Text style={[styles.selectText, { color: colors.primary, fontFamily: fonts.bodySemiBold }]}>
                      {selectMode ? `Done (${selectedIds.length})` : 'Select'}
                    </Text>
                  </Pressable>
                </View>
              )}
            </View>

            {/* Grouped Photo Grids */}
            {grouped.length === 0 ? (
              <View
                style={{
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderWidth: 1,
                  borderRadius: 16,
                  padding: 24,
                  alignItems: 'center',
                  gap: 10,
                }}>
                <Text style={{ fontFamily: fonts.display, fontSize: 20, color: colors.ink }}>
                  No photos in this view
                </Text>
                <Text style={{ fontFamily: fonts.body, fontSize: 13, color: colors.inkSecondary, textAlign: 'center' }}>
                  {activeFilter === 'All Photos'
                    ? 'Photos added to this gallery will appear here.'
                    : 'Switch back to All Photos or choose another tag.'}
                </Text>
                {activeFilter !== 'All Photos' && (
                  <Pressable
                    onPress={() => setActiveFilter('All Photos')}
                    style={{
                      borderColor: colors.borderStrong,
                      borderWidth: 1,
                      borderRadius: 999,
                      paddingHorizontal: 18,
                      paddingVertical: 8,
                    }}>
                    <Text style={{ fontFamily: fonts.bodySemiBold, fontSize: 12.5, color: colors.primary }}>
                      Show All Photos
                    </Text>
                  </Pressable>
                )}
              </View>
            ) : (
              grouped.map(([dateLabel, items]) => (
              <View key={dateLabel} style={styles.group}>
                <View style={styles.groupHeader}>
                  <Text style={[styles.groupTitle, { color: colors.ink, fontFamily: fonts.display }]}>
                    {dateLabel}
                  </Text>
                  <Text style={[styles.groupCount, { color: colors.inkSecondary, fontFamily: fonts.bodyMedium }]}>
                    {items.length} {items.length === 1 ? 'PHOTO' : 'PHOTOS'}
                  </Text>
                </View>

                <View style={styles.grid}>
                  {items.map((photo) => {
                    const isFav = favouriteIds.includes(photo.id);
                    const isSelected = selectedIds.includes(photo.id);
                    return (
                      <Pressable
                        key={photo.id}
                        onLongPress={() => {
                          if (!selectMode) {
                            setSelectMode(true);
                            setSelectedIds([photo.id]);
                          } else {
                            toggleSelect(photo.id);
                          }
                        }}
                        onPress={() => {
                          if (selectMode) {
                            toggleSelect(photo.id);
                          } else {
                            router.push({
                              pathname: '/(app)/photo/[id]',
                              params: {
                                id: photo.id,
                                eventId: event.id,
                                ...(activeFilter !== 'All Photos' ? { filter: activeFilter } : {}),
                              },
                            });
                          }
                        }}
                        style={styles.tile}>
                        <Image
                          source={{ uri: photo.thumbUrl || photo.url }}
                          style={styles.tileImg}
                          contentFit="cover"
                          transition={200}
                        />
                        {(photo.mimeType?.startsWith('video/') || /\.(mp4|mov|webm|m4v)(\?|$)/i.test(photo.url)) && (
                          <View
                            pointerEvents="none"
                            style={{
                              position: 'absolute',
                              top: '50%',
                              left: '50%',
                              marginTop: -18,
                              marginLeft: -18,
                              width: 36,
                              height: 36,
                              borderRadius: 18,
                              backgroundColor: 'rgba(26, 22, 21, 0.72)',
                              alignItems: 'center',
                              justifyContent: 'center',
                              borderWidth: 1,
                              borderColor: 'rgba(255,255,255,0.4)',
                            }}>
                            <Ionicons name="play" size={16} color={colors.lightboxInk} style={{ marginLeft: 2 }} />
                          </View>
                        )}
                        {selectMode ? (
                          <View
                            style={[
                              styles.selectCircle,
                              { borderColor: colors.lightboxInk },
                              isSelected && { backgroundColor: colors.primary, borderColor: colors.onPrimary },
                            ]}>
                            {isSelected && <Ionicons name="checkmark" size={13} color={colors.onPrimary} />}
                          </View>
                        ) : isSignedIn ? (
                          <Pressable
                            onPress={() => {
                              if (Platform.OS !== 'web') {
                                void Haptics.selectionAsync();
                              }
                              toggleFavourite(photo.id);
                            }}
                            style={[
                              styles.heartBtn,
                              isFav && { backgroundColor: 'rgba(140, 88, 81, 0.9)' },
                            ]}>
                            <Ionicons
                              name={isFav ? 'heart' : 'heart-outline'}
                              size={14}
                              color={colors.lightboxInk}
                            />
                          </Pressable>
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))
            )}

          </View>
        </ScrollView>

        {/* Bulk Action Bar in Multi-Select Mode */}
        {selectMode && selectedIds.length > 0 && (
          <Animated.View
            entering={FadeInDown.duration(220).reduceMotion(ReduceMotion.System)}
            exiting={FadeOutDown.duration(180).reduceMotion(ReduceMotion.System)}
            style={styles.bulkBarWrap}>
          <LiquidGlassSurface
            tone="dark"
            intensity={75}
            style={[
              styles.bulkBar,
              Shadows.floatingNav,
            ]}>
            <Text style={[styles.bulkCount, { fontFamily: fonts.bodySemiBold, color: colors.lightboxInk }]}>
              {selectedIds.length} selected
            </Text>
            <View style={styles.bulkActions}>
              <Pressable
                onPress={() => {
                  bulkFavourite(selectedIds);
                  setSelectMode(false);
                  setSelectedIds([]);
                  if (Platform.OS !== 'web') {
                    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                  }
                  Alert.alert('Saved', 'Added selected photos to Favourites.');
                }}
                style={styles.bulkBtn}>
                <Ionicons name="heart" size={16} color={colors.onDarkAccent} />
                <Text style={[styles.bulkBtnText, { fontFamily: fonts.bodyMedium, color: colors.lightboxInk }]}>Favourite</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  bulkAlbumPick(selectedIds);
                  setSelectMode(false);
                  setSelectedIds([]);
                  if (Platform.OS !== 'web') {
                    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                  }
                  Alert.alert('Album Picks', 'Selected photos marked as Album Picks.');
                }}
                style={styles.bulkBtn}>
                <Ionicons name="albums" size={16} color={colors.lightboxInk} />
                <Text style={[styles.bulkBtnText, { fontFamily: fonts.bodyMedium, color: colors.lightboxInk }]}>Album Pick</Text>
              </Pressable>
              <Pressable
                disabled={savingBulk}
                onPress={async () => {
                  setSavingBulk(true);
                  try {
                    const targets = eventPhotos.filter((p) => selectedIds.includes(p.id));
                    const res = await savePhotosToDevice(targets, { downloadOriginal: true });
                    if (res.status === 'saved') {
                      setSelectMode(false);
                      setSelectedIds([]);
                      if (Platform.OS !== 'web') {
                        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                      }
                      Alert.alert('Saved to Photos', res.message);
                    } else if (res.status === 'permission-denied') {
                      Alert.alert('Permission Required', res.message);
                    } else if (res.status === 'cancelled') {
                      Alert.alert('Cancelled', res.message);
                    } else {
                      Alert.alert('Save Failed', res.message);
                    }
                  } finally {
                    setSavingBulk(false);
                  }
                }}
                style={styles.bulkBtn}>
                <Ionicons name="download-outline" size={16} color={colors.lightboxInk} />
                <Text style={[styles.bulkBtnText, { fontFamily: fonts.bodyMedium, color: colors.lightboxInk }]}>
                  {savingBulk ? 'Saving...' : 'Save'}
                </Text>
              </Pressable>
              {isEventAdmin && (
                <Pressable
                  onPress={() => setDeleteConfirmOpen(true)}
                  style={styles.bulkBtn}>
                  <Ionicons name="trash-outline" size={16} color={colors.onDarkAccent} />
                  <Text style={[styles.bulkBtnText, { fontFamily: fonts.bodyMedium, color: colors.onDarkAccent }]}>
                    Delete
                  </Text>
                </Pressable>
              )}
            </View>
          </LiquidGlassSurface>
          </Animated.View>
        )}

        {/* Upload FAB (signed-in only) */}
        {isSignedIn && !selectMode && (event.allowGuestUploads || isEventAdmin) && (
          <Pressable
            accessibilityLabel="Upload photos"
            onPress={() => {
              if (Platform.OS !== 'web') {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }
              setUploadOpen(true);
            }}
            style={({ pressed }) => [
              styles.fab,
              Shadows.fab,
              { backgroundColor: colors.primary },
              pressed && { transform: [{ scale: 0.94 }] },
            ]}>
            <Ionicons name="cloud-upload-outline" size={22} color={colors.onPrimary} />
          </Pressable>
        )}
      </View>

      {/* Upload Sheet Modal */}
      <Modal
        visible={uploadOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setUploadOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.ink, fontFamily: fonts.display }]}>
                Upload Photo
              </Text>
              <Pressable onPress={() => setUploadOpen(false)}>
                <Ionicons name="close" size={22} color={colors.ink} />
              </Pressable>
            </View>

            <Pressable
              onPress={handlePickMobilePhotos}
              style={{
                borderColor: colors.borderStrong,
                borderWidth: 1,
                borderStyle: 'dashed',
                backgroundColor: colors.canvas,
                borderRadius: 14,
                padding: 14,
                alignItems: 'center',
                gap: 4,
              }}>
              <Ionicons name="images-outline" size={22} color={colors.primary} />
              <Text style={{ fontFamily: fonts.bodySemiBold, fontSize: 13.5, color: colors.ink }}>
                Select Photos
              </Text>
              <Text style={{ fontFamily: fonts.body, fontSize: 11.5, color: colors.inkSecondary }}>
                {queuedUploads.length > 0
                  ? `${queuedUploads.length} selected · ${totalQueueSizeMb} MB`
                  : 'Tap to choose images with previews'}
              </Text>
            </Pressable>

            {queuedUploads.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {queuedUploads.map((item) => (
                  <View key={item.id} style={{ width: 76, gap: 4 }}>
                    <Image source={{ uri: item.uri }} style={{ width: 76, height: 76, borderRadius: 10 }} contentFit="cover" />
                    <Text numberOfLines={1} style={{ fontSize: 10, fontFamily: fonts.bodyMedium, color: item.status === 'error' ? colors.danger : colors.inkSecondary }}>
                      {item.status === 'done' ? 'Queued' : item.status === 'error' ? 'Failed' : `${item.sizeMb} MB`}
                    </Text>
                  </View>
                ))}
              </ScrollView>
            )}

            <TextInput
              value={uploadCaption}
              onChangeText={setUploadCaption}
              placeholder="Caption (optional)"
              placeholderTextColor={colors.inkMuted}
              style={[
                styles.modalInput,
                { color: colors.ink, borderColor: colors.borderStrong, backgroundColor: colors.canvas, fontFamily: fonts.body },
              ]}
            />

            {uploadError ? (
              <Text style={{ color: colors.danger, fontSize: 12, fontFamily: fonts.bodyMedium }}>{uploadError}</Text>
            ) : null}

            <View style={[styles.catPickRow, { flexWrap: 'wrap' }]}>
              <Pressable
                onPress={() => setUploadCategory('')}
                style={[
                  styles.catChip,
                  { backgroundColor: uploadCategory === '' ? colors.primary : colors.surfaceLow },
                ]}>
                <Text
                  style={[
                    styles.catChipText,
                    { color: uploadCategory === '' ? colors.onPrimary : colors.ink, fontFamily: fonts.bodyMedium },
                  ]}>
                  No Tag
                </Text>
              </Pressable>
              {eventTags.map((cat) => (
                <Pressable
                  key={cat}
                  onPress={() => setUploadCategory(cat)}
                  style={[
                    styles.catChip,
                    {
                      backgroundColor: uploadCategory === cat ? colors.primary : colors.surfaceLow,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.catChipText,
                      {
                        color: uploadCategory === cat ? colors.onPrimary : colors.ink,
                        fontFamily: fonts.bodyMedium,
                      },
                    ]}>
                    {cat}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Pressable
              onPress={handleUploadSubmit}
              style={[styles.uploadBtn, { backgroundColor: colors.primary }]}>
              <Text style={[styles.uploadBtnText, { fontFamily: fonts.bodySemiBold, color: colors.onPrimary }]}>
                Upload
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Submissions Status Modal */}
      <Modal
        visible={submissionsOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setSubmissionsOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: colors.surface, maxHeight: '80%' }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.ink, fontFamily: fonts.display }]}>
                Submissions ({eventSubmissions.length})
              </Text>
              <Pressable onPress={() => setSubmissionsOpen(false)}>
                <Ionicons name="close" size={22} color={colors.ink} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={{ gap: 10 }}>
              {eventSubmissions.length === 0 ? (
                <Text style={{ fontFamily: fonts.body, color: colors.inkSecondary, textAlign: 'center', paddingVertical: 20 }}>
                  No pending or rejected submissions yet.
                </Text>
              ) : (
                eventSubmissions.map((item) => (
                  <View
                    key={item.id}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 10,
                      padding: 10,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: colors.border,
                      backgroundColor: colors.canvas,
                    }}>
                    <Image source={{ uri: item.url }} style={{ width: 48, height: 48, borderRadius: 8 }} contentFit="cover" />
                    <View style={{ flex: 1 }}>
                      <Text numberOfLines={1} style={{ fontFamily: fonts.bodySemiBold, fontSize: 13, color: colors.ink }}>
                        {item.caption}
                      </Text>
                      <Text style={{ fontFamily: fonts.body, fontSize: 11.5, color: colors.inkSecondary }}>
                        {item.moderationStatus.toUpperCase()} · {item.sizeMb} MB
                      </Text>
                      {item.moderationStatus === 'rejected' && item.rejectionReason ? (
                        <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 11.5, color: colors.danger }}>
                          Reason: {item.rejectionReason}
                        </Text>
                      ) : null}
                    </View>
                    {isEventAdmin && item.moderationStatus === 'pending' && (
                      <View style={{ flexDirection: 'row', gap: 6 }}>
                        <Pressable
                          onPress={() => approvePhoto(item.id)}
                          style={{ backgroundColor: colors.success, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }}>
                          <Text style={{ color: colors.onPrimary, fontFamily: fonts.bodySemiBold, fontSize: 11.5 }}>Approve</Text>
                        </Pressable>
                        <Pressable
                          onPress={() => rejectPhoto(item.id, 'Declined by Event Admin')}
                          style={{ backgroundColor: colors.danger, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }}>
                          <Text style={{ color: colors.onPrimary, fontFamily: fonts.bodySemiBold, fontSize: 11.5 }}>Reject</Text>
                        </Pressable>
                      </View>
                    )}
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Custom Permanent Delete Confirmation Modal */}
      <Modal
        visible={deleteConfirmOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteConfirmOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalSheet,
              { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, margin: 20, borderRadius: 24 },
            ]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="trash-outline" size={20} color={colors.danger} />
              </View>
              <Text style={{ fontFamily: fonts.display, fontSize: 20, color: colors.ink }}>
                Permanently Delete {selectedIds.length} Photo{selectedIds.length === 1 ? '' : 's'}?
              </Text>
            </View>
            <Text style={{ fontFamily: fonts.body, fontSize: 13.5, color: colors.inkSecondary, lineHeight: 20 }}>
              These photos will be permanently deleted right away and will not be moved to a trash bin. This action cannot be undone.
            </Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
              <Pressable
                onPress={() => setDeleteConfirmOpen(false)}
                style={{ flex: 1, height: 44, borderRadius: 12, borderWidth: 1, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: fonts.bodySemiBold, color: colors.ink }}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  const ids = [...selectedIds];
                  setDeleteConfirmOpen(false);
                  setSelectMode(false);
                  setSelectedIds([]);
                  void bulkDeletePhotos(ids);
                }}
                style={{ flex: 1, height: 44, borderRadius: 12, backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: fonts.bodySemiBold, color: colors.onPrimary }}>Delete Forever</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  scroll: { alignItems: 'center', paddingBottom: 100 },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingHorizontal: 16,
    paddingTop: 6,
    gap: 16,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  backBtn: { width: 32, height: 36, alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 36, height: 36, borderRadius: 18 },
  headerMeta: { flex: 1, marginLeft: 4 },
  title: { fontSize: 20, letterSpacing: -0.3, lineHeight: 23 },
  subtitle: { fontSize: 11.5 },
  headerIconBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  faceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
  },
  faceAvatarWrap: { width: 48, height: 48 },
  faceAvatar: { width: 48, height: 48, borderRadius: 24 },
  faceMiniBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  faceInfo: { flex: 1, gap: 2 },
  faceTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  faceTitle: { fontSize: 15 },
  matchedPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  matchedPillText: { fontSize: 9.5, letterSpacing: 0.7 },
  faceSub: { fontSize: 12.5 },
  chipsRow: { gap: 8, paddingRight: 8 },
  chip: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 999, borderWidth: 1 },
  chipText: { fontSize: 13 },
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: -2 },
  sortBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  sortText: { fontSize: 13 },
  selectText: { fontSize: 13.5 },
  group: { gap: 10 },
  groupHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  groupTitle: { fontSize: 20, letterSpacing: -0.2 },
  groupCount: { fontSize: 10.5, letterSpacing: 1.1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  tile: { width: '32.5%', aspectRatio: 1, borderRadius: 4, overflow: 'hidden' },
  tileImg: { width: '100%', height: '100%' },
  heartBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(26, 22, 21, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectCircle: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    backgroundColor: 'rgba(26, 22, 21, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerWrap: { paddingTop: 12 },
  bulkBarWrap: {
    position: 'absolute',
    bottom: 22,
    left: 16,
    right: 16,
  },
  bulkBar: {
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bulkCount: { fontSize: 13.5 },
  bulkActions: { flexDirection: 'row', gap: 14 },
  bulkBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bulkBtnText: { fontSize: 13.5 },
  fab: {
    position: 'absolute',
    right: 18,
    bottom: 24,
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(26, 22, 21, 0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 22,
    gap: 14,
  },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  modalTitle: { fontSize: 24 },
  quarantineNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderRadius: 12,
  },
  quarantineText: { flex: 1, fontSize: 12.5, lineHeight: 18 },
  modalInput: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 14.5,
  },
  catPickRow: { flexDirection: 'row', gap: 8 },
  catChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  catChipText: { fontSize: 13 },
  uploadBtn: {
    minHeight: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  uploadBtnText: { fontSize: 15 },
});
