"use client";

import { CheckCircle2, Lock } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useStudioStore } from "@/components/studio-store";

export default function StudioAdminPage() {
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
    setAutoApproveStaff,
    setEnforceUploadLimits,
  } = useStudioStore();

  const [tab, setTab] = useState<"approvals" | "users" | "audit">("approvals");
  const pendingPhotos = photos.filter((p) => p.moderationStatus === "pending");

  if (demoRole === "client") {
    return (
      <div className="mx-auto max-w-md rounded-3xl border p-10 text-center" style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}>
        <Lock className="mx-auto h-8 w-8" style={{ color: "var(--ps-primary)" }} />
        <h1 className="font-display mt-3 text-2xl">Studio Console Locked</h1>
        <p className="mt-2 text-sm" style={{ color: "var(--ps-ink-secondary)" }}>
          Switch to Owner or Staff role inside Profile to moderate uploads and manage quotas.
        </p>
        <Link href="/profile" className="mt-5 inline-block rounded-full px-5 py-2.5 text-sm font-semibold text-white" style={{ backgroundColor: "var(--ps-primary)" }}>
          Open Profile
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: "var(--ps-primary)" }}>
            {demoRole === "owner" ? "Owner Admin · Dhaval Kakadiya" : "Studio Staff"}
          </p>
          <h1 className="font-display text-4xl tracking-tight">Studio Console</h1>
        </div>
        <div className="flex items-center gap-4 text-xs font-medium">
          <label className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" checked={autoApproveStaff} onChange={(e) => setAutoApproveStaff(e.target.checked)} />
            Auto-approve Staff
          </label>
          <label className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" checked={enforceUploadLimits} onChange={(e) => setEnforceUploadLimits(e.target.checked)} />
            Enforce Limits
          </label>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-2xl border p-5" style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}>
          <p className="font-display text-3xl">{events.length}</p>
          <p className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: "var(--ps-ink-secondary)" }}>Active Events</p>
        </div>
        <div className="rounded-2xl border p-5" style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}>
          <p className="font-display text-3xl" style={{ color: "var(--ps-primary)" }}>{pendingCount}</p>
          <p className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: "var(--ps-ink-secondary)" }}>Pending Approvals</p>
        </div>
        <div className="rounded-2xl border p-5" style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}>
          <p className="font-display text-3xl">{photos.filter((p) => p.moderationStatus === "approved").length}</p>
          <p className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: "var(--ps-ink-secondary)" }}>Live Photos</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        {[
          { id: "approvals" as const, label: `Upload Approvals (${pendingCount})` },
          { id: "users" as const, label: "Users & Quotas" },
          { id: "audit" as const, label: "Audit Log" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className="rounded-full border px-4 py-2 text-xs font-semibold"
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

      {/* Approvals */}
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
              <CheckCircle2 className="mx-auto h-7 w-7" style={{ color: "var(--ps-success)" }} />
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
                      <button type="button" onClick={() => approvePhoto(p.id)} className="rounded-lg px-3 py-1.5 text-xs font-semibold" style={{ backgroundColor: "var(--ps-success-bg)", color: "var(--ps-success)" }}>
                        Approve
                      </button>
                      <button type="button" onClick={() => rejectPhoto(p.id, "Blurry / duplicate")} className="rounded-lg px-3 py-1.5 text-xs font-semibold" style={{ backgroundColor: "var(--ps-danger-bg)", color: "var(--ps-danger)" }}>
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

      {/* Users & Quotas */}
      {tab === "users" && (
        <div className="space-y-3">
          {participants.map((u) => {
            const pct = u.quotaMb ? Math.min(100, Math.round((u.usedMb / u.quotaMb) * 100)) : 8;
            const warn = u.quotaMb ? pct >= 80 : false;
            return (
              <div key={u.id} className="rounded-2xl border p-5 space-y-3" style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold">{u.name} <span className="font-normal text-xs" style={{ color: "var(--ps-ink-secondary)" }}>({u.role})</span></p>
                    <p className="text-xs" style={{ color: "var(--ps-ink-secondary)" }}>{u.email}</p>
                  </div>
                  <span className="text-xs font-semibold" style={{ color: warn ? "var(--ps-warning)" : "var(--ps-ink-secondary)" }}>
                    {(u.usedMb / 1024).toFixed(1)} GB / {u.quotaMb ? `${Math.round(u.quotaMb / 1024)} GB` : "Unlimited"}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full" style={{ backgroundColor: "var(--ps-surface-low)" }}>
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: warn ? "var(--ps-warning)" : "var(--ps-primary)" }} />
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
        <div className="overflow-hidden rounded-2xl border" style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}>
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
    </div>
  );
}
