import { useSignIn, useSignUp } from '@clerk/expo';
import { useSSO } from '@clerk/expo/experimental';
import { Ionicons } from '@expo/vector-icons';
import * as AuthSession from 'expo-auth-session';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as WebBrowser from 'expo-web-browser';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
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
import { brand, MaxContentWidth, ThemeColors } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

function GoogleMark() {
  return (
    <View style={styles.googleCircle}>
      <Text style={styles.googleG}>G</Text>
    </View>
  );
}

type AuthStep = 'form' | 'code';
type AuthTab = 'sign-in' | 'sign-up';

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

function OtpSixBoxes({
  digits,
  onChange,
  disabled,
  onComplete,
  colors,
  fonts,
}: {
  digits: string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
  onComplete: (code: string) => void;
  colors: ReturnType<typeof useTheme>['colors'];
  fonts: ReturnType<typeof useTheme>['fonts'];
}) {
  const inputRefs = useRef<Array<ComponentRef<typeof TextInput> | null>>([]);
  const [focused, setFocused] = useState<number | null>(null);

  const handleChange = (index: number, raw: string) => {
    const clean = raw.replace(/\D/g, '');
    const next = [...digits];

    if (!clean) {
      next[index] = '';
      onChange(next);
      return;
    }

    if (clean.length > 1) {
      clean
        .slice(0, 6 - index)
        .split('')
        .forEach((d, offset) => {
          next[index + offset] = d;
        });
      onChange(next);
      inputRefs.current[Math.min(5, index + clean.length)]?.focus();
      const joined = next.join('');
      if (joined.length === 6) onComplete(joined);
      return;
    }

    next[index] = clean[0];
    onChange(next);
    if (index < 5) inputRefs.current[index + 1]?.focus();
    const joined = next.join('');
    if (joined.length === 6) onComplete(joined);
  };

  const handleKeyPress = (index: number, key: string) => {
    if (key === 'Backspace' && !digits[index] && index > 0) {
      const next = [...digits];
      next[index - 1] = '';
      onChange(next);
      inputRefs.current[index - 1]?.focus();
    }
  };

  return (
    <View style={styles.otpRow}>
      {Array.from({ length: 6 }).map((_, idx) => {
        const isActive = focused === idx || Boolean(digits[idx]);
        return (
          <TextInput
            key={idx}
            ref={(el) => {
              inputRefs.current[idx] = el;
            }}
            value={digits[idx]}
            editable={!disabled}
            onFocus={() => setFocused(idx)}
            onBlur={() => setFocused(null)}
            onChangeText={(text) => handleChange(idx, text)}
            onKeyPress={({ nativeEvent }) => handleKeyPress(idx, nativeEvent.key)}
            keyboardType="number-pad"
            autoComplete={idx === 0 ? 'one-time-code' : 'off'}
            maxLength={6}
            selectTextOnFocus
            accessibilityLabel={`Digit ${idx + 1}`}
            style={[
              styles.otpBox,
              {
                color: colors.ink,
                backgroundColor: colors.surface,
                borderColor: isActive ? colors.primary : colors.borderStrong,
                borderWidth: isActive ? 1.5 : 1,
                fontFamily: fonts.bodyBold,
              },
            ]}
          />
        );
      })}
    </View>
  );
}

