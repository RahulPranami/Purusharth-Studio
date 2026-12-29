import { Ionicons } from '@expo/vector-icons';
import { canShareElevatedInvites } from '@purusharth/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandAttribution, StudioLogo } from '@/components/brand-mark';
import { LuxuryQRCard } from '@/components/luxury-qr-card';
import { colors as tokenColors, MaxContentWidth, Shadows } from '@/constants/theme';
import { useStudio } from '@/context/studio-context';
import { normalizeToFourRole } from '@/data/mock-data';
import { useTheme } from '@/hooks/use-theme';

export default function InviteGuestsQRScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, fonts } = useTheme();
  const { events, demoRole } = useStudio();

  const event = useMemo(() => events.find((e) => e.id === id) ?? events[0], [events, id]);
  const [accessTab, setAccessTab] = useState<'Guest' | 'Admin'>('Guest');
  const [copiedField, setCopiedField] = useState<'link' | 'code' | null>(null);
  const [presentMode, setPresentMode] = useState(false);

  const actorRole = normalizeToFourRole(demoRole);
  const canShareAdminInvite = canShareElevatedInvites(actorRole);
  const inviteLink = `https://purusharth.studio/e/${event.id}`;
  const qrPayload = `${inviteLink}?code=${event.code}&role=${accessTab.toLowerCase()}`;

  const copyValue = async (value: string, field: 'link' | 'code') => {
    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(value);
      }
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 1600);
    } catch {
      Alert.alert(field === 'code' ? 'Event Code' : 'Event Link', value);
    }
  };

  const handleShare = async () => {
    try {
      await Share.share({
        title: `${event.title} — Purusharth Studio`,
        message: `View & find your photos from ${event.title}!\nEvent Code: ${event.code}\nLink: ${inviteLink}`,
        url: inviteLink,
      });
    } catch {
      // User dismissed share sheet
    }
  };

  const handleSelectAdminInvite = () => {
    if (!canShareAdminInvite) {
      Alert.alert(
        'Admin Invite Locked',
        'Only Event Admins or Purusharth Studio staff can share Admin invites.'
      );
      return;
    }
    setAccessTab('Admin');
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={styles.inner}>
          {/* Header */}
          <View style={styles.header}>
            <Pressable onPress={() => router.back()} style={styles.iconBtn}>
              <Ionicons name="arrow-back" size={22} color={colors.ink} />
            </Pressable>
            <Text style={[styles.title, { color: colors.ink, fontFamily: fonts.display }]}>
              Invite Guests
            </Text>
            <StudioLogo size={34} />
          </View>

          {/* Segmented Role Switcher (Guest vs Admin) */}
          <View
            style={[
              styles.segmented,
              { backgroundColor: colors.surfaceLow, borderColor: colors.border },
            ]}>
            <Pressable
              onPress={() => setAccessTab('Guest')}
              style={[
                styles.segTab,
                accessTab === 'Guest' && [
                  Shadows.card,
                  { backgroundColor: colors.surface },
                ],
              ]}>
              <Text
                style={[
                  styles.segText,
                  {
                    color: accessTab === 'Guest' ? colors.ink : colors.inkSecondary,
                    fontFamily: accessTab === 'Guest' ? fonts.bodySemiBold : fonts.bodyMedium,
                  },
                ]}>
                Guest
              </Text>
            </Pressable>

            <Pressable
              onPress={handleSelectAdminInvite}
              style={[
                styles.segTab,
                accessTab === 'Admin' && [
                  Shadows.card,
                  { backgroundColor: colors.surface },
                ],
              ]}>
              <Ionicons
                name={canShareAdminInvite ? 'shield-checkmark-outline' : 'lock-closed-outline'}
                size={14}
                color={accessTab === 'Admin' ? colors.primary : colors.inkSecondary}
              />
              <Text
                style={[
                  styles.segText,
                  {
                    color: accessTab === 'Admin' ? colors.ink : colors.inkSecondary,
                    fontFamily: accessTab === 'Admin' ? fonts.bodySemiBold : fonts.bodyMedium,
                  },
                ]}>
                Admin
              </Text>
            </Pressable>
          </View>

          {/* Luxury Scannable QR Pass */}
          <LuxuryQRCard
            value={qrPayload}
            eventTitle={event.title}
            eventCode={event.code}
            accessLabel={accessTab}
          />

          {/* Primary Actions */}
          <View style={styles.actionsRow}>
            <Pressable
              onPress={handleShare}
              style={({ pressed }) => [
                styles.primaryBtn,
                { backgroundColor: colors.primary },
                pressed && styles.pressed,
              ]}>
              <Ionicons name="share-social-outline" size={18} color="#FFFFFF" />
              <Text style={[styles.primaryBtnText, { fontFamily: fonts.bodySemiBold }]}>
                Share Invite
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setPresentMode(true)}
              style={({ pressed }) => [
                styles.outlineBtn,
                { borderColor: colors.borderStrong, backgroundColor: colors.surface },
                pressed && styles.pressed,
              ]}>
              <Ionicons name="expand-outline" size={17} color={colors.ink} />
              <Text style={[styles.outlineBtnText, { color: colors.ink, fontFamily: fonts.bodySemiBold }]}>
                Display QR
              </Text>
            </Pressable>
          </View>

          {/* Permissions Summary Card */}
          <View
            style={[
              styles.card,
              Shadows.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <View style={styles.permHeader}>
              <View style={[styles.permBadge, { backgroundColor: colors.primarySoft }]}>
                <Text style={[styles.permBadgeText, { color: colors.primary, fontFamily: fonts.bodySemiBold }]}>
                  {accessTab === 'Admin' ? 'EVENT ADMIN INVITE' : 'GUEST PERMISSIONS'}
                </Text>
              </View>
              <Text style={[styles.permMeta, { color: colors.inkSecondary, fontFamily: fonts.body }]}>
                Instant Selfie Find
              </Text>
            </View>

            <View style={styles.permList}>
              {accessTab === 'Guest' ? (
                <>
                  <PermissionRow icon="checkmark-circle" color={colors.primary} text="Browse event gallery & AI selfie match" />
                  <PermissionRow icon="checkmark-circle" color={colors.primary} text="Favourite & download photos" />
                  <PermissionRow icon="checkmark-circle" color={colors.primary} text="Upload photos for studio approval" />
                </>
              ) : (
                <>
                  <PermissionRow icon="checkmark-circle" color={colors.success} text="Full gallery & participant management" />
                  <PermissionRow icon="checkmark-circle" color={colors.success} text="Share Admin & Guest invites" />
                  <PermissionRow icon="checkmark-circle" color={colors.success} text="Delete Guest-uploaded photos" />
                </>
              )}
            </View>
          </View>

          {/* Copyable Link & Code Cards */}
          <View
            style={[
              styles.copyCard,
              Shadows.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <Text style={[styles.copyLabel, { color: colors.inkSecondary, fontFamily: fonts.bodySemiBold }]}>
              EVENT LINK
            </Text>
            <View style={styles.copyRow}>
              <Text numberOfLines={1} style={[styles.linkText, { color: colors.ink, fontFamily: fonts.bodyMedium }]}>
                purusharth.studio/e/{event.id}
              </Text>
              <Pressable
                onPress={() => copyValue(inviteLink, 'link')}
                style={[styles.copyBtn, { backgroundColor: colors.surfaceLow }]}>
                <Ionicons
                  name={copiedField === 'link' ? 'checkmark' : 'copy-outline'}
                  size={15}
                  color={copiedField === 'link' ? colors.success : colors.ink}
                />
                <Text
                  style={[
                    styles.copyBtnText,
                    {
                      color: copiedField === 'link' ? colors.success : colors.ink,
                      fontFamily: fonts.bodySemiBold,
                    },
                  ]}>
                  {copiedField === 'link' ? 'Copied' : 'Copy'}
                </Text>
              </Pressable>
            </View>
          </View>

          <View
            style={[
              styles.copyCard,
              Shadows.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <Text style={[styles.copyLabel, { color: colors.inkSecondary, fontFamily: fonts.bodySemiBold }]}>
              EVENT CODE
            </Text>
            <View style={styles.copyRow}>
              <Text style={[styles.codeText, { color: colors.ink, fontFamily: fonts.bodyBold }]}>
                {event.code.split('').join(' ')}
              </Text>
              <Pressable
                onPress={() => copyValue(event.code, 'code')}
                style={[styles.copyBtn, { backgroundColor: colors.surfaceLow }]}>
                <Ionicons
                  name={copiedField === 'code' ? 'checkmark' : 'copy-outline'}
                  size={15}
                  color={copiedField === 'code' ? colors.success : colors.ink}
                />
                <Text
                  style={[
                    styles.copyBtnText,
                    {
                      color: copiedField === 'code' ? colors.success : colors.ink,
                      fontFamily: fonts.bodySemiBold,
                    },
                  ]}>
                  {copiedField === 'code' ? 'Copied' : 'Copy'}
                </Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.footer}>
            <BrandAttribution />
          </View>
        </View>
      </ScrollView>

      {/* Fullscreen Display Mode for Reception Table / Quick Phone Scanning */}
      <Modal
        visible={presentMode}
        animationType="fade"
        transparent={false}
        onRequestClose={() => setPresentMode(false)}>
        <SafeAreaView style={styles.presentSafe} edges={['top', 'bottom']}>
          <View style={styles.presentHeader}>
            <Text style={[styles.presentTitle, { fontFamily: fonts.bodyMedium }]}>
              Show to scan
            </Text>
            <Pressable onPress={() => setPresentMode(false)} style={styles.presentClose}>
              <Ionicons name="close" size={22} color={tokenColors.lightboxInk} />
            </Pressable>
          </View>

          <View style={styles.presentCenter}>
            <LuxuryQRCard
              value={qrPayload}
              eventTitle={event.title}
              eventCode={event.code}
              accessLabel={accessTab}
              size={252}
              darkMode
            />
          </View>

          <Pressable onPress={handleShare} style={styles.presentShareBtn}>
            <Ionicons name="share-social-outline" size={18} color={tokenColors.ink} />
            <Text style={[styles.presentShareText, { fontFamily: fonts.bodySemiBold }]}>
              Send Invite Link
            </Text>
          </Pressable>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

function PermissionRow({
  icon,
  color,
  text,
  muted,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  text: string;
  muted?: boolean;
}) {
  const { colors, fonts } = useTheme();
  return (
    <View style={styles.permRow}>
      <Ionicons name={icon} size={18} color={color} />
      <Text
        style={[
          styles.permText,
          { color: muted ? colors.inkMuted : colors.ink, fontFamily: fonts.body },
        ]}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { alignItems: 'center', paddingBottom: 38 },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingHorizontal: 16,
    paddingTop: 6,
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconBtn: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 24,
    letterSpacing: -0.3,
  },
  segmented: {
    flexDirection: 'row',
    borderRadius: 999,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  segTab: {
    flex: 1,
    minHeight: 40,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  segText: {
    fontSize: 13.5,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  primaryBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14.5,
  },
  outlineBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  outlineBtnText: {
    fontSize: 14.5,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  permHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  permBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  permBadgeText: {
    fontSize: 10,
    letterSpacing: 1,
  },
  permMeta: {
    fontSize: 12,
  },
  permList: {
    gap: 9,
  },
  permRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  permText: {
    fontSize: 13.5,
    flex: 1,
  },
  copyCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  copyLabel: {
    fontSize: 10.5,
    letterSpacing: 1.4,
  },
  copyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  linkText: {
    flex: 1,
    fontSize: 14,
  },
  codeText: {
    fontSize: 20,
    letterSpacing: 2,
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 9,
  },
  copyBtnText: {
    fontSize: 12.5,
  },
  footer: {
    paddingTop: 6,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  presentSafe: {
    flex: 1,
    backgroundColor: tokenColors.lightboxBg,
    paddingHorizontal: 22,
    justifyContent: 'space-between',
    paddingVertical: 18,
  },
  presentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  presentTitle: {
    color: tokenColors.lightboxInkMuted,
    fontSize: 14,
    letterSpacing: 0.4,
  },
  presentClose: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: tokenColors.lightboxSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presentCenter: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  presentShareBtn: {
    minHeight: 50,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  presentShareText: {
    color: tokenColors.ink,
    fontSize: 15,
  },
});
