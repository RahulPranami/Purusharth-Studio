"use client";

import { SignInTrigger, useSupabaseAuth } from "@/components/auth-provider";
import { canManageParticipants, canShareElevatedInvites } from "@purusharth/shared";
import {
  ArrowLeft,
  ArrowUpDown,
  Bookmark,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  CloudUpload,
  Copy,
  Download,
  Heart,
  Lock,
  Play,
  QrCode,
  Settings,
  Share2,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { LuxuryQR } from "@/components/luxury-qr";
import { EventAccessRole, normalizeToFourRole, useStudioStore } from "@/components/studio-store";
import { downloadPhotosAsZip, downloadSinglePhoto } from "@/lib/bulk-download";
import { summarizeUploadQueue, type QueuedUploadItem } from "@/lib/upload-queue";
import { useIsHydrated } from "@/lib/use-is-hydrated";

const FILTERS = ["All Photos", "My Photos", "Favourites", "Highlights", "Wedding", "Engagement"];

function EventDetailContent() {
  const params = useParams<{ id: string }>();
  const { isLoaded, isSignedIn } = useSupabaseAuth();
  const {
    events,
    photos,
    favouriteIds,
    albumPickIds,
    participants,
    demoRole,
    downloadOriginal,
    faceConsentAccepted,
    selfiePreviewUrl,
    faceMatchDecisions,
    eventFaceLabels,
    setDownloadOriginal,
    setFaceConsentAccepted,
    setSelfiePreviewUrl,
    confirmFaceMatch,
    reportIncorrectFaceMatch,
    setEventFaceLabel,
    toggleFavourite,
    bulkFavourite,
    toggleAlbumPick,
    bulkAlbumPick,
    submitUpload,
    uploadRealPhoto,
    updateEvent,
    addParticipant,
    changeRole,
  } = useStudioStore();

  const isHydrated = useIsHydrated();
  const event = useMemo(() => events.find((e) => e.id === params.id) ?? events[0] ?? null, [events, params.id]);
  const [filter, setFilter] = useState("All Photos");
  const [sortNewest, setSortNewest] = useState(true);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [qrOpen, setQrOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [participantsOpen, setParticipantsOpen] = useState(false);
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestRole, setGuestRole] = useState<EventAccessRole>("Guest");
  const [participantError, setParticipantError] = useState("");
  const [copiedField, setCopiedField] = useState<"link" | "code" | null>(null);
  const [inviteRoleTab, setInviteRoleTab] = useState<"Guest" | "Admin">("Guest");
  const [settingsTitle, setSettingsTitle] = useState("");
  const [settingsDate, setSettingsDate] = useState("");
  const [settingsCoverUrl, setSettingsCoverUrl] = useState("");
  const [settingsDest, setSettingsDest] = useState<"Cloud R2" | "Studio NAS Sync" | "Both">("Both");
  const [settingsAllowUploads, setSettingsAllowUploads] = useState(true);
  const [settingsPublic, setSettingsPublic] = useState(false);
  const [settingsError, setSettingsError] = useState("");
  const [caption, setCaption] = useState("");
  const [uploadCategory, setUploadCategory] = useState("Wedding");
  const [uploadQueue, setUploadQueue] = useState<QueuedUploadItem[]>([]);
  const [uploadingBatch, setUploadingBatch] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [submissionsOpen, setSubmissionsOpen] = useState(false);
  const [faceOnboardingOpen, setFaceOnboardingOpen] = useState(false);
  const [consentChecked, setConsentChecked] = useState(false);
  const [faceOnboardingError, setFaceOnboardingError] = useState("");
  const [scanError, setScanError] = useState("");
  const [labelingPhotoId, setLabelingPhotoId] = useState<string | null>(null);
  const [labelDraft, setLabelDraft] = useState("");

  const eventSubmissions = useMemo(
    () =>
      event
        ? photos.filter(
            (p) =>
              p.eventId === event.id &&
              (p.countsTowardUserQuota || p.moderationStatus !== "approved")
          )
        : [],
    [photos, event]
  );

  const uploadSummary = useMemo(() => summarizeUploadQueue(uploadQueue), [uploadQueue]);

  const actorRole = normalizeToFourRole(demoRole);
  const canManageEvent = canManageParticipants(actorRole);
  const canInviteAdmin = canShareElevatedInvites(actorRole);
  const eventParticipants = useMemo(
    () => (event ? participants.filter((p) => p.eventId === event.id) : []),
    [participants, event]
  );

  const openSettingsModal = () => {
    if (!event) return;
    setSettingsTitle(event.title);
    setSettingsDate(event.date);
    setSettingsCoverUrl(event.coverUrl);
    setSettingsDest(event.destination);
    setSettingsAllowUploads(event.allowGuestUploads);
    setSettingsPublic(Boolean(event.isPublic));
    setSettingsError("");
    setSettingsOpen(true);
  };

  const copyShareValue = async (value: string, field: "link" | "code") => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 1800);
    } catch {
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 1800);
    }
  };
  const [uploadToast, setUploadToast] = useState("");
  const [scanning, setScanning] = useState(false);

  // Strict quarantine: pending uploads stay invisible until Studio Console approves them!
  const visiblePhotos = useMemo(() => {
    if (!event) return [];
    const sourcePhotos = isHydrated ? photos : [];
    const approved = sourcePhotos.filter((p) => p.eventId === event.id && p.moderationStatus === "approved");
    const filtered =
      filter === "All Photos"
        ? approved
        : filter === "My Photos"
          ? approved.filter((p) => p.matchedFace && faceMatchDecisions[p.id] !== "reported")
          : filter === "Favourites"
            ? approved.filter((p) => favouriteIds.includes(p.id))
            : approved.filter((p) => p.category === filter);
    return sortNewest ? filtered : [...filtered].reverse();
  }, [isHydrated, photos, event, filter, favouriteIds, faceMatchDecisions, sortNewest]);

  const myPhotosConfirmedCount = useMemo(
    () =>
      visiblePhotos.filter((p) => faceMatchDecisions[p.id] === "confirmed").length,
    [visiblePhotos, faceMatchDecisions]
  );
  const myPhotosSuggestedCount = useMemo(
    () =>
      visiblePhotos.filter(
        (p) => p.matchedFace && faceMatchDecisions[p.id] !== "confirmed" && faceMatchDecisions[p.id] !== "reported"
      ).length,
    [visiblePhotos, faceMatchDecisions]
  );

  const groupedPhotos = useMemo(() => {
    const map = new Map<string, typeof visiblePhotos>();
    for (const p of visiblePhotos) {
      const list = map.get(p.dateGroup) ?? [];
      list.push(p);
      map.set(p.dateGroup, list);
    }
    return Array.from(map.entries());
  }, [visiblePhotos]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleBulkZipDownload = async (targetPhotos: typeof visiblePhotos) => {
    setDownloading(true);
    setDownloadError("");
    try {
      const result = await downloadPhotosAsZip(targetPhotos, {
        archiveName: event.title,
        quality: downloadOriginal ? "original" : "web",
      });
      const qualityLabel = downloadOriginal ? "Original HD" : "Preview";
      setUploadToast(
        result.failedCount > 0
          ? `Downloaded ${result.includedCount} photos as ZIP (${result.failedCount} skipped).`
          : `Downloaded ${result.includedCount} photos (${qualityLabel}) as ZIP.`
      );
      setSelectMode(false);
      setSelectedIds([]);
      setTimeout(() => setUploadToast(""), 4000);
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : "Failed to build ZIP download.");
    } finally {
      setDownloading(false);
    }
  };

  const handleSingleDownload = async (photo: (typeof visiblePhotos)[number]) => {
    setDownloading(true);
    setDownloadError("");
    try {
      await downloadSinglePhoto(photo, downloadOriginal ? "original" : "web");
      setUploadToast(`Downloaded "${photo.caption}" (${downloadOriginal ? "Original HD" : "Preview"}).`);
      setTimeout(() => setUploadToast(""), 3500);
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : "Failed to download photo.");
    } finally {
      setDownloading(false);
    }
  };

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

  const handleSelectUploadFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length) return;
    setUploadError("");
    const next: QueuedUploadItem[] = Array.from(files).map((file, idx) => ({
      id: `uq-${Date.now()}-${idx}`,
      name: file.name,
      sizeBytes: file.size,
      previewUrl: URL.createObjectURL(file),
      file,
      status: "ready",
      progress: 0,
      retryCount: 0,
    }));
    setUploadQueue((prev) => [...prev, ...next]);
    e.target.value = "";
  };

  const runQueueItems = async (itemsToRun: QueuedUploadItem[]) => {
    setUploadingBatch(true);
    setUploadError("");
    let successCount = 0;

    for (const item of itemsToRun) {
      const nextRetryCount =
        item.status === "error" ? (item.retryCount ?? 0) + 1 : (item.retryCount ?? 0);
      setUploadQueue((prev) =>
        prev.map((q) =>
          q.id === item.id
            ? { ...q, status: "uploading", progress: 45, retryCount: nextRetryCount, error: undefined }
            : q
        )
      );
      try {
        if (item.sizeBytes <= 0) {
          throw new Error("Empty image file cannot be uploaded.");
        }
        if (item.file) {
          await uploadRealPhoto(event.id, item.file, caption.trim() || item.name, uploadCategory);
        } else {
          submitUpload(event.id, caption.trim() || item.name, uploadCategory);
        }
        successCount += 1;
        setUploadQueue((prev) =>
          prev.map((q) => (q.id === item.id ? { ...q, status: "done", progress: 100 } : q))
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Upload failed.";
        setUploadError(msg);
        setUploadQueue((prev) =>
          prev.map((q) => (q.id === item.id ? { ...q, status: "error", progress: 0, error: msg } : q))
        );
      }
    }

    setUploadingBatch(false);
    if (successCount > 0) {
      setUploadToast(
        actorRole === "Guest" || actorRole === "Admin"
          ? `Uploaded ${successCount} photo(s) to quarantine — approve in Studio Console to publish.`
          : `Published ${successCount} photo(s) to gallery.`
      );
      setTimeout(() => setUploadToast(""), 4000);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    const pendingItems = uploadQueue.filter((q) => q.status === "ready" || q.status === "error");
    if (pendingItems.length === 0) {
      setUploadError("Select at least one photo to upload.");
      return;
    }
    await runQueueItems(pendingItems);
  };

  const triggerScan = () => {
    if (!faceConsentAccepted) {
      setConsentChecked(false);
      setFaceOnboardingError("");
      setFaceOnboardingOpen(true);
      return;
    }
    setFilter("My Photos");
    setScanError("");
    setScanning(true);
    setTimeout(() => setScanning(false), 900);
  };

  const handleStartFaceScan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!consentChecked) {
      setFaceOnboardingError("Please confirm selfie matching consent to continue.");
      return;
    }
    setFaceOnboardingError("");
    setFaceConsentAccepted(true);
    setFaceOnboardingOpen(false);
    setFilter("My Photos");
    setScanError("");
    setScanning(true);
    setTimeout(() => setScanning(false), 900);
  };

  const activePhoto = lightboxIdx !== null ? visiblePhotos[lightboxIdx] : null;

  if (!event) {
    return (
      <div
        className="mx-auto flex max-w-md flex-col items-center justify-center gap-4 rounded-3xl border p-10 text-center"
        style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}
      >
        <h1 className="font-display text-3xl tracking-tight">Gallery not found</h1>
        <p className="text-sm" style={{ color: "var(--ps-ink-secondary)" }}>
          This event does not exist in the database yet or requires sign-in to view.
        </p>
        <Link
          href="/"
          className="mt-2 inline-flex min-h-[44px] items-center justify-center rounded-full px-6 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
          style={{ backgroundColor: "var(--ps-primary)" }}
        >
          Back to Galleries
        </Link>
      </div>
    );
  }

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
          <SignInTrigger>
            <button
              type="button"
              className="w-full rounded-full py-3 text-sm font-semibold text-white transition hover:opacity-90"
              style={{ backgroundColor: "var(--ps-primary)" }}
            >
              Sign In to Unlock
            </button>
          </SignInTrigger>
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
              onClick={openSettingsModal}
              aria-label="Event Settings"
              className="flex h-9 w-9 items-center justify-center rounded-full border"
              style={{ borderColor: "var(--ps-border-strong)", backgroundColor: "var(--ps-surface)" }}
            >
              <Settings className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setSubmissionsOpen(true)}
              className="flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold"
              style={{ borderColor: "var(--ps-border-strong)", backgroundColor: "var(--ps-surface)" }}
            >
              Submissions ({eventSubmissions.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setUploadError("");
                setUploadOpen(true);
              }}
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
          role="status"
          className="rounded-xl border px-4 py-3 text-sm font-medium"
          style={{ backgroundColor: "var(--ps-success-bg)", borderColor: "var(--ps-border)", color: "var(--ps-success)" }}
        >
          {uploadToast}
        </div>
      )}

      {downloadError && (
        <div
          role="alert"
          className="flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium"
          style={{ backgroundColor: "var(--ps-danger-bg)", borderColor: "var(--ps-border)", color: "var(--ps-danger)" }}
        >
          <span>{downloadError}</span>
          <button type="button" onClick={() => setDownloadError("")} aria-label="Dismiss error">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Filter Tabs & Gallery Toolbar */}
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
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

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setDownloadOriginal(!downloadOriginal)}
            className="rounded-full border px-3.5 py-1.5 text-xs font-semibold transition"
            style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)", color: "var(--ps-ink-secondary)" }}
            title="Toggle download quality"
          >
            Quality: {downloadOriginal ? "Original HD" : "Preview"}
          </button>
          <button
            type="button"
            onClick={() => setSortNewest((prev) => !prev)}
            className="flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition"
            style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)", color: "var(--ps-ink-secondary)" }}
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            {sortNewest ? "Newest" : "Oldest"}
          </button>
          {isSignedIn && (
            <button
              type="button"
              onClick={() => {
                setSelectMode((prev) => !prev);
                setSelectedIds([]);
              }}
              className="flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition"
              style={{
                backgroundColor: selectMode ? "var(--ps-primary-soft)" : "var(--ps-surface)",
                borderColor: selectMode ? "var(--ps-primary)" : "var(--ps-border)",
                color: selectMode ? "var(--ps-primary)" : "var(--ps-ink)",
              }}
            >
              <CheckSquare className="h-3.5 w-3.5" />
              {selectMode ? `Done (${selectedIds.length})` : "Select"}
            </button>
          )}
        </div>
      </div>

      {selectMode && (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3"
          style={{ backgroundColor: "var(--ps-surface-low)", borderColor: "var(--ps-border)" }}
        >
          <div className="flex items-center gap-3 text-xs font-semibold">
            <span>{selectedIds.length} selected</span>
            <button
              type="button"
              onClick={() => setSelectedIds(visiblePhotos.map((p) => p.id))}
              className="underline"
              style={{ color: "var(--ps-primary)" }}
            >
              Select all ({visiblePhotos.length})
            </button>
            {selectedIds.length > 0 && (
              <button type="button" onClick={() => setSelectedIds([])} className="underline" style={{ color: "var(--ps-ink-secondary)" }}>
                Clear
              </button>
            )}
          </div>
          {selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  bulkFavourite(selectedIds);
                  setUploadToast(`Added ${selectedIds.length} photos to Favourites.`);
                  setTimeout(() => setUploadToast(""), 3000);
                }}
                className="flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold"
                style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}
              >
                <Heart className="h-3.5 w-3.5" style={{ color: "var(--ps-primary)" }} />
                Favourite
              </button>
              <button
                type="button"
                onClick={() => {
                  bulkAlbumPick(selectedIds);
                  setUploadToast(`Marked ${selectedIds.length} photos as Album Picks.`);
                  setTimeout(() => setUploadToast(""), 3000);
                }}
                className="flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold"
                style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}
              >
                <Bookmark className="h-3.5 w-3.5" />
                Album Pick
              </button>
              <button
                type="button"
                disabled={downloading}
                onClick={() => handleBulkZipDownload(visiblePhotos.filter((p) => selectedIds.includes(p.id)))}
                className="flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
                style={{ backgroundColor: "var(--ps-primary)" }}
              >
                <Download className="h-3.5 w-3.5" />
                {downloading ? "Zipping..." : "Download ZIP"}
              </button>
            </div>
          )}
        </div>
      )}

      {filter === "My Photos" && (
        <div
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-4"
          style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}
        >
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={selfiePreviewUrl || event.coverUrl}
              alt="Enrolled selfie preview"
              className="h-12 w-12 rounded-full border object-cover"
              style={{ borderColor: "var(--ps-border-strong)" }}
            />
            <div>
              <p className="text-sm font-semibold">
                {faceConsentAccepted ? "My Photos · Prototype Match Preview" : "Selfie Enrollment Required"}
              </p>
              <p className="text-xs" style={{ color: "var(--ps-ink-secondary)" }}>
                {faceConsentAccepted
                  ? `${myPhotosConfirmedCount} confirmed · ${myPhotosSuggestedCount} suggested · Synthetic preview matches`
                  : "Enroll a clear selfie and accept consent to review your matched photos."}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setConsentChecked(faceConsentAccepted);
                setFaceOnboardingError("");
                setFaceOnboardingOpen(true);
              }}
              className="rounded-full border px-4 py-1.5 text-xs font-semibold"
              style={{ borderColor: "var(--ps-border-strong)", backgroundColor: "var(--ps-canvas)" }}
            >
              {faceConsentAccepted ? "Update Selfie" : "Enroll Selfie"}
            </button>
            {faceConsentAccepted && (
              <button
                type="button"
                onClick={triggerScan}
                className="rounded-full px-4 py-1.5 text-xs font-semibold text-white"
                style={{ backgroundColor: "var(--ps-primary)" }}
              >
                Rescan
              </button>
            )}
          </div>
        </div>
      )}

      {scanError && (
        <div
          role="alert"
          className="flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium"
          style={{ backgroundColor: "var(--ps-danger-bg)", borderColor: "var(--ps-border)", color: "var(--ps-danger)" }}
        >
          <span>{scanError}</span>
          <button type="button" onClick={triggerScan} className="underline text-xs font-semibold">
            Retry Scan
          </button>
        </div>
      )}

      {/* Grid or Skeleton Shimmer */}
      {scanning ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="ps-shimmer aspect-square rounded-2xl" style={{ backgroundColor: "var(--ps-surface-low)" }} />
          ))}
        </div>
      ) : visiblePhotos.length === 0 ? (
        <div className="rounded-3xl border p-12 text-center" style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}>
          <p className="font-display text-2xl">No photos in this view</p>
          <p className="mt-1 text-sm" style={{ color: "var(--ps-ink-secondary)" }}>
            Try switching to All Photos or favourite moments from the gallery.
          </p>
          <button
            type="button"
            onClick={() => setFilter("All Photos")}
            className="mt-4 rounded-full border px-5 py-2 text-xs font-semibold"
            style={{ borderColor: "var(--ps-border-strong)", color: "var(--ps-primary)" }}
          >
            Show All Photos
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {groupedPhotos.map(([dateLabel, items]) => (
            <section key={dateLabel} className="space-y-3">
              <div className="flex items-baseline justify-between border-b pb-2" style={{ borderColor: "var(--ps-border)" }}>
                <h2 className="font-display text-xl tracking-tight">{dateLabel}</h2>
                <span className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: "var(--ps-ink-secondary)" }}>
                  {items.length} {items.length === 1 ? "Photo" : "Photos"}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
                {items.map((photo) => {
                  const isFav = favouriteIds.includes(photo.id);
                  const isPick = albumPickIds.includes(photo.id);
                  const isSelected = selectedIds.includes(photo.id);
                  const globalIdx = visiblePhotos.findIndex((v) => v.id === photo.id);
                  return (
                    <div
                      key={photo.id}
                      onClick={() => (selectMode ? toggleSelect(photo.id) : setLightboxIdx(globalIdx))}
                      className="group relative aspect-square cursor-pointer overflow-hidden rounded-2xl border"
                      style={{ borderColor: isSelected ? "var(--ps-primary)" : "var(--ps-border)" }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={photo.url} alt={photo.caption} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                      {photo.mediaType === "video" && (
                        <span
                          aria-label="Video reel"
                          className="absolute inset-0 flex items-center justify-center bg-[#1A1615]/20 transition group-hover:bg-[#1A1615]/35"
                        >
                          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F8F6F1]/90 text-[#1A1615] shadow-md">
                            <Play className="ml-0.5 h-4 w-4 fill-current" />
                          </span>
                        </span>
                      )}
                      {isPick && (
                        <span
                          className="absolute left-2.5 top-2.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold text-white"
                          style={{ backgroundColor: "rgba(26,22,21,0.72)" }}
                        >
                          Album Pick
                        </span>
                      )}
                      {filter === "My Photos" && !selectMode && (
                        <div
                          className="absolute inset-x-0 bottom-0 flex flex-col gap-1.5 bg-gradient-to-t from-[#1A1615]/90 via-[#1A1615]/60 to-transparent p-2.5 pt-6 text-white"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="truncate text-[10px] font-semibold">
                              {eventFaceLabels[`${event.id}:${photo.id}`] ||
                                (faceMatchDecisions[photo.id] === "confirmed" ? "Confirmed" : "Suggested Match")}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setLabelingPhotoId(photo.id);
                                setLabelDraft(eventFaceLabels[`${event.id}:${photo.id}`] ?? "");
                              }}
                              className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-semibold hover:bg-white/30"
                            >
                              {eventFaceLabels[`${event.id}:${photo.id}`] ? "Edit Label" : "Label"}
                            </button>
                          </div>

                          {labelingPhotoId === photo.id ? (
                            <div className="flex items-center gap-1">
                              <input
                                value={labelDraft}
                                onChange={(e) => setLabelDraft(e.target.value)}
                                placeholder="e.g. Vidhi"
                                aria-label={`Face label for ${photo.caption}`}
                                className="min-w-0 flex-1 rounded-lg bg-white px-2 py-1 text-[11px] text-[#1A1615] outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  setEventFaceLabel(event.id, photo.id, labelDraft);
                                  setLabelingPhotoId(null);
                                  setUploadToast(labelDraft.trim() ? `Saved label "${labelDraft.trim()}".` : "Cleared label.");
                                  setTimeout(() => setUploadToast(""), 2500);
                                }}
                                className="rounded-lg bg-[#8C5851] px-2 py-1 text-[10px] font-semibold text-white"
                              >
                                Save
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              {faceMatchDecisions[photo.id] !== "confirmed" && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    confirmFaceMatch(photo.id);
                                    setUploadToast(`Confirmed "${photo.caption}" in My Photos.`);
                                    setTimeout(() => setUploadToast(""), 2500);
                                  }}
                                  className="flex-1 rounded-lg bg-[#2E5240] py-1 text-[10px] font-semibold text-white"
                                >
                                  Confirm
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  reportIncorrectFaceMatch(photo.id);
                                  setUploadToast(`Removed "${photo.caption}" and reported incorrect match.`);
                                  setTimeout(() => setUploadToast(""), 3000);
                                }}
                                className="flex-1 rounded-lg bg-[#7A1F28]/90 py-1 text-[10px] font-semibold text-white"
                              >
                                Not Me
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                      {selectMode ? (
                        <button
                          type="button"
                          aria-label={isSelected ? "Deselect photo" : "Select photo"}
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
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Espresso Charcoal #1A1615 Fullscreen Lightbox */}
      {activePhoto && lightboxIdx !== null && (
        <div
          className="fixed inset-0 z-50 flex flex-col justify-between p-5"
          style={{ backgroundColor: "var(--ps-lightbox-bg)", color: "var(--ps-lightbox-ink)" }}
        >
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
                onClick={() => toggleAlbumPick(activePhoto.id)}
                className="flex items-center gap-1.5 whitespace-nowrap rounded-full border border-white/20 px-4 py-2 text-xs font-semibold"
              >
                <Bookmark className="h-4 w-4" fill={albumPickIds.includes(activePhoto.id) ? "#F8F6F1" : "none"} />
                Album Pick
              </button>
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
                disabled={downloading}
                onClick={() => handleSingleDownload(activePhoto)}
                className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#1A1615] disabled:opacity-60"
              >
                <Download className="h-4 w-4" />
                {downloading ? "Saving..." : "Download"}
              </button>
              <button
                type="button"
                onClick={() => setLightboxIdx(null)}
                aria-label="Close lightbox"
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
            {activePhoto.mediaType === "video" ? (
              <video
                src={activePhoto.originalUrl || activePhoto.url}
                poster={activePhoto.previewUrl}
                controls
                playsInline
                autoPlay
                className="max-h-[76vh] max-w-full rounded-xl bg-[#1A1615]"
              />
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={activePhoto.url} alt={activePhoto.caption} className="max-h-[76vh] max-w-full rounded-xl object-contain" />
            )}
            <button
              type="button"
              onClick={() => setLightboxIdx((lightboxIdx + 1) % visiblePhotos.length)}
              className="absolute right-2 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          <p className="text-center text-xs text-[#F8F6F1]/70">
            {activePhoto.caption} · Purusharth Studio · {downloadOriginal ? "Original HD" : "Preview"}
          </p>
        </div>
      )}

      {/* QR & Link Share Modal */}
      {qrOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A1615]/70 p-4 backdrop-blur-sm" onClick={() => setQrOpen(false)}>
          <div className="relative w-full max-w-sm space-y-3 rounded-3xl border p-4 shadow-2xl" style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border)" }} onClick={(e) => e.stopPropagation()}>
            <button type="button" aria-label="Close share modal" onClick={() => setQrOpen(false)} className="absolute right-4 top-4 z-10 rounded-full p-1.5" style={{ backgroundColor: "var(--ps-surface-low)" }}>
              <X className="h-4 w-4" />
            </button>

            <div className="flex rounded-full border p-1" style={{ backgroundColor: "var(--ps-surface-low)", borderColor: "var(--ps-border)" }}>
              <button
                type="button"
                onClick={() => setInviteRoleTab("Guest")}
                className="flex-1 rounded-full py-1.5 text-xs font-semibold transition"
                style={{
                  backgroundColor: inviteRoleTab === "Guest" ? "var(--ps-surface)" : "transparent",
                  color: inviteRoleTab === "Guest" ? "var(--ps-ink)" : "var(--ps-ink-secondary)",
                }}
              >
                Guest Invite
              </button>
              <button
                type="button"
                disabled={!canInviteAdmin}
                onClick={() => canInviteAdmin && setInviteRoleTab("Admin")}
                className="flex flex-1 items-center justify-center gap-1 rounded-full py-1.5 text-xs font-semibold transition disabled:opacity-50"
                style={{
                  backgroundColor: inviteRoleTab === "Admin" ? "var(--ps-surface)" : "transparent",
                  color: inviteRoleTab === "Admin" ? "var(--ps-ink)" : "var(--ps-ink-secondary)",
                }}
              >
                {!canInviteAdmin && <Lock className="h-3 w-3" />}
                Admin Invite
              </button>
            </div>

            <LuxuryQR
              value={`https://purusharth.studio/e/${event.id}?code=${event.code}&role=${inviteRoleTab.toLowerCase()}`}
              title={event.title}
              code={event.code}
              accessLabel={inviteRoleTab}
            />

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => copyShareValue(`https://purusharth.studio/e/${event.id}?code=${event.code}`, "link")}
                className="flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-semibold"
                style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border-strong)" }}
              >
                {copiedField === "link" ? <Check className="h-3.5 w-3.5" style={{ color: "var(--ps-success)" }} /> : <Copy className="h-3.5 w-3.5" />}
                {copiedField === "link" ? "Link Copied!" : "Copy Link"}
              </button>
              <button
                type="button"
                onClick={() => copyShareValue(event.code, "code")}
                className="flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold text-white"
                style={{ backgroundColor: "var(--ps-primary)" }}
              >
                {copiedField === "code" ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
                {copiedField === "code" ? "Code Copied!" : "Copy Code"}
              </button>
            </div>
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
              <div>
                <h2 className="font-display text-2xl">Participants</h2>
                <p className="text-xs" style={{ color: "var(--ps-ink-secondary)" }}>
                  {eventParticipants.length} {eventParticipants.length === 1 ? "member" : "members"} in {event.title}
                </p>
              </div>
              <button type="button" aria-label="Close participants" onClick={() => setParticipantsOpen(false)}><X className="h-5 w-5" /></button>
            </div>

            {eventParticipants.length === 0 ? (
              <div className="rounded-2xl border p-6 text-center" style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border)" }}>
                <p className="text-sm font-semibold">No participants added yet</p>
                <p className="mt-1 text-xs" style={{ color: "var(--ps-ink-secondary)" }}>
                  Share the Event Code ({event.code}) or invite someone below.
                </p>
              </div>
            ) : (
              <div className="max-h-60 space-y-2.5 overflow-y-auto">
                {eventParticipants.map((p) => {
                  const displayRole = normalizeToFourRole(p.role);
                  const statusLabel = p.inviteStatus ?? "Active";
                  return (
                    <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3" style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border)" }}>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold">{p.name}</p>
                          <span
                            className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                            style={{
                              backgroundColor: statusLabel === "Active" ? "var(--ps-success-bg)" : "var(--ps-warning-bg)",
                              color: statusLabel === "Active" ? "var(--ps-success)" : "var(--ps-warning)",
                            }}
                          >
                            {statusLabel}
                          </span>
                        </div>
                        <p className="text-xs" style={{ color: "var(--ps-ink-secondary)" }}>{p.email}</p>
                      </div>
                      <select
                        aria-label={`Role for ${p.name}`}
                        disabled={!canManageEvent}
                        value={displayRole}
                        onChange={(e) => changeRole(p.id, e.target.value as EventAccessRole)}
                        className="rounded-lg border px-2 py-1 text-xs font-semibold disabled:opacity-60"
                        style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border-strong)" }}
                      >
                        <option value="Guest">Guest</option>
                        <option value="Admin">Admin</option>
                        <option value="Studio Staff">Studio Staff</option>
                        <option value="Studio Admin">Studio Admin</option>
                      </select>
                    </div>
                  );
                })}
              </div>
            )}

            {canManageEvent ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!guestName.trim() || !guestEmail.trim()) {
                    setParticipantError("Enter both name and a valid email address.");
                    return;
                  }
                  setParticipantError("");
                  addParticipant(event.id, guestName, guestEmail, guestRole);
                  setGuestName("");
                  setGuestEmail("");
                  setUploadToast(`Invited ${guestName.trim()} (${guestRole}).`);
                  setTimeout(() => setUploadToast(""), 3000);
                }}
                className="space-y-3 border-t pt-4"
                style={{ borderColor: "var(--ps-border)" }}
              >
                <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--ps-ink-secondary)" }}>Add Participant</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  <input value={guestName} onChange={(e) => setGuestName(e.target.value)} placeholder="Name" className="h-10 rounded-xl border px-3 text-sm" style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border-strong)" }} />
                  <input type="email" value={guestEmail} onChange={(e) => setGuestEmail(e.target.value)} placeholder="Email" className="h-10 rounded-xl border px-3 text-sm" style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border-strong)" }} />
                </div>
                {participantError && <p role="alert" className="text-xs font-medium" style={{ color: "var(--ps-danger)" }}>{participantError}</p>}
                <div className="flex items-center gap-2">
                  <select aria-label="New participant role" value={guestRole} onChange={(e) => setGuestRole(e.target.value as EventAccessRole)} className="h-10 flex-1 rounded-xl border px-3 text-sm" style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border-strong)" }}>
                    <option value="Guest">Guest</option>
                    <option value="Admin">Admin</option>
                    <option value="Studio Staff">Studio Staff</option>
                  </select>
                  <button type="submit" className="h-10 rounded-xl px-5 text-xs font-semibold text-white" style={{ backgroundColor: "var(--ps-primary)" }}>
                    Invite
                  </button>
                </div>
              </form>
            ) : (
              <p className="rounded-xl p-3 text-xs" style={{ backgroundColor: "var(--ps-surface-low)", color: "var(--ps-ink-secondary)" }}>
                Only Event Admins or Purusharth Studio staff can invite or change participant roles.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Event Settings Modal (d3) */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm" onClick={() => setSettingsOpen(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!settingsTitle.trim()) {
                setSettingsError("Event title is required.");
                return;
              }
              updateEvent(event.id, {
                title: settingsTitle.trim(),
                date: settingsDate.trim() || event.date,
                coverUrl: settingsCoverUrl.trim() || event.coverUrl,
                destination: settingsDest,
                allowGuestUploads: settingsAllowUploads,
                isPublic: settingsPublic,
              });
              setSettingsOpen(false);
              setUploadToast("Event settings updated.");
              setTimeout(() => setUploadToast(""), 3000);
            }}
            className="w-full max-w-md space-y-4 rounded-3xl border p-6 shadow-xl"
            style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl">Event Settings</h2>
              <button type="button" aria-label="Close settings" onClick={() => setSettingsOpen(false)}><X className="h-5 w-5" /></button>
            </div>

            {settingsCoverUrl && (
              <div className="overflow-hidden rounded-2xl border" style={{ borderColor: "var(--ps-border)" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={settingsCoverUrl} alt="Event cover preview" className="h-32 w-full object-cover" />
              </div>
            )}

            <label className="block space-y-1 text-xs font-medium" style={{ color: "var(--ps-ink-secondary)" }}>
              Event Title
              <input value={settingsTitle} onChange={(e) => setSettingsTitle(e.target.value)} className="h-10 w-full rounded-xl border px-3 text-sm" style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border-strong)", color: "var(--ps-ink)" }} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1 text-xs font-medium" style={{ color: "var(--ps-ink-secondary)" }}>
                Event Date
                <input value={settingsDate} onChange={(e) => setSettingsDate(e.target.value)} className="h-10 w-full rounded-xl border px-3 text-sm" style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border-strong)", color: "var(--ps-ink)" }} />
              </label>
              <label className="block space-y-1 text-xs font-medium" style={{ color: "var(--ps-ink-secondary)" }}>
                Storage Destination
                <select value={settingsDest} onChange={(e) => setSettingsDest(e.target.value as typeof event.destination)} className="h-10 w-full rounded-xl border px-3 text-sm" style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border-strong)", color: "var(--ps-ink)" }}>
                  <option value="Cloud R2">Cloud R2</option>
                  <option value="Studio NAS Sync">Studio NAS Sync</option>
                  <option value="Both">Both</option>
                </select>
              </label>
            </div>
            <label className="block space-y-1 text-xs font-medium" style={{ color: "var(--ps-ink-secondary)" }}>
              Cover Image URL
              <input value={settingsCoverUrl} onChange={(e) => setSettingsCoverUrl(e.target.value)} className="h-10 w-full rounded-xl border px-3 text-sm" style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border-strong)", color: "var(--ps-ink)" }} />
            </label>
            <label className="flex cursor-pointer items-center justify-between rounded-xl border p-3 text-sm" style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border)" }}>
              Allow Guest Uploads
              <input type="checkbox" checked={settingsAllowUploads} onChange={(e) => setSettingsAllowUploads(e.target.checked)} className="h-4 w-4 accent-[#8C5851]" />
            </label>
            <label className="flex cursor-pointer items-center justify-between rounded-xl border p-3 text-sm" style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border)" }}>
              Show in Public Portfolio
              <input type="checkbox" checked={settingsPublic} onChange={(e) => setSettingsPublic(e.target.checked)} className="h-4 w-4 accent-[#8C5851]" />
            </label>
            {settingsError && <p role="alert" className="text-xs font-medium" style={{ color: "var(--ps-danger)" }}>{settingsError}</p>}
            <button type="submit" className="w-full rounded-xl py-2.5 text-sm font-semibold text-white" style={{ backgroundColor: "var(--ps-primary)" }}>
              Save Changes
            </button>
          </form>
        </div>
      )}

      {/* Upload Modal */}
      {uploadOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleUpload}
            className="w-full max-w-lg space-y-4 rounded-3xl border p-6 shadow-xl"
            style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl">Upload Photos</h2>
              <button type="button" aria-label="Close upload modal" onClick={() => setUploadOpen(false)}><X className="h-5 w-5" /></button>
            </div>
            <p className="rounded-xl p-3 text-xs font-medium" style={{ backgroundColor: actorRole === "Guest" || actorRole === "Admin" ? "var(--ps-warning-bg)" : "var(--ps-success-bg)", color: actorRole === "Guest" || actorRole === "Admin" ? "var(--ps-warning)" : "var(--ps-success)" }}>
              {actorRole === "Guest" || actorRole === "Admin"
                ? "Guest & Admin uploads enter moderation quarantine (hidden from gallery until approved in Studio Console)."
                : "Studio uploads publish according to Studio Console moderation settings."}
            </p>

            <label
              className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed p-5 text-center transition hover:opacity-85"
              style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border-strong)" }}
            >
              <CloudUpload className="h-6 w-6" style={{ color: "var(--ps-primary)" }} />
              <span className="text-sm font-semibold">Select photos to upload</span>
              <span className="text-xs" style={{ color: "var(--ps-ink-secondary)" }}>
                JPEG, PNG, WebP, or HEIC · Multiple files supported
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleSelectUploadFiles}
                className="sr-only"
              />
            </label>

            {uploadQueue.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold" style={{ color: "var(--ps-ink-secondary)" }}>
                  <span>
                    {uploadSummary.count} {uploadSummary.count === 1 ? "photo" : "photos"} · {uploadSummary.totalMbLabel}
                  </span>
                  <span>{uploadSummary.overallProgress}%</span>
                </div>

                <div className="h-2 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--ps-surface-low)" }}>
                  <div
                    className="h-full transition-all duration-300"
                    style={{ width: `${uploadSummary.overallProgress}%`, backgroundColor: "var(--ps-primary)" }}
                  />
                </div>

                <div className="grid max-h-44 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4">
                  {uploadQueue.map((item) => (
                    <div key={item.id} className="relative overflow-hidden rounded-xl border" style={{ borderColor: item.status === "error" ? "var(--ps-danger)" : "var(--ps-border)" }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={item.previewUrl} alt={item.name} className="h-20 w-full object-cover" />
                      <button
                        type="button"
                        aria-label={`Remove ${item.name}`}
                        onClick={() => {
                          if (item.previewUrl.startsWith("blob:")) {
                            URL.revokeObjectURL(item.previewUrl);
                          }
                          setUploadQueue((prev) => prev.filter((q) => q.id !== item.id));
                        }}
                        className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/65 text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                      <span
                        className="block truncate px-1.5 py-1 text-[10px] font-semibold"
                        style={{
                          backgroundColor: item.status === "error" ? "var(--ps-danger-bg)" : item.status === "done" ? "var(--ps-success-bg)" : "var(--ps-surface)",
                          color: item.status === "error" ? "var(--ps-danger)" : item.status === "done" ? "var(--ps-success)" : "var(--ps-ink-secondary)",
                        }}
                      >
                        {item.status === "error" ? "Failed" : item.status === "done" ? "Queued" : item.name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <input
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Caption (optional)"
                className="rounded-xl border px-3 py-2.5 text-sm outline-none"
                style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border-strong)" }}
              />
              <select
                aria-label="Upload category"
                value={uploadCategory}
                onChange={(e) => setUploadCategory(e.target.value)}
                className="rounded-xl border px-3 py-2.5 text-sm outline-none"
                style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border-strong)" }}
              >
                <option value="Wedding">Wedding</option>
                <option value="Highlights">Highlights</option>
                <option value="Engagement">Engagement</option>
              </select>
            </div>

            {uploadError && <p role="alert" className="text-xs font-medium" style={{ color: "var(--ps-danger)" }}>{uploadError}</p>}

            <div className="flex flex-wrap gap-2">
              {uploadSummary.failedCount > 0 && (
                <button
                  type="button"
                  disabled={uploadingBatch}
                  onClick={() => runQueueItems(uploadQueue.filter((q) => q.status === "error"))}
                  className="rounded-xl border px-4 py-3 text-xs font-semibold"
                  style={{ borderColor: "var(--ps-danger)", color: "var(--ps-danger)" }}
                >
                  Retry Failed ({uploadSummary.failedCount})
                </button>
              )}
              <button
                type="submit"
                disabled={uploadingBatch}
                className="flex-1 rounded-xl py-3 text-sm font-semibold text-white disabled:opacity-60"
                style={{ backgroundColor: "var(--ps-primary)" }}
              >
                {uploadingBatch
                  ? "Uploading..."
                  : actorRole === "Guest" || actorRole === "Admin"
                    ? `Submit ${uploadSummary.count || ""} for Approval`.trim()
                    : `Publish ${uploadSummary.count || ""} Photo(s)`.trim()}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Face Match Selfie Onboarding & Consent Modal */}
      {faceOnboardingOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm" onClick={() => setFaceOnboardingOpen(false)}>
          <form
            onSubmit={handleStartFaceScan}
            className="w-full max-w-md space-y-4 rounded-3xl border p-6 shadow-xl"
            style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl">Find My Photos</h2>
              <button type="button" aria-label="Close face onboarding" onClick={() => setFaceOnboardingOpen(false)}><X className="h-5 w-5" /></button>
            </div>

            <div className="flex items-center gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={selfiePreviewUrl || event.coverUrl}
                alt="Selfie enrollment preview"
                className="h-16 w-16 rounded-full border object-cover"
                style={{ borderColor: "var(--ps-border-strong)" }}
              />
              <div className="flex-1 space-y-1.5">
                <label
                  className="inline-block cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold"
                  style={{ borderColor: "var(--ps-border-strong)", backgroundColor: "var(--ps-canvas)" }}
                >
                  Choose Selfie Photo
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setSelfiePreviewUrl(URL.createObjectURL(file));
                    }}
                  />
                </label>
                <p className="text-[11px]" style={{ color: "var(--ps-ink-secondary)" }}>
                  Good daylight, no sunglasses, one clear face.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border p-3.5 text-xs leading-relaxed" style={{ backgroundColor: "var(--ps-surface-low)", borderColor: "var(--ps-border)", color: "var(--ps-ink-secondary)" }}>
              <strong style={{ color: "var(--ps-ink)" }}>Prototype Consent & Privacy:</strong> Your selfie is used solely to group matching photos in this event. No live biometric processing runs in this prototype — synthetic matches are shown so you can confirm or report incorrect matches.
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 text-xs">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => {
                  setConsentChecked(e.target.checked);
                  if (faceOnboardingError) setFaceOnboardingError("");
                }}
                className="mt-0.5 h-4 w-4 accent-[#8C5851]"
              />
              <span>I consent to use my selfie for photo matching in {event.title}.</span>
            </label>

            {faceOnboardingError && <p role="alert" className="text-xs font-medium" style={{ color: "var(--ps-danger)" }}>{faceOnboardingError}</p>}

            <button
              type="submit"
              className="w-full rounded-xl py-3 text-sm font-semibold text-white"
              style={{ backgroundColor: "var(--ps-primary)" }}
            >
              Scan My Photos
            </button>
          </form>
        </div>
      )}

      {/* My Submissions Status Modal (keeps pending/rejected separate from gallery) */}
      {submissionsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm" onClick={() => setSubmissionsOpen(false)}>
          <div
            className="w-full max-w-lg space-y-4 rounded-3xl border p-6 shadow-xl"
            style={{ backgroundColor: "var(--ps-surface)", borderColor: "var(--ps-border)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-2xl">Submissions Status</h2>
                <p className="text-xs" style={{ color: "var(--ps-ink-secondary)" }}>
                  Pending and rejected uploads stay hidden from the public gallery.
                </p>
              </div>
              <button type="button" aria-label="Close submissions" onClick={() => setSubmissionsOpen(false)}><X className="h-5 w-5" /></button>
            </div>

            {eventSubmissions.length === 0 ? (
              <div className="rounded-2xl border p-8 text-center" style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border)" }}>
                <p className="text-sm font-semibold">No submissions yet</p>
                <p className="mt-1 text-xs" style={{ color: "var(--ps-ink-secondary)" }}>
                  Uploaded photos will appear here with their moderation status.
                </p>
              </div>
            ) : (
              <div className="max-h-80 space-y-2.5 overflow-y-auto">
                {eventSubmissions.map((item) => (
                  <div key={item.id} className="flex items-center gap-3 rounded-2xl border p-3" style={{ backgroundColor: "var(--ps-canvas)", borderColor: "var(--ps-border)" }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.url} alt={item.caption} className="h-14 w-14 rounded-xl object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{item.caption}</p>
                      <p className="text-xs" style={{ color: "var(--ps-ink-secondary)" }}>
                        {item.category} · {item.sizeMb} MB
                      </p>
                      {item.moderationStatus === "rejected" && item.rejectionReason && (
                        <p className="mt-0.5 text-xs font-medium" style={{ color: "var(--ps-danger)" }}>
                          Reason: {item.rejectionReason}
                        </p>
                      )}
                    </div>
                    <span
                      className="shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase"
                      style={{
                        backgroundColor:
                          item.moderationStatus === "approved"
                            ? "var(--ps-success-bg)"
                            : item.moderationStatus === "rejected"
                              ? "var(--ps-danger-bg)"
                              : "var(--ps-warning-bg)",
                        color:
                          item.moderationStatus === "approved"
                            ? "var(--ps-success)"
                            : item.moderationStatus === "rejected"
                              ? "var(--ps-danger)"
                              : "var(--ps-warning)",
                      }}
                    >
                      {item.moderationStatus}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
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
