"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

function CallbackHandler() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [supabase] = useState(() => createSupabaseBrowserClient());
  const [error, setError] = useState("");

  useEffect(() => {
    if (!supabase) return;
    const code = searchParams.get("code");
    const next = searchParams.get("next") || "/";

    if (!code) {
      router.replace(next);
      return;
    }

    supabase.auth
      .exchangeCodeForSession(code)
      .then(({ error: exchangeError }) => {
        if (exchangeError) {
          setError(exchangeError.message);
          return;
        }
        router.replace(next);
      })
      .catch(() => {
        setError("Could not complete sign-in. Please try again.");
      });
  }, [router, searchParams, supabase]);

  const message = !supabase ? "Supabase Auth is not configured yet." : error;
  if (message) {
    return (
      <p role="alert" className="text-sm font-medium" style={{ color: "var(--ps-danger)" }}>
        {message}
      </p>
    );
  }
  return null;
}

export default function SSOCallbackPage() {
  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center"
      style={{ backgroundColor: "var(--ps-canvas)" }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo.jpg"
        alt="Purusharth Studio"
        className="h-12 w-12 rounded-full border object-cover"
        style={{ borderColor: "var(--ps-border)" }}
      />
      <p className="font-display text-2xl tracking-tight">Signing you in</p>
      <p className="text-sm" style={{ color: "var(--ps-ink-secondary)" }}>
        Completing your secure sign-in to Purusharth Studio…
      </p>
      <Suspense fallback={null}>
        <CallbackHandler />
      </Suspense>
    </div>
  );
}
