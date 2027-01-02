import { useSupabaseAuth } from '@/context/auth-context';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandAttribution } from '@/components/brand-mark';
import { MaxContentWidth, Shadows } from '@/constants/theme';
import { useStudio } from '@/context/studio-context';
import { useTheme } from '@/hooks/use-theme';

export default function FamilyFacesScreen() {
  const { user } = useSupabaseAuth();
  const { colors, fonts } = useTheme();
  const { familyFaces, toggleFamilyAutoMatch, addFamilyFace } = useStudio();
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [faceError, setFaceError] = useState('');

  const handleAdd = () => {
    const res = addFamilyFace(name, 'FAMILY');
    if (!res.ok) {
      setFaceError(res.error ?? 'Could not add family face.');
      return;
    }
    setName('');
    setFaceError('');
    setShowAdd(false);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={styles.inner}>
          <View style={styles.header}>
            <Pressable onPress={() => router.back()} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={22} color={colors.ink} />
            </Pressable>
            <Text style={[styles.title, { fontFamily: fonts.display }, { color: colors.ink }]}>Family Faces</Text>
            <Pressable
              onPress={() => setShowAdd((prev) => !prev)}
              style={[styles.addPill, { backgroundColor: colors.primary }]}>
              <Text style={[styles.addPillText, { fontFamily: fonts.bodySemiBold, color: colors.onPrimary }]}>+ Add</Text>
            </Pressable>
          </View>

          <View
            style={[
              styles.infoBanner,
              { backgroundColor: colors.surfaceLow, borderColor: colors.border },
            ]}>
            <View style={[styles.sparkleCircle, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name="sparkles-outline" size={18} color={colors.primary} />
            </View>
            <Text style={[styles.infoText, { fontFamily: fonts.body }, { color: colors.inkSecondary }]}>
              AI automatically groups photos of your loved ones across all your event galleries.
            </Text>
          </View>

          {showAdd && (
            <View
              style={[
                styles.addForm,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}>
              <Text style={[styles.formLabel, { fontFamily: fonts.bodySemiBold }, { color: colors.inkSecondary }]}>
                FAMILY MEMBER NAME
              </Text>
              <TextInput
                value={name}
                onChangeText={(text) => {
                  setName(text);
                  if (faceError) setFaceError('');
                }}
                placeholder="e.g. Rajesh Patel"
                placeholderTextColor={colors.inkMuted}
                style={[
                  styles.input, { fontFamily: fonts.body },
                  { color: colors.ink, borderColor: colors.borderStrong, backgroundColor: colors.canvas },
                ]}
              />
              {faceError ? (
                <Text style={{ color: colors.danger, fontSize: 12, fontFamily: fonts.bodyMedium }}>{faceError}</Text>
              ) : null}
              <Pressable
                onPress={handleAdd}
                style={[styles.saveBtn, { backgroundColor: colors.primary }]}>
                <Text style={[styles.saveBtnText, { fontFamily: fonts.bodySemiBold, color: colors.onPrimary }]}>Add Family Face</Text>
              </Pressable>
            </View>
          )}

          {familyFaces.map((face) => {
            const isPrimary = face.relation === 'PRIMARY';
            const displayName = isPrimary ? user?.fullName || user?.firstName || face.name : face.name;
            const avatar = isPrimary && user?.imageUrl ? user.imageUrl : face.avatarUrl;
            return (
              <View
                key={face.id}
                style={[
                  styles.faceCard,
                  Shadows.card,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}>
                <View style={styles.faceTop}>
                  <Image source={{ uri: avatar }} style={[styles.avatar, { backgroundColor: colors.surfaceHigh }]} contentFit="cover" />
                  <View style={styles.faceMeta}>
                    <View style={styles.nameRow}>
                      <Text numberOfLines={1} style={[styles.faceName, { fontFamily: fonts.display }, { color: colors.ink }]}>
                        {displayName}
                      </Text>
                      <View
                        style={[
                          styles.roleBadge,
                          {
                            backgroundColor: isPrimary ? colors.primary : colors.primarySoft,
                          },
                        ]}>
                        <Text
                          style={[
                            styles.roleBadgeText, { fontFamily: fonts.bodySemiBold },
                            { color: isPrimary ? colors.onPrimary : colors.primary },
                          ]}>
                          {face.relation}
                        </Text>
                      </View>
                    </View>
                    <Text style={[styles.faceSub, { fontFamily: fonts.body }, { color: colors.inkSecondary }]}>
                      {face.subtitle}
                    </Text>
                  </View>
                </View>

                {!isPrimary && (
                  <View style={[styles.toggleRow, { borderTopColor: colors.border }]}>
                    <Text style={[styles.toggleLabel, { fontFamily: fonts.bodyMedium }, { color: colors.ink }]}>
                      Auto-match new events
                    </Text>
                    <Switch
                      value={face.autoMatch}
                      onValueChange={() => toggleFamilyAutoMatch(face.id)}
                      trackColor={{ false: colors.borderStrong, true: colors.primary }}
                      thumbColor={colors.onPrimary}
                    />
                  </View>
                )}
              </View>
            );
          })}

          <Pressable
            onPress={() => setShowAdd(true)}
            style={[styles.dashedBtn, { borderColor: colors.borderStrong }]}>
            <Ionicons name="camera-outline" size={18} color={colors.primary} />
            <Text style={[styles.dashedBtnText, { fontFamily: fonts.bodySemiBold }, { color: colors.primary }]}>
              + Add Family Member Face
            </Text>
          </Pressable>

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
  scroll: { alignItems: 'center', paddingBottom: 40 },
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
  addPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
  },
  addPillText: {
    fontSize: 13.5,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
  },
  sparkleCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },
  addForm: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  formLabel: {
    fontSize: 11,
    letterSpacing: 1.2,
  },
  input: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  saveBtn: {
    minHeight: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    fontSize: 14,
  },
  faceCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  faceTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
  },
  faceMeta: {
    flex: 1,
    gap: 4,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  faceName: {
    fontSize: 21,
    flexShrink: 1,
  },
  roleBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  roleBadgeText: {
    fontSize: 9.5,
    letterSpacing: 0.9,
  },
  faceSub: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  toggleRow: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toggleLabel: {
    fontSize: 14,
  },
  dashedBtn: {
    minHeight: 54,
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  dashedBtnText: {
    fontSize: 14.5,
  },
  footerWrap: {
    paddingTop: 32,
  },
});
