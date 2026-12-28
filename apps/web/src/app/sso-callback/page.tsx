import { AuthenticateWithRedirectCallback } from "@clerk/nextjs";
import { Suspense } from "react";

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
        <AuthenticateWithRedirectCallback />
      </Suspense>
    </div>
  );
}
