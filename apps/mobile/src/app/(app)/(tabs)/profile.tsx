import { useAuth, useClerk, useUser } from '@clerk/expo';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandAttribution, StudioLogo } from '@/components/brand-mark';
import { FONT_THEMES, getFontTheme } from '@/constants/font-themes';
import { BottomTabInset, MaxContentWidth, Shadows } from '@/constants/theme';
import { useStudio } from '@/context/studio-context';
import { useTheme } from '@/hooks/use-theme';

const FALLBACK_AVATAR =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuBDgvcS7ZeC7le1Kz-kgBeLW8BcRy3En5OkHv5LVzw8Qtc-E5xjc07mZL-1XqEw1h8AH5WDmXy7jUYlwjfdM7YvI_g-CFZ8Y58xDI3MZZ_6DtdTB1TNX__-IOfvx1anhSh34roizqcL6c42N6wB1Xvi_Fq4xEXSdUD9dcAV173_w8QaPPZUXFPHzLv05ScwIwfyKl27lMxLSxtv-12VuaKsqA_kQs9at95h-TwVt9yREQwBUdkzBHz5RfSmsXxASQ';

export default function ProfileScreen() {
  const { isSignedIn } = useAuth();
  const { user } = useUser();
  const { signOut } = useClerk();
  const { colors, fonts } = useTheme();
  const {
    downloadOriginal,
    setDownloadOriginal,
    galleryTheme,
    setGalleryTheme,
    fontThemeId,
    setFontThemeId,
    demoRole,
    setDemoRole,
    pendingCount,
    unreadCount,
  } = useStudio();

  const fullName = isSignedIn
    ? user?.fullName || user?.firstName || 'Purusharth Guest'
    : 'Guest Visitor';
  const email = isSignedIn
    ? user?.primaryEmailAddress?.emailAddress || 'Signed in'
    : 'Browsing public portfolios';
  const avatarUrl = (isSignedIn && user?.imageUrl) || FALLBACK_AVATAR;
  const [fontMenuOpen, setFontMenuOpen] = useState(false);
  const [closeFriendsOpen, setCloseFriendsOpen] = useState(false);
  const activeFontTheme = getFontTheme(fontThemeId);

  const handleSignOut = async () => {
    try {
      await signOut();
      router.replace('/(auth)/sign-in');
    } catch {
      Alert.alert('Sign Out Failed', 'Please try again.');
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={styles.inner}>
          {/* Header */}
          <View style={styles.header}>
            <Pressable onPress={() => router.push('/(app)/(tabs)')} style={styles.headerLeft}>
              <Ionicons name="arrow-back" size={21} color={colors.ink} />
            </Pressable>
            <Text style={[styles.title, { color: colors.ink, fontFamily: fonts.display }]}>
              Profile
            </Text>
            <Pressable
              onPress={isSignedIn ? handleSignOut : () => router.push('/(auth)/sign-in')}
              style={styles.signOutBtn}>
              <Text
                style={[
                  styles.signOutText,
                  { color: isSignedIn ? colors.ink : colors.primary, fontFamily: fonts.bodyMedium },
                ]}>
                {isSignedIn ? 'Sign Out' : 'Sign In'}
              </Text>
            </Pressable>
          </View>

          {/* Identity Card */}
          <View
            style={[
              styles.card,
              Shadows.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <View style={styles.identityRow}>
              <View style={styles.avatarWrap}>
                <Image source={{ uri: avatarUrl }} style={styles.avatar} contentFit="cover" />
                <View style={[styles.editBadge, { backgroundColor: colors.primary }]}>
                  <Ionicons name="checkmark" size={11} color="#FFFFFF" />
                </View>
              </View>
              <View style={styles.identityMeta}>
                <Text
                  numberOfLines={1}
                  style={[styles.name, { color: colors.ink, fontFamily: fonts.display }]}>
                  {fullName}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[styles.email, { color: colors.inkSecondary, fontFamily: fonts.body }]}>
                  {email}
                </Text>
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <Pressable
              onPress={() => router.push('/(app)/family-faces')}
              style={[styles.familyRow, { backgroundColor: colors.canvas }]}>
              <View style={[styles.familyIconCircle, { backgroundColor: colors.primarySoft }]}>
                <Ionicons name="happy-outline" size={18} color={colors.primary} />
              </View>
              <View style={styles.familyMeta}>
                <Text
                  style={[
                    styles.familyTitle,
                    { color: colors.ink, fontFamily: fonts.bodySemiBold },
                  ]}>
                  Add Family Member Face
                </Text>
                <Text
                  style={[
                    styles.familySub,
                    { color: colors.inkSecondary, fontFamily: fonts.body },
                  ]}>
                  Match photos for parents or spouse
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.inkSecondary} />
            </Pressable>
          </View>

          {/* Appearance → Font Dropdown Card */}
          <View
            style={[
              styles.card,
              Shadows.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <Text
              style={[
                styles.sectionLabel,
                { color: colors.inkSecondary, fontFamily: fonts.bodySemiBold },
              ]}>
              APPEARANCE
            </Text>

            <View style={styles.dropdownWrap}>
              <Text
                style={[
                  styles.dropdownLabel,
                  { color: colors.inkSecondary, fontFamily: fonts.bodyMedium },
                ]}>
                App Font
              </Text>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Choose app font"
                onPress={() => setFontMenuOpen((prev) => !prev)}
                style={[
                  styles.dropdownTrigger,
                  {
                    backgroundColor: colors.canvas,
                    borderColor: fontMenuOpen ? colors.primary : colors.borderStrong,
                  },
                ]}>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.dropdownValue,
                    { color: colors.ink, fontFamily: activeFontTheme.fonts.display },
                  ]}>
                  {activeFontTheme.label}
                </Text>
                <Ionicons
                  name={fontMenuOpen ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={colors.inkSecondary}
                />
              </Pressable>

              {fontMenuOpen && (
                <View
                  style={[
                    styles.dropdownMenu,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.borderStrong,
                    },
                  ]}>
                  {FONT_THEMES.map((theme, idx) => {
                    const isSelected = fontThemeId === theme.id;
                    return (
                      <Pressable
                        key={theme.id}
                        accessibilityRole="menuitem"
                        onPress={() => {
                          setFontThemeId(theme.id);
                          setFontMenuOpen(false);
                        }}
                        style={({ pressed }) => [
                          styles.dropdownItem,
                          idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
                          isSelected && { backgroundColor: colors.primarySoft },
                          pressed && !isSelected && { backgroundColor: colors.surfaceLow },
                        ]}>
                        <Text
                          style={[
                            styles.dropdownItemText,
                            {
                              color: isSelected ? colors.primary : colors.ink,
                              fontFamily: theme.fonts.display,
                            },
                          ]}>
                          {theme.label}
                        </Text>
                        {isSelected && (
                          <Ionicons name="checkmark" size={18} color={colors.primary} />
                        )}
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </View>
          </View>

          {/* Preferences Card */}
          <View
            style={[
              styles.card,
              Shadows.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <Text
              style={[
                styles.sectionLabel,
                { color: colors.inkSecondary, fontFamily: fonts.bodySemiBold },
              ]}>
              PREFERENCES
            </Text>

            <View style={styles.prefRow}>
              <Ionicons name="image-outline" size={19} color={colors.inkSecondary} />
              <Text style={[styles.prefLabel, { color: colors.ink, fontFamily: fonts.bodyMedium }]}>
                Download Original Quality
              </Text>
              <Switch
                value={downloadOriginal}
                onValueChange={setDownloadOriginal}
                trackColor={{ false: colors.borderStrong, true: colors.primary }}
                thumbColor="#FFFFFF"
              />
            </View>

            <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />

            <View style={styles.prefRow}>
              <Ionicons name="color-palette-outline" size={19} color={colors.inkSecondary} />
              <Text style={[styles.prefLabel, { color: colors.ink, fontFamily: fonts.bodyMedium }]}>
                Gallery Theme
              </Text>
              <View style={[styles.themeToggle, { backgroundColor: colors.surfaceLow }]}>
                <Pressable
                  onPress={() => setGalleryTheme('light')}
                  style={[
                    styles.themeOpt,
                    galleryTheme === 'light' && { backgroundColor: colors.surface },
                  ]}>
                  <Text
                    style={[
                      styles.themeOptText,
                      { color: colors.ink, fontFamily: fonts.bodyMedium },
                    ]}>
                    Light
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setGalleryTheme('dark')}
                  style={[
                    styles.themeOpt,
                    galleryTheme === 'dark' && { backgroundColor: colors.surface },
                  ]}>
                  <Text
                    style={[
                      styles.themeOptText,
                      {
                        color: galleryTheme === 'dark' ? colors.ink : colors.inkSecondary,
                        fontFamily: fonts.bodyMedium,
                      },
                    ]}>
                    Dark
                  </Text>
                </Pressable>
              </View>
            </View>

            <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />

            <Pressable
              onPress={() => setCloseFriendsOpen((prev) => !prev)}
              style={styles.prefRow}>
              <Ionicons name="heart-circle-outline" size={19} color={colors.inkSecondary} />
              <View style={styles.prefTextCol}>
                <Text
                  style={[styles.prefLabel, { color: colors.ink, fontFamily: fonts.bodyMedium }]}>
                  Close Friends
                </Text>
                <Text
                  style={[
                    styles.prefSub,
                    { color: colors.inkSecondary, fontFamily: fonts.body },
                  ]}>
                  View friends&apos; public photos
                </Text>
              </View>
              <Ionicons
                name={closeFriendsOpen ? 'chevron-up' : 'chevron-down'}
                size={17}
                color={colors.inkSecondary}
              />
            </Pressable>

            {closeFriendsOpen && (
              <View
                style={{
                  borderRadius: 12,
                  padding: 12,
                  gap: 6,
                  backgroundColor: colors.surfaceLow,
                }}>
                <Text style={{ fontFamily: fonts.bodySemiBold, fontSize: 13, color: colors.ink }}>
                  Parth &amp; Prashansha · Engagement
                </Text>
                <Pressable onPress={() => router.push('/(app)/event/parth-prashansha')}>
                  <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12.5, color: colors.primary }}>
                    Open shared public gallery →
                  </Text>
                </Pressable>
              </View>
            )}

            <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />

            <Pressable
              onPress={() => router.push('/(app)/family-faces')}
              style={styles.prefRow}>
              <Ionicons name="people-outline" size={19} color={colors.inkSecondary} />
              <View style={styles.prefTextCol}>
                <Text
                  style={[styles.prefLabel, { color: colors.ink, fontFamily: fonts.bodyMedium }]}>
                  Family &amp; Friends
                </Text>
                <Text
                  style={[
                    styles.prefSub,
                    { color: colors.inkSecondary, fontFamily: fonts.body },
                  ]}>
                  Manage AI face groups
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={17} color={colors.inkSecondary} />
            </Pressable>

            <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />

            <Pressable
              onPress={() => router.push('/(app)/notifications')}
              style={styles.prefRow}>
              <Ionicons name="notifications-outline" size={19} color={colors.inkSecondary} />
              <Text style={[styles.prefLabel, { color: colors.ink, fontFamily: fonts.bodyMedium }]}>
                Notifications
              </Text>
              {unreadCount > 0 && (
                <View style={[styles.notifBadge, { backgroundColor: colors.primarySoft }]}>
                  <Text
                    style={[
                      styles.notifBadgeText,
                      { color: colors.primary, fontFamily: fonts.bodySemiBold },
                    ]}>
                    {unreadCount} new
                  </Text>
                </View>
              )}
              <Ionicons name="chevron-forward" size={17} color={colors.inkSecondary} />
            </Pressable>

            <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />

            {/* Studio Console & Demo Role Switcher */}
            <View style={{ gap: 10, paddingTop: 2 }}>
              <Text
                style={[
                  styles.sectionLabel,
                  { color: colors.inkSecondary, fontFamily: fonts.bodySemiBold },
                ]}>
                DEMO ROLE
              </Text>
              <View style={[styles.themeToggle, { backgroundColor: colors.surfaceLow }]}>
                {(['owner', 'staff', 'client'] as const).map((r) => (
                  <Pressable
                    key={r}
                    onPress={() => setDemoRole(r)}
                    style={[
                      styles.themeOpt,
                      { flex: 1, alignItems: 'center' },
                      demoRole === r && { backgroundColor: colors.surface },
                    ]}>
                    <Text
                      style={[
                        styles.themeOptText,
                        {
                          color: demoRole === r ? colors.primary : colors.inkSecondary,
                          fontFamily: fonts.bodySemiBold,
                        },
                      ]}>
                      {r === 'owner' ? 'Owner' : r === 'staff' ? 'Staff' : 'Client'}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {demoRole !== 'client' && (
                <Pressable
                  onPress={() => router.push('/(app)/studio-console')}
                  style={[styles.helpBtn, { backgroundColor: colors.ink }]}>
                  <Ionicons name="shield-checkmark-outline" size={17} color="#FFFFFF" />
                  <Text style={[styles.helpBtnText, { fontFamily: fonts.bodySemiBold }]}>
                    Open Studio Console {pendingCount > 0 ? `(${pendingCount})` : ''}
                  </Text>
                </Pressable>
              )}
            </View>
          </View>

          {/* Studio Help Card */}
          <View
            style={[
              styles.card,
              Shadows.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <View style={styles.helpTop}>
              <StudioLogo size={42} />
              <View style={styles.helpTopText}>
                <Text
                  style={[
                    styles.helpHeading,
                    { color: colors.ink, fontFamily: fonts.display },
                  ]}>
                  Need help with your album?
                </Text>
                <Text
                  style={[
                    styles.helpBody,
                    { color: colors.inkSecondary, fontFamily: fonts.body },
                  ]}>
                  Our archival team in Rajkot is here to assist with prints, sharing, or face
                  matching.
                </Text>
              </View>
            </View>

            <Pressable
              onPress={() =>
                Linking.openURL('https://www.instagram.com/purusharth_studio_/').catch(() => {
                  Alert.alert('Purusharth Studio', 'Reach us at @purusharth_studio_ on Instagram.');
                })
              }
              style={[styles.helpBtn, { backgroundColor: colors.primary }]}>
              <Ionicons name="logo-instagram" size={17} color="#FFFFFF" />
              <Text style={[styles.helpBtnText, { fontFamily: fonts.bodyMedium }]}>
                Message Purusharth Studio
              </Text>
            </Pressable>

            <View style={[styles.rowDivider, { backgroundColor: colors.border, marginTop: 4 }]} />

            <Pressable
              onPress={() =>
                Alert.alert(
                  'Privacy Policy',
                  'Your event photos are private and accessible only to invited guests.'
                )
              }
              style={styles.linkRow}>
              <Text style={[styles.linkText, { color: colors.ink, fontFamily: fonts.bodyMedium }]}>
                Privacy Policy
              </Text>
              <Ionicons name="chevron-forward" size={17} color={colors.inkSecondary} />
            </Pressable>

            <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />

            <Pressable
              onPress={() =>
                Alert.alert(
                  'Terms of Use',
                  'Photos delivered by Purusharth Studio · Rajkot.'
                )
              }
              style={styles.linkRow}>
              <Text style={[styles.linkText, { color: colors.ink, fontFamily: fonts.bodyMedium }]}>
                Terms of Use
              </Text>
              <Ionicons name="chevron-forward" size={17} color={colors.inkSecondary} />
            </Pressable>
          </View>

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
  scroll: {
    alignItems: 'center',
    paddingBottom: BottomTabInset + 24,
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingHorizontal: 16,
    paddingTop: 8,
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  headerLeft: {
    width: 56,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  title: {
    fontSize: 24,
    letterSpacing: -0.3,
  },
  signOutBtn: {
    minWidth: 56,
    alignItems: 'flex-end',
  },
  signOutText: {
    fontSize: 13.5,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 18,
    gap: 14,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarWrap: {
    width: 68,
    height: 68,
  },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#EAE5DE',
  },
  editBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  identityMeta: {
    flex: 1,
    gap: 3,
  },
  name: {
    fontSize: 22,
    letterSpacing: -0.3,
  },
  email: {
    fontSize: 13.5,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  familyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 14,
    padding: 12,
  },
  familyIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  familyMeta: {
    flex: 1,
    gap: 2,
  },
  familyTitle: {
    fontSize: 14.5,
  },
  familySub: {
    fontSize: 12.5,
  },
  sectionLabel: {
    fontSize: 11,
    letterSpacing: 1.4,
  },
  dropdownWrap: {
    gap: 8,
  },
  dropdownLabel: {
    fontSize: 13.5,
  },
  dropdownTrigger: {
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  dropdownValue: {
    flex: 1,
    fontSize: 15.5,
    letterSpacing: -0.2,
  },
  dropdownMenu: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  dropdownItem: {
    minHeight: 46,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  dropdownItemText: {
    flex: 1,
    fontSize: 15,
    letterSpacing: -0.2,
  },
  prefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 38,
  },
  prefTextCol: {
    flex: 1,
    gap: 1,
  },
  prefLabel: {
    flex: 1,
    fontSize: 14.5,
  },
  prefSub: {
    fontSize: 12,
  },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
  },
  themeToggle: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 3,
    gap: 2,
  },
  themeOpt: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  themeOptText: {
    fontSize: 12.5,
  },
  notifBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  notifBadgeText: {
    fontSize: 11,
  },
  helpTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  helpTopText: {
    flex: 1,
    gap: 4,
  },
  helpHeading: {
    fontSize: 20,
    letterSpacing: -0.3,
  },
  helpBody: {
    fontSize: 13.5,
    lineHeight: 20,
  },
  helpBtn: {
    minHeight: 46,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  helpBtnText: {
    color: '#FFFFFF',
    fontSize: 14.5,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 36,
  },
  linkText: {
    fontSize: 14.5,
  },
  footerWrap: {
    paddingTop: 6,
  },
});
