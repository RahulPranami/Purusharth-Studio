import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Alert,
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

const DESTINATIONS = ['Cloud R2', 'Studio NAS Sync', 'Both'] as const;

export default function EventSettingsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, fonts } = useTheme();
  const { events, updateEvent } = useStudio();

  const event = useMemo(() => events.find((e) => e.id === id) ?? events[0], [events, id]);
  const [title, setTitle] = useState(event.title);
  const [date, setDate] = useState(event.date);
  const [coverUrl, setCoverUrl] = useState(event.coverUrl);
  const [allowGuestUploads, setAllowGuestUploads] = useState(event.allowGuestUploads);
  const [isPublic, setIsPublic] = useState(Boolean(event.isPublic));
  const [destination, setDestination] = useState(event.destination);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSave = () => {
    if (!title.trim()) {
      setErrorMsg('Please enter an event title.');
      return;
    }
    setErrorMsg('');
    updateEvent(event.id, {
      title: title.trim(),
      date: date.trim() || event.date,
      coverUrl: coverUrl.trim() || event.coverUrl,
      allowGuestUploads,
      isPublic,
      destination,
    });
    Alert.alert('Saved', 'Event settings updated and logged.');
    router.back();
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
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
            {coverUrl ? (
              <Image
                source={{ uri: coverUrl }}
                style={{ width: '100%', height: 140, borderRadius: 12, backgroundColor: colors.surfaceLow }}
                contentFit="cover"
              />
            ) : null}
            <Text style={[styles.label, { color: colors.inkSecondary, fontFamily: fonts.bodySemiBold, marginTop: 4 }]}>
              COVER IMAGE URL
            </Text>
            <TextInput
              value={coverUrl}
              onChangeText={setCoverUrl}
              autoCapitalize="none"
              style={[styles.input, { color: colors.ink, backgroundColor: colors.canvas, borderColor: colors.borderStrong, fontFamily: fonts.bodyMedium }]}
            />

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
              EVENT DATE
            </Text>
            <TextInput
              value={date}
              onChangeText={setDate}
              style={[styles.input, { color: colors.ink, backgroundColor: colors.canvas, borderColor: colors.borderStrong, fontFamily: fonts.bodyMedium }]}
            />
            {errorMsg ? (
              <Text style={{ color: colors.danger, fontSize: 12, fontFamily: fonts.bodyMedium }}>{errorMsg}</Text>
            ) : null}
          </View>

          <View style={[styles.card, Shadows.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.switchRow}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.bodySemiBold }]}>
                  Allow Guest Uploads
                </Text>
                <Text style={[styles.rowSub, { color: colors.inkSecondary, fontFamily: fonts.body }]}>
                  Guest photos stay quarantined until approved in Studio Console.
                </Text>
              </View>
              <Switch
                value={allowGuestUploads}
                onValueChange={setAllowGuestUploads}
                trackColor={{ false: colors.borderStrong, true: colors.primary }}
                thumbColor="#FFFFFF"
              />
            </View>
            <View style={[styles.switchRow, { marginTop: 10 }]}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.bodySemiBold }]}>
                  Show in Public Portfolio
                </Text>
                <Text style={[styles.rowSub, { color: colors.inkSecondary, fontFamily: fonts.body }]}>
                  Make this showcase visible on the public landing page.
                </Text>
              </View>
              <Switch
                value={isPublic}
                onValueChange={setIsPublic}
                trackColor={{ false: colors.borderStrong, true: colors.primary }}
                thumbColor="#FFFFFF"
              />
            </View>
          </View>

          <View style={[styles.card, Shadows.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.label, { color: colors.inkSecondary, fontFamily: fonts.bodySemiBold }]}>
              UPLOAD DESTINATION
            </Text>
            <View style={styles.destCol}>
              {DESTINATIONS.map((opt) => {
                const active = destination === opt;
                return (
                  <Pressable
                    key={opt}
                    onPress={() => setDestination(opt)}
                    style={[
                      styles.destRow,
                      {
                        backgroundColor: active ? colors.primarySoft : colors.canvas,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}>
                    <Ionicons
                      name={opt === 'Studio NAS Sync' ? 'server-outline' : 'cloud-outline'}
                      size={18}
                      color={active ? colors.primary : colors.inkSecondary}
                    />
                    <Text style={[styles.destText, { color: colors.ink, fontFamily: fonts.bodyMedium }]}>
                      {opt}
                    </Text>
                    {active && <Ionicons name="checkmark-circle" size={18} color={colors.primary} />}
                  </Pressable>
                );
              })}
            </View>
          </View>

          <Pressable
            onPress={handleSave}
            style={[styles.saveBtn, { backgroundColor: colors.primary }]}>
            <Text style={[styles.saveBtnText, { fontFamily: fonts.bodySemiBold }]}>
              Save Changes
            </Text>
          </Pressable>

          <View style={styles.footer}>
            <BrandAttribution />
          </View>
        </View>
      </ScrollView>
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
  saveBtnText: { color: '#FFFFFF', fontSize: 15 },
  footer: { paddingTop: 10 },
});
