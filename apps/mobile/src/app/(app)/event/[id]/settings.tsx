import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { canManageParticipants } from '@purusharth/shared';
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

import { MaxContentWidth, Shadows } from '@/constants/theme';
import { useStudio } from '@/context/studio-context';
import { normalizeToFourRole, type StudioEvent } from '@/data/mock-data';
import { useTheme } from '@/hooks/use-theme';
import { isAnalyzerConfigured, resolveR2MediaUrl, uploadPhotoToR2AndIndex } from '@/lib/analyzer';

export default function EventSettingsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const { events, dataLoading, dataError, refreshData } = useStudio();
  const event = events.find((item) => item.id === id);
  if (!event) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]} edges={['top']}>
        <View style={[styles.inner, { paddingTop: 24 }]}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.ink} />
          </Pressable>
          <Text style={{ color: colors.ink }}>{dataLoading ? 'Loading event…' : dataError || 'Event not found'}</Text>
          {!dataLoading && dataError ? <Text onPress={() => void refreshData()}>Retry</Text> : null}
        </View>
      </SafeAreaView>
    );
  }
  return <EventSettingsForm event={event} />;
}

function EventSettingsForm({ event }: { event: StudioEvent }) {
  const { colors, fonts } = useTheme();
  const { photos, updateEvent, deleteEvent } = useStudio();
  const canDelete = canManageParticipants(normalizeToFourRole(event.accessLabel));
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [title, setTitle] = useState(event?.title ?? '');
  const [date, setDate] = useState(event?.eventDateIso ?? event?.date ?? '');
  const [allowGuestUploads, setAllowGuestUploads] = useState(event?.allowGuestUploads ?? true);
  const [isPublic, setIsPublic] = useState(Boolean(event?.isPublic));
  const [coverPhotoId, setCoverPhotoId] = useState<string | null>(event?.coverPhotoId ?? null);
  const [pickedCoverUri, setPickedCoverUri] = useState<string | null>(null);
  const [tags, setTags] = useState<string[]>(event?.tags ?? ['Highlights', 'Wedding', 'Engagement']);
  const [newTagInput, setNewTagInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [savedBanner, setSavedBanner] = useState(false);

  const eventPhotos = useMemo(
    () => photos.filter((p) => p.eventId === event.id && p.moderationStatus === 'approved' && Boolean(p.url)),
    [photos, event.id]
  );

  const handleAddTag = () => {
    const clean = newTagInput.trim();
    if (!clean) return;
    if (!tags.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      setTags((prev) => [...prev, clean]);
    }
    setNewTagInput('');
  };

  const handlePickCover = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.85,
    });
    if (!res.canceled && res.assets[0]?.uri) {
      setPickedCoverUri(res.assets[0].uri);
      setCoverPhotoId(null);
    }
  };

  const handleSave = async () => {
    if (!title.trim()) {
      setErrorMsg('Please enter an event title.');
      return;
    }
    const trimmedDate = date.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmedDate)) {
      setErrorMsg('Please enter the event date in YYYY-MM-DD format.');
      return;
    }
    setErrorMsg('');
    setSaving(true);
    try {
      const selectedCover = eventPhotos.find((p) => p.id === coverPhotoId);
      let nextCoverUrl = selectedCover?.url ?? event.coverUrl;
      if (pickedCoverUri && isAnalyzerConfigured()) {
        const uploaded = await uploadPhotoToR2AndIndex({
          uri: pickedCoverUri,
          name: `cover-${Date.now()}.jpg`,
          mimeType: 'image/jpeg',
          eventId: event.id,
          collectionScope: event.id,
        });
        nextCoverUrl = resolveR2MediaUrl(uploaded.upload.key);
      }
      const result = await updateEvent(event.id, {
        title: title.trim(),
        date: trimmedDate,
        allowGuestUploads,
        isPublic,
        coverPhotoId,
        coverUrl: nextCoverUrl,
        tags,
      });
      if (!result.ok) {
        const msg = result.error ?? 'Unable to save event settings.';
        setErrorMsg(msg);
        return;
      }
      if (Platform.OS !== 'web') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      setSavedBanner(true);
      setTimeout(() => {
        setSavedBanner(false);
        router.back();
      }, 650);
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]} edges={['top']}>
      <KeyboardAvoidingView
        behavior="padding"
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 12}
        style={{ flex: 1 }}>
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
        <View style={styles.inner}>
          <View style={styles.header}>
            <Pressable onPress={() => router.back()} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={22} color={colors.ink} />
            </Pressable>
            <Text style={[styles.title, { color: colors.ink, fontFamily: fonts.display }]}>
              Event Settings
            </Text>
            <View style={{ width: 36 }} />
          </View>

          <View style={[styles.card, Shadows.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.label, { color: colors.inkSecondary, fontFamily: fonts.bodySemiBold, marginTop: 8 }]}>
              EVENT TITLE
            </Text>
            <TextInput
              value={title}
              onChangeText={(text) => {
                setTitle(text);
                if (errorMsg) setErrorMsg('');
              }}
              style={[styles.input, { color: colors.ink, backgroundColor: colors.canvas, borderColor: colors.borderStrong, fontFamily: fonts.bodyMedium }]}
            />

            <Text style={[styles.label, { color: colors.inkSecondary, fontFamily: fonts.bodySemiBold, marginTop: 8 }]}>
              EVENT DATE (YYYY-MM-DD)
            </Text>
            <TextInput
              value={date}
              onChangeText={setDate}
              style={[styles.input, { color: colors.ink, backgroundColor: colors.canvas, borderColor: colors.borderStrong, fontFamily: fonts.bodyMedium }]}
            />
            {errorMsg ? (
              <Text style={{ color: colors.danger, fontSize: 12, fontFamily: fonts.bodyMedium }}>{errorMsg}</Text>
            ) : null}
            {savedBanner ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.successBg, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 }}>
                <Ionicons name="checkmark-circle" size={16} color={colors.success} />
                <Text style={{ color: colors.success, fontSize: 12.5, fontFamily: fonts.bodyMedium }}>
                  Event settings saved.
                </Text>
              </View>
            ) : null}
          </View>

          <View style={[styles.card, Shadows.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.switchRow}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.bodySemiBold }]}>
                  Allow Guest Uploads
                </Text>
                <Text style={[styles.rowSub, { color: colors.inkSecondary, fontFamily: fonts.body }]}>
                  Guest photos stay hidden until approved by an Event Admin.
                </Text>
              </View>
              <Switch
                value={allowGuestUploads}
                onValueChange={setAllowGuestUploads}
                trackColor={{ false: colors.borderStrong, true: colors.primary }}
                thumbColor={colors.onPrimary}
              />
            </View>
            <View style={[styles.switchRow, { marginTop: 10 }]}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.bodySemiBold }]}>
                  Show in Public Portfolio
                </Text>
                <Text style={[styles.rowSub, { color: colors.inkSecondary, fontFamily: fonts.body }]}>
                  Include this event in the public portfolio.
                </Text>
              </View>
              <Switch
                value={isPublic}
                onValueChange={setIsPublic}
                trackColor={{ false: colors.borderStrong, true: colors.primary }}
                thumbColor={colors.onPrimary}
              />
            </View>
          </View>

          {/* Cover Photo Picker */}
          <View style={[styles.card, Shadows.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.label, { color: colors.inkSecondary, fontFamily: fonts.bodySemiBold }]}>
              COVER PHOTO
            </Text>
            <Pressable
              onPress={() => void handlePickCover()}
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
              {pickedCoverUri || event.coverUrl ? (
                <Image
                  source={{ uri: pickedCoverUri || event.coverUrl }}
                  style={{ width: 56, height: 40, borderRadius: 8 }}
                  contentFit="cover"
                />
              ) : (
                <Ionicons name="image-outline" size={22} color={colors.primary} />
              )}
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.ink, flex: 1 }}>
                {pickedCoverUri ? 'New cover selected · Tap to change' : 'Pick or Change Cover Photo'}
              </Text>
            </Pressable>
            {eventPhotos.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
                {eventPhotos.slice(0, 18).map((p) => {
                  const selected = coverPhotoId === p.id && !pickedCoverUri;
                  return (
                    <Pressable
                      key={p.id}
                      onPress={() => {
                        setPickedCoverUri(null);
                        setCoverPhotoId(p.id);
                      }}
                      style={{
                        width: 72,
                        height: 72,
                        borderRadius: 12,
                        overflow: 'hidden',
                        borderWidth: selected ? 2.5 : 1,
                        borderColor: selected ? colors.primary : colors.border,
                      }}>
                      <Image source={{ uri: p.url }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}
          </View>

          {/* Per-Event Tags Manager */}
          <View style={[styles.card, Shadows.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.label, { color: colors.inkSecondary, fontFamily: fonts.bodySemiBold }]}>
              EVENT TAGS
            </Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                value={newTagInput}
                onChangeText={setNewTagInput}
                placeholder="Add tag (e.g. Haldi)"
                placeholderTextColor={colors.inkMuted}
                onSubmitEditing={handleAddTag}
                style={[styles.input, { flex: 1, color: colors.ink, backgroundColor: colors.canvas, borderColor: colors.borderStrong, fontFamily: fonts.bodyMedium }]}
              />
              <Pressable
                onPress={handleAddTag}
                style={{
                  height: 48,
                  paddingHorizontal: 16,
                  borderRadius: 12,
                  backgroundColor: colors.primary,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Text style={{ color: colors.onPrimary, fontFamily: fonts.bodySemiBold, fontSize: 13 }}>Add</Text>
              </Pressable>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
              {tags.map((tag) => (
                <Pressable
                  key={tag}
                  onPress={() => setTags((prev) => prev.filter((t) => t !== tag))}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 999,
                    backgroundColor: colors.surfaceLow,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}>
                  <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12.5, color: colors.ink }}>{tag}</Text>
                  <Ionicons name="close" size={14} color={colors.inkSecondary} />
                </Pressable>
              ))}
            </View>
          </View>

          <Pressable
            disabled={saving || deleting}
            onPress={() => void handleSave()}
            style={[styles.saveBtn, { backgroundColor: colors.primary, opacity: saving ? 0.6 : 1 }]}>
            <Text style={[styles.saveBtnText, { fontFamily: fonts.bodySemiBold, color: colors.onPrimary }]}>
              {saving ? 'Saving…' : 'Save Changes'}
            </Text>
          </Pressable>

          {canDelete && (
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.danger }, Shadows.card]}>
              <Text style={[styles.label, { color: colors.danger, fontFamily: fonts.bodySemiBold }]}>
                DANGER ZONE
              </Text>
              <Text style={[styles.rowSub, { color: colors.inkSecondary, fontFamily: fonts.body }]}>
                Deleting this event permanently removes its gallery and notifies all event participants.
              </Text>
              <Pressable
                disabled={deleting}
                onPress={() => setDeleteOpen(true)}
                style={{
                  minHeight: 46,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: colors.danger,
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: deleting ? 0.6 : 1,
                }}>
                <Text style={{ color: colors.danger, fontFamily: fonts.bodySemiBold, fontSize: 14 }}>
                  {deleting ? 'Deleting…' : 'Delete Event'}
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>
      </KeyboardAvoidingView>

      <Modal
        visible={deleteOpen}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!deleting) setDeleteOpen(false);
        }}>
        <View style={{ flex: 1, backgroundColor: 'rgba(26,22,21,0.72)', justifyContent: 'center', padding: 22 }}>
          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 22,
              padding: 20,
              gap: 12,
              borderWidth: 1,
              borderColor: colors.border,
            }}>
            <Text style={{ fontFamily: fonts.display, fontSize: 22, color: colors.ink }}>
              Delete Event?
            </Text>
            <Text style={{ fontFamily: fonts.body, fontSize: 13.5, color: colors.inkSecondary, lineHeight: 20 }}>
              &ldquo;{event.title}&rdquo; and its photos will be permanently deleted, and all event participants will be notified.
            </Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
              <Pressable
                disabled={deleting}
                onPress={() => setDeleteOpen(false)}
                style={{
                  flex: 1,
                  height: 44,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: colors.borderStrong,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Text style={{ fontFamily: fonts.bodySemiBold, color: colors.ink }}>Cancel</Text>
              </Pressable>
              <Pressable
                disabled={deleting}
                onPress={async () => {
                  setDeleting(true);
                  const res = await deleteEvent(event.id);
                  setDeleting(false);
                  if (!res.ok) {
                    setDeleteOpen(false);
                    setErrorMsg(res.error ?? 'Unable to delete event.');
                    return;
                  }
                  setDeleteOpen(false);
                  router.replace('/(app)/(tabs)');
                }}
                style={{
                  flex: 1,
                  height: 44,
                  borderRadius: 12,
                  backgroundColor: colors.danger,
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: deleting ? 0.6 : 1,
                }}>
                <Text style={{ fontFamily: fonts.bodySemiBold, color: colors.onPrimary }}>
                  {deleting ? 'Deleting…' : 'Delete Event'}
                </Text>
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
  scroll: { alignItems: 'center', paddingBottom: 38 },
  inner: { width: '100%', maxWidth: MaxContentWidth, paddingHorizontal: 16, paddingTop: 8, gap: 16 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 24, letterSpacing: -0.3 },
  card: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 10 },
  label: { fontSize: 10.5, letterSpacing: 1.4 },
  input: { height: 48, borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, fontSize: 14.5 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowTitle: { fontSize: 15 },
  rowSub: { fontSize: 12.5, lineHeight: 18 },
  destCol: { gap: 8 },
  destRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  destText: { flex: 1, fontSize: 14 },
  saveBtn: { minHeight: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  saveBtnText: { fontSize: 15 },
  footer: { paddingTop: 10 },
});
