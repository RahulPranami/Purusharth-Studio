import { useSignIn, useSignUp } from '@clerk/expo';
import { useSSO } from '@clerk/expo/experimental';
import { Ionicons } from '@expo/vector-icons';
import * as AuthSession from 'expo-auth-session';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandAttribution, StudioLogo } from '@/components/brand-mark';
import { brand, MaxContentWidth, Shadows } from '@/constants/theme';
import { ONBOARDING_HERO_IMAGE } from '@/data/mock-data';
import { useTheme } from '@/hooks/use-theme';

function GoogleMark() {
  return (
    <View style={styles.googleCircle}>
      <Text style={styles.googleG}>G</Text>
    </View>
  );
}

type AuthStep = 'email' | 'code';
type AuthFlowMode = 'sign-in' | 'sign-up';

function extractErrorMessage(err: unknown, fallback: string): string {
  if (!err) return fallback;
  if (typeof err === 'string') return err;
  if (typeof err === 'object') {
    const record = err as {
      longMessage?: string;
      message?: string;
      errors?: Array<{ longMessage?: string; message?: string }>;
    };
    if (record.errors?.[0]?.longMessage) return record.errors[0].longMessage;
    if (record.errors?.[0]?.message) return record.errors[0].message;
    if (record.longMessage) return record.longMessage;
    if (record.message) return record.message;
  }
  return fallback;
}

function isAccountNotFoundError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const record = err as { code?: string; errors?: Array<{ code?: string }>; message?: string };
  const code = record.code || record.errors?.[0]?.code || '';
  const message = (record.message || '').toLowerCase();
  return (
    code === 'form_identifier_not_found' ||
    code === 'identifier_not_found' ||
    message.includes("couldn't find your account") ||
    message.includes('not found')
  );
}

