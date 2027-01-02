import { Ionicons } from '@expo/vector-icons';
import { eventCodeSchema } from '@purusharth/shared';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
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

import { MaxContentWidth } from '@/constants/theme';
import { useStudio } from '@/context/studio-context';
import { useTheme } from '@/hooks/use-theme';

function extractCodeFromQr(raw: string): string {
  const trimmed = raw.trim();
  const codeMatch = trimmed.match(/[?&]code=([A-Za-z0-9]{4,8})/i);
  if (codeMatch?.[1]) return codeMatch[1].toUpperCase();
  const slugCodeMatch = trimmed.match(/^[A-Za-z0-9]{4,8}$/);
  if (slugCodeMatch) return trimmed.toUpperCase();
  return trimmed.toUpperCase().slice(0, 8);
}

export default function JoinEventModal() {
  const { colors, fonts } = useTheme();
  const { joinEventByCode } = useStudio();
  const [permission, requestPermission] = useCameraPermissions();
  const [code, setCode] = useState('');
  const [joining, setJoining] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannedOnce, setScannedOnce] = useState(false);

  const submitCode = async (raw: string) => {
    if (joining) return;
    const parsed = eventCodeSchema.safeParse(raw);
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Enter a valid 4–8 character Event Code.');
      return;
    }
    setJoining(true);
    try {
      const joined = await joinEventByCode(parsed.data);
      if (!joined) {
        setErrorMsg('Could not find an event matching that Event Code.');
        setScannedOnce(false);
        return;
      }
      setErrorMsg('');
      router.replace(`/(app)/event/${joined.id}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to join event. Please try again.');
      setScannedOnce(false);
    } finally {
      setJoining(false);
    }
  };

  const handleOpenScanner = async () => {
    setErrorMsg('');
    if (!permission?.granted) {
      const res = await requestPermission();
      if (!res.granted) {
        setErrorMsg('Camera permission is required to scan an event QR code.');
        return;
      }
    }
    setScannedOnce(false);
    setScannerOpen(true);
  };

  return (
    <KeyboardAvoidingView
      behavior="padding"
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 12}
      style={styles.backdrop}>
      <Pressable style={StyleSheet.absoluteFill} onPress={() => router.back()} />
      <ScrollView
        bounces={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollSheetWrap}
        style={styles.scrollSheet}>
        <View
          style={[
            styles.sheet,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          <View style={[styles.handle, { backgroundColor: colors.borderStrong }]} />

          <View style={styles.header}>
            <Text style={[styles.title, { fontFamily: fonts.display }, { color: colors.ink }]}>
              Join an Event
            </Text>
            <Pressable onPress={() => router.back()} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={colors.ink} />
            </Pressable>
          </View>

          <Text style={[styles.desc, { fontFamily: fonts.body }, { color: colors.inkSecondary }]}>
            Enter the Event Code shared by the couple or Purusharth Studio, or scan the QR pass.
          </Text>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { fontFamily: fonts.bodySemiBold }, { color: colors.inkSecondary }]}>
              EVENT CODE
            </Text>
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
                placeholder="Enter Event Code"
                placeholderTextColor={colors.inkMuted}
                autoCapitalize="characters"
                returnKeyType="go"
                onSubmitEditing={() => void submitCode(code)}
                style={[styles.input, { fontFamily: fonts.bodyBold }, { color: colors.ink }]}
              />
            </View>
            {errorMsg ? (
              <Text style={{ color: colors.danger, fontSize: 12, fontFamily: fonts.bodyMedium }}>
                {errorMsg}
              </Text>
            ) : null}
          </View>

          <View style={styles.dividerRow}>
            <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
            <Text style={[styles.dividerText, { fontFamily: fonts.body }, { color: colors.inkMuted }]}>
              or
            </Text>
            <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
          </View>

          <Pressable
            onPress={() => void handleOpenScanner()}
            style={[styles.qrBtn, { borderColor: colors.borderStrong }]}>
            <Ionicons name="qr-code-outline" size={18} color={colors.ink} />
            <Text style={[styles.qrBtnText, { fontFamily: fonts.bodyMedium }, { color: colors.ink }]}>
              Scan QR Code
            </Text>
          </Pressable>

          <Pressable
            onPress={() => void submitCode(code)}
            disabled={joining}
            style={[styles.joinBtn, { backgroundColor: colors.primary }]}>
            <Text style={[styles.joinBtnText, { fontFamily: fonts.bodySemiBold, color: colors.onPrimary }]}>
              {joining ? 'Joining…' : 'Join Event'}
            </Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* Fullscreen QR Scanner Modal */}
      <Modal
        visible={scannerOpen}
        animationType="fade"
        presentationStyle="fullScreen"
        onRequestClose={() => setScannerOpen(false)}>
        <View style={{ flex: 1, backgroundColor: colors.lightboxBg }}>
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={({ data }) => {
              if (scannedOnce || !data) return;
              setScannedOnce(true);
              const extracted = extractCodeFromQr(data);
              setCode(extracted);
              setScannerOpen(false);
              void submitCode(extracted);
            }}
          />
          <SafeAreaView style={{ flex: 1, justifyContent: 'space-between', padding: 20 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: fonts.display, fontSize: 22, color: colors.lightboxInk }}>
                Scan Event QR
              </Text>
              <Pressable
                onPress={() => setScannerOpen(false)}
                style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(26,22,21,0.6)', alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="close" size={22} color={colors.lightboxInk} />
              </Pressable>
            </View>

            <View style={{ alignItems: 'center', gap: 16 }}>
              <View style={[styles.viewfinderBox, { width: 240, height: 240, borderColor: colors.lightboxInk }]} />
              <Text style={{ color: colors.lightboxInk, fontSize: 13.5, textAlign: 'center', fontFamily: fonts.bodyMedium }}>
                Point your camera at the Purusharth Studio event QR pass
              </Text>
            </View>

            <Pressable
              onPress={() => setScannerOpen(false)}
              style={{
                height: 48,
                borderRadius: 999,
                backgroundColor: 'rgba(26,22,21,0.72)',
                borderWidth: 1,
                borderColor: colors.lightboxBorder,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Text style={{ color: colors.lightboxInk, fontFamily: fonts.bodySemiBold, fontSize: 14 }}>
                Enter Event Code Manually
              </Text>
            </Pressable>
          </SafeAreaView>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(26, 22, 21, 0.48)',
    justifyContent: 'flex-end',
  },
  scrollSheet: {
    width: '100%',
  },
  scrollSheetWrap: {
    flexGrow: 1,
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
    fontSize: 24,
    letterSpacing: -0.3,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  desc: {
    fontSize: 13.5,
    lineHeight: 19,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontSize: 10.5,
    letterSpacing: 1.2,
  },
  inputRow: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 50,
    justifyContent: 'center',
  },
  input: {
    fontSize: 16,
    letterSpacing: 1.5,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    fontSize: 12,
  },
  qrBtn: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  qrBtnText: {
    fontSize: 13.5,
  },
  joinBtn: {
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  joinBtnText: {
    fontSize: 14.5,
  },
  cameraBox: {
    height: 280,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    position: 'relative',
  },
  viewfinderOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(26, 22, 21, 0.25)',
  },
  viewfinderBox: {
    width: 190,
    height: 190,
    borderRadius: 20,
    borderWidth: 2.5,
    backgroundColor: 'transparent',
  },
});
