"use client";

import { Show, SignInButton, SignOutButton, useUser } from "@clerk/nextjs";
import Link from "next/link";
import { FontThemeId, useStudioStore, WEB_FONT_THEMES } from "@/components/studio-store";

function AccountCard() {
  const { user } = useUser();
  return (
    <section className="space-y-4 rounded-2xl border p-6 shadow-sm" style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}>
      <h2 className="text-xs font-semibold uppercase tracking-[0.16em]" style={{ color: "var(--ps-ink-secondary)" }}>
        Account
      </h2>

      <Show when="signed-in">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={user?.imageUrl || "/logo.jpg"}
              alt={user?.fullName || "Account"}
              className="h-12 w-12 rounded-full border object-cover"
              style={{ borderColor: "var(--ps-border)" }}
            />
            <div>
              <p className="text-sm font-semibold">{user?.fullName || "Purusharth Member"}</p>
              <p className="text-xs" style={{ color: "var(--ps-ink-secondary)" }}>
                {user?.primaryEmailAddress?.emailAddress || ""}
              </p>
            </div>
          </div>
          <SignOutButton>
            <button
              type="button"
              className="rounded-xl border px-4 py-2 text-xs font-semibold transition hover:opacity-80"
              style={{ borderColor: "var(--ps-border-strong)", color: "var(--ps-primary)" }}
            >
              Sign Out
            </button>
          </SignOutButton>
        </div>
      </Show>

      <Show when="signed-out">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold">Sign in to sync your events</p>
            <p className="text-xs" style={{ color: "var(--ps-ink-secondary)" }}>
              Use Google or Email OTP — same account as the mobile app.
            </p>
          </div>
          <SignInButton mode="redirect">
            <button
              type="button"
              className="rounded-xl px-5 py-2.5 text-xs font-semibold text-white transition hover:opacity-90"
              style={{ backgroundColor: "var(--ps-primary)" }}
            >
              Sign In
            </button>
          </SignInButton>
        </div>
      </Show>
    </section>
  );
}

export default function ProfilePage() {
  const { fontTheme, colorTheme, demoRole, pendingCount, setFontTheme, setColorTheme, setDemoRole } = useStudioStore();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: "var(--ps-primary)" }}>
          Account &amp; Preferences
        </p>
        <h1 className="font-display text-4xl tracking-tight">Profile</h1>
      </div>

      <AccountCard />

      {/* Appearance */}
      <section className="space-y-4 rounded-2xl border p-6 shadow-sm" style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}>
        <h2 className="text-xs font-semibold uppercase tracking-[0.16em]" style={{ color: "var(--ps-ink-secondary)" }}>
          Appearance
        </h2>

        <div className="space-y-2">
          <label htmlFor="ps-font-select" className="block text-sm font-medium">
            App Font
          </label>
          <select
            id="ps-font-select"
            value={fontTheme}
            onChange={(e) => setFontTheme(e.target.value as FontThemeId)}
            className="w-full rounded-xl border px-4 py-3 text-sm font-medium outline-none"
            style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border-strong)" }}
          >
            {WEB_FONT_THEMES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between border-t pt-4" style={{ borderColor: "var(--ps-border)" }}>
          <span className="text-sm font-medium">Gallery Theme</span>
          <div className="flex rounded-xl border p-1" style={{ backgroundColor: "var(--ps-surface-low)", borderColor: "var(--ps-border)" }}>
            {(["light", "dark"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setColorTheme(mode)}
                className="rounded-lg px-4 py-1.5 text-xs font-semibold capitalize"
                style={{
                  backgroundColor: colorTheme === mode ? "var(--ps-surface)" : "transparent",
                }}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Demo Role Switcher */}
      <section className="space-y-4 rounded-2xl border p-6 shadow-sm" style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}>
        <h2 className="text-xs font-semibold uppercase tracking-[0.16em]" style={{ color: "var(--ps-ink-secondary)" }}>
          Demo Role
        </h2>
        <div className="grid grid-cols-3 gap-2">
          {(["owner", "staff", "client"] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setDemoRole(r)}
              className="rounded-xl border py-2.5 text-sm font-semibold capitalize transition"
              style={{
                backgroundColor: demoRole === r ? "var(--ps-primary-soft)" : "var(--ps-canvas)",
                borderColor: demoRole === r ? "var(--ps-primary)" : "var(--ps-border)",
                color: demoRole === r ? "var(--ps-primary)" : "var(--ps-ink-secondary)",
              }}
            >
              {r}
            </button>
          ))}
        </div>

        {demoRole !== "client" && (
          <Link
            href="/admin"
            className="block rounded-xl py-3 text-center text-sm font-semibold text-white"
            style={{ backgroundColor: "var(--ps-ink)" }}
          >
            Open Studio Console ({pendingCount} pending)
          </Link>
        )}
      </section>
    </div>
  );
}