export default function SignInScreen() {
  const { signIn } = useSignIn();
  const { signUp } = useSignUp();
  const { startSSOFlow } = useSSO();
  const { fonts } = useTheme();
  const colors = ThemeColors.light;
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const [tab, setTab] = useState<AuthTab>('sign-in');
  const [step, setStep] = useState<AuthStep>('form');
  const [flowMode, setFlowMode] = useState<AuthTab>('sign-in');
  const [usePasswordSignIn, setUsePasswordSignIn] = useState(false);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [resendIn, setResendIn] = useState(0);

  const [isEmailLoading, setIsEmailLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const heroHeight = Math.max(210, Math.min(280, Math.round(height * 0.30)));

  useEffect(() => {
    if (Platform.OS === 'android') {
      void WebBrowser.warmUpAsync();
      return () => {
        void WebBrowser.coolDownAsync();
      };
    }
  }, []);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const switchTab = (next: AuthTab) => {
    setTab(next);
    setFlowMode(next);
    setStep('form');
    setOtpDigits(['', '', '', '', '', '']);
    setErrorMessage(null);
    setInfoMessage(null);
  };

  const handleSubmitForm = async () => {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !trimmed.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    setErrorMessage(null);
    setInfoMessage(null);

    if (tab === 'sign-up') {
      if (!firstName.trim()) {
        setErrorMessage('Please enter your first name.');
        return;
      }
      if (password && password.length < 8) {
        setErrorMessage('Password must be at least 8 characters.');
        return;
      }
      setIsEmailLoading(true);
      try {
        const res = password
          ? await signUp.password({
              emailAddress: trimmed,
              password,
              firstName: firstName.trim(),
              lastName: lastName.trim() || undefined,
            })
          : await signUp.create({
              emailAddress: trimmed,
              firstName: firstName.trim(),
              lastName: lastName.trim() || undefined,
            });
        if (res.error) {
          setErrorMessage(extractErrorMessage(res.error, 'Could not start sign-up.'));
          return;
        }
        const sendRes = await signUp.verifications.sendEmailCode();
        if (sendRes.error) {
          setErrorMessage(extractErrorMessage(sendRes.error, 'Could not send verification code.'));
          return;
        }
        setFlowMode('sign-up');
        setStep('code');
        setOtpDigits(['', '', '', '', '', '']);
        setResendIn(30);
        setInfoMessage(`We sent a 6-digit code to ${trimmed}.`);
      } catch (err) {
        setErrorMessage(extractErrorMessage(err, 'Could not start sign-up.'));
      } finally {
        setIsEmailLoading(false);
      }
      return;
    }

    if (usePasswordSignIn) {
      if (!password) {
        setErrorMessage('Please enter your password.');
        return;
      }
      setIsEmailLoading(true);
      try {
        const res = await signIn.password({ identifier: trimmed, password });
        if (res.error) {
          setErrorMessage(extractErrorMessage(res.error, 'Incorrect email or password.'));
          return;
        }
        if (signIn.status === 'complete') {
          await signIn.finalize();
          router.replace('/(app)/(tabs)');
          return;
        }
        if (signIn.status === 'needs_client_trust' || signIn.status === 'needs_second_factor') {
          await signIn.mfa.sendEmailCode();
          setFlowMode('sign-in');
          setStep('code');
          setResendIn(30);
          setInfoMessage(`New device check — enter the 6-digit code sent to ${trimmed}.`);
          return;
        }
        setErrorMessage('Additional verification required. Try email code instead.');
      } catch (err) {
        setErrorMessage(extractErrorMessage(err, 'Could not sign in.'));
      } finally {
        setIsEmailLoading(false);
      }
      return;
    }

    setIsEmailLoading(true);
    try {
      const signInRes = await signIn.emailCode.sendCode({ emailAddress: trimmed });
      if (!signInRes.error) {
        setFlowMode('sign-in');
        setStep('code');
        setOtpDigits(['', '', '', '', '', '']);
        setResendIn(30);
        setInfoMessage(`We sent a 6-digit code to ${trimmed}.`);
        return;
      }
      if (isAccountNotFoundError(signInRes.error)) {
        setTab('sign-up');
        setFlowMode('sign-up');
        setInfoMessage('No account found — finish creating one below.');
        return;
      }
      setErrorMessage(extractErrorMessage(signInRes.error, 'Could not send verification code.'));
    } catch (err) {
      setErrorMessage(extractErrorMessage(err, 'Could not send verification code.'));
    } finally {
      setIsEmailLoading(false);
    }
  };

  const handleVerifyDigits = async (digitsStr: string) => {
    const digits = digitsStr.replace(/\D/g, '').trim();
    if (digits.length < 6) {
      setErrorMessage('Please enter all 6 digits from your email.');
      return;
    }

    setErrorMessage(null);
    setInfoMessage(null);
    setIsEmailLoading(true);

    try {
      if (flowMode === 'sign-in') {
        const verifyRes = usePasswordSignIn
          ? await signIn.mfa.verifyEmailCode({ code: digits })
          : await signIn.emailCode.verifyCode({ code: digits });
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
          missing ? `Additional fields required: ${missing}.` : 'Please complete verification and try again.'
        );
      }
    } catch (err) {
      setErrorMessage(extractErrorMessage(err, 'Verification failed. Please try again.'));
    } finally {
      setIsEmailLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendIn > 0 || isEmailLoading) return;
    setErrorMessage(null);
    setInfoMessage(null);
    setIsEmailLoading(true);
    try {
      if (flowMode === 'sign-up') {
        await signUp.verifications.sendEmailCode();
      } else if (usePasswordSignIn) {
        await signIn.mfa.sendEmailCode();
      } else {
        await signIn.emailCode.sendCode({ emailAddress: email.trim().toLowerCase() });
      }
      setOtpDigits(['', '', '', '', '', '']);
      setResendIn(30);
      setInfoMessage('A fresh 6-digit code is on its way.');
    } catch (err) {
      setErrorMessage(extractErrorMessage(err, 'Could not resend code.'));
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
      const { createdSessionId, signUp: ssoSignUp, authSessionResult } = await startSSOFlow({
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
        setErrorMessage('Your Google account needs an additional required field before continuing.');
        return;
      }
      if (
        authSessionResult &&
        authSessionResult.type !== 'success' &&
        authSessionResult.type !== 'cancel' &&
        authSessionResult.type !== 'dismiss'
      ) {
        setErrorMessage(`Google didn't return to the app. Use Email Code above instead.`);
      }
    } catch (err) {
      setErrorMessage(
        extractErrorMessage(err, 'Could not complete Google Sign-In. Please use Email Code above.')
      );
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const busy = isEmailLoading || isGoogleLoading;

  return (
    <KeyboardAvoidingView
      style={[styles.outer, { backgroundColor: colors.canvas }]}
      behavior="padding"
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 12}>
      <StatusBar style="dark" />
      <ScrollView
        bounces={false}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        <View style={[styles.container, { backgroundColor: colors.canvas }]}>
          {/* Brand colours dissolve into the canvas. */}
          <View style={[styles.hero, { height: heroHeight }]}>
            <LinearGradient
              colors={[colors.primary, colors.surfaceLow]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
            />
            <LinearGradient
              colors={[
                'rgba(248,246,241,0)',
                'rgba(248,246,241,0.18)',
                'rgba(248,246,241,0.84)',
                colors.canvas,
              ]}
              locations={[0, 0.42, 0.8, 1]}
              style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
            />
          </View>

          {/* Centered Logo directly above the auth form */}
          <View style={[styles.body, { paddingBottom: Math.max(insets.bottom + 20, 28) }]}>
            <View style={styles.brandHeader}>
              <View
                style={[
                  styles.logoRing,
                  { backgroundColor: colors.surface, borderColor: colors.borderStrong },
                ]}>
                <StudioLogo size={54} />
              </View>
              <Text style={[styles.brandName, { fontFamily: fonts.display, color: colors.ink }]}>
                {brand.name}
              </Text>
              <Text style={[styles.heading, { fontFamily: fonts.display, color: colors.ink }]}>
                {step === 'code'
                  ? 'Verify your email'
                  : tab === 'sign-up'
                    ? 'Create your account'
                    : 'Welcome back'}
              </Text>
              <Text style={[styles.subtext, { fontFamily: fonts.body, color: colors.inkSecondary }]}>
                {step === 'code'
                  ? `Enter the 6-digit code sent to ${email.trim().toLowerCase()}.`
                  : tab === 'sign-up'
                    ? 'Set up your guest account to unlock private galleries.'
                    : 'Sign in to open your private wedding & event galleries.'}
              </Text>
            </View>

            {/* Segmented Sign in / Create account */}
            {step === 'form' && (
              <View
                style={[
                  styles.segment,
                  { backgroundColor: colors.surfaceLow, borderColor: colors.border },
                ]}>
                {(['sign-in', 'sign-up'] as const).map((item) => {
                  const active = tab === item;
                  return (
                    <Pressable
                      key={item}
                      onPress={() => switchTab(item)}
                      style={[
                        styles.segmentBtn,
                        active && { backgroundColor: colors.surface },
                      ]}>
                      <Text
                        style={[
                          styles.segmentText,
                          {
                            color: active ? colors.ink : colors.inkSecondary,
                            fontFamily: fonts.bodySemiBold,
                          },
                        ]}>
                        {item === 'sign-in' ? 'Sign in' : 'Create account'}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}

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

            {step === 'form' ? (
              <View style={styles.formBlock}>
                <Pressable
                  accessibilityRole="button"
                  disabled={busy}
                  onPress={handleGoogleSignIn}
                  style={({ pressed }) => [
                    styles.googleBtn,
                    { borderColor: colors.borderStrong, backgroundColor: colors.surface },
                    pressed && { opacity: 0.85 },
                    busy && styles.btnDisabled,
                  ]}>
                  {isGoogleLoading ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <GoogleMark />
                  )}
                  <Text style={[styles.googleBtnText, { color: colors.ink, fontFamily: fonts.bodySemiBold }]}>
                    {isGoogleLoading ? 'Opening Google...' : 'Continue with Google'}
                  </Text>
                </Pressable>

                <View style={styles.dividerRow}>
                  <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
                  <Text style={[styles.dividerText, { color: colors.inkMuted, fontFamily: fonts.body }]}>
                    or with email
                  </Text>
                  <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
                </View>

                {tab === 'sign-up' && (
                  <View style={styles.nameRow}>
                    <View style={styles.nameCol}>
                      <Text style={[styles.label, { color: colors.inkSecondary, fontFamily: fonts.bodyMedium }]}>
                        First name
                      </Text>
                      <TextInput
                        value={firstName}
                        onChangeText={setFirstName}
                        placeholder="Dhaval"
                        placeholderTextColor={colors.inkMuted}
                        autoComplete="given-name"
                        style={[
                          styles.input,
                          {
                            color: colors.ink,
                            backgroundColor: colors.surface,
                            borderColor: colors.borderStrong,
                            fontFamily: fonts.bodyMedium,
                          },
                        ]}
                      />
                    </View>
                    <View style={styles.nameCol}>
                      <Text style={[styles.label, { color: colors.inkSecondary, fontFamily: fonts.bodyMedium }]}>
                        Last name
                      </Text>
                      <TextInput
                        value={lastName}
                        onChangeText={setLastName}
                        placeholder="Patel"
                        placeholderTextColor={colors.inkMuted}
                        autoComplete="family-name"
                        style={[
                          styles.input,
                          {
                            color: colors.ink,
                            backgroundColor: colors.surface,
                            borderColor: colors.borderStrong,
                            fontFamily: fonts.bodyMedium,
                          },
                        ]}
                      />
                    </View>
                  </View>
                )}

                <Text style={[styles.label, { color: colors.inkSecondary, fontFamily: fonts.bodyMedium }]}>
                  Email address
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
                  style={[
                    styles.input,
                    {
                      color: colors.ink,
                      backgroundColor: colors.surface,
                      borderColor: colors.borderStrong,
                      fontFamily: fonts.bodyMedium,
                    },
                  ]}
                />

                {(tab === 'sign-up' || usePasswordSignIn) && (
                  <>
                    <Text style={[styles.label, { color: colors.inkSecondary, fontFamily: fonts.bodyMedium }]}>
                      {tab === 'sign-up' ? 'Password (optional, min 8 chars)' : 'Password'}
                    </Text>
                    <View style={styles.passwordWrap}>
                      <TextInput
                        value={password}
                        onChangeText={setPassword}
                        placeholder="••••••••"
                        placeholderTextColor={colors.inkMuted}
                        secureTextEntry={!showPassword}
                        autoComplete={tab === 'sign-up' ? 'new-password' : 'current-password'}
                        style={[
                          styles.input,
                          {
                            flex: 1,
                            color: colors.ink,
                            backgroundColor: colors.surface,
                            borderColor: colors.borderStrong,
                            fontFamily: fonts.bodyMedium,
                            paddingRight: 44,
                          },
                        ]}
                      />
                      <Pressable
                        onPress={() => setShowPassword((v) => !v)}
                        accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                        style={styles.eyeBtn}>
                        <Ionicons
                          name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                          size={19}
                          color={colors.inkMuted}
                        />
                      </Pressable>
                    </View>
                  </>
                )}

                <Pressable
                  accessibilityRole="button"
                  disabled={busy}
                  onPress={handleSubmitForm}
                  style={({ pressed }) => [
                    styles.primaryBtn,
                    { backgroundColor: colors.primary },
                    pressed && !busy && styles.btnPressed,
                    busy && styles.btnDisabled,
                  ]}>
                  {isEmailLoading ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Ionicons
                      name={tab === 'sign-in' && usePasswordSignIn ? 'lock-closed-outline' : 'mail-outline'}
                      size={18}
                      color="#FFFFFF"
                    />
                  )}
                  <Text style={[styles.primaryBtnText, { fontFamily: fonts.bodySemiBold }]}>
                    {isEmailLoading
                      ? 'Please wait...'
                      : tab === 'sign-up'
                        ? 'Create account & send code'
                        : usePasswordSignIn
                          ? 'Sign in'
                          : 'Send sign-in code'}
                  </Text>
                </Pressable>

                {tab === 'sign-in' && (
                  <Pressable
                    onPress={() => {
                      setUsePasswordSignIn((v) => !v);
                      setErrorMessage(null);
                      setInfoMessage(null);
                    }}
                    style={styles.toggleLink}>
                    <Text style={[styles.toggleText, { color: colors.inkSecondary, fontFamily: fonts.bodyMedium }]}>
                      {usePasswordSignIn ? 'Sign in with 6-digit email code instead' : 'Use password instead'}
                    </Text>
                  </Pressable>
                )}
              </View>
            ) : (
              <View style={styles.formBlock}>
                <OtpSixBoxes
                  digits={otpDigits}
                  onChange={setOtpDigits}
                  disabled={busy}
                  onComplete={(full) => void handleVerifyDigits(full)}
                  colors={colors}
                  fonts={fonts}
                />

                <Pressable
                  accessibilityRole="button"
                  disabled={busy || otpDigits.join('').length < 6}
                  onPress={() => void handleVerifyDigits(otpDigits.join(''))}
                  style={({ pressed }) => [
                    styles.primaryBtn,
                    { backgroundColor: colors.primary },
                    pressed && !busy && styles.btnPressed,
                    (busy || otpDigits.join('').length < 6) && styles.btnDisabled,
                  ]}>
                  {isEmailLoading ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Ionicons name="checkmark-circle-outline" size={18} color="#FFFFFF" />
                  )}
                  <Text style={[styles.primaryBtnText, { fontFamily: fonts.bodySemiBold }]}>
                    {isEmailLoading ? 'Verifying...' : 'Verify and continue'}
                  </Text>
                </Pressable>

                <View style={styles.codeActions}>
                  <Pressable
                    onPress={() => {
                      setStep('form');
                      setOtpDigits(['', '', '', '', '', '']);
                      setErrorMessage(null);
                      setInfoMessage(null);
                    }}>
                    <Text style={[styles.linkAction, { color: colors.inkSecondary, fontFamily: fonts.bodyMedium }]}>
                      Change email
                    </Text>
                  </Pressable>
                  <Pressable disabled={busy || resendIn > 0} onPress={handleResend}>
                    <Text
                      style={[
                        styles.linkAction,
                        { color: colors.primary, fontFamily: fonts.bodySemiBold, opacity: resendIn > 0 ? 0.5 : 1 },
                      ]}>
                      {resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend code'}
                    </Text>
                  </Pressable>
                </View>
              </View>
            )}

            <View nativeID="clerk-captcha" />

            <View style={[styles.bottomLinks, { borderTopColor: colors.border }]}>
              <Pressable onPress={() => router.replace('/(app)/(tabs)')}>
                <Text style={[styles.browseLink, { color: colors.primary, fontFamily: fonts.bodySemiBold }]}>
                  Browse public portfolio
                </Text>
              </Pressable>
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
  scrollContent: { flexGrow: 1, alignItems: 'center' },
  container: { flex: 1, width: '100%', maxWidth: MaxContentWidth },
  hero: { width: '100%', position: 'relative', overflow: 'hidden' },
  body: { flex: 1, paddingHorizontal: 22, gap: 16, marginTop: -28 },
  brandHeader: { alignItems: 'center', gap: 6, marginBottom: 4 },
  logoRing: {
    padding: 3,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 4,
  },
  brandName: { fontSize: 18, letterSpacing: -0.3 },
  heading: { fontSize: 28, letterSpacing: -0.5, textAlign: 'center', marginTop: 2 },
  subtext: { fontSize: 13.5, lineHeight: 19, textAlign: 'center', maxWidth: 320 },
  segment: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  segmentBtn: { flex: 1, paddingVertical: 8, borderRadius: 9, alignItems: 'center' },
  segmentText: { fontSize: 13 },
  infoBox: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, borderRadius: 12, padding: 11 },
  infoText: { flex: 1, fontSize: 12.5, lineHeight: 18 },
  errorBox: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, borderRadius: 12, padding: 11 },
  errorText: { flex: 1, fontSize: 12.5, lineHeight: 18 },
  formBlock: { gap: 10 },
  nameRow: { flexDirection: 'row', gap: 10 },
  nameCol: { flex: 1, gap: 5 },
  label: { fontSize: 12 },
  input: { height: 46, borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, fontSize: 14.5 },
  passwordWrap: { flexDirection: 'row', alignItems: 'center', position: 'relative' },
  eyeBtn: { position: 'absolute', right: 12, padding: 4 },
  otpRow: { flexDirection: 'row', gap: 8, justifyContent: 'space-between', marginVertical: 4 },
  otpBox: {
    flex: 1,
    height: 54,
    borderRadius: 12,
    textAlign: 'center',
    fontSize: 20,
  },
  primaryBtn: {
    minHeight: 48,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 6,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14.5 },
  toggleLink: { alignSelf: 'center', paddingVertical: 6 },
  toggleText: { fontSize: 12.5 },
  codeActions: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 2 },
  linkAction: { fontSize: 13 },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 2 },
  dividerLine: { flex: 1, height: StyleSheet.hairlineWidth },
  dividerText: { fontSize: 11.5 },
  googleBtn: {
    minHeight: 48,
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
  googleG: { color: '#1A1615', fontWeight: '700', fontSize: 13, lineHeight: 15 },
  googleBtnText: { fontSize: 14 },
  btnPressed: { opacity: 0.88, transform: [{ scale: 0.99 }] },
  btnDisabled: { opacity: 0.6 },
  bottomLinks: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 14, alignItems: 'center' },
  browseLink: { fontSize: 13 },
  footer: { paddingTop: 6 },
});
