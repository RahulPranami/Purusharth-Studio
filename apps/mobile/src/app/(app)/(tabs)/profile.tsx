import { useAuth, useClerk, useUser } from '@clerk/expo';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { StudioLogo } from '@/components/brand-mark';
import { FEATURE_FLAGS } from '@/constants/feature-flags';
import { FONT_THEMES, getFontTheme } from '@/constants/font-themes';
import { BottomTabInset, MaxContentWidth, Shadows } from '@/constants/theme';
import { useStudio } from '@/context/studio-context';
import { useTheme } from '@/hooks/use-theme';

export default function ProfileScreen() {
  const { isSignedIn } = useAuth();
  const { user } = useUser();
  const { signOut } = useClerk();
  const { colors, fonts } = useTheme();
  const {
    events,
    galleryTheme,
    setGalleryTheme,
    fontThemeId,
    setFontThemeId,
    userUsedBytes,
    userQuotaBytes,
    unreadCount,
    refreshData,
  } = useStudio();
  const [editOpen, setEditOpen] = useState(false);
  const [firstNameInput, setFirstNameInput] = useState(user?.firstName ?? '');
  const [lastNameInput, setLastNameInput] = useState(user?.lastName ?? '');
  const [savingProfile, setSavingProfile] = useState(false);

  const handleSaveProfile = async () => {
    if (!user || savingProfile) return;
    setSavingProfile(true);
    try {
      await user.update({
        firstName: firstNameInput.trim() || undefined,
        lastName: lastNameInput.trim() || undefined,
      });
      await refreshData();
      setEditOpen(false);
    } catch {
      Alert.alert('Update Failed', 'Could not update your profile name.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePickSelfie = async () => {
    if (!user) return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission Required', 'Allow photo access to update your profile selfie.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
      base64: true,
    });
    if (res.canceled || !res.assets[0]?.base64) return;
    try {
      await user.setProfileImage({
        file: `data:image/jpeg;base64,${res.assets[0].base64}`,
      });
      await refreshData();
      Alert.alert('Updated', 'Profile photo updated.');
    } catch {
      Alert.alert('Update Failed', 'Could not update profile photo.');
    }
  };
  const publicEvents = events.filter((e) => e.isPublic);
  const usedMbLabel = (userUsedBytes / (1024 * 1024)).toFixed(1);
  const quotaGbLabel = (userQuotaBytes / (1024 * 1024 * 1024)).toFixed(1);
  const storagePct = Math.min(100, Math.round((userUsedBytes / Math.max(1, userQuotaBytes)) * 100));

  const fullName = isSignedIn
    ? user?.fullName || user?.firstName || 'Purusharth Guest'
    : 'Guest Visitor';
  const email = isSignedIn
    ? user?.primaryEmailAddress?.emailAddress || 'Signed in'
    : 'Browsing public portfolios';
  const avatarUrl = isSignedIn ? user?.imageUrl : undefined;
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
              <Pressable onPress={() => isSignedIn && void handlePickSelfie()} style={styles.avatarWrap}>
                {avatarUrl ? (
                  <Image source={{ uri: avatarUrl }} style={styles.avatar} contentFit="cover" />
                ) : (
                  <Ionicons name="person-circle-outline" size={56} color={colors.inkMuted} />
                )}
                <View style={[styles.editBadge, { backgroundColor: colors.primary }]}>
                  <Ionicons name={isSignedIn ? 'camera' : 'checkmark'} size={11} color="#FFFFFF" />
                </View>
              </Pressable>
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
              {isSignedIn && (
                <Pressable
                  onPress={() => {
                    setFirstNameInput(user?.firstName ?? '');
                    setLastNameInput(user?.lastName ?? '');
                    setEditOpen(true);
                  }}
                  style={{ padding: 6 }}>
                  <Ionicons name="create-outline" size={20} color={colors.primary} />
                </Pressable>
              )}
            </View>

            {FEATURE_FLAGS.ENABLE_FAMILY_FACES && (
              <>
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
              </>
            )}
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
              <Ionicons name="color-palette-outline" size={19} color={colors.inkSecondary} />
              <Text style={[styles.prefLabel, { color: colors.ink, fontFamily: fonts.bodyMedium }]}>
                Theme
              </Text>
              <View style={[styles.themeToggle, { backgroundColor: colors.surfaceLow }]}>
                {(['light', 'dark', 'system'] as const).map((t) => (
                  <Pressable
                    key={t}
                    onPress={() => setGalleryTheme(t)}
                    style={[
                      styles.themeOpt,
                      galleryTheme === t && { backgroundColor: colors.surface },
                    ]}>
                    <Text
                      style={[
                        styles.themeOptText,
                        {
                          color: galleryTheme === t ? colors.ink : colors.inkSecondary,
                          fontFamily: fonts.bodyMedium,
                        },
                      ]}>
                      {t === 'light' ? 'Light' : t === 'dark' ? 'Dark' : 'System'}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />

            {/* Personal Upload Storage Quota */}
            <View style={{ gap: 8, paddingVertical: 4 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
                  <Ionicons name="cloud-outline" size={19} color={colors.inkSecondary} />
                  <Text numberOfLines={1} style={[styles.prefLabel, { color: colors.ink, fontFamily: fonts.bodyMedium, flex: 1 }]}>
                    Upload Storage
                  </Text>
                </View>
                <Text style={{ fontFamily: fonts.bodySemiBold, fontSize: 12, color: colors.inkSecondary, flexShrink: 0 }}>
                  {usedMbLabel} MB / {quotaGbLabel} GB
                </Text>
              </View>
              <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.surfaceLow, overflow: 'hidden' }}>
                <View
                  style={{
                    height: '100%',
                    width: `${storagePct}%`,
                    backgroundColor: storagePct > 85 ? colors.danger : colors.primary,
                  }}
                />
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
                  gap: 8,
                  backgroundColor: colors.surfaceLow,
                }}>
                {publicEvents.length === 0 ? (
                  <Text style={{ fontFamily: fonts.body, fontSize: 12.5, color: colors.inkSecondary }}>
                    No public shared galleries available right now.
                  </Text>
                ) : (
                  publicEvents.slice(0, 4).map((ev) => (
                    <Pressable
                      key={ev.id}
                      onPress={() => router.push(`/(app)/event/${ev.id}`)}
                      style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Text style={{ fontFamily: fonts.bodySemiBold, fontSize: 13, color: colors.ink }}>
                        {ev.title}
                      </Text>
                      <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.primary }}>
                        Open →
                      </Text>
                    </Pressable>
                  ))
                )}
              </View>
            )}

            {FEATURE_FLAGS.ENABLE_FAMILY_FACES && (
              <>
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
              </>
            )}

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
        </View>
      </ScrollView>

      <Modal visible={editOpen} transparent animationType="slide" onRequestClose={() => setEditOpen(false)}>
        <KeyboardAvoidingView
          behavior="padding"
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 12}
          style={{ flex: 1, backgroundColor: 'rgba(26,22,21,0.48)', justifyContent: 'flex-end' }}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setEditOpen(false)} />
          <View style={{ backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 22, paddingBottom: 34, gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: fonts.display, fontSize: 22, color: colors.ink }}>Edit Profile</Text>
              <Pressable onPress={() => setEditOpen(false)}>
                <Ionicons name="close" size={22} color={colors.ink} />
              </Pressable>
            </View>
            <TextInput
              value={firstNameInput}
              onChangeText={setFirstNameInput}
              placeholder="First name"
              placeholderTextColor={colors.inkMuted}
              style={{ height: 46, borderRadius: 12, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.canvas, paddingHorizontal: 14, color: colors.ink, fontFamily: fonts.bodyMedium }}
            />
            <TextInput
              value={lastNameInput}
              onChangeText={setLastNameInput}
              placeholder="Last name"
              placeholderTextColor={colors.inkMuted}
              style={{ height: 46, borderRadius: 12, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.canvas, paddingHorizontal: 14, color: colors.ink, fontFamily: fonts.bodyMedium }}
            />
            <Pressable
              onPress={() => void handlePickSelfie()}
              style={{ height: 44, borderRadius: 12, borderWidth: 1, borderColor: colors.borderStrong, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <Ionicons name="camera-outline" size={18} color={colors.ink} />
              <Text style={{ fontFamily: fonts.bodyMedium, color: colors.ink }}>Update Profile Selfie</Text>
            </Pressable>
            <Pressable
              disabled={savingProfile}
              onPress={() => void handleSaveProfile()}
              style={{ height: 48, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', opacity: savingProfile ? 0.6 : 1 }}>
              <Text style={{ fontFamily: fonts.bodySemiBold, color: '#FFFFFF' }}>
                {savingProfile ? 'Saving…' : 'Save Profile'}
              </Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
