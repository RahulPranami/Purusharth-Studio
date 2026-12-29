"use client";

import { useAuth } from "@clerk/nextjs";
import { eventCodeSchema } from "@purusharth/shared";
import { Check, Grid2X2, List, Lock, QrCode, Search, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { LuxuryQR } from "@/components/luxury-qr";
import { PublicLanding } from "@/components/public-landing";
import { useStudioStore, WebEvent } from "@/components/studio-store";

const CATEGORIES = ["All", "Wedding", "Engagement", "Kanku Pagla"];

export default function HomePage() {
  const { isLoaded, isSignedIn } = useAuth();
  const { events, joinEventByCode } = useStudioStore();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [joinOpen, setJoinOpen] = useState(false);
  const [codeInput, setCodeInput] = useState("KANKU9");
  const [joinError, setJoinError] = useState("");
  const [joinToast, setJoinToast] = useState("");
  const [qrEvent, setQrEvent] = useState<WebEvent | null>(null);

  const publicEvents = useMemo(() => events.filter((e) => e.isPublic), [events]);

  const filtered = useMemo(() => {
    return events.filter((e) => {
      if (!isSignedIn && !e.isPublic) return false;
      if (!isSignedIn) return true;
      const okCat = category === "All" || e.category === category;
      const okQ =
        !query.trim() ||
        e.title.toLowerCase().includes(query.trim().toLowerCase()) ||
        e.code.toLowerCase().includes(query.trim().toLowerCase());
      return okCat && okQ;
    });
  }, [events, category, query, isSignedIn]);

  if (!isLoaded) {
    return (
      <div className="space-y-8" aria-busy="true" aria-label="Loading galleries">
        <div className="ps-shimmer h-12 w-64 rounded-2xl" style={{ backgroundColor: "var(--ps-surface-low)" }} />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="ps-shimmer h-80 rounded-2xl border"
              style={{ backgroundColor: "var(--ps-surface-low)", borderColor: "var(--ps-border)" }}
            />
          ))}
        </div>
      </div>
    );
  }

  if (!isSignedIn) {
    return <PublicLanding events={publicEvents} />;
  }

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = eventCodeSchema.safeParse(codeInput);
    if (!parsed.success) {
      setJoinError(parsed.error.issues[0]?.message ?? "Enter a valid 4–8 character Event Code (e.g. KANKU9).");
      return;
    }
    const joined = joinEventByCode(parsed.data);
    if (!joined) {
      setJoinError("Enter a valid 4–8 character Event Code (e.g. KANKU9).");
      return;
    }
    setJoinError("");
    setJoinOpen(false);
    setJoinToast(`Joined "${joined.title}" (${joined.code})`);
    setTimeout(() => setJoinToast(""), 4000);
  };

  return (
    <div className="space-y-8">
      {/* Hero Header */}
      <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
        <div>
          <h1 className="font-display text-4xl tracking-tight md:text-5xl">
            {isSignedIn ? "Your Galleries" : "Portfolio"}
          </h1>
          {!isSignedIn && (
            <p className="mt-1.5 text-sm" style={{ color: "var(--ps-ink-secondary)" }}>
              Selected celebrations photographed by Purusharth Studio.
            </p>
          )}
        </div>
        {isSignedIn && (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setJoinOpen(true)}
              className="flex items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-semibold transition hover:opacity-85"
              style={{ borderColor: "var(--ps-border-strong)", backgroundColor: "var(--ps-surface)" }}
            >
              <QrCode className="h-4 w-4" style={{ color: "var(--ps-primary)" }} />
              Join with Code
            </button>
            <Link
              href="/events/vidhi-raj?tab=matches"
              className="flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
              style={{ backgroundColor: "var(--ps-primary)" }}
            >
              <Sparkles className="h-4 w-4" />
              Find My Photos
            </Link>
          </div>
        )}
      </div>

      {/* Filters Toolbar (signed-in only) */}
      {isSignedIn && (
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((c) => {
            const active = category === c;
            return (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className="rounded-full border px-4 py-2 text-xs font-semibold transition"
                style={{
                  backgroundColor: active ? "var(--ps-ink)" : "var(--ps-surface)",
                  borderColor: active ? "var(--ps-ink)" : "var(--ps-border)",
                  color: active ? "var(--ps-canvas)" : "var(--ps-ink-secondary)",
                }}
              >
                {c}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div
            className="flex items-center gap-2 rounded-xl border px-3 py-2"
            style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}
          >
            <Search className="h-4 w-4" style={{ color: "var(--ps-ink-muted)" }} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search gallery or code..."
              className="w-44 bg-transparent text-sm outline-none"
            />
          </div>
          <div
            className="flex rounded-xl border p-1"
            style={{ backgroundColor: "var(--ps-surface-low)", borderColor: "var(--ps-border)" }}
          >
            <button
              type="button"
              onClick={() => setView("grid")}
              aria-label="Grid view"
              className="rounded-lg p-1.5"
              style={{ backgroundColor: view === "grid" ? "var(--ps-surface)" : "transparent" }}
            >
              <Grid2X2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setView("list")}
              aria-label="List view"
              className="rounded-lg p-1.5"
              style={{ backgroundColor: view === "list" ? "var(--ps-surface)" : "transparent" }}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
      )}

      {joinToast && (
        <div
          role="status"
          className="flex items-center justify-between rounded-2xl border px-4 py-3 text-sm font-medium"
          style={{
            backgroundColor: "var(--ps-success-bg)",
            borderColor: "var(--ps-border)",
            color: "var(--ps-success)",
          }}
        >
          <span className="flex items-center gap-2">
            <Check className="h-4 w-4" />
            {joinToast}
          </span>
          <button type="button" onClick={() => setJoinToast("")} aria-label="Dismiss notice">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Events Grid/List */}
      {filtered.length === 0 ? (
        <div
          className="rounded-3xl border p-12 text-center"
          style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}
        >
          <p className="font-display text-2xl">No matching galleries</p>
          <p className="mt-1 text-sm" style={{ color: "var(--ps-ink-secondary)" }}>
            Try clearing your search or category filter, or join an event with an Event Code.
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory("All");
              setQuery("");
            }}
            className="mt-4 rounded-full border px-5 py-2 text-xs font-semibold transition hover:opacity-80"
            style={{ borderColor: "var(--ps-border-strong)", color: "var(--ps-primary)" }}
          >
            Clear filters
          </button>
        </div>
      ) : (
      <div className={view === "grid" ? "grid gap-6 sm:grid-cols-2 lg:grid-cols-3" : "space-y-4"}>
        {filtered.map((event) => (
          <article
            key={event.id}
            className={`group overflow-hidden rounded-2xl border shadow-sm transition hover:shadow-md ${view === "list" ? "flex flex-col sm:flex-row" : "flex flex-col"}`}
            style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}
          >
            <Link
              href={`/events/${event.id}`}
              className={`relative block overflow-hidden ${view === "list" ? "aspect-video sm:w-64 sm:shrink-0 sm:aspect-auto" : "aspect-[4/3]"}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={event.coverUrl}
                alt={event.title}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
              />
              {/* Soft gradient fade into card surface */}
              {view === "grid" ? (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-28"
                  style={{
                    background:
                      "linear-gradient(to bottom, transparent 0%, color-mix(in srgb, var(--ps-surface) 38%, transparent) 42%, color-mix(in srgb, var(--ps-surface) 84%, transparent) 78%, var(--ps-surface) 100%)",
                  }}
                />
              ) : (
                <>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-16 sm:hidden"
                    style={{
                      background:
                        "linear-gradient(to bottom, transparent 0%, var(--ps-surface) 100%)",
                    }}
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 right-0 hidden w-20 sm:block"
                    style={{
                      background:
                        "linear-gradient(to right, transparent 0%, var(--ps-surface) 100%)",
                    }}
                  />
                </>
              )}
              <span
                className="absolute right-3 top-3 rounded-full px-3 py-1 text-[11px] font-medium text-[#F8F6F1]"
                style={{ backgroundColor: "rgba(26,22,21,0.74)" }}
              >
                {event.photoCount} Photos
              </span>
            </Link>

            <div className={`relative z-10 flex flex-1 flex-col justify-between gap-4 px-5 pb-5 ${view === "list" ? "pt-5" : "-mt-8 pt-2"}`}>
              <div className="flex items-start justify-between gap-2.5">
                <div className="min-w-0">
                  <Link href={`/events/${event.id}`} className="font-display block truncate text-2xl tracking-tight hover:underline">
                    {event.title}
                  </Link>
                  <p className="mt-0.5 text-xs" style={{ color: "var(--ps-ink-secondary)" }}>
                    {event.category} · {event.date}
                    {isSignedIn && (
                      <>
                        {" "}· <span className="font-mono font-semibold">{event.code}</span>
                      </>
                    )}
                  </p>
                </div>
                {isSignedIn && (
                  <span
                    className="inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-medium"
                    style={{
                      backgroundColor: event.isPublic ? "var(--ps-primary-soft)" : "var(--ps-surface-low)",
                      borderColor: "var(--ps-border)",
                      color: event.isPublic ? "var(--ps-primary)" : "var(--ps-ink-secondary)",
                    }}
                  >
                    {!event.isPublic && <Lock className="h-2.5 w-2.5" />}
                    {event.isPublic ? "Public" : "Private"}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between border-t pt-3" style={{ borderColor: "var(--ps-border)" }}>
                {isSignedIn ? (
                  <button
                    type="button"
                    onClick={() => setQrEvent(event)}
                    className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition hover:opacity-85"
                    style={{ backgroundColor: "var(--ps-primary-soft)", color: "var(--ps-primary)" }}
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    QR Pass
                  </button>
                ) : (
                  <span className="text-xs" style={{ color: "var(--ps-ink-muted)" }}>
                    Public showcase
                  </span>
                )}
                <Link
                  href={`/events/${event.id}`}
                  className="text-xs font-semibold"
                  style={{ color: "var(--ps-ink)" }}
                >
                  Open Gallery →
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
      )}

      {/* Join Modal */}
      {joinOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleJoin}
            className="w-full max-w-md space-y-4 rounded-3xl border p-6 shadow-xl"
            style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl">Join an Event</h2>
              <button type="button" onClick={() => setJoinOpen(false)}><X className="h-5 w-5" /></button>
            </div>
            <p className="text-sm" style={{ color: "var(--ps-ink-secondary)" }}>
              Enter the 6-character Event Code shared by the couple or Purusharth Studio.
            </p>
            <div className="flex items-center justify-between">
              <label htmlFor="join-code-input" className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--ps-ink-secondary)" }}>
                Event Code
              </label>
              <button
                type="button"
                onClick={() => {
                  setCodeInput("KANKU9");
                  setJoinError("");
                }}
                className="text-xs font-semibold"
                style={{ color: "var(--ps-primary)" }}
              >
                Sample: KANKU9
              </button>
            </div>
            <input
              id="join-code-input"
              value={codeInput}
              onChange={(e) => {
                setCodeInput(e.target.value.toUpperCase());
                if (joinError) setJoinError("");
              }}
              placeholder="OXSUB0"
              className="w-full rounded-xl border px-4 py-3 font-mono text-lg font-bold tracking-[0.26em] outline-none"
              style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border-strong)" }}
            />
            {joinError && <p role="alert" className="text-xs font-medium" style={{ color: "var(--ps-danger)" }}>{joinError}</p>}
            <button
              type="submit"
              className="w-full rounded-xl py-3 text-sm font-semibold text-white"
              style={{ backgroundColor: "var(--ps-primary)" }}
            >
              Join Event
            </button>
          </form>
        </div>
      )}

      {/* Luxury QR Modal */}
      {qrEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A1615]/70 p-4 backdrop-blur-sm"
          onClick={() => setQrEvent(null)}
        >
          <div className="relative w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setQrEvent(null)}
              className="absolute right-4 top-4 z-10 rounded-full p-1.5"
              style={{ backgroundColor: "var(--ps-surface-low)" }}
            >
              <X className="h-4 w-4" />
            </button>
            <LuxuryQR
              value={`https://purusharth.studio/e/${qrEvent.id}?code=${qrEvent.code}`}
              title={qrEvent.title}
              code={qrEvent.code}
              accessLabel={qrEvent.accessLabel}
            />
          </div>
        </div>
      )}
    </div>
  );
}
