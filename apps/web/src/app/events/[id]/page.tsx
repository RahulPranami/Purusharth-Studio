"use client";

import { SignInButton, useAuth } from "@clerk/nextjs";
import { ArrowLeft, ChevronLeft, ChevronRight, CloudUpload, Heart, Lock, QrCode, Settings, Sparkles, Users, X } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { LuxuryQR } from "@/components/luxury-qr";
import { EventAccessRole, useStudioStore } from "@/components/studio-store";

const FILTERS = ["All Photos", "Highlights", "Wedding", "Engagement", "Photos of You"];

function EventDetailContent() {
  const params = useParams<{ id: string }>();
  const { isLoaded, isSignedIn } = useAuth();
  const {
    events,
    photos,
    favouriteIds,
    participants,
    demoRole,
    toggleFavourite,
    submitUpload,
    updateEvent,
    addParticipant,
    changeRole,
  } = useStudioStore();

  const event = useMemo(() => events.find((e) => e.id === params.id) ?? events[0], [events, params.id]);
  const [filter, setFilter] = useState("All Photos");
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [qrOpen, setQrOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [participantsOpen, setParticipantsOpen] = useState(false);
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestRole, setGuestRole] = useState<EventAccessRole>("Guest Access");
  const [caption, setCaption] = useState("");
  const [uploadToast, setUploadToast] = useState("");
  const [scanning, setScanning] = useState(false);

  // Strict quarantine: pending uploads stay invisible until Studio Console approves them!
  const visiblePhotos = useMemo(() => {
    const approved = photos.filter((p) => p.eventId === event.id && p.moderationStatus === "approved");
    const base = approved.length ? approved : photos.filter((p) => p.moderationStatus === "approved");
    if (filter === "All Photos") return base;
    if (filter === "Photos of You") return base.filter((p) => p.matchedFace);
    return base.filter((p) => p.category === filter);
  }, [photos, event.id, filter]);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxIdx(null);
      if (e.key === "ArrowRight") setLightboxIdx((i) => (i === null ? null : (i + 1) % visiblePhotos.length));
      if (e.key === "ArrowLeft") setLightboxIdx((i) => (i === null ? null : (i - 1 + visiblePhotos.length) % visiblePhotos.length));
      if (e.key.toLowerCase() === "f" && visiblePhotos[lightboxIdx]) toggleFavourite(visiblePhotos[lightboxIdx].id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxIdx, visiblePhotos, toggleFavourite]);

  const handleUpload = (e: React.FormEvent) => {
    e.preventDefault();
    const created = submitUpload(event.id, caption, "Wedding");
    setCaption("");
    setUploadOpen(false);
    setUploadToast(
      created.moderationStatus === "pending"
        ? "Uploaded to quarantine — approve in Studio Console to publish."
        : "Published straight to gallery."
    );
    setTimeout(() => setUploadToast(""), 3500);
  };

  const triggerScan = () => {
    setFilter("Photos of You");
    setScanning(true);
    setTimeout(() => setScanning(false), 1200);
  };

  const activePhoto = lightboxIdx !== null ? visiblePhotos[lightboxIdx] : null;

  if (!event.isPublic && !isLoaded) {
    return (
      <div className="mx-auto h-72 max-w-md animate-pulse rounded-3xl border" style={{ backgroundColor: "var(--ps-surface-low)", borderColor: "var(--ps-border)" }} />
    );
  }

  if (!event.isPublic && !isSignedIn) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center justify-center gap-4 rounded-3xl border p-10 text-center" style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}>
        <div className="flex h-14 w-14 items-center justify-center rounded-full" style={{ backgroundColor: "var(--ps-primary-soft)" }}>
          <Lock className="h-6 w-6" style={{ color: "var(--ps-primary)" }} />
        </div>
        <h1 className="font-display text-3xl tracking-tight">Private Gallery</h1>
        <p className="text-sm" style={{ color: "var(--ps-ink-secondary)" }}>
          Sign in with Google or email to view <strong>{event.title}</strong>.
        </p>
        <div className="mt-2 flex flex-col gap-2 w-full">
          <SignInButton mode="redirect">
            <button
              type="button"
              className="w-full rounded-full py-3 text-sm font-semibold text-white transition hover:opacity-90"
              style={{ backgroundColor: "var(--ps-primary)" }}
            >
              Sign In to Unlock
            </button>
          </SignInButton>
          <Link href="/" className="py-2 text-xs font-medium" style={{ color: "var(--ps-ink-secondary)" }}>
            Back to Public Portfolios
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex h-10 w-10 items-center justify-center rounded-full border"
            style={{ borderColor: "var(--ps-border)", backgroundColor: "var(--ps-surface)" }}
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="font-display text-3xl tracking-tight">{event.title}</h1>
            <p className="text-xs" style={{ color: "var(--ps-ink-secondary)" }}>
              {event.category} · {event.date}
              {isSignedIn && (
                <>
                  {" "}· Code <span className="font-mono font-semibold">{event.code}</span>
                </>
              )}
            </p>
          </div>
        </div>

        {isSignedIn && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={triggerScan}
              className="flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold"
              style={{ borderColor: "var(--ps-border-strong)", backgroundColor: "var(--ps-surface)" }}
            >
              <Sparkles className="h-3.5 w-3.5" style={{ color: "var(--ps-primary)" }} />
              AI Face Match
            </button>
            <button
              type="button"
              onClick={() => setQrOpen(true)}
              className="flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold"
              style={{ borderColor: "var(--ps-border-strong)", backgroundColor: "var(--ps-primary-soft)", color: "var(--ps-primary)" }}
            >
              <QrCode className="h-3.5 w-3.5" />
              Invite QR
            </button>
            <button
              type="button"
              onClick={() => setParticipantsOpen(true)}
              aria-label="Participants"
              className="flex h-9 w-9 items-center justify-center rounded-full border"
              style={{ borderColor: "var(--ps-border-strong)", backgroundColor: "var(--ps-surface)" }}
            >
              <Users className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Event Settings"
              className="flex h-9 w-9 items-center justify-center rounded-full border"
              style={{ borderColor: "var(--ps-border-strong)", backgroundColor: "var(--ps-surface)" }}
            >
              <Settings className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-white"
              style={{ backgroundColor: "var(--ps-primary)" }}
            >
              <CloudUpload className="h-3.5 w-3.5" />
              Upload Photo
            </button>
          </div>
        )}
      </div>

      {uploadToast && (
        <div
          className="rounded-xl border px-4 py-3 text-sm font-medium"
          style={{ backgroundColor: "var(--ps-success-bg)", borderColor: "var(--ps-border)", color: "var(--ps-success)" }}
        >
          {uploadToast}
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => {
          const active = filter === f;
          return (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className="rounded-full border px-4 py-2 text-xs font-semibold transition"
              style={{
                backgroundColor: active ? "var(--ps-ink)" : "var(--ps-surface)",
                borderColor: active ? "var(--ps-ink)" : "var(--ps-border)",
                color: active ? "var(--ps-canvas)" : "var(--ps-ink-secondary)",
              }}
            >
              {f}
            </button>
          );
        })}
      </div>

      {/* Grid or Skeleton Shimmer */}
      {scanning ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="ps-shimmer aspect-square rounded-2xl" style={{ backgroundColor: "var(--ps-surface-low)" }} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {visiblePhotos.map((photo, idx) => {
            const isFav = favouriteIds.includes(photo.id);
            return (
              <div
                key={photo.id}
                onClick={() => setLightboxIdx(idx)}
                className="group relative aspect-square cursor-pointer overflow-hidden rounded-2xl border"
                style={{ borderColor: "var(--ps-border)" }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo.url} alt={photo.caption} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                <button
                  type="button"
                  aria-label="Toggle favourite"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFavourite(photo.id);
                  }}
                  className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full text-white transition"
                  style={{ backgroundColor: isFav ? "#8C5851" : "rgba(26,22,21,0.5)" }}
                >
                  <Heart className="h-4 w-4" fill={isFav ? "currentColor" : "none"} />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Espresso Charcoal #1A1615 Fullscreen Lightbox */}
      {activePhoto && lightboxIdx !== null && (
        <div className="fixed inset-0 z-50 flex flex-col justify-between p-5" style={{ backgroundColor: "#1A1615", color: "#F8F6F1" }}>
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-xl">{event.title}</h3>
              <p className="text-xs text-[#F8F6F1]/70">
                {lightboxIdx + 1} / {visiblePhotos.length} · Use ← → keys · F to Favourite · Esc to close
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleFavourite(activePhoto.id)}
                className="flex items-center gap-1.5 whitespace-nowrap rounded-full border border-white/20 px-4 py-2 text-xs font-semibold"
              >
                <Heart className="h-4 w-4" fill={favouriteIds.includes(activePhoto.id) ? "#F2A69D" : "none"} />
                Favourite
              </button>
              <button
                type="button"
                onClick={() => setLightboxIdx(null)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="relative flex flex-1 items-center justify-center py-6">
            <button
              type="button"
              onClick={() => setLightboxIdx((lightboxIdx - 1 + visiblePhotos.length) % visiblePhotos.length)}
              className="absolute left-2 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={activePhoto.url} alt={activePhoto.caption} className="max-h-[76vh] max-w-full rounded-xl object-contain" />
            <button
              type="button"
              onClick={() => setLightboxIdx((lightboxIdx + 1) % visiblePhotos.length)}
              className="absolute right-2 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          <p className="text-center text-xs text-[#F8F6F1]/70">
            {activePhoto.caption} · Purusharth Studio · Original HD
          </p>
        </div>
      )}

      {/* QR Invite Modal */}
      {qrOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A1615]/70 p-4 backdrop-blur-sm" onClick={() => setQrOpen(false)}>
          <div className="relative w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => setQrOpen(false)} className="absolute right-4 top-4 z-10 rounded-full p-1.5" style={{ backgroundColor: "var(--ps-surface-low)" }}>
              <X className="h-4 w-4" />
            </button>
            <LuxuryQR
              value={`https://purusharth.studio/e/${event.id}?code=${event.code}`}
              title={event.title}
              code={event.code}
              accessLabel={event.accessLabel}
            />
          </div>
        </div>
      )}

      {/* Participants & Role Management Modal (d5, d16, d19) */}
      {participantsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm" onClick={() => setParticipantsOpen(false)}>
          <div
            className="w-full max-w-lg space-y-5 rounded-3xl border p-6 shadow-xl"
            style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl">Participants</h2>
              <button type="button" onClick={() => setParticipantsOpen(false)}><X className="h-5 w-5" /></button>
            </div>
            <div className="max-h-60 space-y-2.5 overflow-y-auto">
              {participants.filter((p) => p.eventId === event.id || p.eventId === "vidhi-raj").map((p) => (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3" style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border)" }}>
                  <div>
                    <p className="text-sm font-semibold">{p.name}</p>
                    <p className="text-xs" style={{ color: "var(--ps-ink-secondary)" }}>{p.email}</p>
                  </div>
                  <select
                    value={p.role}
                    onChange={(e) => changeRole(p.id, e.target.value as EventAccessRole)}
                    className="rounded-lg border px-2 py-1 text-xs font-semibold"
                    style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border-strong)" }}
                  >
                    <option value="Guest Access">Guest Access</option>
                    <option value="Full Access">Full Access</option>
                    <option value="Event Admin">Event Admin</option>
                  </select>
                </div>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!guestName.trim() || !guestEmail.trim()) return;
                addParticipant(event.id, guestName, guestEmail, guestRole);
                setGuestName("");
                setGuestEmail("");
              }}
              className="space-y-3 border-t pt-4"
              style={{ borderColor: "var(--ps-border)" }}
            >
              <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--ps-ink-secondary)" }}>Add Guest</p>
              <div className="grid gap-2 sm:grid-cols-2">
                <input required value={guestName} onChange={(e) => setGuestName(e.target.value)} placeholder="Name" className="h-10 rounded-xl border px-3 text-sm" style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border-strong)" }} />
                <input required type="email" value={guestEmail} onChange={(e) => setGuestEmail(e.target.value)} placeholder="Email" className="h-10 rounded-xl border px-3 text-sm" style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border-strong)" }} />
              </div>
              <div className="flex items-center gap-2">
                <select value={guestRole} onChange={(e) => setGuestRole(e.target.value as EventAccessRole)} className="h-10 flex-1 rounded-xl border px-3 text-sm" style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border-strong)" }}>
                  <option value="Guest Access">Guest Access</option>
                  <option value="Full Access">Full Access</option>
                  <option value="Event Admin">Event Admin</option>
                </select>
                <button type="submit" className="h-10 rounded-xl px-5 text-xs font-semibold text-white" style={{ backgroundColor: "var(--ps-primary)" }}>
                  Invite
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Event Settings Modal (d3) */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm" onClick={() => setSettingsOpen(false)}>
          <div
            className="w-full max-w-md space-y-4 rounded-3xl border p-6 shadow-xl"
            style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl">Event Settings</h2>
              <button type="button" onClick={() => setSettingsOpen(false)}><X className="h-5 w-5" /></button>
            </div>
            <label className="block space-y-1 text-xs font-medium" style={{ color: "var(--ps-ink-secondary)" }}>
              Event Title
              <input value={event.title} onChange={(e) => updateEvent(event.id, { title: e.target.value })} className="h-11 w-full rounded-xl border px-3 text-sm" style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border-strong)", color: "var(--ps-ink)" }} />
            </label>
            <label className="block space-y-1 text-xs font-medium" style={{ color: "var(--ps-ink-secondary)" }}>
              Storage Destination
              <select value={event.destination} onChange={(e) => updateEvent(event.id, { destination: e.target.value as typeof event.destination })} className="h-11 w-full rounded-xl border px-3 text-sm" style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border-strong)", color: "var(--ps-ink)" }}>
                <option value="Cloud R2">Cloud R2</option>
                <option value="Studio NAS Sync">Studio NAS Sync</option>
                <option value="Both">Both</option>
              </select>
            </label>
            <label className="flex cursor-pointer items-center justify-between rounded-xl border p-3 text-sm" style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border)" }}>
              Allow Guest Uploads
              <input type="checkbox" checked={event.allowGuestUploads} onChange={(e) => updateEvent(event.id, { allowGuestUploads: e.target.checked })} className="h-4 w-4 accent-[#8C5851]" />
            </label>
            <label className="flex cursor-pointer items-center justify-between rounded-xl border p-3 text-sm" style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border)" }}>
              Show in Public Portfolio
              <input type="checkbox" checked={Boolean(event.isPublic)} onChange={(e) => updateEvent(event.id, { isPublic: e.target.checked })} className="h-4 w-4 accent-[#8C5851]" />
            </label>
          </div>
        </div>
      )}

      {/* Upload Modal */}
      {uploadOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleUpload}
            className="w-full max-w-md space-y-4 rounded-3xl border p-6 shadow-xl"
            style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl">Upload Photo</h2>
              <button type="button" onClick={() => setUploadOpen(false)}><X className="h-5 w-5" /></button>
            </div>
            <p className="rounded-xl p-3 text-xs font-medium" style={{ backgroundColor: demoRole === "client" ? "var(--ps-warning-bg)" : "var(--ps-success-bg)", color: demoRole === "client" ? "var(--ps-warning)" : "var(--ps-success)" }}>
              {demoRole === "client"
                ? "Guest uploads enter moderation quarantine (hidden until approved in Studio Console)."
                : "Owner / Staff uploads publish straight into the gallery."}
            </p>
            <input
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Photo caption (e.g. Dance floor candid)"
              className="w-full rounded-xl border px-4 py-3 text-sm outline-none"
              style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border-strong)" }}
            />
            <button type="submit" className="w-full rounded-xl py-3 text-sm font-semibold text-white" style={{ backgroundColor: "var(--ps-primary)" }}>
              {demoRole === "client" ? "Submit for Approval" : "Publish Photo"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export default function EventDetailPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm" style={{ color: "var(--ps-ink-secondary)" }}>Loading gallery...</div>}>
      <EventDetailContent />
    </Suspense>
  );
}
