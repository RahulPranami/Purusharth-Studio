import { useUser } from '@clerk/expo';
import { Ionicons } from '@expo/vector-icons';
import { File } from 'expo-file-system';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandAttribution } from '@/components/brand-mark';
import { SkeletonShimmer } from '@/components/skeleton-shimmer';
import { FEATURE_FLAGS } from '@/constants/feature-flags';
import { MaxContentWidth, Shadows } from '@/constants/theme';
import { useStudio } from '@/context/studio-context';
import { useTheme } from '@/hooks/use-theme';
import {
  isAnalyzerConfigured,
  matchSelfieWithAnalyzer,
  type MobileMatchedPhoto,
} from '@/lib/analyzer';
import { savePhotosToDevice } from '@/lib/bulk-save';

const MATCH_FILTERS = ['All Matches', 'Wedding', 'Engagement', 'Highlights'];

export default function FaceMatchScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useUser();
  const { colors, fonts } = useTheme();
  const {
    events,
    faceMatchPhotos,
    favouriteIds,
    downloadOriginal,
    faceConsentAccepted,
    selfiePreviewUri,
    faceMatchDecisions,
    eventFaceLabels,
    setFaceConsentAccepted,
    setSelfiePreviewUri,
    confirmFaceMatch,
    reportIncorrectFaceMatch,
    setEventFaceLabel,
    toggleFavourite,
  } = useStudio();

  const event = useMemo(() => events.find((e) => e.id === id) ?? events[0], [events, id]);
  const [activeFilter, setActiveFilter] = useState('All Matches');
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState('');
  const [onboardingOpen, setOnboardingOpen] = useState(!faceConsentAccepted);
  const [consentChecked, setConsentChecked] = useState(faceConsentAccepted);
  const [consentError, setConsentError] = useState('');
  const [labelingPhotoId, setLabelingPhotoId] = useState<string | null>(null);
  const [labelDraft, setLabelDraft] = useState('');
  const [liveMatches, setLiveMatches] = useState<MobileMatchedPhoto[] | null>(null);
  const analyzerEnabled = isAnalyzerConfigured();

  const runLiveMatch = async () => {
    if (!analyzerEnabled) {
      setScanError('');
      setIsScanning(true);
      setTimeout(() => setIsScanning(false), 1200);
      return;
    }
    if (!selfiePreviewUri) {
      setScanError('Select a selfie photo first to run AI matching.');
      return;
    }
    setScanError('');
    setIsScanning(true);
    try {
      const { photos } = await matchSelfieWithAnalyzer({
        uri: selfiePreviewUri,
        collectionScope: event.id,
      });
      setLiveMatches(photos);
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Unable to refresh matching results.');
    } finally {
      setIsScanning(false);
    }
  };

  const runRescan = () => {
    if (!faceConsentAccepted) {
      setConsentError('');
      setOnboardingOpen(true);
      return;
    }
    void runLiveMatch();
  };

  const handlePickSelfie = async () => {
    try {
      const picked = await File.pickFileAsync({ multipleFiles: false, mimeTypes: ['image/*'] });
      if (picked.canceled || !picked.result) return;
      const file = Array.isArray(picked.result) ? picked.result[0] : picked.result;
      if (file?.uri) setSelfiePreviewUri(file.uri);
    } catch {
      setConsentError('Could not open photo picker; using your profile preview.');
    }
  };

  const handleStartScan = () => {
    if (!consentChecked) {
      setConsentError('Please confirm selfie matching consent to continue.');
      return;
    }
    setConsentError('');
    setFaceConsentAccepted(true);
    setOnboardingOpen(false);
    void runLiveMatch();
  };

  const displayName = user?.fullName || user?.firstName || 'Guest';
  const avatarUrl = selfiePreviewUri || user?.imageUrl || event.avatarUrl;

  const visibleMatches = useMemo(() => {
    const source = liveMatches ?? faceMatchPhotos;
    return source.filter((p) => faceMatchDecisions[p.id] !== 'reported');
  }, [liveMatches, faceMatchPhotos, faceMatchDecisions]);

  const filtered = useMemo(() => {
    if (activeFilter === 'All Matches') return visibleMatches;
    return visibleMatches.filter((p) => p.category === activeFilter);
  }, [visibleMatches, activeFilter]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={styles.inner}>
          {/* Header */}
          <View style={styles.header}>
            <Pressable onPress={() => router.back()} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={22} color={colors.ink} />
            </Pressable>
            <View style={styles.headerCenter}>
              <Text style={[styles.title, { fontFamily: fonts.display }, { color: colors.ink }]}>Photos of You</Text>
              <Text style={[styles.sub, { fontFamily: fonts.body }, { color: colors.inkSecondary }]}>
                {event.title} · AI Face Match
              </Text>
            </View>
            <Pressable onPress={() => setOnboardingOpen(true)}>
              <Text style={[styles.retakeText, { fontFamily: fonts.bodyMedium }, { color: colors.primary }]}>
                {isScanning ? 'Scanning...' : faceConsentAccepted ? 'Retake Selfie' : 'Enroll Selfie'}
              </Text>
            </Pressable>
          </View>

          {/* Preview Notice Banner for Client Testing */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              backgroundColor: colors.warningBg,
              borderColor: colors.border,
              borderWidth: 1,
              borderRadius: 12,
              paddingHorizontal: 12,
              paddingVertical: 10,
            }}>
            <Ionicons name="sparkles-outline" size={16} color={colors.warning} />
            <Text style={{ flex: 1, fontSize: 12, lineHeight: 17, color: colors.warning, fontFamily: fonts.bodyMedium }}>
              {analyzerEnabled
                ? 'Live AI Face Recognition connected — tap Retake Selfie or Refresh to match against R2.'
                : 'Preview mode — set EXPO_PUBLIC_ANALYZER_URL to connect live AI face recognition.'}
            </Text>
          </View>

          {/* Identity Summary Card */}
          <View
            style={[
              styles.summaryCard,
              Shadows.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <View style={styles.summaryTop}>
              <View style={styles.avatarWrap}>
                <Image source={{ uri: avatarUrl }} style={styles.avatar} contentFit="cover" />
                <View style={[styles.checkBadge, { backgroundColor: colors.primary }]}>
                  <Ionicons name="checkmark" size={11} color="#FFFFFF" />
                </View>
              </View>
              <View style={styles.summaryMeta}>
                <View style={styles.nameRow}>
                  <Text numberOfLines={1} style={[styles.personName, { fontFamily: fonts.display }, { color: colors.ink }]}>
                    {displayName}
                  </Text>
                  <View style={[styles.foundPill, { backgroundColor: colors.primarySoft }]}>
                    <Text style={[styles.foundPillText, { fontFamily: fonts.bodySemiBold }, { color: colors.primary }]}>
                      {visibleMatches.length} Found
                    </Text>
                  </View>
                </View>
                <Text style={[styles.scanSub, { fontFamily: fonts.body }, { color: colors.inkSecondary }]}>
                  Scanned {event.photoCount} event photos · Up to date
                </Text>
              </View>
            </View>

            {FEATURE_FLAGS.ENABLE_FAMILY_FACES && (
              <View style={[styles.summaryBottom, { borderTopColor: colors.border }]}>
                <Text style={[styles.familyHint, { fontFamily: fonts.body }, { color: colors.inkSecondary }]}>
                  Looking for a loved one&apos;s photos?
                </Text>
                <Pressable
                  onPress={() => router.push('/(app)/family-faces')}
                  style={[styles.familyBtn, { borderColor: colors.borderStrong }]}>
                  <Ionicons name="person-add-outline" size={14} color={colors.primary} />
                  <Text style={[styles.familyBtnText, { fontFamily: fonts.bodyMedium }, { color: colors.ink }]}>Add Family Face</Text>
                </Pressable>
              </View>
            )}
          </View>

          {/* Filter Chips */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {MATCH_FILTERS.map((f) => {
              const active = activeFilter === f;
              return (
                <Pressable
                  key={f}
                  onPress={() => setActiveFilter(f)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? colors.primary : colors.surface,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}>
                  <Text style={[styles.chipText, { fontFamily: fonts.bodyMedium }, { color: active ? '#FFFFFF' : colors.ink }]}>
                    {f === 'All Matches' ? `All Matches (${visibleMatches.length})` : f}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Actions Row */}
          <View style={styles.actionsRow}>
            <Pressable
              onPress={async () => {
                const res = await savePhotosToDevice(filtered, { downloadOriginal });
                Alert.alert(res.status === 'saved' ? 'Saved to Photos' : 'Export Notice', res.message);
              }}
              style={[styles.downloadAllBtn, { backgroundColor: colors.primary }]}>
              <Ionicons name="download-outline" size={17} color="#FFFFFF" />
              <Text style={[styles.downloadAllText, { fontFamily: fonts.bodyMedium }]}>Save All ({filtered.length})</Text>
            </Pressable>

            <Pressable
              onPress={runRescan}
              style={[styles.viewGalleryBtn, { borderColor: colors.borderStrong, backgroundColor: colors.surface }]}>
              <Ionicons name="refresh-outline" size={15} color={colors.ink} />
              <Text style={[styles.viewGalleryText, { fontFamily: fonts.bodyMedium }, { color: colors.ink }]}>
                {isScanning ? 'Refreshing...' : 'Refresh'}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.push(`/(app)/event/${event.id}`)}
              style={[styles.viewGalleryBtn, { borderColor: colors.borderStrong, backgroundColor: colors.surface }]}>
              <Ionicons name="grid-outline" size={15} color={colors.ink} />
              <Text style={[styles.viewGalleryText, { fontFamily: fonts.bodyMedium }, { color: colors.ink }]}>Full Event</Text>
            </Pressable>
          </View>

          {scanError ? (
            <View style={{ backgroundColor: colors.dangerBg, borderRadius: 12, padding: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ color: colors.danger, fontSize: 12.5, fontFamily: fonts.bodyMedium, flex: 1 }}>{scanError}</Text>
              <Pressable onPress={runRescan}>
                <Text style={{ color: colors.primary, fontSize: 12.5, fontFamily: fonts.bodySemiBold }}>Retry</Text>
              </Pressable>
            </View>
          ) : null}

          {/* Grid or AI Scanning Shimmer Skeleton */}
          {isScanning ? (
            <View style={styles.grid}>
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <SkeletonShimmer key={n} style={styles.tile} />
              ))}
            </View>
          ) : filtered.length === 0 ? (
            <View style={{ backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 16, padding: 24, alignItems: 'center', gap: 10 }}>
              <Text style={{ fontFamily: fonts.display, fontSize: 20, color: colors.ink }}>No matched photos</Text>
              <Text style={{ fontFamily: fonts.body, fontSize: 13, color: colors.inkSecondary, textAlign: 'center' }}>
                Try another filter or retake your selfie in bright daylight.
              </Text>
              <Pressable onPress={() => setOnboardingOpen(true)} style={{ borderColor: colors.borderStrong, borderWidth: 1, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 }}>
                <Text style={{ fontFamily: fonts.bodySemiBold, fontSize: 12.5, color: colors.primary }}>Update Selfie</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.grid}>
            {filtered.map((photo) => {
              const isFav = favouriteIds.includes(photo.id);
              const decision = faceMatchDecisions[photo.id];
              const customLabel = eventFaceLabels[`${event.id}:${photo.id}`];
              return (
                <View key={photo.id} style={[styles.tile, { height: 'auto', aspectRatio: undefined }]}>
                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: '/(app)/photo/[id]',
                        params: {
                          id: photo.id,
                          eventId: event.id,
                          scope: 'face-match',
                        },
                      })
                    }
                    style={{ width: '100%', aspectRatio: 1 }}>
                    <Image
                      source={{ uri: photo.url }}
                      style={styles.tileImg}
                      contentFit="cover"
                      transition={200}
                    />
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
                  </Pressable>
                  <View style={{ padding: 6, gap: 4, backgroundColor: colors.surface }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text numberOfLines={1} style={{ fontSize: 10.5, fontFamily: fonts.bodySemiBold, color: colors.ink, flex: 1 }}>
                        {customLabel || (decision === 'confirmed' ? 'Confirmed' : 'Suggested')}
                      </Text>
                      <Pressable
                        onPress={() => {
                          setLabelingPhotoId(photo.id);
                          setLabelDraft(customLabel ?? '');
                        }}>
                        <Text style={{ fontSize: 10, fontFamily: fonts.bodySemiBold, color: colors.primary }}>
                          {customLabel ? 'Edit' : 'Label'}
                        </Text>
                      </Pressable>
                    </View>
                    {labelingPhotoId === photo.id ? (
                      <View style={{ flexDirection: 'row', gap: 4 }}>
                        <TextInput
                          value={labelDraft}
                          onChangeText={setLabelDraft}
                          placeholder="Name"
                          style={{ flex: 1, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, fontSize: 11, color: colors.ink }}
                        />
                        <Pressable
                          onPress={() => {
                            setEventFaceLabel(event.id, photo.id, labelDraft);
                            setLabelingPhotoId(null);
                          }}
                          style={{ backgroundColor: colors.primary, borderRadius: 6, paddingHorizontal: 8, justifyContent: 'center' }}>
                          <Text style={{ color: '#FFFFFF', fontSize: 10, fontFamily: fonts.bodySemiBold }}>Save</Text>
                        </Pressable>
                      </View>
                    ) : (
                      <View style={{ flexDirection: 'row', gap: 4 }}>
                        {decision !== 'confirmed' ? (
                          <Pressable
                            onPress={() => confirmFaceMatch(photo.id)}
                            style={{ flex: 1, backgroundColor: colors.successBg, borderRadius: 6, paddingVertical: 4, alignItems: 'center' }}>
                            <Text style={{ color: colors.success, fontSize: 10, fontFamily: fonts.bodySemiBold }}>Confirm</Text>
                          </Pressable>
                        ) : null}
                        <Pressable
                          onPress={() => reportIncorrectFaceMatch(photo.id)}
                          style={{ flex: 1, backgroundColor: colors.dangerBg, borderRadius: 6, paddingVertical: 4, alignItems: 'center' }}>
                          <Text style={{ color: colors.danger, fontSize: 10, fontFamily: fonts.bodySemiBold }}>Not Me</Text>
                        </Pressable>
                      </View>
                    )}
                  </View>
                </View>
              );
            })}
            </View>
          )}

          {/* Selfie Onboarding & Consent Modal */}
          <Modal visible={onboardingOpen} transparent animationType="slide" onRequestClose={() => setOnboardingOpen(false)}>
            <View style={{ flex: 1, backgroundColor: 'rgba(26,22,21,0.52)', justifyContent: 'flex-end' }}>
              <View style={{ backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 14 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ fontFamily: fonts.display, fontSize: 22, color: colors.ink }}>Find My Photos</Text>
                  <Pressable onPress={() => setOnboardingOpen(false)}>
                    <Ionicons name="close" size={22} color={colors.ink} />
                  </Pressable>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Image source={{ uri: avatarUrl }} style={{ width: 58, height: 58, borderRadius: 29, backgroundColor: colors.surfaceLow }} contentFit="cover" />
                  <View style={{ flex: 1, gap: 4 }}>
                    <Pressable onPress={handlePickSelfie} style={{ alignSelf: 'flex-start', borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: colors.canvas }}>
                      <Text style={{ fontSize: 12, fontFamily: fonts.bodySemiBold, color: colors.ink }}>Choose Selfie Photo</Text>
                    </Pressable>
                    <Text style={{ fontSize: 11, fontFamily: fonts.body, color: colors.inkSecondary }}>
                      Good daylight, no sunglasses, one clear face.
                    </Text>
                  </View>
                </View>
                <View style={{ backgroundColor: colors.surfaceLow, borderRadius: 12, padding: 12 }}>
                  <Text style={{ fontSize: 12, lineHeight: 17, fontFamily: fonts.body, color: colors.inkSecondary }}>
                    Prototype Consent: Your selfie is used solely to group matching photos in this event. Confirm matches or report incorrect ones anytime.
                  </Text>
                </View>
                <Pressable
                  onPress={() => {
                    setConsentChecked((prev) => !prev);
                    if (consentError) setConsentError('');
                  }}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Ionicons name={consentChecked ? 'checkbox' : 'square-outline'} size={20} color={consentChecked ? colors.primary : colors.inkMuted} />
                  <Text style={{ flex: 1, fontSize: 12.5, fontFamily: fonts.bodyMedium, color: colors.ink }}>
                    I consent to use my selfie for photo matching in {event.title}.
                  </Text>
                </Pressable>
                {consentError ? <Text style={{ color: colors.danger, fontSize: 12, fontFamily: fonts.bodyMedium }}>{consentError}</Text> : null}
                <Pressable onPress={handleStartScan} style={{ backgroundColor: colors.primary, borderRadius: 14, paddingVertical: 14, alignItems: 'center' }}>
                  <Text style={{ color: '#FFFFFF', fontSize: 14, fontFamily: fonts.bodySemiBold }}>Scan My Photos</Text>
                </Pressable>
              </View>
            </View>
          </Modal>

          {/* Tip Card */}
          <View
            style={[
              styles.tipCard,
              { backgroundColor: colors.surfaceLow, borderColor: colors.border },
            ]}>
            <Ionicons name="sunny-outline" size={20} color={colors.primary} />
            <View style={styles.tipBody}>
              <Text style={[styles.tipText, { fontFamily: fonts.body }, { color: colors.inkSecondary }]}>
                Missing a photo? Try updating your selfie in good daylight or ask the studio.
              </Text>
              <Pressable
                onPress={() =>
                  Alert.alert('Update Selfie', 'Please message Purusharth Studio or retake in bright light.')
                }>
                <Text style={[styles.tipLink, { fontFamily: fonts.bodySemiBold }, { color: colors.primary }]}>Update Selfie →</Text>
              </Pressable>
            </View>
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
  scroll: { alignItems: 'center', paddingBottom: 36 },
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
    gap: 8,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
  },
  title: {
    fontSize: 22,
    letterSpacing: -0.3,
  },
  sub: {
    fontSize: 12,
  },
  retakeText: {
    fontSize: 13,
  },
  summaryCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarWrap: {
    width: 56,
    height: 56,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#EAE5DE',
  },
  checkBadge: {
    position: 'absolute',
    right: -1,
    bottom: -1,
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryMeta: {
    flex: 1,
    gap: 3,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  personName: {
    fontSize: 20,
    flexShrink: 1,
  },
  foundPill: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  foundPillText: {
    fontSize: 11,
  },
  scanSub: {
    fontSize: 12.5,
  },
  summaryBottom: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  familyHint: {
    fontSize: 12,
    flex: 1,
  },
  familyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  familyBtnText: {
    fontSize: 12,
  },
  chips: {
    gap: 8,
  },
  chip: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12.5,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  downloadAllBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  downloadAllText: {
    color: '#FFFFFF',
    fontSize: 14,
  },
  viewGalleryBtn: {
    minHeight: 46,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  viewGalleryText: {
    fontSize: 13.5,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tile: {
    width: '32.2%',
    aspectRatio: 1,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#EAE5DE',
  },
  tileImg: {
    width: '100%',
    height: '100%',
  },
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
  tipCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  tipBody: {
    flex: 1,
    gap: 6,
  },
  tipText: {
    fontSize: 13,
    lineHeight: 19,
  },
  tipLink: {
    fontSize: 13,
  },
  footerWrap: {
    paddingTop: 6,
  },
});
