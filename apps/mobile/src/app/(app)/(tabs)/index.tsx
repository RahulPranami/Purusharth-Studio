import { useSupabaseAuth } from '@/context/auth-context';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { StudioLogo } from '@/components/brand-mark';
import { LiquidGlassSurface } from '@/components/liquid-glass';
import { SkeletonShimmer } from '@/components/skeleton-shimmer';
import { BottomTabInset, brand, MaxContentWidth, Shadows } from '@/constants/theme';
import { useStudio } from '@/context/studio-context';
import { useTheme } from '@/hooks/use-theme';
import { isAnalyzerConfigured, resolveR2MediaUrl, uploadPhotoToR2AndIndex } from '@/lib/analyzer';

export default function EventsHomeScreen() {
  const { isSignedIn } = useSupabaseAuth();
  const { colors, fonts } = useTheme();
  const { events, photos, unreadCount, dataLoading, dataError, refreshData, createEvent } = useStudio();

  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [isGrid, setIsGrid] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [query, setQuery] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState(new Date().toISOString().slice(0, 10));
  const [newCategory, setNewCategory] = useState('Wedding');
  const [newPublic, setNewPublic] = useState(false);
  const [newCoverUri, setNewCoverUri] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      if (!isSignedIn && !event.isPublic) return false;
      if (!isSignedIn) return true;
      const matchesCategory = !selectedCategory || event.category === selectedCategory;
      const matchesQuery =
        !query.trim() ||
        event.title.toLowerCase().includes(query.trim().toLowerCase()) ||
        event.category.toLowerCase().includes(query.trim().toLowerCase());
      return matchesCategory && matchesQuery;
    });
  }, [events, selectedCategory, query, isSignedIn]);

  const categories = useMemo(() => {
    const entries = new Map<string, string>();
    for (const event of events) {
      if (!event.category) continue;
      const fallbackPhoto = photos.find(
        (p) => p.eventId === event.id && p.moderationStatus === 'approved' && Boolean(p.url)
      );
      const imageUrl = event.coverUrl || fallbackPhoto?.url || '';
      const existing = entries.get(event.category);
      if (!existing && imageUrl) {
        entries.set(event.category, imageUrl);
      } else if (!entries.has(event.category)) {
        entries.set(event.category, imageUrl);
      }
    }
    return Array.from(entries, ([id, imageUrl]) => ({ id, label: id, imageUrl }));
  }, [events, photos]);

  const handlePickCreateCover = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.85,
    });
    if (!res.canceled && res.assets[0]?.uri) {
      setNewCoverUri(res.assets[0].uri);
    }
  };

  const handleCreateEvent = async () => {
    if (creating) return;
    setCreateError('');
    setCreating(true);
    try {
      let coverUrl: string | undefined;
      if (newCoverUri && isAnalyzerConfigured()) {
        try {
          const uploaded = await uploadPhotoToR2AndIndex({
            uri: newCoverUri,
            name: `cover-${Date.now()}.jpg`,
            mimeType: 'image/jpeg',
            eventId: 'event-covers',
            collectionScope: 'event-covers',
          });
          coverUrl = resolveR2MediaUrl(uploaded.upload.key);
        } catch {
          // continue without cover upload if analyzer unavailable
        }
      }
      const res = await createEvent({
        title: newTitle,
        date: newDate,
        category: newCategory,
        isPublic: newPublic,
        allowGuestUploads: true,
        coverUrl,
      });
      if (!res.ok || !res.event) {
        setCreateError(res.error ?? 'Could not create event.');
        return;
      }
      setCreateOpen(false);
      setNewTitle('');
      setNewCoverUri(null);
      router.push(`/(app)/event/${res.event.id}`);
    } finally {
      setCreating(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        <View style={styles.inner}>
          {/* Top App Bar */}
          <View style={styles.header}>
            <View style={styles.brandRow}>
              <StudioLogo size={42} />
              <View>
                <Text style={[styles.brandTitle, { fontFamily: fonts.display }, { color: colors.ink }]}>{brand.name}</Text>
              </View>
            </View>

            <View style={styles.headerActions}>
              {isSignedIn ? (
                <>
                  <Pressable
                    accessibilityLabel="Search events"
                    onPress={() => setShowSearch((prev) => !prev)}
                    style={[styles.iconButton, { backgroundColor: showSearch ? colors.surfaceLow : 'transparent' }]}>
                    <Ionicons name="search-outline" size={21} color={colors.inkSecondary} />
                  </Pressable>

                  <Pressable
                    accessibilityLabel="Notifications"
                    onPress={() => router.push('/(app)/notifications')}
                    style={styles.iconButton}>
                    <Ionicons name="notifications-outline" size={21} color={colors.inkSecondary} />
                    {unreadCount > 0 && (
                      <View style={[styles.badge, { backgroundColor: colors.primary }]}>
                        <Text style={[styles.badgeText, { fontFamily: fonts.bodySemiBold, color: colors.onPrimary }]}>{unreadCount}</Text>
                      </View>
                    )}
                  </Pressable>

                  <Pressable
                    accessibilityLabel="Toggle grid or list view"
                    onPress={() => setIsGrid((prev) => !prev)}
                    style={styles.iconButton}>
                    <Ionicons
                      name={isGrid ? 'list-outline' : 'grid-outline'}
                      size={20}
                      color={colors.inkSecondary}
                    />
                  </Pressable>
                </>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push('/(auth)/sign-in')}
                  style={{
                    backgroundColor: colors.primary,
                    paddingHorizontal: 16,
                    paddingVertical: 8,
                    borderRadius: 999,
                  }}>
                  <Text style={{ color: colors.onPrimary, fontSize: 13, fontFamily: fonts.bodySemiBold }}>
                    Sign In
                  </Text>
                </Pressable>
              )}
            </View>
          </View>

          {/* Optional Search Bar (signed-in only) */}
          {isSignedIn && showSearch && (
            <View
              style={[
                styles.searchWrap,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}>
              <Ionicons name="search-outline" size={17} color={colors.inkMuted} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Search wedding or event galleries..."
                placeholderTextColor={colors.inkMuted}
                style={[styles.searchInput, { fontFamily: fonts.body }, { color: colors.ink }]}
                autoFocus
              />
              {query.length > 0 && (
                <Pressable onPress={() => setQuery('')}>
                  <Ionicons name="close-circle" size={17} color={colors.inkMuted} />
                </Pressable>
              )}
            </View>
          )}

          {/* Quick Actions (signed-in only) */}
          {isSignedIn && (
          <View style={styles.quickActions}>
            <Pressable
              onPress={() => router.push('/(app)/join-event')}
              style={({ pressed }) => [
                styles.outlineAction,
                { borderColor: colors.borderStrong, backgroundColor: 'transparent' },
                pressed && styles.pressed,
              ]}>
              <Ionicons name="qr-code-outline" size={17} color={colors.primary} />
              <Text style={[styles.outlineActionText, { fontFamily: fonts.bodyMedium }, { color: colors.ink }]}>Join with Code</Text>
            </Pressable>

            <Pressable
              onPress={() => setCreateOpen(true)}
              style={({ pressed }) => [
                styles.primaryAction,
                { backgroundColor: colors.primary },
                pressed && styles.pressed,
              ]}>
              <Ionicons name="add-circle-outline" size={18} color={colors.onPrimary} />
              <Text style={[styles.primaryActionText, { fontFamily: fonts.bodyMedium, color: colors.onPrimary }]}>Create Event</Text>
            </Pressable>
          </View>
          )}

          {/* Category Highlights Strip (signed-in only) */}
          {isSignedIn && categories.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoriesRow}>
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <Pressable
                  key={cat.id}
                  onPress={() => setSelectedCategory(isSelected ? null : cat.id)}
                  style={({ pressed }) => [styles.categoryItem, pressed && styles.pressed]}>
                  <View
                    style={[
                      styles.categoryRing,
                      {
                        backgroundColor: colors.surface,
                        borderColor: isSelected ? colors.primary : colors.border,
                        borderWidth: isSelected ? 2 : 1,
                      },
                    ]}>
                    {cat.imageUrl ? <Image
                      source={{ uri: cat.imageUrl }}
                      style={styles.categoryImg}
                      contentFit="cover"
                      transition={200}
                    /> : <Ionicons name="images-outline" size={22} color={colors.inkMuted} />}
                  </View>
                  <Text
                    style={[
                      styles.categoryLabel,
                      {
                        color: isSelected ? colors.primary : colors.inkSecondary,
                        fontFamily: isSelected ? fonts.bodySemiBold : fonts.bodyMedium,
                      },
                    ]}>
                    {cat.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
          )}

          {/* Your Galleries Section */}
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { fontFamily: fonts.display }, { color: colors.ink }]}>
              {isSignedIn ? 'Your Galleries' : 'Portfolio'}
            </Text>
            <Text style={[styles.sectionMeta, { fontFamily: fonts.bodyMedium }, { color: colors.inkSecondary }]}>
              {filteredEvents.length} {filteredEvents.length === 1 ? 'EVENT' : 'EVENTS'}
            </Text>
          </View>

          {dataLoading ? (
            <View style={{ gap: 12 }}>
              <SkeletonShimmer style={{ height: 180, borderRadius: 20 }} />
              <SkeletonShimmer style={{ height: 180, borderRadius: 20 }} />
            </View>
          ) : dataError ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}>
              <Text style={[styles.emptyTitle, { fontFamily: fonts.display }, { color: colors.ink }]}>
                Unable to load galleries
              </Text>
              <Text style={[styles.emptySubtitle, { fontFamily: fonts.body }, { color: colors.danger }]}>
                {dataError}
              </Text>
              <Pressable
                onPress={() => void refreshData()}
                style={[styles.resetPill, { borderColor: colors.borderStrong }]}>
                <Text style={[styles.resetPillText, { fontFamily: fonts.bodyMedium }, { color: colors.primary }]}>
                  Retry
                </Text>
              </Pressable>
            </View>
          ) : filteredEvents.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}>
              <Text style={[styles.emptyTitle, { fontFamily: fonts.display }, { color: colors.ink }]}>No matching galleries</Text>
              <Text style={[styles.emptySubtitle, { fontFamily: fonts.body }, { color: colors.inkSecondary }]}>
                Try clearing your filter or join an event with an Event Code.
              </Text>
              <Pressable
                onPress={() => {
                  setSelectedCategory(null);
                  setQuery('');
                }}
                style={[styles.resetPill, { borderColor: colors.borderStrong }]}>
                <Text style={[styles.resetPillText, { fontFamily: fonts.bodyMedium }, { color: colors.primary }]}>Show All Events</Text>
              </Pressable>
            </View>
          ) : (
            <View style={[styles.eventsWrap, isGrid && styles.eventsGrid]}>
              {filteredEvents.map((event) => {
                const isPublic = Boolean(event.isPublic);
                const requiresLogin = !isPublic && !isSignedIn;
                return (
                <Pressable
                  key={event.id}
                  onPress={() =>
                    router.push(requiresLogin ? '/(auth)/sign-in' : `/(app)/event/${event.id}`)
                  }
                  style={({ pressed }) => [
                    styles.eventCard,
                    isGrid && styles.eventCardGrid,
                    Shadows.card,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                    pressed && styles.pressedCard,
                  ]}>
                  <View style={[styles.coverWrap, isGrid && styles.coverWrapGrid, { backgroundColor: colors.surfaceHigh }]}>
                    <Image
                      source={{ uri: event.coverUrl }}
                      style={styles.coverImage}
                      contentFit="cover"
                      transition={250}
                    />
                    {isSignedIn && (
                    <Pressable
                      accessibilityLabel={`Show QR code for ${event.title}`}
                      onPress={(e) => {
                        e.stopPropagation();
                        router.push(`/(app)/event/${event.id}/invite`);
                      }}
                      style={({ pressed }) => [
                        styles.qrCardBtn,
                        pressed && { opacity: 0.78 },
                      ]}>
                      <Ionicons
                        name={isPublic ? 'globe-outline' : 'qr-code-outline'}
                        size={14}
                        color={colors.lightboxInk}
                      />
                      {!isGrid && (
                        <Text style={[styles.qrCardText, { fontFamily: fonts.bodySemiBold, color: colors.lightboxInk }]}>
                          {isPublic ? 'Public' : 'QR Pass'}
                        </Text>
                      )}
                    </Pressable>
                    )}
                    <LiquidGlassSurface tone="dark" intensity={55} style={styles.photoCountBadge}>
                      <Text style={[styles.photoCountText, { fontFamily: fonts.bodyMedium, color: colors.lightboxInk }]}>{event.photoCount} Photos</Text>
                    </LiquidGlassSurface>
                  </View>

                  <View style={[styles.cardBody, isGrid && styles.cardBodyGrid]}>
                    <View style={styles.cardTopRow}>
                      <View style={styles.cardTitleCol}>
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.eventTitle, { fontFamily: fonts.display },
                            isGrid && styles.eventTitleGrid,
                            { color: colors.ink },
                          ]}>
                          {event.title}
                        </Text>
                        <Text style={[styles.eventDate, { fontFamily: fonts.body }, { color: colors.inkSecondary }]}>
                          {isGrid
                            ? event.category
                            : event.newPhotosCount
                              ? event.date
                              : `${event.category} · ${event.photoCount} Photos`}
                        </Text>
                      </View>
                      {!isGrid && event.newPhotosCount ? (
                        <View
                          style={[
                            styles.accessPill,
                            {
                              backgroundColor: colors.surfaceLow,
                              borderColor: colors.border,
                            },
                          ]}>
                          <Text style={[styles.accessPillText, { fontFamily: fonts.bodyMedium }, { color: colors.inkSecondary }]}>
                            {event.accessLabel}
                          </Text>
                        </View>
                      ) : !isGrid ? (
                        <Ionicons name="arrow-forward" size={18} color={colors.inkSecondary} />
                      ) : null}
                    </View>

                    {!isGrid && event.newPhotosCount ? (
                      <View style={[styles.cardFooter, { borderTopColor: colors.border }]}>
                        <View style={styles.newPhotosRow}>
                          <View style={[styles.dot, { backgroundColor: colors.primary }]} />
                          <Text style={[styles.newPhotosText, { fontFamily: fonts.bodyMedium }, { color: colors.primary }]}>
                            {event.newPhotosCount} new photos added
                          </Text>
                        </View>
                        <Ionicons name="arrow-forward" size={17} color={colors.inkSecondary} />
                      </View>
                    ) : null}
                  </View>
                </Pressable>
                );
              })}
            </View>
          )}

        </View>
      </ScrollView>

      <Modal visible={createOpen} transparent animationType="slide" onRequestClose={() => setCreateOpen(false)}>
        <KeyboardAvoidingView
          behavior="padding"
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 12}
          style={{ flex: 1, backgroundColor: 'rgba(26,22,21,0.48)', justifyContent: 'flex-end' }}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setCreateOpen(false)} />
          <ScrollView
            bounces={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end', alignItems: 'center' }}>
            <View
              style={{
                width: '100%',
                maxWidth: MaxContentWidth,
                backgroundColor: colors.surface,
                borderTopLeftRadius: 24,
                borderTopRightRadius: 24,
                padding: 22,
                paddingBottom: 34,
                gap: 14,
              }}>
              <Pressable
                onPress={() => void handlePickCreateCover()}
                style={{
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: colors.borderStrong,
                  borderStyle: 'dashed',
                  padding: 12,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  backgroundColor: colors.canvas,
                }}>
                {newCoverUri ? (
                  <Image source={{ uri: newCoverUri }} style={{ width: 56, height: 40, borderRadius: 8 }} contentFit="cover" />
                ) : (
                  <Ionicons name="image-outline" size={22} color={colors.primary} />
                )}
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.ink, flex: 1 }}>
                  {newCoverUri ? 'Cover photo selected · Tap to change' : 'Add Cover Photo (optional)'}
                </Text>
              </Pressable>

              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={{ fontFamily: fonts.display, fontSize: 22, color: colors.ink }}>
                  Create Event
                </Text>
                <Pressable onPress={() => setCreateOpen(false)}>
                  <Ionicons name="close" size={22} color={colors.ink} />
                </Pressable>
              </View>

              <View style={{ gap: 6 }}>
                <Text style={{ fontFamily: fonts.bodySemiBold, fontSize: 11, color: colors.inkSecondary }}>
                  EVENT TITLE
                </Text>
                <TextInput
                  value={newTitle}
                  onChangeText={setNewTitle}
                  placeholder="e.g. Aarav & Diya Wedding"
                  placeholderTextColor={colors.inkMuted}
                  style={{
                    height: 46,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: colors.borderStrong,
                    backgroundColor: colors.canvas,
                    paddingHorizontal: 14,
                    color: colors.ink,
                    fontFamily: fonts.bodyMedium,
                  }}
                />
              </View>

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={{ fontFamily: fonts.bodySemiBold, fontSize: 11, color: colors.inkSecondary }}>
                    DATE (YYYY-MM-DD)
                  </Text>
                  <TextInput
                    value={newDate}
                    onChangeText={setNewDate}
                    placeholder="2026-12-30"
                    placeholderTextColor={colors.inkMuted}
                    style={{
                      height: 46,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: colors.borderStrong,
                      backgroundColor: colors.canvas,
                      paddingHorizontal: 14,
                      color: colors.ink,
                      fontFamily: fonts.bodyMedium,
                    }}
                  />
                </View>
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={{ fontFamily: fonts.bodySemiBold, fontSize: 11, color: colors.inkSecondary }}>
                    CATEGORY
                  </Text>
                  <TextInput
                    value={newCategory}
                    onChangeText={setNewCategory}
                    placeholder="Wedding"
                    placeholderTextColor={colors.inkMuted}
                    style={{
                      height: 46,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: colors.borderStrong,
                      backgroundColor: colors.canvas,
                      paddingHorizontal: 14,
                      color: colors.ink,
                      fontFamily: fonts.bodyMedium,
                    }}
                  />
                </View>
              </View>

              <Pressable
                onPress={() => void handlePickCreateCover()}
                style={{
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: colors.borderStrong,
                  borderStyle: 'dashed',
                  padding: 12,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  backgroundColor: colors.canvas,
                }}>
                {newCoverUri ? (
                  <Image source={{ uri: newCoverUri }} style={{ width: 56, height: 40, borderRadius: 8 }} contentFit="cover" />
                ) : (
                  <Ionicons name="image-outline" size={22} color={colors.primary} />
                )}
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.ink, flex: 1 }}>
                  {newCoverUri ? 'Cover photo selected · Tap to change' : 'Add Cover Photo (optional)'}
                </Text>
              </Pressable>

              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13.5, color: colors.ink }}>
                  Public Portfolio Event
                </Text>
                <Switch
                  value={newPublic}
                  onValueChange={setNewPublic}
                  trackColor={{ false: colors.borderStrong, true: colors.primary }}
                  thumbColor={colors.onPrimary}
                />
              </View>

              {createError ? (
                <Text style={{ color: colors.danger, fontSize: 12.5, fontFamily: fonts.bodyMedium }}>
                  {createError}
                </Text>
              ) : null}

              <Pressable
                onPress={() => void handleCreateEvent()}
                disabled={creating}
                style={{
                  height: 48,
                  borderRadius: 12,
                  backgroundColor: colors.primary,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Text style={{ color: colors.onPrimary, fontFamily: fonts.bodySemiBold, fontSize: 14.5 }}>
                  {creating ? 'Creating…' : 'Create Event'}
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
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
    paddingTop: 8,
    gap: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  cameraCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 20,
    letterSpacing: -0.4,
    lineHeight: 23,
  },
  brandTagline: {
    fontSize: 9.5,
    letterSpacing: 1.4,
    marginTop: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    fontSize: 9.5,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
  },
  quickActions: {
    flexDirection: 'row',
    gap: 12,
  },
  outlineAction: {
    flex: 1,
    minHeight: 46,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 12,
  },
  outlineActionText: {
    fontSize: 13.5,
  },
  primaryAction: {
    flex: 1,
    minHeight: 46,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 12,
  },
  primaryActionText: {
    fontSize: 13.5,
  },
  categoriesRow: {
    gap: 14,
    paddingVertical: 2,
    paddingRight: 8,
  },
  categoryItem: {
    alignItems: 'center',
    gap: 6,
  },
  categoryRing: {
    width: 68,
    height: 68,
    borderRadius: 34,
    padding: 3,
  },
  categoryImg: {
    width: '100%',
    height: '100%',
    borderRadius: 31,
  },
  categoryLabel: {
    fontSize: 12,
    letterSpacing: 0.2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 26,
    letterSpacing: -0.4,
  },
  sectionMeta: {
    fontSize: 11,
    letterSpacing: 1.3,
  },
  eventsWrap: {
    gap: 18,
  },
  eventsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  eventCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  eventCardGrid: {
    width: '48%',
  },
  coverWrap: {
    width: '100%',
    aspectRatio: 16 / 10,
  },
  coverWrapGrid: {
    aspectRatio: 4 / 3,
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  qrCardBtn: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(140, 88, 81, 0.9)',
  },
  qrCardText: {
    fontSize: 11,
    letterSpacing: 0.3,
  },
  photoCountBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(26, 22, 21, 0.72)',
  },
  photoCountText: {
    fontSize: 11,
    letterSpacing: 0.2,
  },
  cardBody: {
    padding: 16,
    gap: 12,
  },
  cardBodyGrid: {
    padding: 12,
    gap: 4,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTitleCol: {
    flex: 1,
  },
  eventTitle: {
    fontSize: 22,
    letterSpacing: -0.3,
    lineHeight: 26,
  },
  eventTitleGrid: {
    fontSize: 17,
    lineHeight: 21,
  },
  eventDate: {
    fontSize: 12.5,
    marginTop: 2,
  },
  accessPill: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  accessPillText: {
    fontSize: 11,
  },
  cardFooter: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  newPhotosRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  newPhotosText: {
    fontSize: 12.5,
  },
  emptyCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 20,
  },
  emptySubtitle: {
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
  },
  resetPill: {
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
  },
  resetPillText: {
    fontSize: 13,
  },
  footerWrap: {
    paddingTop: 8,
  },
  pressed: {
    opacity: 0.78,
    transform: [{ scale: 0.98 }],
  },
  pressedCard: {
    opacity: 0.92,
  },
});
