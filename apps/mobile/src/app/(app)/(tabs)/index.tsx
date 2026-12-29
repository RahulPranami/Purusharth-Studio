import { useAuth } from '@clerk/expo';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandAttribution, StudioLogo } from '@/components/brand-mark';
import { SkeletonShimmer } from '@/components/skeleton-shimmer';
import { BottomTabInset, brand, MaxContentWidth, Shadows } from '@/constants/theme';
import { useStudio } from '@/context/studio-context';
import { useTheme } from '@/hooks/use-theme';

export default function EventsHomeScreen() {
  const { isSignedIn } = useAuth();
  const { colors, fonts } = useTheme();
  const { events, unreadCount, dataLoading, dataError, refreshData } = useStudio();

  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [isGrid, setIsGrid] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [query, setQuery] = useState('');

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

  const firstEventId = events[0]?.id;
  const categories = useMemo(() => {
    const entries = new Map<string, string>();
    for (const event of events) {
      if (event.category && !entries.has(event.category)) entries.set(event.category, event.coverUrl);
    }
    return Array.from(entries, ([id, imageUrl]) => ({ id, label: id, imageUrl }));
  }, [events]);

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
                        <Text style={[styles.badgeText, { fontFamily: fonts.bodySemiBold }]}>{unreadCount}</Text>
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
                  <Text style={{ color: '#FFFFFF', fontSize: 13, fontFamily: fonts.bodySemiBold }}>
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

            {firstEventId && <Pressable
              onPress={() => router.push(`/(app)/event/${firstEventId}/face-match`)}
              style={({ pressed }) => [
                styles.primaryAction,
                { backgroundColor: colors.primary },
                pressed && styles.pressed,
              ]}>
              <Ionicons name="happy-outline" size={18} color="#FFFFFF" />
              <Text style={[styles.primaryActionText, { fontFamily: fonts.bodyMedium }]}>Find My Photos</Text>
            </Pressable>}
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
                  <View style={[styles.coverWrap, isGrid && styles.coverWrapGrid]}>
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
                        color="#F8F6F1"
                      />
                      {!isGrid && (
                        <Text style={[styles.qrCardText, { fontFamily: fonts.bodySemiBold }]}>
                          {isPublic ? 'Public' : 'QR Pass'}
                        </Text>
                      )}
                    </Pressable>
                    )}
                    <View style={styles.photoCountBadge}>
                      <Text style={[styles.photoCountText, { fontFamily: fonts.bodyMedium }]}>{event.photoCount} Photos</Text>
                    </View>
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
    color: '#FFFFFF',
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
    color: '#FFFFFF',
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
    backgroundColor: '#EAE5DE',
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
    color: '#F8F6F1',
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
    color: '#F8F6F1',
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
