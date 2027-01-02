import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandAttribution } from '@/components/brand-mark';
import { MaxContentWidth, Shadows } from '@/constants/theme';
import { useStudio } from '@/context/studio-context';
import { useTheme } from '@/hooks/use-theme';

export default function NotificationsScreen() {
  const { colors, fonts } = useTheme();
  const { notifications, unreadCount, markAllNotificationsRead, markNotificationRead } =
    useStudio();
  const [tab, setTab] = useState<'all' | 'event'>('all');

  const recent = notifications.filter((n) => n.section === 'RECENT');
  const earlier = notifications.filter((n) => n.section === 'EARLIER');

  const renderItem = (item: (typeof notifications)[number]) => (
    <Pressable
      key={item.id}
      onPress={() => {
        markNotificationRead(item.id);
        router.push(`/(app)/event/${item.eventId}`);
      }}
      style={[
        styles.row,
        Shadows.card,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}>
      <View style={styles.avatarWrap}>
        <Image source={{ uri: item.avatarUrl }} style={[styles.avatar, { backgroundColor: colors.surfaceHigh }]} contentFit="cover" />
        {item.badgeType === 'ai' && (
          <View style={[styles.miniBadge, { backgroundColor: colors.primary, borderColor: colors.surface }]}>
            <Ionicons name="sparkles" size={10} color={colors.onPrimary} />
          </View>
        )}
      </View>

      <View style={styles.rowBody}>
        <Text
          style={[
            styles.rowTitle, { fontFamily: fonts.bodySemiBold },
            { color: item.unread ? colors.ink : colors.inkSecondary },
          ]}>
          {item.title}
        </Text>
        <Text style={[styles.rowMeta, { fontFamily: fonts.body }, { color: colors.inkSecondary }]}>
          <Text style={{ color: item.unread ? colors.primary : colors.inkMuted }}>
            {item.eventTitle}
          </Text>
          {' · '}
          {item.timeAgo}
        </Text>
      </View>

      {item.unread && <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} />}
    </Pressable>
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={styles.inner}>
          <View style={styles.header}>
            <Pressable onPress={() => router.back()} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={22} color={colors.ink} />
            </Pressable>
            <Text style={[styles.title, { fontFamily: fonts.display }, { color: colors.ink }]}>Notifications</Text>
            <Pressable onPress={markAllNotificationsRead}>
              <Text style={[styles.markAll, { fontFamily: fonts.bodyMedium }, { color: colors.primary }]}>Mark all read</Text>
            </Pressable>
          </View>

          <View style={[styles.segment, { backgroundColor: colors.surfaceLow }]}>
            <Pressable
              onPress={() => setTab('all')}
              style={[
                styles.segBtn,
                tab === 'all' && { backgroundColor: colors.surface },
              ]}>
              <Text style={[styles.segText, { fontFamily: fonts.bodySemiBold }, { color: colors.ink }]}>All</Text>
              {unreadCount > 0 && (
                <View style={[styles.segBadge, { backgroundColor: colors.primary }]}>
                  <Text style={[styles.segBadgeText, { fontFamily: fonts.bodySemiBold, color: colors.onPrimary }]}>{unreadCount}</Text>
                </View>
              )}
            </Pressable>
            <Pressable
              onPress={() => setTab('event')}
              style={[
                styles.segBtn,
                tab === 'event' && { backgroundColor: colors.surface },
              ]}>
              <Text style={[styles.segText, { fontFamily: fonts.bodySemiBold }, { color: colors.inkSecondary }]}>By Event</Text>
            </Pressable>
          </View>

          {notifications.length === 0 ? (
            <View
              style={[
                styles.row,
                { backgroundColor: colors.surface, borderColor: colors.border, justifyContent: 'center', paddingVertical: 28 },
              ]}>
              <Text style={[styles.rowTitle, { fontFamily: fonts.bodyMedium, color: colors.inkSecondary }]}>
                No notifications yet.
              </Text>
            </View>
          ) : tab === 'all' ? (
            <>
              <Text style={[styles.sectionLabel, { fontFamily: fonts.bodySemiBold }, { color: colors.inkSecondary }]}>RECENT</Text>
              <View style={styles.list}>{recent.map(renderItem)}</View>

              <Text style={[styles.sectionLabel, { fontFamily: fonts.bodySemiBold }, { color: colors.inkSecondary }]}>EARLIER</Text>
              <View style={styles.list}>{earlier.map(renderItem)}</View>
            </>
          ) : (
            <View style={styles.list}>
              {Array.from(new Set(notifications.map((n) => n.eventTitle))).map((ev) => {
                const items = notifications.filter((n) => n.eventTitle === ev);
                if (items.length === 0) return null;
                return (
                  <View key={ev} style={styles.groupWrap}>
                    <Text style={[styles.sectionLabel, { fontFamily: fonts.bodySemiBold }, { color: colors.inkSecondary }]}>
                      {ev.toUpperCase()}
                    </Text>
                    <View style={styles.list}>{items.map(renderItem)}</View>
                  </View>
                );
              })}
            </View>
          )}

          <View style={styles.footerWrap}>
            <Text style={[styles.footerHint, { fontFamily: fonts.body }, { color: colors.inkSecondary }]}>
              Manage mute preferences per event in Event Settings.
            </Text>
            <BrandAttribution />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { alignItems: 'center', paddingBottom: 36 },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingHorizontal: 16,
    paddingTop: 8,
    gap: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    fontSize: 26,
    letterSpacing: -0.4,
  },
  markAll: {
    fontSize: 13.5,
  },
  segment: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  segBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  segText: {
    fontSize: 13.5,
  },
  segBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segBadgeText: {
    fontSize: 10.5,
  },
  sectionLabel: {
    fontSize: 11,
    letterSpacing: 1.4,
    marginTop: 6,
  },
  groupWrap: {
    gap: 10,
  },
  list: {
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    padding: 13,
  },
  avatarWrap: {
    width: 48,
    height: 48,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  miniBadge: {
    position: 'absolute',
    right: -1,
    bottom: -1,
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBody: {
    flex: 1,
    gap: 3,
  },
  rowTitle: {
    fontSize: 14.5,
    lineHeight: 20,
  },
  rowMeta: {
    fontSize: 12.5,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  footerWrap: {
    paddingTop: 22,
    gap: 10,
    alignItems: 'center',
  },
  footerHint: {
    fontSize: 12.5,
  },
});
