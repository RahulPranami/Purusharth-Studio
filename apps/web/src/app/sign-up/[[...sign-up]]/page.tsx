import { SignUp } from "@clerk/nextjs";
import { Suspense } from "react";

export default function SignUpPage() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center justify-center py-8">
      <div className="mb-6 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo.jpg"
          alt="Purusharth Studio"
          className="mx-auto mb-3 h-14 w-14 rounded-full border object-cover"
          style={{ borderColor: "var(--ps-border)" }}
        />
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: "var(--ps-primary)" }}>
          Purusharth Studio · Rajkot
        </p>
        <h1 className="font-display mt-1 text-3xl tracking-tight">Create your account</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--ps-ink-secondary)" }}>
          Join with Google or email to view events, save favourites, and upload moments.
        </p>
      </div>
      <Suspense fallback={<div className="h-96 w-full animate-pulse rounded-2xl" style={{ backgroundColor: "var(--ps-surface-low)" }} />}>
        <SignUp />
      </Suspense>
    </div>
  );
}
