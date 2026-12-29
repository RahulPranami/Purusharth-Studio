import { Ionicons } from '@expo/vector-icons';
import { eventCodeSchema } from '@purusharth/shared';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { MaxContentWidth } from '@/constants/theme';
import { useStudio } from '@/context/studio-context';
import { INITIAL_EVENTS, JOINABLE_EVENT } from '@/data/mock-data';
import { useTheme } from '@/hooks/use-theme';

export default function JoinEventModal() {
  const { colors, fonts } = useTheme();
  const { joinEventByCode } = useStudio();
  const [code, setCode] = useState('OXSUB0');
  const [errorMsg, setErrorMsg] = useState('');
  const [qrHint, setQrHint] = useState('');

  const normalized = code.trim().toUpperCase();
  const preview =
    normalized === 'KANKU9' ? JOINABLE_EVENT : INITIAL_EVENTS[0];

  const handleJoin = () => {
    const parsed = eventCodeSchema.safeParse(code);
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Enter a valid 4–8 character Event Code.');
      return;
    }
    const joined = joinEventByCode(parsed.data);
    if (!joined) {
      setErrorMsg('Could not find an event matching that Event Code.');
      return;
    }
    setErrorMsg('');
    router.replace(`/(app)/event/${joined.id}`);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.backdrop}>
      <Pressable style={StyleSheet.absoluteFill} onPress={() => router.back()} />
      <View
        style={[
          styles.sheet,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}>
        <View style={[styles.handle, { backgroundColor: colors.borderStrong }]} />

        <View style={styles.header}>
          <Text style={[styles.title, { fontFamily: fonts.display }, { color: colors.ink }]}>Join an Event</Text>
          <Pressable onPress={() => router.back()} style={styles.closeBtn}>
            <Ionicons name="close" size={22} color={colors.ink} />
          </Pressable>
        </View>

        <Text style={[styles.desc, { fontFamily: fonts.body }, { color: colors.inkSecondary }]}>
          Enter the 6-character Event Code shared by the couple or Purusharth Studio.
        </Text>

        <View style={styles.fieldGroup}>
          <Text style={[styles.label, { fontFamily: fonts.bodySemiBold }, { color: colors.inkSecondary }]}>EVENT CODE</Text>
          <View
            style={[
              styles.inputRow,
              { backgroundColor: colors.surfaceLow, borderColor: colors.borderStrong },
            ]}>
            <TextInput
              value={code}
              onChangeText={(text) => {
                setCode(text.toUpperCase().slice(0, 8));
                if (errorMsg) setErrorMsg('');
              }}
              placeholder="OXSUB0"
              placeholderTextColor={colors.inkMuted}
              autoCapitalize="characters"
              style={[styles.input, { fontFamily: fonts.bodyBold }, { color: colors.ink }]}
            />
            <Pressable
              onPress={() => {
                setCode('KANKU9');
                setErrorMsg('');
              }}
              style={[
                styles.pasteBtn,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}>
              <Text style={[styles.pasteText, { fontFamily: fonts.bodySemiBold }, { color: colors.primary }]}>Sample</Text>
            </Pressable>
          </View>
          {errorMsg ? (
            <Text style={{ color: colors.danger, fontSize: 12, fontFamily: fonts.bodyMedium }}>
              {errorMsg}
            </Text>
          ) : null}
        </View>

        {/* Preview Card */}
        <View
          style={[
            styles.previewCard,
            { backgroundColor: colors.canvas, borderColor: colors.border },
          ]}>
          <Image source={{ uri: preview.avatarUrl }} style={styles.previewImg} contentFit="cover" />
          <View style={styles.previewMeta}>
            <Text style={[styles.previewTitle, { fontFamily: fonts.display }, { color: colors.ink }]}>{preview.title}</Text>
            <Text style={[styles.previewSub, { fontFamily: fonts.body }, { color: colors.inkSecondary }]}>
              {preview.date} · {preview.photoCount} Photos
            </Text>
          </View>
          <View style={[styles.accessBadge, { backgroundColor: colors.primarySoft }]}>
            <Text style={[styles.accessBadgeText, { fontFamily: fonts.bodySemiBold }, { color: colors.primary }]}>
              {preview.accessLabel}
            </Text>
          </View>
        </View>

        <View style={styles.dividerRow}>
          <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
          <Text style={[styles.dividerText, { fontFamily: fonts.body }, { color: colors.inkMuted }]}>or</Text>
          <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
        </View>

        <Pressable
          onPress={() =>
            setQrHint('Camera QR scanning activates in native EAS builds. Use Sample: KANKU9 above to test joining.')
          }
          style={[styles.qrBtn, { borderColor: colors.borderStrong }]}>
          <Ionicons name="qr-code-outline" size={18} color={colors.ink} />
          <Text style={[styles.qrBtnText, { fontFamily: fonts.bodyMedium }, { color: colors.ink }]}>Scan QR Code</Text>
        </Pressable>

        {qrHint ? (
          <Text style={{ color: colors.inkSecondary, fontSize: 12, textAlign: 'center', fontFamily: fonts.body }}>
            {qrHint}
          </Text>
        ) : null}

        <Pressable
          onPress={handleJoin}
          style={[styles.joinBtn, { backgroundColor: colors.primary }]}>
          <Text style={[styles.joinBtnText, { fontFamily: fonts.bodySemiBold }]}>Join Event</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(26, 22, 21, 0.48)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sheet: {
    width: '100%',
    maxWidth: MaxContentWidth,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 34,
    gap: 16,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 28,
    letterSpacing: -0.4,
  },
  closeBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  desc: {
    fontSize: 14,
    lineHeight: 21,
  },
  fieldGroup: {
    gap: 8,
  },
  label: {
    fontSize: 11,
    letterSpacing: 1.4,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingLeft: 14,
    paddingRight: 8,
    height: 54,
  },
  input: {
    flex: 1,
    fontSize: 18,
    letterSpacing: 4,
  },
  pasteBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  pasteText: {
    fontSize: 12.5,
  },
  previewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  previewImg: {
    width: 52,
    height: 52,
    borderRadius: 10,
  },
  previewMeta: {
    flex: 1,
    gap: 2,
  },
  previewTitle: {
    fontSize: 18,
  },
  previewSub: {
    fontSize: 12,
  },
  accessBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  accessBadgeText: {
    fontSize: 11,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dividerLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  dividerText: {
    fontSize: 12.5,
  },
  qrBtn: {
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  qrBtnText: {
    fontSize: 14.5,
  },
  joinBtn: {
    minHeight: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  joinBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
  },
});
