import { useAuth } from '@clerk/expo';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandAttribution } from '@/components/brand-mark';
import { MaxContentWidth, Shadows } from '@/constants/theme';
import { useStudio } from '@/context/studio-context';
import { useTheme } from '@/hooks/use-theme';

const FILTERS = ['All Photos', 'Highlights', 'Wedding', 'Engagement'];

export default function EventGalleryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isSignedIn } = useAuth();
  const { colors, fonts } = useTheme();
  const {
    events,
    photos,
    favouriteIds,
    demoRole,
    toggleFavourite,
    bulkFavourite,
    bulkAlbumPick,
    submitGuestUpload,
  } = useStudio();

  const event = useMemo(() => events.find((e) => e.id === id) ?? events[0], [events, id]);
  const [activeFilter, setActiveFilter] = useState('All Photos');
  const [sortNewest, setSortNewest] = useState(true);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadCaption, setUploadCaption] = useState('');
  const [uploadCategory, setUploadCategory] = useState('Wedding');

  // Strict moderation quarantine: ONLY approved photos appear in the gallery!
  const eventPhotos = useMemo(() => {
    const approved = photos.filter(
      (p) => p.eventId === event.id && p.moderationStatus === 'approved'
    );
    const base =
      approved.length > 0
        ? approved
        : photos.filter((p) => p.moderationStatus === 'approved').slice(0, 6);
    const filtered =
      activeFilter === 'All Photos' ? base : base.filter((p) => p.category === activeFilter);
    return sortNewest ? filtered : [...filtered].reverse();
  }, [photos, event.id, activeFilter, sortNewest]);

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

  const handleUploadSubmit = () => {
    const uploader =
      demoRole === 'owner'
        ? 'Dhaval Kakadiya'
        : demoRole === 'staff'
          ? 'Studio Staff'
          : 'Guest Upload';
    const created = submitGuestUpload(event.id, uploadCaption, uploadCategory, uploader);
    setUploadCaption('');
    setUploadOpen(false);
    Alert.alert(
      created.moderationStatus === 'pending' ? 'Sent for Studio Approval' : 'Published to Gallery',
      created.moderationStatus === 'pending'
        ? 'Your upload is quarantined safely in Studio Console → Approvals and hidden from guests until approved.'
        : 'Your photo is now live in the event gallery.'
    );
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
            <Text style={{ fontFamily: fonts.bodySemiBold, fontSize: 14.5, color: '#FFFFFF' }}>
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

              <Image source={{ uri: event.avatarUrl }} style={styles.avatar} contentFit="cover" />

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

                  <Pressable
                    accessibilityLabel="Event settings"
                    onPress={() => router.push(`/(app)/event/${event.id}/settings`)}
                    style={styles.headerIconBtn}>
                    <Ionicons name="settings-outline" size={19} color={colors.ink} />
                  </Pressable>
                </>
              )}
            </View>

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
                <Image
                  source={{ uri: event.avatarUrl }}
                  style={styles.faceAvatar}
                  contentFit="cover"
                />
                <View style={[styles.faceMiniBadge, { backgroundColor: colors.primary }]}>
                  <Ionicons name="sparkles" size={10} color="#FFFFFF" />
                </View>
              </View>
              <View style={styles.faceInfo}>
                <View style={styles.faceTitleRow}>
                  <Text style={[styles.faceTitle, { color: colors.ink, fontFamily: fonts.bodySemiBold }]}>
                    Photos of You
                  </Text>
                  <View style={[styles.matchedPill, { backgroundColor: colors.primary }]}>
                    <Text style={[styles.matchedPillText, { fontFamily: fonts.bodySemiBold }]}>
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
              {FILTERS.map((filter) => {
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
                <Pressable
                  onPress={() => {
                    setSelectMode((prev) => !prev);
                    setSelectedIds([]);
                  }}>
                  <Text style={[styles.selectText, { color: colors.primary, fontFamily: fonts.bodySemiBold }]}>
                    {selectMode ? `Done (${selectedIds.length})` : 'Select'}
                  </Text>
                </Pressable>
              )}
            </View>

            {/* Grouped Photo Grids */}
            {grouped.map(([dateLabel, items]) => (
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
                        onPress={() => {
                          if (selectMode) {
                            toggleSelect(photo.id);
                          } else {
                            router.push(`/(app)/photo/${photo.id}`);
                          }
                        }}
                        style={styles.tile}>
                        <Image
                          source={{ uri: photo.url }}
                          style={styles.tileImg}
                          contentFit="cover"
                          transition={200}
                        />
                        {selectMode ? (
                          <View
                            style={[
                              styles.selectCircle,
                              isSelected && { backgroundColor: colors.primary, borderColor: '#FFFFFF' },
                            ]}>
                            {isSelected && <Ionicons name="checkmark" size={13} color="#FFFFFF" />}
                          </View>
                        ) : isSignedIn ? (
                          <Pressable
                            onPress={() => toggleFavourite(photo.id)}
                            style={[
                              styles.heartBtn,
                              isFav && { backgroundColor: 'rgba(140, 88, 81, 0.9)' },
                            ]}>
                            <Ionicons
                              name={isFav ? 'heart' : 'heart-outline'}
                              size={14}
                              color="#FFFFFF"
                            />
                          </Pressable>
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))}

            <View style={styles.footerWrap}>
              <BrandAttribution />
            </View>
          </View>
        </ScrollView>

        {/* Bulk Action Bar in Multi-Select Mode */}
        {selectMode && selectedIds.length > 0 && (
          <View
            style={[
              styles.bulkBar,
              Shadows.floatingNav,
              { backgroundColor: colors.ink },
            ]}>
            <Text style={[styles.bulkCount, { fontFamily: fonts.bodySemiBold }]}>
              {selectedIds.length} selected
            </Text>
            <View style={styles.bulkActions}>
              <Pressable
                onPress={() => {
                  bulkFavourite(selectedIds);
                  setSelectMode(false);
                  setSelectedIds([]);
                  Alert.alert('Saved', 'Added selected photos to Favourites.');
                }}
                style={styles.bulkBtn}>
                <Ionicons name="heart" size={16} color="#F2A69D" />
                <Text style={[styles.bulkBtnText, { fontFamily: fonts.bodyMedium }]}>Favourite</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  bulkAlbumPick(selectedIds);
                  setSelectMode(false);
                  setSelectedIds([]);
                  Alert.alert('Album Picks', 'Selected photos marked as Album Picks.');
                }}
                style={styles.bulkBtn}>
                <Ionicons name="albums" size={16} color="#F8F6F1" />
                <Text style={[styles.bulkBtnText, { fontFamily: fonts.bodyMedium }]}>Album Pick</Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* Upload FAB (signed-in only) */}
        {isSignedIn && !selectMode && (event.allowGuestUploads || demoRole !== 'client') && (
          <Pressable
            accessibilityLabel="Upload photos"
            onPress={() => setUploadOpen(true)}
            style={({ pressed }) => [
              styles.fab,
              Shadows.fab,
              { backgroundColor: colors.primary },
              pressed && { transform: [{ scale: 0.95 }] },
            ]}>
            <Ionicons name="cloud-upload-outline" size={22} color="#FFFFFF" />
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

            <View style={[styles.quarantineNote, { backgroundColor: demoRole === 'client' ? colors.warningBg : colors.successBg }]}>
              <Ionicons
                name={demoRole === 'client' ? 'shield-outline' : 'checkmark-circle-outline'}
                size={16}
                color={demoRole === 'client' ? colors.warning : colors.success}
              />
              <Text
                style={[
                  styles.quarantineText,
                  {
                    color: demoRole === 'client' ? colors.warning : colors.success,
                    fontFamily: fonts.bodyMedium,
                  },
                ]}>
                {demoRole === 'client'
                  ? 'Guest uploads stay hidden in moderation until approved in Studio Console.'
                  : 'Owner/Staff upload publishes straight to the live gallery.'}
              </Text>
            </View>

            <TextInput
              value={uploadCaption}
              onChangeText={setUploadCaption}
              placeholder="Caption (e.g. Dance Floor Candid)"
              placeholderTextColor={colors.inkMuted}
              style={[
                styles.modalInput,
                { color: colors.ink, borderColor: colors.borderStrong, backgroundColor: colors.canvas, fontFamily: fonts.body },
              ]}
            />

            <View style={styles.catPickRow}>
              {['Wedding', 'Highlights', 'Engagement'].map((cat) => (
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
                        color: uploadCategory === cat ? '#FFFFFF' : colors.ink,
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
              <Text style={[styles.uploadBtnText, { fontFamily: fonts.bodySemiBold }]}>
                {demoRole === 'client' ? 'Submit for Approval' : 'Publish Photo'}
              </Text>
            </Pressable>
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
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#EAE5DE' },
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
    borderColor: '#FFFFFF',
  },
  faceInfo: { flex: 1, gap: 2 },
  faceTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  faceTitle: { fontSize: 15 },
  matchedPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  matchedPillText: { color: '#FFFFFF', fontSize: 9.5, letterSpacing: 0.7 },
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
  tile: { width: '32.5%', aspectRatio: 1, borderRadius: 4, overflow: 'hidden', backgroundColor: '#EAE5DE' },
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
    borderColor: '#FFFFFF',
    backgroundColor: 'rgba(26, 22, 21, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerWrap: { paddingTop: 12 },
  bulkBar: {
    position: 'absolute',
    bottom: 22,
    left: 16,
    right: 16,
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bulkCount: { color: '#F8F6F1', fontSize: 13.5 },
  bulkActions: { flexDirection: 'row', gap: 14 },
  bulkBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bulkBtnText: { color: '#F8F6F1', fontSize: 13.5 },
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
  uploadBtnText: { color: '#FFFFFF', fontSize: 15 },
});
