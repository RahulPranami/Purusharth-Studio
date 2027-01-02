"use client";

import { SignInTrigger, useSupabaseAuth } from "@/components/auth-provider";
import {
  canManagePoliciesAndQuotas,
  formatIsoDateLabel,
  getLifecycleBadgeLabels,
  rejectPhotoSchema,
  summarizePhotosStorageWithFallback,
} from "@purusharth/shared";
import { Check, CheckCircle2, CloudUpload, Lock, Plus, Search, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { EventAccessRole, type ModerationStatus, normalizeToFourRole, useStudioStore } from "@/components/studio-store";

type AdminTab = "overview" | "approvals" | "events" | "uploads" | "users" | "audit";

export default function StudioAdminPage() {
  const { isLoaded, isSignedIn } = useSupabaseAuth();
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
    batchReject,
    runSimulatedExpiryPurge,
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

  const [upEventId, setUpEventId] = useState("");
  const [upCaption, setUpCaption] = useState("");
  const [upCategory, setUpCategory] = useState("Wedding");
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState("");
  const [modFilter, setModFilter] = useState<ModerationStatus>("pending");
  const [selectedModIds, setSelectedModIds] = useState<string[]>([]);
  const [rejectTargetIds, setRejectTargetIds] = useState<string[] | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError, setRejectError] = useState("");
  const [modToast, setModToast] = useState("");
  const [eventSearch, setEventSearch] = useState("");
  const [eventVisFilter, setEventVisFilter] = useState<"all" | "public" | "private">("all");
  const [userSearch, setUserSearch] = useState("");
  const [userFilter, setUserFilter] = useState<"all" | "near_quota" | "Guest" | "Admin">("all");
  const [auditActionFilter, setAuditActionFilter] = useState<string>("ALL");
  const fileRef = useRef<HTMLInputElement | null>(null);

  const actorRole = normalizeToFourRole(demoRole);
  const storageSummary = useMemo(
    () => summarizePhotosStorageWithFallback(photos),
    [photos]
  );

  const filteredEvents = useMemo(() => {
    const q = eventSearch.trim().toLowerCase();
    return events.filter((ev) => {
      const okVis =
        eventVisFilter === "all" ||
        (eventVisFilter === "public" ? Boolean(ev.isPublic) : !ev.isPublic);
      const okQ =
        !q ||
        ev.title.toLowerCase().includes(q) ||
        ev.code.toLowerCase().includes(q) ||
        ev.category.toLowerCase().includes(q);
      return okVis && okQ;
    });
  }, [events, eventSearch, eventVisFilter]);

  const filteredParticipants = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return participants.filter((u) => {
      const role = normalizeToFourRole(u.role);
      const nearQuota = u.quotaMb ? u.usedMb / u.quotaMb >= 0.8 : false;
      const okFilter =
        userFilter === "all" ||
        (userFilter === "near_quota" ? nearQuota : role === userFilter);
      const okQ = !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
      return okFilter && okQ;
    });
  }, [participants, userSearch, userFilter]);

  const filteredAuditLogs = useMemo(() => {
    if (auditActionFilter === "ALL") return auditLogs;
    return auditLogs.filter((l) => l.action === auditActionFilter);
  }, [auditLogs, auditActionFilter]);

  const pendingPhotos = photos.filter((p) => p.moderationStatus === "pending");
  const approvedPhotos = photos.filter((p) => p.moderationStatus === "approved");
  const rejectedPhotos = photos.filter((p) => p.moderationStatus === "rejected");
  const filteredModPhotos =
    modFilter === "pending" ? pendingPhotos : modFilter === "approved" ? approvedPhotos : rejectedPhotos;

  const toggleModSelect = (id: string) => {
    setSelectedModIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleConfirmReject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTargetIds || rejectTargetIds.length === 0) return;
    const parsed = rejectPhotoSchema.safeParse({
      photoId: rejectTargetIds[0],
      reason: rejectReason,
    });
    if (!parsed.success) {
      setRejectError(parsed.error.issues[0]?.message ?? "Enter a brief rejection reason (min 3 characters).");
      return;
    }
    if (rejectTargetIds.length === 1) {
      rejectPhoto(rejectTargetIds[0], parsed.data.reason);
    } else {
      batchReject(rejectTargetIds, parsed.data.reason);
    }
    setModToast(`Rejected ${rejectTargetIds.length} submission(s).`);
    setTimeout(() => setModToast(""), 3500);
    setRejectTargetIds(null);
    setRejectReason("");
    setRejectError("");
    setSelectedModIds([]);
  };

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
        <SignInTrigger>
          <button
            type="button"
            className="rounded-full px-6 py-2.5 text-sm font-semibold text-white"
            style={{ backgroundColor: "var(--ps-primary)" }}
          >
            Sign In
          </button>
        </SignInTrigger>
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
            {actorRole === "Studio Admin" ? "Studio Admin · Dhaval Kakadiya" : "Studio Staff"}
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
        <div className="space-y-6">
          <div className="grid gap-4 rounded-2xl border p-5 sm:grid-cols-2" style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--ps-primary)" }}>
                Personal User Uploads (Quota Counted)
              </p>
              <p className="font-display mt-1 text-2xl">
                {(storageSummary.personalUploadBytes / (1024 * 1024)).toFixed(1)} MB
              </p>
              <p className="text-xs" style={{ color: "var(--ps-ink-secondary)" }}>
                {storageSummary.personalUploadCount} guest/admin upload(s) · Quarantined: {(storageSummary.quarantinedBytes / (1024 * 1024)).toFixed(1)} MB
              </p>
            </div>
            <div className="border-t pt-4 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0" style={{ borderColor: "var(--ps-border)" }}>
              <p className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--ps-success)" }}>
                Studio Delivery Storage (Excluded from Guest Quotas)
              </p>
              <p className="font-display mt-1 text-2xl">
                {(storageSummary.studioDeliveryBytes / (1024 * 1024)).toFixed(1)} MB
              </p>
              <p className="text-xs" style={{ color: "var(--ps-ink-secondary)" }}>
                {storageSummary.studioDeliveryCount} studio-delivered photo(s) · Never counts against guests
              </p>
            </div>
          </div>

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
        </div>
      )}

      {/* a5: Approvals */}
      {tab === "approvals" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: "pending" as const, label: `Pending (${pendingPhotos.length})` },
                  { id: "approved" as const, label: `Approved (${approvedPhotos.length})` },
                  { id: "rejected" as const, label: `Rejected (${rejectedPhotos.length})` },
                ] as const
              ).map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => {
                    setModFilter(pill.id);
                    setSelectedModIds([]);
                  }}
                  className="rounded-full border px-3.5 py-1.5 text-xs font-semibold transition"
                  style={{
                    backgroundColor: modFilter === pill.id ? "var(--ps-ink)" : "var(--ps-surface)",
                    borderColor: modFilter === pill.id ? "var(--ps-ink)" : "var(--ps-border)",
                    color: modFilter === pill.id ? "var(--ps-canvas)" : "var(--ps-ink-secondary)",
                  }}
                >
                  {pill.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  const { purgedCount } = runSimulatedExpiryPurge();
                  setModToast(
                    purgedCount > 0
                      ? `Simulated expiry purge: ${purgedCount} item(s) marked Purged.`
                      : "Simulated expiry purge: 0 expired items eligible."
                  );
                  setTimeout(() => setModToast(""), 3500);
                }}
                className="rounded-full border px-3.5 py-1.5 text-xs font-semibold transition"
                style={{ borderColor: "var(--ps-border-strong)", color: "var(--ps-ink-secondary)", backgroundColor: "var(--ps-surface)" }}
              >
                Run Simulated Expiry Purge
              </button>
            </div>

            {modFilter === "pending" && pendingPhotos.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setSelectedModIds(
                      selectedModIds.length === pendingPhotos.length ? [] : pendingPhotos.map((p) => p.id)
                    )
                  }
                  className="rounded-full border px-3.5 py-1.5 text-xs font-semibold"
                  style={{ borderColor: "var(--ps-border-strong)", backgroundColor: "var(--ps-surface)" }}
                >
                  {selectedModIds.length === pendingPhotos.length ? "Clear Selection" : "Select All"}
                </button>
                {selectedModIds.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        batchApprove(selectedModIds);
                        setModToast(`Approved ${selectedModIds.length} selected photo(s).`);
                        setSelectedModIds([]);
                        setTimeout(() => setModToast(""), 3500);
                      }}
                      className="rounded-full px-4 py-1.5 text-xs font-semibold text-white"
                      style={{ backgroundColor: "var(--ps-success)" }}
                    >
                      Approve Selected ({selectedModIds.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRejectError("");
                        setRejectReason("");
                        setRejectTargetIds(selectedModIds);
                      }}
                      className="rounded-full px-4 py-1.5 text-xs font-semibold"
                      style={{ backgroundColor: "var(--ps-danger-bg)", color: "var(--ps-danger)" }}
                    >
                      Reject Selected ({selectedModIds.length})
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    batchApprove();
                    setModToast(`Approved all ${pendingPhotos.length} pending photo(s).`);
                    setSelectedModIds([]);
                    setTimeout(() => setModToast(""), 3500);
                  }}
                  className="rounded-full px-4 py-1.5 text-xs font-semibold text-white"
                  style={{ backgroundColor: "var(--ps-primary)" }}
                >
                  Approve All ({pendingPhotos.length})
                </button>
              </div>
            )}
          </div>

          {modToast && (
            <div role="status" className="rounded-xl border px-4 py-3 text-sm font-medium" style={{ backgroundColor: "var(--ps-success-bg)", borderColor: "var(--ps-border)", color: "var(--ps-success)" }}>
              {modToast}
            </div>
          )}

          {filteredModPhotos.length === 0 ? (
            <div className="rounded-2xl border p-10 text-center" style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}>
              <CheckCircle2 className="mx-auto h-7 w-7" style={{ color: "var(--ps-success, #2E5240)" }} />
              <p className="font-display mt-2 text-xl">
                {modFilter === "pending" ? "Queue is clear" : `No ${modFilter} submissions`}
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredModPhotos.map((p) => {
                const isSelected = selectedModIds.includes(p.id);
                return (
                  <div key={p.id} className="flex overflow-hidden rounded-2xl border" style={{ backgroundColor: "var(--ps-surface)", borderColor: isSelected ? "var(--ps-primary)" : "var(--ps-border)" }}>
                    <div className="relative h-36 w-28 shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.url} alt={p.caption} className="h-full w-full object-cover" />
                      {modFilter === "pending" && (
                        <button
                          type="button"
                          aria-label={isSelected ? `Deselect ${p.caption}` : `Select ${p.caption}`}
                          onClick={() => toggleModSelect(p.id)}
                          className="absolute left-2 top-2 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white text-white"
                          style={{ backgroundColor: isSelected ? "#8C5851" : "rgba(26,22,21,0.5)" }}
                        >
                          {isSelected && <Check className="h-3.5 w-3.5" />}
                        </button>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold">{p.caption}</p>
                          <span
                            className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase"
                            style={{
                              backgroundColor:
                                p.moderationStatus === "approved"
                                  ? "var(--ps-success-bg)"
                                  : p.moderationStatus === "rejected"
                                    ? "var(--ps-danger-bg)"
                                    : "var(--ps-warning-bg)",
                              color:
                                p.moderationStatus === "approved"
                                  ? "var(--ps-success)"
                                  : p.moderationStatus === "rejected"
                                    ? "var(--ps-danger)"
                                    : "var(--ps-warning)",
                            }}
                          >
                            {p.moderationStatus}
                          </span>
                        </div>
                        <p className="text-xs" style={{ color: "var(--ps-ink-secondary)" }}>{p.uploadedBy} · {p.sizeMb} MB</p>
                        {(() => {
                          const badges = getLifecycleBadgeLabels({
                            originalLocation: p.originalLocation,
                            storageKeyThumb: p.storageKeyThumb,
                            aiStatus: p.aiStatus,
                          });
                          if (badges.length === 0 && !p.simulatedJobsCount) return null;
                          return (
                            <div className="mt-1 flex flex-wrap gap-1.5">
                              {badges.map((badge) => (
                                <span
                                  key={badge}
                                  className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                                  style={{ backgroundColor: "var(--ps-surface-low)", color: "var(--ps-ink-secondary)" }}
                                >
                                  {badge}
                                </span>
                              ))}
                              {p.simulatedJobsCount ? (
                                <span
                                  className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                                  style={{ backgroundColor: "var(--ps-surface-low)", color: "var(--ps-ink-muted)" }}
                                >
                                  Simulated jobs: {p.simulatedJobsCount}
                                </span>
                              ) : null}
                            </div>
                          );
                        })()}
                        {p.moderationStatus === "rejected" && p.rejectionReason && (
                          <p className="mt-1 text-xs font-medium" style={{ color: "var(--ps-danger)" }}>
                            Reason: {p.rejectionReason}
                          </p>
                        )}
                        {p.purgeAfter && p.originalLocation !== "purged" && (
                          <p className="mt-0.5 text-[11px]" style={{ color: "var(--ps-ink-muted)" }}>
                            Purge scheduled: {formatIsoDateLabel(p.purgeAfter)}
                          </p>
                        )}
                      </div>
                      {p.moderationStatus === "pending" ? (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              approvePhoto(p.id);
                              setModToast(`Approved "${p.caption}".`);
                              setTimeout(() => setModToast(""), 3000);
                            }}
                            className="rounded-lg px-3 py-1.5 text-xs font-semibold"
                            style={{ backgroundColor: "var(--ps-success-bg, #EDF3F0)", color: "var(--ps-success, #2E5240)" }}
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRejectError("");
                              setRejectReason("");
                              setRejectTargetIds([p.id]);
                            }}
                            className="rounded-lg px-3 py-1.5 text-xs font-semibold"
                            style={{ backgroundColor: "var(--ps-danger-bg, #FBECEE)", color: "var(--ps-danger, #7A1F28)" }}
                          >
                            Reject
                          </button>
                        </div>
                      ) : p.moderationStatus === "rejected" ? (
                        <button
                          type="button"
                          onClick={() => {
                            approvePhoto(p.id);
                            setModToast(`Restored & approved "${p.caption}".`);
                            setTimeout(() => setModToast(""), 3000);
                          }}
                          className="self-start rounded-lg px-3 py-1.5 text-xs font-semibold"
                          style={{ backgroundColor: "var(--ps-success-bg)", color: "var(--ps-success)" }}
                        >
                          Restore & Approve
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Rejection Reason Modal */}
          {rejectTargetIds && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm" onClick={() => setRejectTargetIds(null)}>
              <form
                onSubmit={handleConfirmReject}
                className="w-full max-w-md space-y-4 rounded-3xl border p-6 shadow-xl"
                style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-2xl">Reject {rejectTargetIds.length} Photo(s)</h3>
                  <button type="button" aria-label="Close reject modal" onClick={() => setRejectTargetIds(null)}><X className="h-5 w-5" /></button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {["Blurry / out of focus", "Duplicate frame", "Low light / off-topic"].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setRejectReason(preset);
                        setRejectError("");
                      }}
                      className="rounded-full border px-3 py-1 text-xs font-medium"
                      style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border-strong)" }}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <textarea
                  rows={3}
                  value={rejectReason}
                  onChange={(e) => {
                    setRejectReason(e.target.value);
                    if (rejectError) setRejectError("");
                  }}
                  placeholder="Enter rejection reason (visible to uploader)..."
                  className="w-full rounded-xl border p-3 text-sm outline-none"
                  style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border-strong)" }}
                />
                {rejectError && <p role="alert" className="text-xs font-medium" style={{ color: "var(--ps-danger)" }}>{rejectError}</p>}
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setRejectTargetIds(null)} className="rounded-xl border px-4 py-2 text-xs font-semibold" style={{ borderColor: "var(--ps-border)" }}>
                    Cancel
                  </button>
                  <button type="submit" className="rounded-xl px-5 py-2 text-xs font-semibold text-white" style={{ backgroundColor: "var(--ps-danger)" }}>
                    Confirm Reject
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* a2: Events Management */}
      {tab === "events" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2 rounded-xl border px-3 py-2" style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}>
                <Search className="h-4 w-4" style={{ color: "var(--ps-ink-muted)" }} />
                <input
                  aria-label="Search studio events"
                  value={eventSearch}
                  onChange={(e) => setEventSearch(e.target.value)}
                  placeholder="Search title, code, or category..."
                  className="w-52 bg-transparent text-sm outline-none"
                />
              </div>
              {(["all", "public", "private"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setEventVisFilter(v)}
                  className="rounded-full border px-3.5 py-1.5 text-xs font-semibold capitalize"
                  style={{
                    backgroundColor: eventVisFilter === v ? "var(--ps-ink)" : "var(--ps-surface)",
                    borderColor: eventVisFilter === v ? "var(--ps-ink)" : "var(--ps-border)",
                    color: eventVisFilter === v ? "var(--ps-canvas)" : "var(--ps-ink-secondary)",
                  }}
                >
                  {v === "all" ? "All" : v === "public" ? "Public Portfolio" : "Private"}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold text-white"
              style={{ backgroundColor: "var(--ps-primary)" }}
            >
              <Plus className="h-4 w-4" />
              New Event
            </button>
          </div>
          {filteredEvents.length === 0 ? (
            <div className="rounded-2xl border p-10 text-center" style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}>
              <p className="font-display text-xl">No matching events</p>
              <button
                type="button"
                onClick={() => {
                  setEventSearch("");
                  setEventVisFilter("all");
                }}
                className="mt-3 rounded-full border px-4 py-1.5 text-xs font-semibold"
                style={{ borderColor: "var(--ps-border-strong)", color: "var(--ps-primary)" }}
              >
                Clear filters
              </button>
            </div>
          ) : (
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
                {filteredEvents.map((ev) => (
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
          )}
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
        <div className="space-y-4">
          <div className="rounded-2xl border p-4 text-xs" style={{ backgroundColor: "var(--ps-surface-low)", borderColor: "var(--ps-border)", color: "var(--ps-ink-secondary)" }}>
            <strong style={{ color: "var(--ps-ink)" }}>Storage Separation:</strong> User quota bars count <strong>personal uploads only</strong> ({(storageSummary.personalUploadBytes / (1024 * 1024)).toFixed(1)} MB across {storageSummary.personalUploadCount} photos). Studio delivery photos ({(storageSummary.studioDeliveryBytes / (1024 * 1024)).toFixed(1)} MB) never count against client quotas.
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 rounded-xl border px-3 py-2" style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}>
              <Search className="h-4 w-4" style={{ color: "var(--ps-ink-muted)" }} />
              <input
                aria-label="Search users"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search name or email..."
                className="w-52 bg-transparent text-sm outline-none"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: "all", label: "All Users" },
                  { id: "near_quota", label: "Near Quota (≥80%)" },
                  { id: "Guest", label: "Guest" },
                  { id: "Admin", label: "Admin" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setUserFilter(f.id)}
                  className="rounded-full border px-3.5 py-1.5 text-xs font-semibold"
                  style={{
                    backgroundColor: userFilter === f.id ? "var(--ps-ink)" : "var(--ps-surface)",
                    borderColor: userFilter === f.id ? "var(--ps-ink)" : "var(--ps-border)",
                    color: userFilter === f.id ? "var(--ps-canvas)" : "var(--ps-ink-secondary)",
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {modToast && (
            <div role="status" className="rounded-xl border px-4 py-3 text-sm font-medium" style={{ backgroundColor: "var(--ps-success-bg)", borderColor: "var(--ps-border)", color: "var(--ps-success)" }}>
              {modToast}
            </div>
          )}

          {filteredParticipants.length === 0 ? (
            <div className="rounded-2xl border p-10 text-center" style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}>
              <p className="font-display text-xl">No matching users</p>
              <button
                type="button"
                onClick={() => {
                  setUserSearch("");
                  setUserFilter("all");
                }}
                className="mt-3 rounded-full border px-4 py-1.5 text-xs font-semibold"
                style={{ borderColor: "var(--ps-border-strong)", color: "var(--ps-primary)" }}
              >
                Clear filters
              </button>
            </div>
          ) : (
            filteredParticipants.map((u) => {
              const pct = u.quotaMb ? Math.min(100, Math.round((u.usedMb / u.quotaMb) * 100)) : 8;
              const warn = u.quotaMb ? pct >= 80 : false;
              const roleLabel = normalizeToFourRole(u.role);
              return (
                <div key={u.id} className="space-y-3 rounded-2xl border p-5" style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold">{u.name}</p>
                        {warn && (
                          <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold" style={{ backgroundColor: "var(--ps-warning-bg)", color: "var(--ps-warning)" }}>
                            ≥80% Warning
                          </span>
                        )}
                      </div>
                      <p className="text-xs" style={{ color: "var(--ps-ink-secondary)" }}>{u.email}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <select
                        aria-label={`Role for ${u.name}`}
                        value={roleLabel}
                        disabled={!canManagePoliciesAndQuotas(actorRole)}
                        onChange={(e) => {
                          changeRole(u.id, e.target.value as EventAccessRole);
                          setModToast(`Updated ${u.name} to ${e.target.value}.`);
                          setTimeout(() => setModToast(""), 3000);
                        }}
                        className="rounded-lg border px-2.5 py-1 text-xs font-semibold disabled:opacity-60"
                        style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border-strong)" }}
                      >
                        <option value="Guest">Guest</option>
                        <option value="Admin">Admin</option>
                        <option value="Studio Staff">Studio Staff</option>
                        <option value="Studio Admin">Studio Admin</option>
                      </select>
                      <span className="ps-tabular text-xs font-semibold" style={{ color: warn ? "var(--ps-warning, #8C621C)" : "var(--ps-ink-secondary)" }}>
                        {(u.usedMb / 1024).toFixed(1)} GB / {u.quotaMb ? `${Math.round(u.quotaMb / 1024)} GB` : "Unlimited"}
                      </span>
                    </div>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full" style={{ backgroundColor: "var(--ps-surface-low)" }}>
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: warn ? "var(--ps-warning, #8C621C)" : "var(--ps-primary)" }} />
                  </div>
                  {canManagePoliciesAndQuotas(actorRole) && (
                    <div className="flex gap-2">
                      {[
                        { label: "2 GB", mb: 2048 },
                        { label: "5 GB", mb: 5120 },
                        { label: "Unlimited", mb: null },
                      ].map((q) => (
                        <button
                          key={q.label}
                          type="button"
                          onClick={() => {
                            changeQuota(u.id, q.mb);
                            setModToast(`Updated ${u.name} quota to ${q.label}.`);
                            setTimeout(() => setModToast(""), 3000);
                          }}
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
            })
          )}
        </div>
      )}

      {/* Audit Log */}
      {tab === "audit" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {["ALL", "APPROVE", "REJECT", "ROLE_CHANGE", "QUOTA_CHANGE", "UPLOAD", "EVENT_CREATE"].map((act) => (
              <button
                key={act}
                type="button"
                onClick={() => setAuditActionFilter(act)}
                className="rounded-full border px-3.5 py-1.5 text-xs font-semibold"
                style={{
                  backgroundColor: auditActionFilter === act ? "var(--ps-ink)" : "var(--ps-surface)",
                  borderColor: auditActionFilter === act ? "var(--ps-ink)" : "var(--ps-border)",
                  color: auditActionFilter === act ? "var(--ps-canvas)" : "var(--ps-ink-secondary)",
                }}
              >
                {act === "ALL" ? "All Activity" : act}
              </button>
            ))}
          </div>

          {filteredAuditLogs.length === 0 ? (
            <div className="rounded-2xl border p-10 text-center" style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}>
              <p className="font-display text-xl">No matching activity entries</p>
            </div>
          ) : (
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
                  {filteredAuditLogs.map((l) => (
                    <tr key={l.id} className="border-b last:border-0" style={{ borderColor: "var(--ps-border)" }}>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold" style={{ color: "var(--ps-primary)" }}>{l.action}</td>
                      <td className="min-w-[200px] break-words px-4 py-3">{l.summary}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs" style={{ color: "var(--ps-ink-secondary)" }}>{l.actor}</td>
                      <td className="ps-tabular whitespace-nowrap px-4 py-3 text-xs" style={{ color: "var(--ps-ink-muted)" }}>{l.createdAt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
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
