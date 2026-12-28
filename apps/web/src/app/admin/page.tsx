"use client";

import { SignInButton, useAuth } from "@clerk/nextjs";
import { CheckCircle2, CloudUpload, Lock, Plus, X } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { EventAccessRole, useStudioStore } from "@/components/studio-store";

type AdminTab = "overview" | "approvals" | "events" | "uploads" | "users" | "audit";

export default function StudioAdminPage() {
  const { isLoaded, isSignedIn } = useAuth();
  const {
    events,
    photos,
    participants,
    auditLogs,
    demoRole,
    pendingCount,
    autoApproveStaff,
    enforceUploadLimits,
    approvePhoto,
    batchApprove,
    rejectPhoto,
    changeQuota,
    changeRole,
    createEvent,
    updateEvent,
    uploadRealPhoto,
    setAutoApproveStaff,
    setEnforceUploadLimits,
  } = useStudioStore();

  const [tab, setTab] = useState<AdminTab>("overview");
  const [createOpen, setCreateOpen] = useState(false);
  const [evTitle, setEvTitle] = useState("");
  const [evDate, setEvDate] = useState("Dec 2025");
  const [evCategory, setEvCategory] = useState("Wedding");
  const [evPublic, setEvPublic] = useState(false);

  const [upEventId, setUpEventId] = useState("vidhi-raj");
  const [upCaption, setUpCaption] = useState("");
  const [upCategory, setUpCategory] = useState("Wedding");
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);

  const pendingPhotos = photos.filter((p) => p.moderationStatus === "pending");
  const approvedPhotos = photos.filter((p) => p.moderationStatus === "approved");

  if (!isLoaded) {
    return (
      <div
        className="h-64 animate-pulse rounded-2xl border"
        style={{ backgroundColor: "var(--ps-surface-low)", borderColor: "var(--ps-border)" }}
      />
    );
  }

  if (!isSignedIn) {
    return (
      <div
        className="mx-auto flex max-w-md flex-col items-center gap-4 rounded-3xl border p-10 text-center"
        style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}
      >
        <Lock className="h-7 w-7" style={{ color: "var(--ps-primary)" }} />
        <h1 className="font-display text-2xl">Studio Console</h1>
        <p className="text-sm" style={{ color: "var(--ps-ink-secondary)" }}>
          Sign in with an Owner or Staff account to moderate uploads and manage galleries.
        </p>
        <SignInButton mode="redirect">
          <button
            type="button"
            className="rounded-full px-6 py-2.5 text-sm font-semibold text-white"
            style={{ backgroundColor: "var(--ps-primary)" }}
          >
            Sign In
          </button>
        </SignInButton>
      </div>
    );
  }

  if (demoRole === "client") {
    return (
      <div
        className="mx-auto max-w-md rounded-3xl border p-10 text-center"
        style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}
      >
        <Lock className="mx-auto h-8 w-8" style={{ color: "var(--ps-primary)" }} />
        <h1 className="font-display mt-3 text-2xl">Studio Console Locked</h1>
        <p className="mt-2 text-sm" style={{ color: "var(--ps-ink-secondary)" }}>
          Switch to Owner or Staff role inside Profile → Preferences to manage events and approvals.
        </p>
        <Link
          href="/profile"
          className="mt-5 inline-block rounded-full px-5 py-2.5 text-sm font-semibold text-white"
          style={{ backgroundColor: "var(--ps-primary)" }}
        >
          Open Profile
        </Link>
      </div>
    );
  }

  const handleCreateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evTitle.trim()) return;
    createEvent({ title: evTitle, date: evDate, category: evCategory, isPublic: evPublic });
    setEvTitle("");
    setCreateOpen(false);
  };

  const handleRealUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length) return;
    setUploading(true);
    setUploadMsg("");
    for (const file of Array.from(files)) {
      await uploadRealPhoto(upEventId, file, upCaption || file.name, upCategory);
    }
    setUpCaption("");
    setUploading(false);
    setUploadMsg(`Uploaded ${files.length} ${files.length === 1 ? "photo" : "photos"} to Cloudflare R2.`);
    setTimeout(() => setUploadMsg(""), 4000);
    if (fileRef.current) fileRef.current.value = "";
  };

  const tabs: Array<{ id: AdminTab; label: string }> = [
    { id: "overview", label: "Overview" },
    { id: "approvals", label: `Approvals (${pendingCount})` },
    { id: "events", label: `Events (${events.length})` },
    { id: "uploads", label: "Uploads & R2" },
    { id: "users", label: "Users & Quotas" },
    { id: "audit", label: "Audit Log" },
  ];

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: "var(--ps-primary)" }}>
            {demoRole === "owner" ? "Owner Admin · Dhaval Kakadiya" : "Studio Staff"}
          </p>
          <h1 className="font-display text-4xl tracking-tight">Studio Console</h1>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs font-medium">
          <label className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" checked={autoApproveStaff} onChange={(e) => setAutoApproveStaff(e.target.checked)} className="accent-[#8C5851]" />
            Auto-approve Staff
          </label>
          <label className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" checked={enforceUploadLimits} onChange={(e) => setEnforceUploadLimits(e.target.checked)} className="accent-[#8C5851]" />
            Enforce Limits
          </label>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {[
          { label: "Active Events", val: events.length },
          { label: "Public Portfolio", val: events.filter((e) => e.isPublic).length },
          { label: "Pending Approvals", val: pendingCount, accent: true },
          { label: "Live Photos", val: approvedPhotos.length },
        ].map((k) => (
          <div key={k.label} className="rounded-2xl border p-5" style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}>
            <p className="font-display text-3xl" style={k.accent ? { color: "var(--ps-primary)" } : undefined}>
              {k.val}
            </p>
            <p className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: "var(--ps-ink-secondary)" }}>
              {k.label}
            </p>
          </div>
        ))}
      </div>

      {/* Tab Bar */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className="rounded-full border px-4 py-2 text-xs font-semibold transition"
            style={{
              backgroundColor: tab === t.id ? "var(--ps-ink)" : "var(--ps-surface)",
              borderColor: tab === t.id ? "var(--ps-ink)" : "var(--ps-border)",
              color: tab === t.id ? "var(--ps-canvas)" : "var(--ps-ink-secondary)",
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* a1: Overview */}
      {tab === "overview" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="space-y-4 rounded-2xl border p-6" style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl">Pending Guest Approvals</h2>
              <button type="button" onClick={() => setTab("approvals")} className="text-xs font-semibold" style={{ color: "var(--ps-primary)" }}>
                Review all
              </button>
            </div>
            {pendingPhotos.length === 0 ? (
              <p className="text-sm" style={{ color: "var(--ps-ink-secondary)" }}>All guest uploads are reviewed.</p>
            ) : (
              <div className="space-y-3">
                {pendingPhotos.slice(0, 3).map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-3 rounded-xl p-2" style={{ backgroundColor: "var(--ps-canvas)" }}>
                    <div className="flex items-center gap-3 min-w-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.url} alt={p.caption} className="h-12 w-12 rounded-lg object-cover" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{p.caption}</p>
                        <p className="truncate text-xs" style={{ color: "var(--ps-ink-secondary)" }}>{p.uploadedBy}</p>
                      </div>
                    </div>
                    <button type="button" onClick={() => approvePhoto(p.id)} className="shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold" style={{ backgroundColor: "var(--ps-success-bg, #EDF3F0)", color: "var(--ps-success, #2E5240)" }}>
                      Approve
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-4 rounded-2xl border p-6" style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl">Recent Activity</h2>
              <button type="button" onClick={() => setTab("audit")} className="text-xs font-semibold" style={{ color: "var(--ps-primary)" }}>
                Audit Log
              </button>
            </div>
            <div className="space-y-2.5">
              {auditLogs.slice(0, 4).map((l) => (
                <div key={l.id} className="flex items-start justify-between gap-2 border-b pb-2.5 last:border-0" style={{ borderColor: "var(--ps-border)" }}>
                  <div>
                    <p className="text-sm font-medium">{l.summary}</p>
                    <p className="text-xs" style={{ color: "var(--ps-ink-muted)" }}>{l.actor}</p>
                  </div>
                  <span className="shrink-0 text-[11px]" style={{ color: "var(--ps-ink-muted)" }}>{l.createdAt}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* a5: Approvals */}
      {tab === "approvals" && (
        <div className="space-y-4">
          {pendingPhotos.length > 0 && (
            <button
              type="button"
              onClick={batchApprove}
              className="rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
              style={{ backgroundColor: "var(--ps-primary)" }}
            >
              Approve All ({pendingPhotos.length})
            </button>
          )}
          {pendingPhotos.length === 0 ? (
            <div className="rounded-2xl border p-10 text-center" style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}>
              <CheckCircle2 className="mx-auto h-7 w-7" style={{ color: "var(--ps-success, #2E5240)" }} />
              <p className="font-display mt-2 text-xl">Queue is clear</p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {pendingPhotos.map((p) => (
                <div key={p.id} className="flex overflow-hidden rounded-2xl border" style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.url} alt={p.caption} className="h-32 w-28 object-cover" />
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <p className="text-sm font-semibold">{p.caption}</p>
                      <p className="text-xs" style={{ color: "var(--ps-ink-secondary)" }}>{p.uploadedBy} · {p.sizeMb} MB</p>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => approvePhoto(p.id)} className="rounded-lg px-3 py-1.5 text-xs font-semibold" style={{ backgroundColor: "var(--ps-success-bg, #EDF3F0)", color: "var(--ps-success, #2E5240)" }}>
                        Approve
                      </button>
                      <button type="button" onClick={() => rejectPhoto(p.id, "Blurry / duplicate")} className="rounded-lg px-3 py-1.5 text-xs font-semibold" style={{ backgroundColor: "var(--ps-danger-bg, #FBECEE)", color: "var(--ps-danger, #7A1F28)" }}>
                        Reject
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* a2: Events Management */}
      {tab === "events" && (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold text-white"
            style={{ backgroundColor: "var(--ps-primary)" }}
          >
            <Plus className="h-4 w-4" />
            New Event
          </button>
          <div className="overflow-x-auto rounded-2xl border" style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}>
            <table className="w-full text-left text-sm">
              <thead className="border-b text-[11px] uppercase tracking-wider" style={{ backgroundColor: "var(--ps-surface-low)", borderColor: "var(--ps-border)", color: "var(--ps-ink-secondary)" }}>
                <tr>
                  <th className="px-4 py-3">Event</th>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Visibility</th>
                  <th className="px-4 py-3">Guest Uploads</th>
                  <th className="px-4 py-3">Open</th>
                </tr>
              </thead>
              <tbody>
                {events.map((ev) => (
                  <tr key={ev.id} className="border-b last:border-0" style={{ borderColor: "var(--ps-border)" }}>
                    <td className="px-4 py-3 font-medium">{ev.title}</td>
                    <td className="px-4 py-3 font-mono text-xs">{ev.code}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => updateEvent(ev.id, { isPublic: !ev.isPublic })}
                        className="rounded-full px-3 py-1 text-[11px] font-semibold"
                        style={{
                          backgroundColor: ev.isPublic ? "var(--ps-primary-soft)" : "var(--ps-surface-low)",
                          color: ev.isPublic ? "var(--ps-primary)" : "var(--ps-ink-secondary)",
                        }}
                      >
                        {ev.isPublic ? "Public Portfolio" : "Private"}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={ev.allowGuestUploads}
                        onChange={(e) => updateEvent(ev.id, { allowGuestUploads: e.target.checked })}
                        className="h-4 w-4 accent-[#8C5851]"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <Link href={`/events/${ev.id}`} className="text-xs font-semibold" style={{ color: "var(--ps-primary)" }}>
                        Gallery
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* a4: Browser Folder Uploader & R2 */}
      {tab === "uploads" && (
        <div className="space-y-5 rounded-2xl border p-6 sm:p-8" style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}>
          <div className="space-y-1">
            <h2 className="font-display text-2xl">Upload directly to Cloudflare R2</h2>
            <p className="text-xs" style={{ color: "var(--ps-ink-secondary)" }}>
              Select one or more photos to publish directly into the R2 bucket (`purusharth-studio`). NAS Connector & AI indexing queue will connect in Phase 2.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <select
              value={upEventId}
              onChange={(e) => setUpEventId(e.target.value)}
              className="h-11 rounded-xl border px-3 text-sm"
              style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border-strong)" }}
            >
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>{ev.title}</option>
              ))}
            </select>
            <input
              value={upCaption}
              onChange={(e) => setUpCaption(e.target.value)}
              placeholder="Optional caption"
              className="h-11 rounded-xl border px-3 text-sm"
              style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border-strong)" }}
            />
            <select
              value={upCategory}
              onChange={(e) => setUpCategory(e.target.value)}
              className="h-11 rounded-xl border px-3 text-sm"
              style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border-strong)" }}
            >
              {["Wedding", "Highlights", "Engagement", "Reception"].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div
            onClick={() => fileRef.current?.click()}
            className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed p-10 text-center transition hover:opacity-85"
            style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border-strong)" }}
          >
            <CloudUpload className="h-8 w-8" style={{ color: "var(--ps-primary)" }} />
            <p className="text-sm font-semibold">{uploading ? "Uploading to R2…" : "Click to choose photos"}</p>
            <p className="text-xs" style={{ color: "var(--ps-ink-muted)" }}>JPG, PNG, or WEBP</p>
            <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={handleRealUpload} />
          </div>
          {uploadMsg && (
            <p className="text-xs font-semibold" style={{ color: "var(--ps-success, #2E5240)" }}>{uploadMsg}</p>
          )}
        </div>
      )}

      {/* a3 + a6: Users, Roles & Quotas */}
      {tab === "users" && (
        <div className="space-y-3">
          {participants.map((u) => {
            const pct = u.quotaMb ? Math.min(100, Math.round((u.usedMb / u.quotaMb) * 100)) : 8;
            const warn = u.quotaMb ? pct >= 80 : false;
            return (
              <div key={u.id} className="space-y-3 rounded-2xl border p-5" style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold">{u.name}</p>
                    <p className="text-xs" style={{ color: "var(--ps-ink-secondary)" }}>{u.email}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <select
                      value={u.role}
                      onChange={(e) => changeRole(u.id, e.target.value as EventAccessRole)}
                      className="rounded-lg border px-2.5 py-1 text-xs font-semibold"
                      style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border-strong)" }}
                    >
                      <option value="Guest Access">Guest Access</option>
                      <option value="Full Access">Full Access</option>
                      <option value="Event Admin">Event Admin</option>
                    </select>
                    <span className="text-xs font-semibold" style={{ color: warn ? "var(--ps-warning, #8C621C)" : "var(--ps-ink-secondary)" }}>
                      {(u.usedMb / 1024).toFixed(1)} GB / {u.quotaMb ? `${Math.round(u.quotaMb / 1024)} GB` : "Unlimited"}
                    </span>
                  </div>
                </div>
                <div className="h-2 overflow-hidden rounded-full" style={{ backgroundColor: "var(--ps-surface-low)" }}>
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: warn ? "var(--ps-warning, #8C621C)" : "var(--ps-primary)" }} />
                </div>
                {demoRole === "owner" && (
                  <div className="flex gap-2">
                    {[
                      { label: "2 GB", mb: 2048 },
                      { label: "5 GB", mb: 5120 },
                      { label: "Unlimited", mb: null },
                    ].map((q) => (
                      <button
                        key={q.label}
                        type="button"
                        onClick={() => changeQuota(u.id, q.mb)}
                        className="rounded-full px-3 py-1 text-xs font-semibold"
                        style={{
                          backgroundColor: u.quotaMb === q.mb ? "var(--ps-primary)" : "var(--ps-surface-low)",
                          color: u.quotaMb === q.mb ? "#FFFFFF" : "var(--ps-ink)",
                        }}
                      >
                        {q.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Audit Log */}
      {tab === "audit" && (
        <div className="overflow-x-auto rounded-2xl border" style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}>
          <table className="w-full text-left text-sm">
            <thead className="border-b text-[11px] uppercase tracking-wider" style={{ backgroundColor: "var(--ps-surface-low)", borderColor: "var(--ps-border)", color: "var(--ps-ink-secondary)" }}>
              <tr>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Summary</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">When</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.map((l) => (
                <tr key={l.id} className="border-b last:border-0" style={{ borderColor: "var(--ps-border)" }}>
                  <td className="px-4 py-3 font-mono text-xs font-semibold" style={{ color: "var(--ps-primary)" }}>{l.action}</td>
                  <td className="px-4 py-3">{l.summary}</td>
                  <td className="px-4 py-3 text-xs" style={{ color: "var(--ps-ink-secondary)" }}>{l.actor}</td>
                  <td className="px-4 py-3 text-xs" style={{ color: "var(--ps-ink-muted)" }}>{l.createdAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Event Modal (a2) */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleCreateEvent}
            className="w-full max-w-md space-y-4 rounded-3xl border p-6 shadow-xl"
            style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl">New Event</h2>
              <button type="button" onClick={() => setCreateOpen(false)}><X className="h-5 w-5" /></button>
            </div>
            <input
              required
              value={evTitle}
              onChange={(e) => setEvTitle(e.target.value)}
              placeholder="Event title (e.g. Riya & Kabir)"
              className="h-11 w-full rounded-xl border px-4 text-sm outline-none"
              style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border-strong)" }}
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                value={evDate}
                onChange={(e) => setEvDate(e.target.value)}
                placeholder="Date"
                className="h-11 rounded-xl border px-3 text-sm"
                style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border-strong)" }}
              />
              <select
                value={evCategory}
                onChange={(e) => setEvCategory(e.target.value)}
                className="h-11 rounded-xl border px-3 text-sm"
                style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border-strong)" }}
              >
                {["Wedding", "Engagement", "Reception", "Kanku Pagla"].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
              <input type="checkbox" checked={evPublic} onChange={(e) => setEvPublic(e.target.checked)} className="accent-[#8C5851]" />
              List in Public Portfolio (visible without login)
            </label>
            <button type="submit" className="w-full rounded-xl py-3 text-sm font-semibold text-white" style={{ backgroundColor: "var(--ps-primary)" }}>
              Create Event
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
