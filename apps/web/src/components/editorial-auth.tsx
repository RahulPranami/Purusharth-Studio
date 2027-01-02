"use client";

import { ArrowLeft, CheckCircle2, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useSupabaseAuth } from "@/components/auth-provider";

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

export function EditorialAuth({ mode }: { mode: "sign-in" | "sign-up" }) {
  const router = useRouter();
  const { isLoaded, isSignedIn, supabase } = useSupabaseAuth();

  const [step, setStep] = useState<"email" | "otp">("email");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      router.replace("/");
    }
  }, [isLoaded, isSignedIn, router]);

  const handleGoogleSSO = async () => {
    setError("");
    if (!supabase) {
      setError("Supabase Auth is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.");
      return;
    }
    setBusy(true);
    try {
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${origin}/sso-callback`,
        },
      });
      if (oauthError) {
        setError(oauthError.message);
        setBusy(false);
      }
    } catch {
      setError("Could not start Google sign-in. Please try again.");
      setBusy(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setInfo("");

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }
    if (!supabase) {
      setError("Supabase Auth is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.");
      return;
    }

    setBusy(true);
    try {
      const { error: otpError } = await supabase.auth.signInWithOtp({
        email: trimmedEmail,
        options: {
          shouldCreateUser: true,
          data: mode === "sign-up" && fullName.trim() ? { full_name: fullName.trim() } : undefined,
        },
      });
      if (otpError) {
        setError(otpError.message);
        return;
      }
      setInfo(`We sent a 6-digit verification code to ${trimmedEmail}.`);
      setStep("otp");
    } catch {
      setError("Could not send verification code. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const token = otp.trim();
    if (!token || token.length < 6) {
      setError("Enter the 6-digit code sent to your email.");
      return;
    }
    if (!supabase) {
      setError("Supabase Auth is not configured yet.");
      return;
    }

    setBusy(true);
    try {
      const { error: verifyError } = await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token,
        type: "email",
      });
      if (verifyError) {
        setError(verifyError.message);
        return;
      }
      router.replace("/");
    } catch {
      setError("Verification failed. Please check the code and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen w-full lg:grid lg:grid-cols-12" style={{ backgroundColor: "var(--ps-canvas)" }}>
      {/* Editorial left brand column */}
      <aside
        className="relative hidden flex-col justify-between overflow-hidden p-12 lg:col-span-5 lg:flex"
        style={{
          background:
            "radial-gradient(circle at 20% 20%, rgba(140,88,81,0.34) 0%, rgba(26,22,21,0) 60%), linear-gradient(155deg, #1A1615 0%, #26201E 65%, #1A1615 100%)",
          color: "#F8F6F1",
        }}
      >
        <Link href="/" className="inline-flex w-fit items-center gap-3 text-sm text-[#F8F6F1]/82 transition hover:text-white">
          <ArrowLeft className="h-4 w-4" />
          Back to Purusharth Studio
        </Link>

        <div className="max-w-sm space-y-4">
          <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#F8F6F1]/72">
            Purusharth Studio · Rajkot
          </p>
          <h1 className="font-display text-4xl leading-tight tracking-tight">
            Your private wedding & event archive.
          </h1>
          <p className="text-sm leading-relaxed text-[#F8F6F1]/76">
            Sign in with Google or an email verification code to view galleries, shortlist favourites, and download high-resolution originals.
          </p>
        </div>

        <p className="text-xs text-[#F8F6F1]/55">
          Secured with Supabase Auth · No passwords required
        </p>
      </aside>

      {/* Right form column */}
      <main className="flex min-h-screen flex-col items-center justify-center px-6 py-12 lg:col-span-7">
        <div className="w-full max-w-md space-y-7">
          <div className="flex items-center justify-between lg:hidden">
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium"
              style={{ color: "var(--ps-ink-secondary)" }}
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Link>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo.jpg"
                alt="Purusharth Studio"
                className="h-10 w-10 rounded-full border object-cover"
                style={{ borderColor: "var(--ps-border)" }}
              />
              <span className="font-display text-2xl tracking-tight">Purusharth Studio</span>
            </div>
            <h2 className="font-display pt-2 text-3xl tracking-tight">
              {mode === "sign-up" ? "Create guest account" : "Sign in to your gallery"}
            </h2>
            <p className="text-sm" style={{ color: "var(--ps-ink-secondary)" }}>
              {step === "email"
                ? "Continue with Google or receive a one-time email code."
                : `Enter the code sent to ${email.trim().toLowerCase()}.`}
            </p>
          </div>

          <div
            className="space-y-5 rounded-3xl border p-6 sm:p-8"
            style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}
          >
            <button
              type="button"
              onClick={handleGoogleSSO}
              disabled={busy}
              className="flex min-h-[44px] w-full items-center justify-center gap-3 rounded-xl border px-4 py-3 text-sm font-semibold transition hover:opacity-85 disabled:opacity-60"
              style={{ borderColor: "var(--ps-border-strong)", backgroundColor: "var(--ps-canvas)" }}
            >
              <GoogleIcon />
              Continue with Google
            </button>

            <div className="flex items-center gap-3 text-xs" style={{ color: "var(--ps-ink-muted)" }}>
              <span className="h-px flex-1" style={{ backgroundColor: "var(--ps-border)" }} />
              OR EMAIL CODE
              <span className="h-px flex-1" style={{ backgroundColor: "var(--ps-border)" }} />
            </div>

            {step === "email" ? (
              <form onSubmit={handleSendOtp} className="space-y-4">
                {mode === "sign-up" && (
                  <div className="space-y-1.5">
                    <label htmlFor="auth-fullname" className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--ps-ink-secondary)" }}>
                      Full Name
                    </label>
                    <input
                      id="auth-fullname"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your name"
                      className="min-h-[44px] w-full rounded-xl border px-4 py-2.5 text-sm outline-none"
                      style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border-strong)" }}
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="auth-email" className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--ps-ink-secondary)" }}>
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4" style={{ color: "var(--ps-ink-muted)" }} />
                    <input
                      id="auth-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="min-h-[44px] w-full rounded-xl border py-2.5 pl-10 pr-4 text-sm outline-none"
                      style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border-strong)" }}
                    />
                  </div>
                </div>

                {error && (
                  <p role="alert" className="text-xs font-medium" style={{ color: "var(--ps-danger)" }}>
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="min-h-[44px] w-full rounded-xl py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
                  style={{ backgroundColor: "var(--ps-primary)" }}
                >
                  {busy ? "Sending code…" : "Send verification code"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                {info && (
                  <div
                    className="flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs"
                    style={{ backgroundColor: "var(--ps-success-bg)", borderColor: "var(--ps-border)", color: "var(--ps-success)" }}
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{info}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="auth-otp" className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--ps-ink-secondary)" }}>
                    6-Digit Code
                  </label>
                  <input
                    id="auth-otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={8}
                    required
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                    placeholder="123456"
                    className="ps-tabular min-h-[44px] w-full rounded-xl border px-4 py-3 text-center font-mono text-lg font-bold tracking-[0.35em] outline-none"
                    style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border-strong)" }}
                  />
                </div>

                {error && (
                  <p role="alert" className="text-xs font-medium" style={{ color: "var(--ps-danger)" }}>
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="min-h-[44px] w-full rounded-xl py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
                  style={{ backgroundColor: "var(--ps-primary)" }}
                >
                  {busy ? "Verifying…" : "Verify & continue"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setStep("email");
                    setOtp("");
                    setError("");
                  }}
                  className="w-full py-1.5 text-xs font-medium"
                  style={{ color: "var(--ps-ink-secondary)" }}
                >
                  Use a different email address
                </button>
              </form>
            )}
          </div>

          <p className="text-center text-xs" style={{ color: "var(--ps-ink-secondary)" }}>
            {mode === "sign-up" ? (
              <>
                Already have an account?{" "}
                <Link href="/sign-in" className="font-semibold" style={{ color: "var(--ps-primary)" }}>
                  Sign in
                </Link>
              </>
            ) : (
              <>
                New guest?{" "}
                <Link href="/sign-up" className="font-semibold" style={{ color: "var(--ps-primary)" }}>
                  Create guest account
                </Link>
              </>
            )}
          </p>
        </div>
      </main>
    </div>
  );
}
