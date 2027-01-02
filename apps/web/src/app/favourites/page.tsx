"use client";

import { SignInTrigger, useSupabaseAuth } from "@/components/auth-provider";
import { Check, CheckSquare, Download, Heart, Lock, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useStudioStore } from "@/components/studio-store";
import { downloadPhotosAsZip } from "@/lib/bulk-download";

export default function FavouritesPage() {
  const { isLoaded, isSignedIn } = useSupabaseAuth();
  const { photos, favouriteIds, albumPickIds, downloadOriginal, setDownloadOriginal, toggleFavourite } = useStudioStore();
  const favs = photos.filter((p) => favouriteIds.includes(p.id) && p.moderationStatus === "approved");

  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [downloading, setDownloading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleBulkZip = async (targets: typeof favs) => {
    setDownloading(true);
    setErrorMsg("");
    try {
      const res = await downloadPhotosAsZip(targets, {
        archiveName: "purusharth-favourites",
        quality: downloadOriginal ? "original" : "web",
      });
      setStatusMsg(
        `Downloaded ${res.includedCount} favourite${res.includedCount === 1 ? "" : "s"} (${downloadOriginal ? "Original HD" : "Preview"}) as ZIP.`
      );
      setSelectMode(false);
      setSelectedIds([]);
      setTimeout(() => setStatusMsg(""), 4000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to build ZIP download.");
    } finally {
      setDownloading(false);
    }
  };

  if (!isLoaded) {
    return <div className="ps-shimmer h-64 rounded-2xl border" style={{ backgroundColor: "var(--ps-surface-low)", borderColor: "var(--ps-border)" }} />;
  }

  if (!isSignedIn) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 rounded-3xl border p-10 text-center" style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}>
        <Lock className="h-7 w-7" style={{ color: "var(--ps-primary)" }} />
        <h1 className="font-display text-2xl">Sign in to view Favourites</h1>
        <p className="text-sm" style={{ color: "var(--ps-ink-secondary)" }}>
          Saved photos and album shortlists are private to your account.
        </p>
        <SignInTrigger>
          <button type="button" className="rounded-full px-6 py-2.5 text-sm font-semibold text-white" style={{ backgroundColor: "var(--ps-primary)" }}>
            Sign In
          </button>
        </SignInTrigger>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: "var(--ps-primary)" }}>
            Saved Selection
          </p>
          <h1 className="font-display text-4xl tracking-tight">Favourites</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-semibold uppercase tracking-widest" style={{ color: "var(--ps-ink-secondary)" }}>
            {favs.length} {favs.length === 1 ? "Photo" : "Photos"}
          </span>
          {favs.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => setDownloadOriginal(!downloadOriginal)}
                className="rounded-full border px-3.5 py-1.5 text-xs font-semibold"
                style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)", color: "var(--ps-ink-secondary)" }}
              >
                {downloadOriginal ? "Original HD" : "Preview"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectMode((prev) => !prev);
                  setSelectedIds([]);
                }}
                className="flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold"
                style={{
                  backgroundColor: selectMode ? "var(--ps-primary-soft)" : "var(--ps-surface)",
                  borderColor: selectMode ? "var(--ps-primary)" : "var(--ps-border)",
                  color: selectMode ? "var(--ps-primary)" : "var(--ps-ink)",
                }}
              >
                <CheckSquare className="h-3.5 w-3.5" />
                {selectMode ? `Done (${selectedIds.length})` : "Select"}
              </button>
              <button
                type="button"
                disabled={downloading}
                onClick={() => handleBulkZip(selectMode && selectedIds.length > 0 ? favs.filter((p) => selectedIds.includes(p.id)) : favs)}
                className="flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
                style={{ backgroundColor: "var(--ps-primary)" }}
              >
                <Download className="h-3.5 w-3.5" />
                {downloading
                  ? "Zipping..."
                  : selectMode && selectedIds.length > 0
                    ? `Download (${selectedIds.length}) ZIP`
                    : "Download All ZIP"}
              </button>
            </>
          )}
        </div>
      </div>

      {statusMsg && (
        <div role="status" className="rounded-xl border px-4 py-3 text-sm font-medium" style={{ backgroundColor: "var(--ps-success-bg)", borderColor: "var(--ps-border)", color: "var(--ps-success)" }}>
          {statusMsg}
        </div>
      )}

      {errorMsg && (
        <div role="alert" className="flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium" style={{ backgroundColor: "var(--ps-danger-bg)", borderColor: "var(--ps-border)", color: "var(--ps-danger)" }}>
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg("")} aria-label="Dismiss error"><X className="h-4 w-4" /></button>
        </div>
      )}

      {favs.length === 0 ? (
        <div className="rounded-2xl border p-12 text-center" style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}>
          <p className="font-display text-2xl">No saved moments yet</p>
          <p className="mt-1 text-sm" style={{ color: "var(--ps-ink-secondary)" }}>
            Heart photos inside any gallery to shortlist them here.
          </p>
          <Link href="/" className="mt-4 inline-block rounded-full px-5 py-2.5 text-sm font-semibold text-white" style={{ backgroundColor: "var(--ps-primary)" }}>
            Browse Galleries
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {favs.map((photo) => {
            const isSelected = selectedIds.includes(photo.id);
            const isPick = albumPickIds.includes(photo.id);
            return (
              <div
                key={photo.id}
                onClick={selectMode ? () => toggleSelect(photo.id) : undefined}
                className={`relative aspect-square overflow-hidden rounded-2xl border ${selectMode ? "cursor-pointer" : ""}`}
                style={{ borderColor: isSelected ? "var(--ps-primary)" : "var(--ps-border)" }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo.url} alt={photo.caption} className="h-full w-full object-cover" />
                {isPick && (
                  <span className="absolute left-2.5 top-2.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold text-white" style={{ backgroundColor: "rgba(26,22,21,0.72)" }}>
                    Album Pick
                  </span>
                )}
                {selectMode ? (
                  <button
                    type="button"
                    aria-label={isSelected ? "Deselect favourite" : "Select favourite"}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSelect(photo.id);
                    }}
                    className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white text-white"
                    style={{ backgroundColor: isSelected ? "#8C5851" : "rgba(26,22,21,0.45)" }}
                  >
                    {isSelected && <Check className="h-4 w-4" />}
                  </button>
                ) : (
                  <button
                    type="button"
                    aria-label="Remove favourite"
                    onClick={() => toggleFavourite(photo.id)}
                    className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full text-white"
                    style={{ backgroundColor: "#8C5851" }}
                  >
                    <Heart className="h-4 w-4" fill="currentColor" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
