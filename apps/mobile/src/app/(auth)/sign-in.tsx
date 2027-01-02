import { Ionicons } from '@expo/vector-icons';
import * as AuthSession from 'expo-auth-session';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSupabaseAuth } from '@/context/auth-context';
import { useStudio } from '@/context/studio-context';
import { useTheme } from '@/hooks/use-theme';

WebBrowser.maybeCompleteAuthSession();

export default function SignInScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, fonts } = useTheme();
  const { refreshData } = useStudio();
  const { supabase, refreshSession } = useSupabaseAuth();

  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setError(null);
    if (!supabase) {
      setError('Supabase Auth is not configured. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.');
      return;
    }
    setBusy(true);
    try {
      const redirectTo = AuthSession.makeRedirectUri({
        scheme: 'purusharth',
        path: 'sso-callback',
      });
      const { data, error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          skipBrowserRedirect: true,
        },
      });
      if (oauthError) {
        setError(oauthError.message);
        return;
      }
      if (!data?.url) {
        setError('Could not launch Google sign-in.');
        return;
      }
      const res = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
      if (res.type === 'success' && res.url) {
        const parsedUrl = new URL(res.url);
        const code = parsedUrl.searchParams.get('code');
        if (code) {
          const { error: exError } = await supabase.auth.exchangeCodeForSession(code);
          if (exError) {
            setError(exError.message);
            return;
          }
          await refreshSession();
          await refreshData();
          router.replace('/(app)/(tabs)');
        }
      }
    } catch {
      setError('Google sign-in failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleSendOtp = async () => {
    setError(null);
    setInfo(null);
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !trimmed.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (!supabase) {
      setError('Supabase Auth is not configured. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.');
      return;
    }
    setBusy(true);
    try {
      const { error: otpError } = await supabase.auth.signInWithOtp({
        email: trimmed,
        options: { shouldCreateUser: true },
      });
      if (otpError) {
        setError(otpError.message);
        return;
      }
      setInfo(`Verification code sent to ${trimmed}.`);
      setStep('otp');
    } catch {
      setError('Could not send verification code. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async () => {
    setError(null);
    const token = otp.trim();
    if (token.length < 6) {
      setError('Enter the 6-digit code sent to your email.');
      return;
    }
    if (!supabase) {
      setError('Supabase Auth is not configured.');
      return;
    }
    setBusy(true);
    try {
      const { error: verifyError } = await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token,
        type: 'email',
      });
      if (verifyError) {
        setError(verifyError.message);
        return;
      }
      await refreshSession();
      await refreshData();
      router.replace('/(app)/(tabs)');
    } catch {
      setError('Invalid verification code. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.root, { backgroundColor: colors.canvas }]}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: Math.max(insets.top + 28, 48), paddingBottom: Math.max(insets.bottom + 24, 32) },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brandRow}>
          <Image
            source={require('@/assets/images/icon.png')}
            style={[styles.logo, { borderColor: colors.border }]}
            contentFit="cover"
          />
          <View>
            <Text style={[styles.brandEyebrow, { color: colors.primary, fontFamily: fonts.bodySemiBold }]}>
              RAJKOT · GUJARAT
            </Text>
            <Text style={[styles.brandTitle, { color: colors.ink, fontFamily: fonts.display }]}>
              Purusharth Studio
            </Text>
          </View>
        </View>

        <View style={styles.headerBlock}>
          <Text style={[styles.heading, { color: colors.ink, fontFamily: fonts.display }]}>
            {step === 'email' ? 'Open your private gallery' : 'Enter verification code'}
          </Text>
          <Text style={[styles.subheading, { color: colors.inkSecondary, fontFamily: fonts.body }]}>
            {step === 'email'
              ? 'Continue with Google or receive a one-time code by email.'
              : `We sent a 6-digit code to ${email.trim().toLowerCase()}.`}
          </Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Pressable
            onPress={handleGoogleSignIn}
            disabled={busy}
            style={({ pressed }) => [
              styles.googleBtn,
              { backgroundColor: colors.canvas, borderColor: colors.borderStrong },
              pressed && styles.btnPressed,
              busy && styles.btnDisabled,
            ]}
          >
            <View style={styles.googleCircle}>
              <Text style={styles.googleG}>G</Text>
            </View>
            <Text style={[styles.googleBtnText, { color: colors.ink, fontFamily: fonts.bodySemiBold }]}>
              Continue with Google
            </Text>
          </Pressable>

          <View style={styles.dividerRow}>
            <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
            <Text style={[styles.dividerText, { color: colors.inkMuted, fontFamily: fonts.bodyMedium }]}>
              OR EMAIL CODE
            </Text>
            <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
          </View>

          {step === 'email' ? (
            <View style={styles.formGap}>
              <Text style={[styles.label, { color: colors.inkSecondary, fontFamily: fonts.bodySemiBold }]}>
                EMAIL ADDRESS
              </Text>
              <TextInput
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  if (error) setError(null);
                }}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="you@example.com"
                placeholderTextColor={colors.inkMuted}
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.canvas,
                    borderColor: colors.borderStrong,
                    color: colors.ink,
                    fontFamily: fonts.body,
                  },
                ]}
              />

              {error ? (
                <Text style={[styles.errorText, { color: colors.danger, fontFamily: fonts.bodyMedium }]}>
                  {error}
                </Text>
              ) : null}

              <Pressable
                onPress={handleSendOtp}
                disabled={busy}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  { backgroundColor: colors.primary },
                  pressed && styles.btnPressed,
                  busy && styles.btnDisabled,
                ]}
              >
                {busy ? (
                  <ActivityIndicator size="small" color={colors.onPrimary} />
                ) : (
                  <Text style={[styles.primaryBtnText, { color: colors.onPrimary, fontFamily: fonts.bodySemiBold }]}>
                    Send verification code
                  </Text>
                )}
              </Pressable>
            </View>
          ) : (
            <View style={styles.formGap}>
              {info ? (
                <View style={[styles.infoBox, { backgroundColor: colors.successBg, borderColor: colors.border }]}>
                  <Ionicons name="checkmark-circle" size={16} color={colors.success} />
                  <Text style={[styles.infoText, { color: colors.success, fontFamily: fonts.bodyMedium }]}>
                    {info}
                  </Text>
                </View>
              ) : null}

              <Text style={[styles.label, { color: colors.inkSecondary, fontFamily: fonts.bodySemiBold }]}>
                6-DIGIT CODE
              </Text>
              <TextInput
                value={otp}
                onChangeText={(text) => {
                  setOtp(text.replace(/\D/g, ''));
                  if (error) setError(null);
                }}
                keyboardType="number-pad"
                maxLength={8}
                placeholder="123456"
                placeholderTextColor={colors.inkMuted}
                style={[
                  styles.otpInput,
                  {
                    backgroundColor: colors.canvas,
                    borderColor: colors.borderStrong,
                    color: colors.ink,
                    fontFamily: fonts.bodyBold,
                  },
                ]}
              />

              {error ? (
                <Text style={[styles.errorText, { color: colors.danger, fontFamily: fonts.bodyMedium }]}>
                  {error}
                </Text>
              ) : null}

              <Pressable
                onPress={handleVerifyOtp}
                disabled={busy}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  { backgroundColor: colors.primary },
                  pressed && styles.btnPressed,
                  busy && styles.btnDisabled,
                ]}
              >
                {busy ? (
                  <ActivityIndicator size="small" color={colors.onPrimary} />
                ) : (
                  <Text style={[styles.primaryBtnText, { color: colors.onPrimary, fontFamily: fonts.bodySemiBold }]}>
                    Verify & continue
                  </Text>
                )}
              </Pressable>

              <Pressable
                onPress={() => {
                  setStep('email');
                  setOtp('');
                  setError(null);
                }}
                style={styles.changeEmailBtn}
              >
                <Text style={[styles.changeEmailText, { color: colors.inkSecondary, fontFamily: fonts.bodyMedium }]}>
                  Use a different email address
                </Text>
              </Pressable>
            </View>
          )}
        </View>

        <Text style={[styles.footerText, { color: colors.inkMuted, fontFamily: fonts.body }]}>
          Secured with Supabase Auth · Purusharth Studio
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 22, justifyContent: 'center', gap: 22 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logo: { width: 46, height: 46, borderRadius: 23, borderWidth: 1 },
  brandEyebrow: { fontSize: 10, letterSpacing: 1.8 },
  brandTitle: { fontSize: 22, letterSpacing: -0.4 },
  headerBlock: { gap: 6 },
  heading: { fontSize: 28, letterSpacing: -0.6 },
  subheading: { fontSize: 14, lineHeight: 20 },
  card: { borderWidth: 1, borderRadius: 22, padding: 20, gap: 16 },
  googleBtn: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  googleCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    // Fixed light chip backing for official dark Google "G" mark contrast in both themes.
    backgroundColor: '#F2EEE8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleG: { color: '#1A1615', fontWeight: '700', fontSize: 13, lineHeight: 15 },
  googleBtnText: { fontSize: 14 },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dividerLine: { flex: 1, height: StyleSheet.hairlineWidth },
  dividerText: { fontSize: 10, letterSpacing: 1.4 },
  formGap: { gap: 10 },
  label: { fontSize: 11, letterSpacing: 1.2 },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  otpInput: {
    minHeight: 52,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    fontSize: 22,
    letterSpacing: 10,
    textAlign: 'center',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  infoText: { flex: 1, fontSize: 12 },
  errorText: { fontSize: 12 },
  primaryBtn: {
    minHeight: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  primaryBtnText: { fontSize: 15 },
  btnPressed: { opacity: 0.88, transform: [{ scale: 0.99 }] },
  btnDisabled: { opacity: 0.6 },
  changeEmailBtn: { alignItems: 'center', paddingVertical: 6 },
  changeEmailText: { fontSize: 13 },
  footerText: { textAlign: 'center', fontSize: 11 },
});
