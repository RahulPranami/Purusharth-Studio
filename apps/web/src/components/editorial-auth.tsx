"use client";

import { useAuth, useSignIn, useSignUp } from "@clerk/nextjs";
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Lock, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const HERO_PHOTO =
  "https://purusharth-studio-api.purusharth-studio.workers.dev/media/events/udaipur/udaipur-01.jpg";

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29A7.2 7.2 0 0 1 4.9 12c0-.8.14-1.57.37-2.29V6.62H1.29A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

function OtpBoxes({
  value,
  onChange,
  disabled,
  onComplete,
}: {
  value: string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
  onComplete?: (code: string) => void;
}) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);

  const handleDigit = (index: number, raw: string) => {
    const digits = raw.replace(/\D/g, "");
    if (!digits) {
      const next = [...value];
      next[index] = "";
      onChange(next);
      return;
    }

    const next = [...value];
    if (digits.length > 1) {
      digits
        .slice(0, 6 - index)
        .split("")
        .forEach((d, offset) => {
          next[index + offset] = d;
        });
      onChange(next);
      const focusIdx = Math.min(5, index + digits.length);
      refs.current[focusIdx]?.focus();
      const joined = next.join("");
      if (joined.length === 6 && onComplete) onComplete(joined);
      return;
    }

    next[index] = digits[0];
    onChange(next);
    if (index < 5) refs.current[index + 1]?.focus();
    const joined = next.join("");
    if (joined.length === 6 && onComplete) onComplete(joined);
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !value[index] && index > 0) {
      e.preventDefault();
      const next = [...value];
      next[index - 1] = "";
      onChange(next);
      refs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      refs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      refs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = Array.from({ length: 6 }, (_, i) => pasted[i] ?? "");
    onChange(next);
    refs.current[Math.min(5, pasted.length - 1)]?.focus();
    if (pasted.length === 6 && onComplete) onComplete(pasted);
  };

  return (
    <div className="grid grid-cols-6 gap-2.5" role="group" aria-label="6-digit verification code">
      {Array.from({ length: 6 }).map((_, idx) => (
        <input
          key={idx}
          ref={(el) => {
            refs.current[idx] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={idx === 0 ? "one-time-code" : "off"}
          aria-label={`Digit ${idx + 1}`}
          maxLength={6}
          disabled={disabled}
          value={value[idx] ?? ""}
          onChange={(e) => handleDigit(idx, e.target.value)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.target.select()}
          className="h-14 w-full rounded-xl border text-center text-xl font-semibold outline-none transition focus:border-[#8C5851] focus:ring-2 focus:ring-[#8C5851]/20 disabled:opacity-60"
          style={{
            backgroundColor: "var(--ps-surface)",
            borderColor: value[idx] ? "#8C5851" : "var(--ps-border-strong)",
            color: "var(--ps-ink)",
          }}
        />
      ))}
    </div>
  );
}

function getErrMessage(err: unknown, fallback: string): string {
  if (!err) return fallback;
  if (typeof err === "string") return err;
  if (typeof err === "object") {
    const r = err as {
      longMessage?: string;
      message?: string;
      errors?: Array<{ longMessage?: string; message?: string }>;
    };
    return r.errors?.[0]?.longMessage || r.errors?.[0]?.message || r.longMessage || r.message || fallback;
  }
  return fallback;
}

function isNotFound(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const r = err as { code?: string; errors?: Array<{ code?: string }>; message?: string };
  const code = r.code || r.errors?.[0]?.code || "";
  const msg = (r.message || "").toLowerCase();
  return (
    code === "form_identifier_not_found" ||
    code === "identifier_not_found" ||
    msg.includes("couldn't find") ||
    msg.includes("not found")
  );
}

export function EditorialAuth({ mode = "sign-in" }: { mode?: "sign-in" | "sign-up" }) {
  const router = useRouter();
  const { isSignedIn } = useAuth();
  const { signIn } = useSignIn();
  const { signUp } = useSignUp();

  const [tab, setTab] = useState<"sign-in" | "sign-up">(mode);
  const [step, setStep] = useState<"form" | "code">("form");
  const [flowMode, setFlowMode] = useState<"sign-in" | "sign-up">(mode);
  const [usePasswordSignIn, setUsePasswordSignIn] = useState(false);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [otpDigits, setOtpDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [resendIn, setResendIn] = useState(0);

  const [prevMode, setPrevMode] = useState<"sign-in" | "sign-up">(mode);
  const [emailBusy, setEmailBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  if (mode !== prevMode) {
    setPrevMode(mode);
    setTab(mode);
    setFlowMode(mode);
  }

  useEffect(() => {
    if (isSignedIn) router.replace("/");
  }, [isSignedIn, router]);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const finishNavigate = ({
    session,
    decorateUrl,
  }: {
    session: { currentTask?: { key: string } | null } | null;
    decorateUrl: (path: string) => string;
  }) => {
    const dest = session?.currentTask ? `/sign-in/tasks/${session.currentTask.key}` : "/";
    const url = decorateUrl(dest);
    if (url.startsWith("http")) {
      window.location.href = url;
    } else {
      router.push(url);
    }
  };

  const resetMessages = () => {
    setError(null);
    setInfo(null);
  };

  const switchTab = (next: "sign-in" | "sign-up") => {
    setTab(next);
    setFlowMode(next);
    setStep("form");
    setOtpDigits(["", "", "", "", "", ""]);
    resetMessages();
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!cleaned || !cleaned.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }
    resetMessages();

    if (tab === "sign-up") {
      if (!firstName.trim()) {
        setError("Enter your first name.");
        return;
      }
      if (password && password.length < 8) {
        setError("Password must be at least 8 characters.");
        return;
      }
      setEmailBusy(true);
      try {
        const res = password
          ? await signUp.password({
              emailAddress: cleaned,
              password,
              firstName: firstName.trim(),
              lastName: lastName.trim() || undefined,
            })
          : await signUp.create({
              emailAddress: cleaned,
              firstName: firstName.trim(),
              lastName: lastName.trim() || undefined,
            });

        if (res.error) {
          // Helpful redirect if account already exists
          const msg = getErrMessage(res.error, "Could not create your account.");
          if (msg.toLowerCase().includes("taken")) {
            setTab("sign-in");
            setFlowMode("sign-in");
            setError("An account with this email already exists. Switch to Sign in.");
            return;
          }
          setError(msg);
          return;
        }

        const send = await signUp.verifications.sendEmailCode();
        if (send.error) {
          setError(getErrMessage(send.error, "Could not send verification code."));
          return;
        }
        setFlowMode("sign-up");
        setStep("code");
        setOtpDigits(["", "", "", "", "", ""]);
        setResendIn(30);
        setInfo(`We sent a 6-digit code to ${cleaned}.`);
      } catch (err) {
        setError(getErrMessage(err, "Could not create your account."));
      } finally {
        setEmailBusy(false);
      }
      return;
    }

    // Sign-in tab
    if (usePasswordSignIn) {
      if (!password) {
        setError("Enter your password.");
        return;
      }
      setEmailBusy(true);
      try {
        const res = await signIn.password({ identifier: cleaned, password });
        if (res.error) {
          setError(getErrMessage(res.error, "Incorrect email or password."));
          return;
        }
        if (signIn.status === "complete") {
          await signIn.finalize({ navigate: finishNavigate });
          return;
        }
        if (signIn.status === "needs_client_trust" || signIn.status === "needs_second_factor") {
          await signIn.mfa.sendEmailCode();
          setFlowMode("sign-in");
          setStep("code");
          setResendIn(30);
          setInfo(`New device check — enter the 6-digit code sent to ${cleaned}.`);
          return;
        }
        setError("Additional verification is required. Try signing in with email code.");
      } catch (err) {
        setError(getErrMessage(err, "Could not sign in."));
      } finally {
        setEmailBusy(false);
      }
      return;
    }

    // Default passwordless Email OTP sign-in
    setEmailBusy(true);
    try {
      const si = await signIn.emailCode.sendCode({ emailAddress: cleaned });
      if (!si.error) {
        setFlowMode("sign-in");
        setStep("code");
        setOtpDigits(["", "", "", "", "", ""]);
        setResendIn(30);
        setInfo(`We sent a 6-digit code to ${cleaned}.`);
        return;
      }
      if (isNotFound(si.error)) {
        setTab("sign-up");
        setFlowMode("sign-up");
        setInfo("No account found for that email — finish creating one below.");
        return;
      }
      setError(getErrMessage(si.error, "Could not send verification code."));
    } catch (err) {
      setError(getErrMessage(err, "Could not send verification code."));
    } finally {
      setEmailBusy(false);
    }
  };

  const verifyCodeString = async (digits: string) => {
    if (digits.length < 6) {
      setError("Enter all 6 digits from your email.");
      return;
    }
    resetMessages();
    setEmailBusy(true);
    try {
      if (flowMode === "sign-in") {
        const res = usePasswordSignIn
          ? await signIn.mfa.verifyEmailCode({ code: digits })
          : await signIn.emailCode.verifyCode({ code: digits });
        if (res.error) {
          setError(getErrMessage(res.error, "That code is invalid or expired."));
          return;
        }
        if (signIn.status === "complete") {
          await signIn.finalize({ navigate: finishNavigate });
          return;
        }
        setError("Additional verification is required. Try again.");
      } else {
        const res = await signUp.verifications.verifyEmailCode({ code: digits });
        if (res.error) {
          setError(getErrMessage(res.error, "That code is invalid or expired."));
          return;
        }
        if (signUp.status === "complete") {
          await signUp.finalize({ navigate: finishNavigate });
          return;
        }
        setError("Please complete the required account fields and try again.");
      }
    } catch (err) {
      setError(getErrMessage(err, "Verification failed. Please try again."));
    } finally {
      setEmailBusy(false);
    }
  };

  const handleResend = async () => {
    if (resendIn > 0 || emailBusy) return;
    resetMessages();
    setEmailBusy(true);
    try {
      if (flowMode === "sign-up") {
        const res = await signUp.verifications.sendEmailCode();
        if (res.error) {
          setError(getErrMessage(res.error, "Could not resend code."));
          return;
        }
      } else {
        const res = usePasswordSignIn
          ? await signIn.mfa.sendEmailCode()
          : await signIn.emailCode.sendCode({ emailAddress: email.trim().toLowerCase() });
        if (res.error) {
          setError(getErrMessage(res.error, "Could not resend code."));
          return;
        }
      }
      setResendIn(30);
      setOtpDigits(["", "", "", "", "", ""]);
      setInfo("A fresh 6-digit code is on its way.");
    } catch (err) {
      setError(getErrMessage(err, "Could not resend code."));
    } finally {
      setEmailBusy(false);
    }
  };

  const handleGoogle = async () => {
    if (googleBusy || emailBusy) return;
    resetMessages();
    setGoogleBusy(true);
    try {
      const res = await signIn.sso({
        strategy: "oauth_google",
        redirectUrl: "/",
        redirectCallbackUrl: "/sso-callback",
      });
      if (res.error) {
        setError(getErrMessage(res.error, "Could not start Google sign-in."));
        setGoogleBusy(false);
      }
    } catch (err) {
      setError(getErrMessage(err, "Could not start Google sign-in."));
      setGoogleBusy(false);
    }
  };

  const busy = emailBusy || googleBusy;
  const inputClass =
    "h-11 w-full rounded-xl border px-3.5 text-sm outline-none transition focus:border-[#8C5851] focus:ring-2 focus:ring-[#8C5851]/15";

  return (
    <div
      className="grid min-h-[100svh] lg:grid-cols-[1.15fr_0.85fr]"
      style={{ backgroundColor: "var(--ps-canvas)" }}
    >
      {/* Pure Editorial Photograph Panel (no logo crowding the image) */}
      <aside className="relative min-h-[240px] overflow-hidden lg:min-h-[100svh]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={HERO_PHOTO}
          alt="Wedding portrait by Purusharth Studio"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to bottom, rgba(26,22,21,0.12) 0%, rgba(26,22,21,0.08) 48%, rgba(26,22,21,0.72) 100%)",
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-20 lg:hidden"
          style={{ background: "linear-gradient(to bottom, transparent, var(--ps-canvas))" }}
        />

        <div className="relative z-10 flex h-full flex-col justify-end p-6 lg:p-12">
          <div className="hidden max-w-md space-y-2.5 lg:block">
            <h2 className="font-display text-4xl leading-[1.08] tracking-tight text-[#F8F6F1] xl:text-5xl">
              Heirloom photography, kept private.
            </h2>
            <p className="text-sm leading-relaxed text-[#F8F6F1]/82">
              Your celebrations delivered in full resolution — ready for family, favourites, and prints.
            </p>
          </div>
        </div>
      </aside>

      {/* Atelier Auth Canvas with centered logo directly above form */}
      <main className="flex flex-col justify-between px-6 py-8 sm:px-10 lg:px-14 lg:py-10">
        <div className="hidden lg:flex lg:justify-end">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium transition hover:opacity-75"
            style={{ color: "var(--ps-ink-secondary)" }}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Public portfolio
          </Link>
        </div>

        <div className="mx-auto w-full max-w-[400px] py-2 lg:py-0">
          {/* Centered Studio Crest above the form */}
          <div className="mb-7 flex flex-col items-center text-center">
            <Link
              href="/"
              className="mb-3.5 rounded-full border p-1 shadow-sm transition hover:scale-[1.03]"
              style={{ borderColor: "var(--ps-border-strong)", backgroundColor: "var(--ps-surface)" }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.jpg" alt="Purusharth Studio" className="h-14 w-14 rounded-full object-cover" />
            </Link>
            <p className="font-display text-lg tracking-tight" style={{ color: "var(--ps-ink)" }}>
              Purusharth Studio
            </p>
            <h1 className="font-display mt-3 text-3xl leading-tight tracking-tight" style={{ color: "var(--ps-ink)" }}>
              {step === "code"
                ? "Verify your email"
                : tab === "sign-up"
                  ? "Create your account"
                  : "Welcome back"}
            </h1>
            <p className="mt-1.5 text-sm" style={{ color: "var(--ps-ink-secondary)" }}>
              {step === "code"
                ? `Enter the 6-digit code sent to ${email.trim().toLowerCase()}.`
                : tab === "sign-up"
                  ? "Set up your guest account to unlock private galleries."
                  : "Sign in to open your private wedding & event galleries."}
            </p>
          </div>

          {/* Sign in / Create account segmented switcher */}
          {step === "form" && (
            <div
              className="mb-5 grid grid-cols-2 rounded-xl border p-1"
              style={{ backgroundColor: "var(--ps-surface-low)", borderColor: "var(--ps-border)" }}
            >
              {(["sign-in", "sign-up"] as const).map((item) => {
                const active = tab === item;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => switchTab(item)}
                    className="rounded-lg py-2 text-xs font-semibold transition"
                    style={{
                      backgroundColor: active ? "var(--ps-surface)" : "transparent",
                      color: active ? "var(--ps-ink)" : "var(--ps-ink-secondary)",
                      boxShadow: active ? "0 1px 2px rgba(26,22,21,0.06)" : "none",
                    }}
                  >
                    {item === "sign-in" ? "Sign in" : "Create account"}
                  </button>
                );
              })}
            </div>
          )}

          {info && (
            <div
              className="mb-4 flex items-start gap-2.5 rounded-xl px-3.5 py-2.5 text-xs leading-relaxed"
              style={{ backgroundColor: "#EDF3F0", color: "#2E5240" }}
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{info}</span>
            </div>
          )}

          {error && (
            <div
              className="mb-4 rounded-xl px-3.5 py-2.5 text-xs leading-relaxed"
              style={{ backgroundColor: "#FBECEE", color: "#7A1F28" }}
            >
              {error}
            </div>
          )}

          {step === "form" ? (
            <div className="space-y-4">
              <button
                type="button"
                disabled={busy}
                onClick={handleGoogle}
                className="flex h-11 w-full items-center justify-center gap-3 rounded-xl border text-sm font-medium transition hover:opacity-90 disabled:opacity-60"
                style={{
                  backgroundColor: "var(--ps-surface)",
                  borderColor: "var(--ps-border-strong)",
                  color: "var(--ps-ink)",
                }}
              >
                <GoogleIcon />
                <span>{googleBusy ? "Opening Google…" : "Continue with Google"}</span>
              </button>

              <div className="flex items-center gap-3">
                <div className="h-px flex-1" style={{ backgroundColor: "var(--ps-border)" }} />
                <span className="text-[11px]" style={{ color: "var(--ps-ink-muted)" }}>
                  or with email
                </span>
                <div className="h-px flex-1" style={{ backgroundColor: "var(--ps-border)" }} />
              </div>

              <form onSubmit={handleSubmitForm} className="space-y-3.5">
                {tab === "sign-up" && (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label htmlFor="ps-first" className="block text-xs font-medium" style={{ color: "var(--ps-ink-secondary)" }}>
                        First name
                      </label>
                      <input
                        id="ps-first"
                        type="text"
                        autoComplete="given-name"
                        required
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="Dhaval"
                        className={inputClass}
                        style={{
                          backgroundColor: "var(--ps-surface)",
                          borderColor: "var(--ps-border-strong)",
                          color: "var(--ps-ink)",
                        }}
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="ps-last" className="block text-xs font-medium" style={{ color: "var(--ps-ink-secondary)" }}>
                        Last name
                      </label>
                      <input
                        id="ps-last"
                        type="text"
                        autoComplete="family-name"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="Patel"
                        className={inputClass}
                        style={{
                          backgroundColor: "var(--ps-surface)",
                          borderColor: "var(--ps-border-strong)",
                          color: "var(--ps-ink)",
                        }}
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-1">
                  <label htmlFor="ps-email" className="block text-xs font-medium" style={{ color: "var(--ps-ink-secondary)" }}>
                    Email address
                  </label>
                  <input
                    id="ps-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className={inputClass}
                    style={{
                      backgroundColor: "var(--ps-surface)",
                      borderColor: "var(--ps-border-strong)",
                      color: "var(--ps-ink)",
                    }}
                  />
                </div>

                {(tab === "sign-up" || usePasswordSignIn) && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label htmlFor="ps-pass" className="block text-xs font-medium" style={{ color: "var(--ps-ink-secondary)" }}>
                        {tab === "sign-up" ? "Password (optional, min 8 chars)" : "Password"}
                      </label>
                    </div>
                    <div className="relative">
                      <input
                        id="ps-pass"
                        type={showPassword ? "text" : "password"}
                        autoComplete={tab === "sign-up" ? "new-password" : "current-password"}
                        required={tab === "sign-in" && usePasswordSignIn}
                        minLength={8}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className={`${inputClass} pr-10`}
                        style={{
                          backgroundColor: "var(--ps-surface)",
                          borderColor: "var(--ps-border-strong)",
                          color: "var(--ps-ink)",
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute right-3 top-1/2 -translate-y-1/2"
                        style={{ color: "var(--ps-ink-muted)" }}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="mt-1 flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-medium text-white transition hover:bg-[#73453E] disabled:opacity-60"
                  style={{ backgroundColor: "var(--ps-primary)" }}
                >
                  {tab === "sign-in" && usePasswordSignIn ? (
                    <Lock className="h-4 w-4" />
                  ) : (
                    <Mail className="h-4 w-4" />
                  )}
                  <span>
                    {emailBusy
                      ? "Please wait…"
                      : tab === "sign-up"
                        ? "Create account & send code"
                        : usePasswordSignIn
                          ? "Sign in"
                          : "Send sign-in code"}
                  </span>
                </button>

                {tab === "sign-in" && (
                  <button
                    type="button"
                    onClick={() => {
                      setUsePasswordSignIn((v) => !v);
                      resetMessages();
                    }}
                    className="block w-full pt-0.5 text-center text-xs font-medium transition hover:opacity-75"
                    style={{ color: "var(--ps-ink-secondary)" }}
                  >
                    {usePasswordSignIn ? "Sign in with 6-digit email code instead" : "Use password instead"}
                  </button>
                )}
              </form>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void verifyCodeString(otpDigits.join(""));
              }}
              className="space-y-5"
            >
              <OtpBoxes
                value={otpDigits}
                onChange={setOtpDigits}
                disabled={busy}
                onComplete={(full) => void verifyCodeString(full)}
              />

              <button
                type="submit"
                disabled={busy || otpDigits.join("").length < 6}
                className="flex h-11 w-full items-center justify-center rounded-xl text-sm font-medium text-white transition hover:bg-[#73453E] disabled:opacity-55"
                style={{ backgroundColor: "var(--ps-primary)" }}
              >
                {emailBusy ? "Verifying…" : "Verify and continue"}
              </button>

              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setStep("form");
                    setOtpDigits(["", "", "", "", "", ""]);
                    resetMessages();
                  }}
                  style={{ color: "var(--ps-ink-secondary)" }}
                >
                  Change email
                </button>
                <button
                  type="button"
                  disabled={busy || resendIn > 0}
                  onClick={handleResend}
                  className="font-medium disabled:opacity-50"
                  style={{ color: "var(--ps-primary)" }}
                >
                  {resendIn > 0 ? `Resend in ${resendIn}s` : "Resend code"}
                </button>
              </div>
            </form>
          )}

          <div id="clerk-captcha" className="mt-4" />

          <div className="mt-7 border-t pt-4 text-center text-xs" style={{ borderColor: "var(--ps-border)" }}>
            <Link href="/" className="font-medium transition hover:opacity-75" style={{ color: "var(--ps-primary)" }}>
              Browse public portfolio
            </Link>
          </div>
        </div>

        <p className="text-center text-xs" style={{ color: "var(--ps-ink-muted)" }}>
          Purusharth Studio
        </p>
      </main>
    </div>
  );
}
