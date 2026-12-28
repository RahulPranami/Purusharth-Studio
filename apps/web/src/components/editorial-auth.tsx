"use client";

import { useAuth, useSignIn, useSignUp } from "@clerk/nextjs";
import { ArrowLeft, CheckCircle2, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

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
  return code === "form_identifier_not_found" || code === "identifier_not_found" || msg.includes("couldn't find") || msg.includes("not found");
}

export function EditorialAuth({ mode = "sign-in" }: { mode?: "sign-in" | "sign-up" }) {
  const router = useRouter();
  const { isSignedIn } = useAuth();
  const { signIn } = useSignIn();
  const { signUp } = useSignUp();

  const [step, setStep] = useState<"email" | "code">("email");
  const [flowMode, setFlowMode] = useState<"sign-in" | "sign-up">(mode);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [emailBusy, setEmailBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (isSignedIn) {
      router.replace("/");
    }
  }, [isSignedIn, router]);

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

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!cleaned || !cleaned.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }
    setError(null);
    setInfo(null);
    setEmailBusy(true);

    try {
      if (mode === "sign-up") {
        const res = await signUp.create({ emailAddress: cleaned });
        if (!res.error) {
          const send = await signUp.verifications.sendEmailCode();
          if (send.error) {
            setError(getErrMessage(send.error, "Could not send verification code."));
            return;
          }
          setFlowMode("sign-up");
          setStep("code");
          setInfo(`We sent a 6-digit code to ${cleaned}.`);
          return;
        }
        // Fallback to sign-in if already registered
        const si = await signIn.emailCode.sendCode({ emailAddress: cleaned });
        if (!si.error) {
          setFlowMode("sign-in");
          setStep("code");
          setInfo(`Account found — we sent a 6-digit sign-in code to ${cleaned}.`);
          return;
        }
        setError(getErrMessage(res.error, "Could not continue with this email."));
        return;
      }

      const si = await signIn.emailCode.sendCode({ emailAddress: cleaned });
      if (!si.error) {
        setFlowMode("sign-in");
        setStep("code");
        setInfo(`We sent a 6-digit code to ${cleaned}.`);
        return;
      }

      if (isNotFound(si.error)) {
        const created = await signUp.create({ emailAddress: cleaned });
        if (created.error) {
          setError(getErrMessage(created.error, "Could not create your guest account."));
          return;
        }
        const send = await signUp.verifications.sendEmailCode();
        if (send.error) {
          setError(getErrMessage(send.error, "Could not send verification code."));
          return;
        }
        setFlowMode("sign-up");
        setStep("code");
        setInfo(`New guest account created — check ${cleaned} for your 6-digit code.`);
        return;
      }

      setError(getErrMessage(si.error, "Could not send verification code."));
    } catch (err) {
      setError(getErrMessage(err, "Could not send verification code."));
    } finally {
      setEmailBusy(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const digits = code.replace(/\D/g, "").slice(0, 6);
    if (digits.length < 6) {
      setError("Enter the 6-digit code from your email.");
      return;
    }
    setError(null);
    setInfo(null);
    setEmailBusy(true);

    try {
      if (flowMode === "sign-in") {
        const res = await signIn.emailCode.verifyCode({ code: digits });
        if (res.error) {
          setError(getErrMessage(res.error, "That code is invalid or expired."));
          return;
        }
        if (signIn.status === "complete") {
          await signIn.finalize({ navigate: finishNavigate });
          return;
        }
        setError("Additional verification is required. Try signing in again.");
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
        setError("Please finish the remaining account fields and try again.");
      }
    } catch (err) {
      setError(getErrMessage(err, "Verification failed. Please try again."));
    } finally {
      setEmailBusy(false);
    }
  };

  const handleGoogle = async () => {
    if (googleBusy || emailBusy) return;
    setError(null);
    setInfo(null);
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

  return (
    <div className="grid min-h-[100svh] lg:grid-cols-[1.16fr_0.84fr]" style={{ backgroundColor: "var(--ps-canvas)" }}>
      {/* Editorial Photograph Panel */}
      <aside className="relative min-h-[260px] overflow-hidden lg:min-h-[100svh]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={HERO_PHOTO}
          alt="Wedding portrait by Purusharth Studio"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        {/* Layered espresso vignette for crisp legibility */}
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to bottom, rgba(26,22,21,0.34) 0%, rgba(26,22,21,0.12) 45%, rgba(26,22,21,0.78) 100%)",
          }}
        />
        {/* Mobile fade into warm ivory below */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-20 lg:hidden"
          style={{ background: "linear-gradient(to bottom, transparent, var(--ps-canvas))" }}
        />

        <div className="relative z-10 flex h-full flex-col justify-between p-6 lg:p-12">
          <Link href="/" className="inline-flex w-fit items-center gap-3 transition hover:opacity-90">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.jpg"
              alt="Purusharth Studio"
              className="h-10 w-10 rounded-full border border-white/40 object-cover"
            />
            <span className="font-display text-xl tracking-tight text-white">Purusharth Studio</span>
          </Link>

          <div className="hidden max-w-md space-y-3 lg:block">
            <h2 className="font-display text-4xl leading-[1.08] tracking-tight text-[#F8F6F1] xl:text-5xl">
              Heirloom photography, kept private.
            </h2>
            <p className="text-sm leading-relaxed text-[#F8F6F1]/80">
              Your celebrations delivered in full resolution, organized for family, favourites, and prints.
            </p>
          </div>
        </div>
      </aside>

      {/* Quiet Atelier Auth Canvas */}
      <main className="flex flex-col justify-between px-6 py-8 sm:px-10 lg:px-16 lg:py-12">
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

        <div className="mx-auto w-full max-w-[380px] py-4 lg:py-0">
          <div className="mb-8 space-y-2">
            <h1 className="font-display text-4xl leading-[1.08] tracking-tight" style={{ color: "var(--ps-ink)" }}>
              {step === "email"
                ? mode === "sign-up"
                  ? "Create your account"
                  : "Open your gallery"
                : "Verify your email"}
            </h1>
            <p className="text-sm leading-relaxed" style={{ color: "var(--ps-ink-secondary)" }}>
              {step === "email"
                ? "Continue with Google or get a 6-digit code in your inbox."
                : `Enter the 6-digit code sent to ${email.trim().toLowerCase()}.`}
            </p>
          </div>

          {info && (
            <div
              className="mb-5 flex items-start gap-2.5 rounded-xl px-3.5 py-3 text-xs leading-relaxed"
              style={{ backgroundColor: "var(--ps-success-bg, #EDF3F0)", color: "var(--ps-success, #2E5240)" }}
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{info}</span>
            </div>
          )}

          {error && (
            <div
              className="mb-5 rounded-xl px-3.5 py-3 text-xs leading-relaxed"
              style={{ backgroundColor: "var(--ps-danger-bg, #FBECEE)", color: "var(--ps-danger, #7A1F28)" }}
            >
              {error}
            </div>
          )}

          {step === "email" ? (
            <div className="space-y-5">
              <button
                type="button"
                disabled={busy}
                onClick={handleGoogle}
                className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border text-sm font-medium transition hover:opacity-90 disabled:opacity-60"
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
                <span className="text-xs" style={{ color: "var(--ps-ink-muted)" }}>
                  or email code
                </span>
                <div className="h-px flex-1" style={{ backgroundColor: "var(--ps-border)" }} />
              </div>

              <form onSubmit={handleSendCode} className="space-y-4">
                <div className="space-y-1.5">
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
                    className="h-12 w-full rounded-xl border px-4 text-sm outline-none transition focus:border-[#8C5851]"
                    style={{
                      backgroundColor: "var(--ps-surface)",
                      borderColor: "var(--ps-border-strong)",
                      color: "var(--ps-ink)",
                    }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-medium text-white transition hover:bg-[#73453E] disabled:opacity-60"
                  style={{ backgroundColor: "var(--ps-primary)" }}
                >
                  <Mail className="h-4 w-4" />
                  <span>{emailBusy ? "Sending code…" : "Send sign-in code"}</span>
                </button>
              </form>
            </div>
          ) : (
            <form onSubmit={handleVerify} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="ps-otp" className="block text-xs font-medium" style={{ color: "var(--ps-ink-secondary)" }}>
                  6-digit verification code
                </label>
                <input
                  id="ps-otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="000000"
                  className="h-14 w-full rounded-xl border px-4 text-center text-2xl font-semibold tracking-[0.42em] outline-none transition focus:border-[#8C5851]"
                  style={{
                    backgroundColor: "var(--ps-surface)",
                    borderColor: "var(--ps-border-strong)",
                    color: "var(--ps-ink)",
                  }}
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="flex h-12 w-full items-center justify-center rounded-xl text-sm font-medium text-white transition hover:bg-[#73453E] disabled:opacity-60"
                style={{ backgroundColor: "var(--ps-primary)" }}
              >
                {emailBusy ? "Verifying…" : "Verify and continue"}
              </button>

              <div className="flex items-center justify-between pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setStep("email");
                    setCode("");
                    setError(null);
                    setInfo(null);
                  }}
                  style={{ color: "var(--ps-ink-secondary)" }}
                >
                  Change email
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSendCode}
                  className="font-medium"
                  style={{ color: "var(--ps-primary)" }}
                >
                  Resend code
                </button>
              </div>
            </form>
          )}

          <div id="clerk-captcha" className="mt-4" />

          <div className="mt-8 flex items-center justify-between border-t pt-5 text-xs" style={{ borderColor: "var(--ps-border)" }}>
            <Link href="/" className="font-medium transition hover:opacity-75" style={{ color: "var(--ps-primary)" }}>
              Browse public portfolio
            </Link>
            <Link
              href={mode === "sign-up" ? "/sign-in" : "/sign-up"}
              className="transition hover:opacity-75"
              style={{ color: "var(--ps-ink-secondary)" }}
            >
              {mode === "sign-up" ? "Sign in instead" : "New guest? Create account"}
            </Link>
          </div>
        </div>

        <p className="text-center text-xs lg:text-left" style={{ color: "var(--ps-ink-muted)" }}>
          Purusharth Studio
        </p>
      </main>
    </div>
  );
}