export default function SignInScreen() {
  const { signIn } = useSignIn();
  const { signUp } = useSignUp();
  const { startSSOFlow } = useSSO();
  const { colors, fonts } = useTheme();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const [step, setStep] = useState<AuthStep>('email');
  const [flowMode, setFlowMode] = useState<AuthFlowMode>('sign-in');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [isEmailLoading, setIsEmailLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const heroHeight = Math.max(250, Math.min(340, Math.round(height * 0.36)));

  useEffect(() => {
    if (Platform.OS === 'android') {
      void WebBrowser.warmUpAsync();
      return () => {
        void WebBrowser.coolDownAsync();
      };
    }
  }, []);

  const handleSendCode = async () => {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !trimmed.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    setErrorMessage(null);
    setInfoMessage(null);
    setIsEmailLoading(true);

    try {
      // Try sign-in first (existing account)
      const signInRes = await signIn.emailCode.sendCode({ emailAddress: trimmed });
      if (!signInRes.error) {
        setFlowMode('sign-in');
        setStep('code');
        setInfoMessage(`We sent a 6-digit code to ${trimmed}.`);
        return;
      }

      // If no account exists yet, automatically switch to sign-up (combined flow)
      if (isAccountNotFoundError(signInRes.error)) {
        const createRes = await signUp.create({ emailAddress: trimmed });
        if (createRes.error) {
          setErrorMessage(extractErrorMessage(createRes.error, 'Could not start sign-up.'));
          return;
        }
        const sendRes = await signUp.verifications.sendEmailCode();
        if (sendRes.error) {
          setErrorMessage(extractErrorMessage(sendRes.error, 'Could not send verification code.'));
          return;
        }
        setFlowMode('sign-up');
        setStep('code');
        setInfoMessage(`New guest account created — check ${trimmed} for your 6-digit code.`);
        return;
      }

      setErrorMessage(extractErrorMessage(signInRes.error, 'Could not send verification code.'));
    } catch (err) {
      setErrorMessage(extractErrorMessage(err, 'Could not send verification code.'));
    } finally {
      setIsEmailLoading(false);
    }
  };

  const handleVerifyCode = async () => {
    const digits = code.replace(/\D/g, '').trim();
    if (digits.length < 6) {
      setErrorMessage('Please enter the 6-digit code from your email.');
      return;
    }

    setErrorMessage(null);
    setInfoMessage(null);
    setIsEmailLoading(true);

    try {
      if (flowMode === 'sign-in') {
        const verifyRes = await signIn.emailCode.verifyCode({ code: digits });
        if (verifyRes.error) {
          setErrorMessage(extractErrorMessage(verifyRes.error, 'Invalid or expired code.'));
          return;
        }
        if (signIn.status === 'complete') {
          const finalizeRes = await signIn.finalize();
          if (finalizeRes.error) {
            setErrorMessage(extractErrorMessage(finalizeRes.error, 'Could not finish sign-in.'));
            return;
          }
          router.replace('/(app)/(tabs)');
          return;
        }
        setErrorMessage('Additional verification is required. Please try signing in again.');
      } else {
        const verifyRes = await signUp.verifications.verifyEmailCode({ code: digits });
        if (verifyRes.error) {
          setErrorMessage(extractErrorMessage(verifyRes.error, 'Invalid or expired code.'));
          return;
        }
        if (signUp.status === 'complete') {
          const finalizeRes = await signUp.finalize();
          if (finalizeRes.error) {
            setErrorMessage(extractErrorMessage(finalizeRes.error, 'Could not finish sign-up.'));
            return;
          }
          router.replace('/(app)/(tabs)');
          return;
        }
        const missing = signUp.missingFields?.join(', ');
        setErrorMessage(
          missing
            ? `Additional fields required: ${missing}.`
            : 'Please complete verification and try again.'
        );
      }
    } catch (err) {
      setErrorMessage(extractErrorMessage(err, 'Verification failed. Please try again.'));
    } finally {
      setIsEmailLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (isGoogleLoading || isEmailLoading) return;
    setErrorMessage(null);
    setInfoMessage(null);
    setIsGoogleLoading(true);

    try {
      const redirectUrl = AuthSession.makeRedirectUri({ path: 'sso-callback' });
      const { createdSessionId, signUp: ssoSignUp, authSessionResult } =
        await startSSOFlow({
          strategy: 'oauth_google',
          redirectUrl,
          oidcPrompt: 'select_account',
          authSessionOptions: { showInRecents: false },
        });

      if (createdSessionId) {
        router.replace('/(app)/(tabs)');
        return;
      }

      if (ssoSignUp?.status === 'missing_requirements') {
        setErrorMessage(
          'Your Google account needs an additional required field before continuing.'
        );
        return;
      }

      if (
        authSessionResult &&
        authSessionResult.type !== 'success' &&
        authSessionResult.type !== 'cancel' &&
        authSessionResult.type !== 'dismiss'
      ) {
        setErrorMessage(
          `Google didn't return to the app (${redirectUrl}). Use Email Code above, or add this URL in Clerk Dashboard → Redirect URLs.`
        );
      } else if (authSessionResult?.type === 'success' && !createdSessionId) {
        setErrorMessage(
          `Redirect returned without a session. Add "${redirectUrl}" to Clerk Dashboard → Developers → Redirect URLs, or sign in with Email Code above.`
        );
      }
    } catch (err) {
      setErrorMessage(
        extractErrorMessage(
          err,
          'Could not complete Google Sign-In. Please use Email Code above or try again.'
        )
      );
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const resetToEmail = () => {
    setStep('email');
    setCode('');
    setErrorMessage(null);
    setInfoMessage(null);
  };

  return (
    <KeyboardAvoidingView
      style={[styles.outer, { backgroundColor: colors.canvas }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        bounces={false}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        <View style={[styles.container, { backgroundColor: colors.surface }]}>
          {/* 1. Purusharth Studio Editorial Hero */}
          <View style={[styles.hero, { height: heroHeight, backgroundColor: colors.ink }]}>
            <Image
              source={{ uri: ONBOARDING_HERO_IMAGE }}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              transition={300}
            />
            <LinearGradient
              colors={['rgba(26,22,21,0.28)', 'rgba(26,22,21,0.45)', 'rgba(26,22,21,0.92)']}
              locations={[0, 0.48, 1]}
              style={StyleSheet.absoluteFill}
            />

            <View
              style={[
                styles.heroContent,
                { paddingTop: Math.max(insets.top + 14, 24) },
              ]}>
              <View style={styles.logoRing}>
                <StudioLogo size={64} />
              </View>
              <View style={styles.heroText}>
                <Text style={[styles.heroBrand, { fontFamily: fonts.display }]}>
                  {brand.name}
                </Text>
                <Text style={[styles.heroTagline, { fontFamily: fonts.bodyMedium }]}>
                  {brand.tagline.toUpperCase()}
                </Text>
                <Text style={[styles.heroSubtitle, { fontFamily: fonts.body }]}>
                  Timeless wedding &amp; event photography archives
                </Text>
              </View>
            </View>
          </View>

          {/* 2. Elevated Sign-In Sheet */}
          <View
            style={[
              styles.sheet,
              Shadows.card,
              {
                backgroundColor: colors.surface,
                paddingBottom: Math.max(insets.bottom + 18, 28),
              },
            ]}>
            <View style={styles.sheetTop}>
              <View style={[styles.handle, { backgroundColor: colors.borderStrong }]} />

              <View style={styles.copyBlock}>
                <Text style={[styles.heading, { color: colors.ink, fontFamily: fonts.display }]}>
                  {step === 'email' ? 'Welcome to your gallery' : 'Check your email'}
                </Text>
                <Text
                  style={[styles.subtext, { color: colors.inkSecondary, fontFamily: fonts.body }]}>
                  {step === 'email'
                    ? 'Sign in with a 6-digit email code or continue with Google.'
                    : `Enter the 6-digit verification code sent to ${email.trim().toLowerCase()}.`}
                </Text>
              </View>

              {infoMessage && (
                <View style={[styles.infoBox, { backgroundColor: colors.successBg }]}>
                  <Ionicons name="checkmark-circle-outline" size={16} color={colors.success} />
                  <Text style={[styles.infoText, { color: colors.success, fontFamily: fonts.bodyMedium }]}>
                    {infoMessage}
                  </Text>
                </View>
              )}

              {errorMessage && (
                <View style={[styles.errorBox, { backgroundColor: colors.dangerBg }]}>
                  <Ionicons name="alert-circle-outline" size={16} color={colors.danger} />
                  <Text style={[styles.errorText, { color: colors.danger, fontFamily: fonts.bodyMedium }]}>
                    {errorMessage}
                  </Text>
                </View>
              )}

              {/* Email OTP Form (works directly inside Expo Go & all platforms) */}
              {step === 'email' ? (
                <View style={styles.formBlock}>
                  <Text
                    style={[
                      styles.inputLabel,
                      { color: colors.inkSecondary, fontFamily: fonts.bodySemiBold },
                    ]}>
                    EMAIL ADDRESS
                  </Text>
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder="you@example.com"
                    placeholderTextColor={colors.inkMuted}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                    autoComplete="email"
                    returnKeyType="send"
                    onSubmitEditing={handleSendCode}
                    style={[
                      styles.input,
                      {
                        color: colors.ink,
                        backgroundColor: colors.canvas,
                        borderColor: colors.borderStrong,
                        fontFamily: fonts.bodyMedium,
                      },
                    ]}
                  />

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Continue with Email"
                    disabled={isEmailLoading || isGoogleLoading}
                    onPress={handleSendCode}
                    style={({ pressed }) => [
                      styles.primaryBtn,
                      { backgroundColor: colors.primary },
                      pressed && !isEmailLoading && styles.btnPressed,
                      (isEmailLoading || isGoogleLoading) && styles.btnDisabled,
                    ]}>
                    {isEmailLoading ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Ionicons name="mail-outline" size={18} color="#FFFFFF" />
                    )}
                    <Text style={[styles.primaryBtnText, { fontFamily: fonts.bodySemiBold }]}>
                      {isEmailLoading ? 'Sending code...' : 'Continue with Email'}
                    </Text>
                  </Pressable>
                </View>
              ) : (
                <View style={styles.formBlock}>
                  <Text
                    style={[
                      styles.inputLabel,
                      { color: colors.inkSecondary, fontFamily: fonts.bodySemiBold },
                    ]}>
                    VERIFICATION CODE
                  </Text>
                  <TextInput
                    value={code}
                    onChangeText={(text) => setCode(text.replace(/\D/g, '').slice(0, 6))}
                    placeholder="123456"
                    placeholderTextColor={colors.inkMuted}
                    keyboardType="number-pad"
                    autoComplete="one-time-code"
                    returnKeyType="done"
                    onSubmitEditing={handleVerifyCode}
                    style={[
                      styles.codeInput,
                      {
                        color: colors.ink,
                        backgroundColor: colors.canvas,
                        borderColor: colors.borderStrong,
                        fontFamily: fonts.bodyBold,
                      },
                    ]}
                  />

                  <Pressable
                    accessibilityRole="button"
                    disabled={isEmailLoading}
                    onPress={handleVerifyCode}
                    style={({ pressed }) => [
                      styles.primaryBtn,
                      { backgroundColor: colors.primary },
                      pressed && !isEmailLoading && styles.btnPressed,
                      isEmailLoading && styles.btnDisabled,
                    ]}>
                    {isEmailLoading ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Ionicons name="checkmark-circle-outline" size={18} color="#FFFFFF" />
                    )}
                    <Text style={[styles.primaryBtnText, { fontFamily: fonts.bodySemiBold }]}>
                      {isEmailLoading ? 'Verifying...' : 'Verify & Sign In'}
                    </Text>
                  </Pressable>

                  <View style={styles.codeActions}>
                    <Pressable onPress={resetToEmail}>
                      <Text
                        style={[
                          styles.linkAction,
                          { color: colors.inkSecondary, fontFamily: fonts.bodyMedium },
                        ]}>
                        Change email
                      </Text>
                    </Pressable>
                    <Pressable onPress={handleSendCode} disabled={isEmailLoading}>
                      <Text
                        style={[
                          styles.linkAction,
                          { color: colors.primary, fontFamily: fonts.bodySemiBold },
                        ]}>
                        Resend code
                      </Text>
                    </Pressable>
                  </View>
                </View>
              )}

              {/* Divider + Google OAuth Option */}
              {step === 'email' && (
                <>
                  <View style={styles.dividerRow}>
                    <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
                    <Text
                      style={[
                        styles.dividerText,
                        { color: colors.inkMuted, fontFamily: fonts.bodyMedium },
                      ]}>
                      OR
                    </Text>
                    <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
                  </View>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Continue with Google"
                    disabled={isGoogleLoading || isEmailLoading}
                    onPress={handleGoogleSignIn}
                    style={({ pressed }) => [
                      styles.googleBtn,
                      {
                        borderColor: colors.borderStrong,
                        backgroundColor: colors.surface,
                      },
                      pressed && !isGoogleLoading && { backgroundColor: colors.surfaceLow },
                      (isGoogleLoading || isEmailLoading) && styles.btnDisabled,
                    ]}>
                    {isGoogleLoading ? (
                      <ActivityIndicator size="small" color={colors.primary} />
                    ) : (
                      <GoogleMark />
                    )}
                    <Text
                      style={[
                        styles.googleBtnText,
                        { color: colors.ink, fontFamily: fonts.bodySemiBold },
                      ]}>
                      {isGoogleLoading ? 'Opening Google...' : 'Continue with Google'}
                    </Text>
                  </Pressable>

                  <Text
                    style={[
                      styles.helperNote,
                      { color: colors.inkMuted, fontFamily: fonts.body },
                    ]}>
                    On Expo Go, Email Code signs you in directly inside the app without needing a
                    browser redirect.
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Browse public portfolio without signing in"
                    onPress={() => router.replace('/(app)/(tabs)')}
                    style={{ alignSelf: 'center', paddingVertical: 8, paddingHorizontal: 12 }}>
                    <Text
                      style={{
                        color: colors.primary,
                        fontFamily: fonts.bodySemiBold,
                        fontSize: 13.5,
                      }}>
                      Browse Public Portfolio →
                    </Text>
                  </Pressable>
                </>
              )}

              {/* Required mount point for Clerk bot protection on custom sign-up screens */}
              <View nativeID="clerk-captcha" />
            </View>

            <View style={styles.footer}>
              <BrandAttribution variant="delivered" />
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  outer: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
  },
  container: {
    flex: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
  },
  hero: {
    width: '100%',
    position: 'relative',
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  heroContent: {
    paddingHorizontal: 24,
    paddingBottom: 42,
    alignItems: 'center',
    gap: 12,
  },
  logoRing: {
    padding: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(248, 246, 241, 0.28)',
    borderWidth: 1,
    borderColor: 'rgba(248, 246, 241, 0.5)',
  },
  heroText: {
    alignItems: 'center',
    gap: 4,
  },
  heroBrand: {
    fontSize: 32,
    color: '#FFFFFF',
    letterSpacing: -0.6,
    textAlign: 'center',
  },
  heroTagline: {
    fontSize: 11,
    letterSpacing: 2,
    color: 'rgba(248, 246, 241, 0.9)',
  },
  heroSubtitle: {
    fontSize: 13.5,
    color: 'rgba(248, 246, 241, 0.82)',
    textAlign: 'center',
    marginTop: 2,
  },
  sheet: {
    flex: 1,
    marginTop: -22,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 24,
    paddingTop: 14,
    justifyContent: 'space-between',
    minHeight: 420,
  },
  sheetTop: {
    gap: 15,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 2,
  },
  copyBlock: {
    gap: 6,
  },
  heading: {
    fontSize: 26,
    letterSpacing: -0.4,
    lineHeight: 31,
  },
  subtext: {
    fontSize: 14,
    lineHeight: 21,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    borderRadius: 12,
    padding: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    borderRadius: 12,
    padding: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
  },
  formBlock: {
    gap: 10,
  },
  inputLabel: {
    fontSize: 11,
    letterSpacing: 1.3,
  },
  input: {
    height: 50,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  codeInput: {
    height: 54,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 22,
    letterSpacing: 10,
    textAlign: 'center',
  },
  primaryBtn: {
    minHeight: 50,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 2,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    letterSpacing: 0.2,
  },
  codeActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 4,
  },
  linkAction: {
    fontSize: 13.5,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 2,
  },
  dividerLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  dividerText: {
    fontSize: 11,
    letterSpacing: 1.4,
  },
  googleBtn: {
    minHeight: 50,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  googleCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#F2EEE8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleG: {
    color: '#1A1615',
    fontWeight: '700',
    fontSize: 13,
    lineHeight: 15,
  },
  googleBtnText: {
    fontSize: 14.5,
  },
  helperNote: {
    fontSize: 11.5,
    lineHeight: 17,
    textAlign: 'center',
  },
  btnPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
  btnDisabled: {
    opacity: 0.7,
  },
  footer: {
    paddingTop: 20,
  },
});
