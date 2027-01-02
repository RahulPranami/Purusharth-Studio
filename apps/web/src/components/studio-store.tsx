"use client";

import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_GUEST_QUOTA_BYTES,
  approvePhotoTransition,
  createSubmissionLifecycleRecord,
  createUploadSubmission,
  eventCodeSchema,
  isDistinctSelfie,
  purgeExpiredPhotoTransition,
  rejectPhotoTransition,
  type FaceMatchDecision,
  type OriginalLocation,
  type RawDbPhotoRow,
  type Role,
  type ServicePackage,
} from "@purusharth/shared";
import { deletePhotoBlob, loadPhotoBlobUrl, savePhotoBlob } from "@/lib/photo-blob-store";
import {
  buildMediaUrl,
  fetchActiveServicePackagesFromDb,
  fetchApprovedMediaFromDb,
  fetchPublicEventsFromDb,
  isWebSupabaseConfigured,
} from "@/lib/supabase-rest";

export type FontThemeId = "bricolage" | "instrument" | "fraunces" | "playfair";
export type DemoRole = "owner" | "staff" | "client";
export type EventAccessRole = Role | "Guest Access" | "Full Access" | "Event Admin";
export type ModerationStatus = "approved" | "pending" | "rejected";

export function normalizeToFourRole(role: DemoRole | EventAccessRole): Role {
  if (role === "owner" || role === "Studio Admin") return "Studio Admin";
  if (role === "staff" || role === "Studio Staff") return "Studio Staff";
  if (role === "Admin" || role === "Event Admin") return "Admin";
  return "Guest";
}

export const WEB_FONT_THEMES: Array<{ id: FontThemeId; label: string }> = [
  { id: "bricolage", label: "Bricolage Grotesque + DM Sans" },
  { id: "instrument", label: "Instrument Serif + DM Sans" },
  { id: "fraunces", label: "Fraunces + Manrope" },
  { id: "playfair", label: "Playfair Display + Lato" },
];

export type WebEvent = {
  id: string;
  code: string;
  title: string;
  date: string;
  category: string;
  photoCount: number;
  accessLabel: EventAccessRole;
  newPhotosCount?: number;
  coverUrl: string;
  matchedCount: number;
  allowGuestUploads: boolean;
  destination: "Cloud R2" | "Studio NAS Sync" | "Both";
  isPublic?: boolean;
};

export type WebPhoto = {
  id: string;
  eventId: string;
  url: string;
  mediaType?: "photo" | "video";
  mimeType?: string;
  blobStorageKey?: string;
  previewUrl?: string;
  originalUrl?: string;
  caption: string;
  category: string;
  dateGroup: string;
  matchedFace?: boolean;
  moderationStatus: ModerationStatus;
  rejectionReason?: string;
  uploadedBy: string;
  countsTowardUserQuota: boolean;
  sizeBytes?: number;
  sizeMb: number;
  originalLocation?: OriginalLocation;
  storageKeyThumb?: string | null;
  aiStatus?: RawDbPhotoRow["ai_status"];
  simulatedJobsCount?: number;
  purgeAfter?: string | null;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
};

function webPhotoToRawDbRow(photo: WebPhoto): RawDbPhotoRow {
  return {
    id: photo.id,
    event_id: photo.eventId,
    folder_id: null,
    uploaded_by: photo.uploadedBy,
    source: photo.countsTowardUserQuota ? "guest" : "studio_web",
    filename: photo.caption,
    mime_type: "image/jpeg",
    file_size_bytes: photo.sizeBytes ?? Math.round(photo.sizeMb * 1_000_000),
    width: null,
    height: null,
    storage_key_pending: null,
    storage_key_thumb: photo.storageKeyThumb ?? null,
    nas_relative_path: null,
    original_location: photo.originalLocation ?? "r2_pending",
    moderation_status: photo.moderationStatus,
    rejection_reason: photo.rejectionReason ?? null,
    reviewed_by: photo.reviewedBy ?? null,
    reviewed_at: photo.reviewedAt ?? null,
    purge_after: photo.purgeAfter ?? null,
    counts_toward_user_quota: photo.countsTowardUserQuota,
    quality_flag: null,
    ai_status: photo.aiStatus ?? "waiting",
    captured_at: null,
    created_at: new Date().toISOString(),
  };
}

export type WebParticipant = {
  id: string;
  eventId: string;
  name: string;
  email: string;
  role: EventAccessRole;
  inviteStatus?: "Active" | "Invited";
  usedMb: number;
  quotaMb: number | null;
};

export type WebAuditLog = {
  id: string;
  actor: string;
  action: string;
  summary: string;
  createdAt: string;
};

export type WebNotification = {
  id: string;
  eventId: string;
  title: string;
  eventTitle: string;
  timeAgo: string;
  unread: boolean;
};

export type WebFamilyFace = {
  id: string;
  name: string;
  relation: "PRIMARY" | "PARENT" | "SPOUSE" | "FAMILY";
  matchedPhotos: number;
  avatarUrl: string;
  autoMatch: boolean;
  selfieSignature?: string;
};

export type WebCloseFriend = {
  id: string;
  name: string;
  sharedEvents: number;
  avatarUrl: string;
};

// No hardcoded mock or static events, photos, participants, notifications, or logs.
// All runtime content is loaded from Supabase Postgres.

type StoreValue = {
  events: WebEvent[];
  photos: WebPhoto[];
  servicePackages: ServicePackage[];
  dbConfigured: boolean;
  dbLoading: boolean;
  favouriteIds: string[];
  albumPickIds: string[];
  participants: WebParticipant[];
  notifications: WebNotification[];
  auditLogs: WebAuditLog[];
  familyFaces: WebFamilyFace[];
  closeFriends: WebCloseFriend[];
  faceConsentAccepted: boolean;
  selfiePreviewUrl: string | null;
  faceMatchDecisions: Record<string, FaceMatchDecision>;
  eventFaceLabels: Record<string, string>;
  fontTheme: FontThemeId;
  colorTheme: "light" | "dark";
  demoRole: DemoRole;
  downloadOriginal: boolean;
  autoApproveStaff: boolean;
  enforceUploadLimits: boolean;
  pendingCount: number;
  unreadCount: number;
  setFontTheme: (id: FontThemeId) => void;
  setColorTheme: (theme: "light" | "dark") => void;
  setDemoRole: (role: DemoRole) => void;
  setDownloadOriginal: (v: boolean) => void;
  setAutoApproveStaff: (v: boolean) => void;
  setEnforceUploadLimits: (v: boolean) => void;
  setFaceConsentAccepted: (v: boolean) => void;
  setSelfiePreviewUrl: (url: string | null) => void;
  confirmFaceMatch: (photoId: string) => void;
  reportIncorrectFaceMatch: (photoId: string) => void;
  setEventFaceLabel: (eventId: string, photoId: string, label: string) => void;
  addFamilyFace: (
    name: string,
    relation: WebFamilyFace["relation"],
    options?: { avatarUrl?: string; selfieSignature?: string }
  ) => { ok: boolean; error?: string };
  toggleFamilyAutoMatch: (id: string) => void;
  removeFamilyFace: (id: string) => void;
  toggleFavourite: (id: string) => void;
  bulkFavourite: (ids: string[]) => void;
  toggleAlbumPick: (id: string) => void;
  bulkAlbumPick: (ids: string[]) => void;
  joinEventByCode: (code: string) => WebEvent | null;
  createEvent: (input: { title: string; date: string; category: string; isPublic: boolean }) => WebEvent;
  updateEvent: (id: string, patch: Partial<Pick<WebEvent, "title" | "date" | "coverUrl" | "allowGuestUploads" | "destination" | "isPublic">>) => void;
  addParticipant: (eventId: string, name: string, email: string, role: EventAccessRole) => void;
  markNotificationRead: (id: string) => void;
  markAllRead: () => void;
  submitUpload: (eventId: string, caption: string, category: string) => WebPhoto;
  uploadRealPhoto: (eventId: string, file: File, caption: string, category: string) => Promise<WebPhoto>;
  approvePhoto: (id: string) => void;
  batchApprove: (ids?: string[]) => void;
  rejectPhoto: (id: string, reason: string) => void;
  batchReject: (ids: string[], reason: string) => void;
  runSimulatedExpiryPurge: (nowIso?: string) => { purgedCount: number; freedBytes: number };
  changeRole: (participantId: string, role: EventAccessRole) => void;
  changeQuota: (participantId: string, quotaMb: number | null) => void;
};

const StudioStoreContext = createContext<StoreValue | null>(null);

export function StudioStoreProvider({ children }: { children: React.ReactNode }) {
  const [events, setEvents] = useState<WebEvent[]>([]);
  const [photos, setPhotos] = useState<WebPhoto[]>([]);
  const [servicePackages, setServicePackages] = useState<ServicePackage[]>([]);
  const [dbConfigured] = useState<boolean>(() => isWebSupabaseConfigured());
  const [dbLoading, setDbLoading] = useState<boolean>(() => isWebSupabaseConfigured());
  const [favouriteIds, setFavouriteIds] = useState<string[]>([]);
  const [albumPickIds, setAlbumPickIds] = useState<string[]>([]);
  const [participants, setParticipants] = useState<WebParticipant[]>([]);
  const [notifications, setNotifications] = useState<WebNotification[]>([]);
  const [auditLogs, setAuditLogs] = useState<WebAuditLog[]>([]);
  const [familyFaces, setFamilyFaces] = useState<WebFamilyFace[]>([]);
  const [closeFriends] = useState<WebCloseFriend[]>([]);
  const [fontTheme, setFontThemeState] = useState<FontThemeId>("bricolage");
  const [colorTheme, setColorThemeState] = useState<"light" | "dark">("light");
  const [demoRole, setDemoRoleState] = useState<DemoRole>("owner");
  const [downloadOriginal, setDownloadOriginal] = useState(true);
  const [autoApproveStaff, setAutoApproveStaff] = useState(true);
  const [enforceUploadLimits, setEnforceUploadLimits] = useState(false);
  const [faceConsentAccepted, setFaceConsentAcceptedState] = useState(false);
  const [selfiePreviewUrl, setSelfiePreviewUrlState] = useState<string | null>(null);
  const [faceMatchDecisions, setFaceMatchDecisions] = useState<Record<string, FaceMatchDecision>>({});
  const [eventFaceLabels, setEventFaceLabels] = useState<Record<string, string>>({});
  const objectUrlsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      for (const u of urls) {
        URL.revokeObjectURL(u);
      }
      urls.clear();
    };
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      await Promise.resolve();
      if (!alive) return;
      const savedFont = window.localStorage.getItem("ps_font_theme") as FontThemeId | null;
      const savedTheme = window.localStorage.getItem("ps_color_theme") as "light" | "dark" | null;
      const savedFavs = window.localStorage.getItem("ps_favs");
      const savedPicks = window.localStorage.getItem("ps_album_picks");
      const savedJoined = window.localStorage.getItem("ps_joined_events");
      const savedReadNotifs = window.localStorage.getItem("ps_read_notifs");
      const savedPhotos = window.localStorage.getItem("ps_photos_v1");
      const savedFaceConsent = window.localStorage.getItem("ps_face_consent_v1");
      const savedFaceDecisions = window.localStorage.getItem("ps_face_decisions_v1");
      const savedFaceLabels = window.localStorage.getItem("ps_event_face_labels_v1");
      const savedFamilyFaces = window.localStorage.getItem("ps_family_faces_v1");
      const savedParticipants = window.localStorage.getItem("ps_participants_v1");
      const savedAuditLogs = window.localStorage.getItem("ps_audit_logs_v1");
      const savedPolicies = window.localStorage.getItem("ps_policies_v1");
      if (savedFont && WEB_FONT_THEMES.some((f) => f.id === savedFont)) setFontThemeState(savedFont);
      if (savedTheme === "light" || savedTheme === "dark") setColorThemeState(savedTheme);
      if (savedFavs) {
        try {
          const parsed = JSON.parse(savedFavs);
          if (Array.isArray(parsed)) setFavouriteIds(parsed);
        } catch {
          // ignore
        }
      }
      if (savedPicks) {
        try {
          const parsed = JSON.parse(savedPicks);
          if (Array.isArray(parsed)) setAlbumPickIds(parsed);
        } catch {
          // ignore
        }
      }
      if (savedJoined) {
        try {
          const parsed = JSON.parse(savedJoined) as WebEvent[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            setEvents((prev) => {
              const seen = new Set(parsed.map((e) => e.id));
              return [...parsed, ...prev.filter((e) => !seen.has(e.id))];
            });
          }
        } catch {
          // ignore
        }
      }
      if (savedReadNotifs) {
        try {
          const readIds = new Set(JSON.parse(savedReadNotifs) as string[]);
          setNotifications((prev) => prev.map((n) => (readIds.has(n.id) ? { ...n, unread: false } : n)));
        } catch {
          // ignore
        }
      }
      if (savedFaceConsent === "true") {
        setFaceConsentAcceptedState(true);
      }
      if (savedFaceDecisions) {
        try {
          const parsed = JSON.parse(savedFaceDecisions) as Record<string, FaceMatchDecision>;
          if (parsed && typeof parsed === "object") setFaceMatchDecisions(parsed);
        } catch {
          // ignore
        }
      }
      if (savedFaceLabels) {
        try {
          const parsed = JSON.parse(savedFaceLabels) as Record<string, string>;
          if (parsed && typeof parsed === "object") setEventFaceLabels(parsed);
        } catch {
          // ignore
        }
      }
      if (savedFamilyFaces) {
        try {
          const parsed = JSON.parse(savedFamilyFaces) as WebFamilyFace[];
          if (Array.isArray(parsed) && parsed.length > 0) setFamilyFaces(parsed);
        } catch {
          // ignore
        }
      }
      if (savedParticipants) {
        try {
          const parsed = JSON.parse(savedParticipants) as WebParticipant[];
          if (Array.isArray(parsed) && parsed.length > 0) setParticipants(parsed);
        } catch {
          // ignore
        }
      }
      if (savedAuditLogs) {
        try {
          const parsed = JSON.parse(savedAuditLogs) as WebAuditLog[];
          if (Array.isArray(parsed) && parsed.length > 0) setAuditLogs(parsed);
        } catch {
          // ignore
        }
      }
      if (savedPolicies) {
        try {
          const parsed = JSON.parse(savedPolicies) as { autoApproveStaff?: boolean; enforceUploadLimits?: boolean };
          if (typeof parsed.autoApproveStaff === "boolean") setAutoApproveStaff(parsed.autoApproveStaff);
          if (typeof parsed.enforceUploadLimits === "boolean") setEnforceUploadLimits(parsed.enforceUploadLimits);
        } catch {
          // ignore
        }
      }
      // Hydrate public showcase events, approved media, and active service packages from Supabase Postgres
      if (isWebSupabaseConfigured()) {
        try {
          const [dbEvents, dbMedia, dbPackages] = await Promise.all([
            fetchPublicEventsFromDb(),
            fetchApprovedMediaFromDb(),
            fetchActiveServicePackagesFromDb(),
          ]);
          if (alive) {
            if (dbPackages) setServicePackages(dbPackages);
            const mappedMedia: WebPhoto[] = (dbMedia ?? []).map((m) => {
              const isVideo = m.media_type === "video";
              const thumbUrl = buildMediaUrl(m.thumb_key);
              const originalUrl = m.external_url || buildMediaUrl(m.object_key) || thumbUrl;
              return {
                id: m.id,
                eventId: m.event_id,
                url: isVideo ? (thumbUrl || originalUrl) : originalUrl,
                mediaType: m.media_type,
                mimeType: m.mime_type ?? undefined,
                previewUrl: thumbUrl || undefined,
                originalUrl: originalUrl || undefined,
                caption: m.caption || "Untitled",
                category: isVideo ? "Video" : "Photo",
                dateGroup: m.captured_at ? m.captured_at.slice(0, 10) : m.created_at.slice(0, 10),
                moderationStatus: m.moderation_status,
                rejectionReason: m.rejection_reason ?? undefined,
                uploadedBy: m.uploaded_by ?? "",
                countsTowardUserQuota: m.counts_toward_user_quota,
                sizeBytes: Number(m.size_bytes ?? 0),
                sizeMb: Number((Number(m.size_bytes ?? 0) / 1_000_000).toFixed(2)),
              };
            });
            if (dbMedia) setPhotos(mappedMedia);
            if (dbEvents) {
              const mediaById = new Map(mappedMedia.map((p) => [p.id, p]));
              setEvents(
                dbEvents.map((e) => {
                  const eventMedia = mappedMedia.filter((m) => m.eventId === e.id);
                  const cover =
                    (e.cover_media_id ? mediaById.get(e.cover_media_id)?.url : undefined) ||
                    eventMedia[0]?.url ||
                    "";
                  return {
                    id: e.id,
                    code: e.event_code,
                    title: e.title,
                    date: e.event_date ?? "",
                    category: e.category,
                    photoCount: eventMedia.length,
                    accessLabel: "Guest Access",
                    coverUrl: cover,
                    matchedCount: 0,
                    allowGuestUploads: e.allow_guest_uploads,
                    destination: "Cloud R2",
                    isPublic: e.is_public,
                  };
                })
              );
            }
          }
        } finally {
          if (alive) setDbLoading(false);
        }
      }
      if (savedPhotos) {
        try {
          const parsed = JSON.parse(savedPhotos) as WebPhoto[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            const hydrated = await Promise.all(
              parsed.map(async (p) => {
                if (p.blobStorageKey) {
                  try {
                    const freshUrl = await loadPhotoBlobUrl(p.blobStorageKey);
                    if (freshUrl) {
                      objectUrlsRef.current.add(freshUrl);
                      return { ...p, url: freshUrl };
                    }
                  } catch {
                    // keep fallback below if IndexedDB read fails
                  }
                }
                return p;
              })
            );
            if (alive) setPhotos(hydrated);
          }
        } catch {
          // ignore
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-font", fontTheme);
    window.localStorage.setItem("ps_font_theme", fontTheme);
  }, [fontTheme]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", colorTheme);
    window.localStorage.setItem("ps_color_theme", colorTheme);
  }, [colorTheme]);

  const value = useMemo<StoreValue>(() => {
    const log = (action: string, summary: string) =>
      setAuditLogs((prev) => {
        const next = [
          {
            id: `l-${Date.now()}`,
            actor: demoRole === "owner" ? "Dhaval Kakadiya" : demoRole === "staff" ? "Studio Staff" : "Guest",
            action,
            summary,
            createdAt: "Just now",
          },
          ...prev,
        ];
        try {
          window.localStorage.setItem("ps_audit_logs_v1", JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });

    return {
      events,
      photos,
      servicePackages,
      dbConfigured,
      dbLoading,
      favouriteIds,
      albumPickIds,
      participants,
      notifications,
      auditLogs,
      familyFaces,
      closeFriends,
      faceConsentAccepted,
      selfiePreviewUrl,
      faceMatchDecisions,
      eventFaceLabels,
      fontTheme,
      colorTheme,
      demoRole,
      downloadOriginal,
      autoApproveStaff,
      enforceUploadLimits,
      pendingCount: photos.filter((p) => p.moderationStatus === "pending").length,
      unreadCount: notifications.filter((n) => n.unread).length,
      setFontTheme: setFontThemeState,
      setColorTheme: setColorThemeState,
      setDemoRole: setDemoRoleState,
      setDownloadOriginal,
      setAutoApproveStaff: (v) => {
        setAutoApproveStaff(v);
        try {
          window.localStorage.setItem("ps_policies_v1", JSON.stringify({ autoApproveStaff: v, enforceUploadLimits }));
        } catch {
          // ignore
        }
      },
      setEnforceUploadLimits: (v) => {
        setEnforceUploadLimits(v);
        try {
          window.localStorage.setItem("ps_policies_v1", JSON.stringify({ autoApproveStaff, enforceUploadLimits: v }));
        } catch {
          // ignore
        }
      },
      setFaceConsentAccepted: (v) => {
        setFaceConsentAcceptedState(v);
        try {
          window.localStorage.setItem("ps_face_consent_v1", v ? "true" : "false");
        } catch {
          // ignore
        }
      },
      setSelfiePreviewUrl: (url) => {
        if (url && url.startsWith("blob:")) {
          objectUrlsRef.current.add(url);
        }
        setSelfiePreviewUrlState(url);
      },
      confirmFaceMatch: (photoId) => {
        setFaceMatchDecisions((prev) => {
          const next = { ...prev, [photoId]: "confirmed" as const };
          try {
            window.localStorage.setItem("ps_face_decisions_v1", JSON.stringify(next));
          } catch {
            // ignore
          }
          return next;
        });
      },
      reportIncorrectFaceMatch: (photoId) => {
        setFaceMatchDecisions((prev) => {
          const next = { ...prev, [photoId]: "reported" as const };
          try {
            window.localStorage.setItem("ps_face_decisions_v1", JSON.stringify(next));
          } catch {
            // ignore
          }
          return next;
        });
        log("FACE_MATCH_REPORT", `Marked photo ${photoId} as incorrect face match`);
      },
      setEventFaceLabel: (eventId, photoId, label) => {
        const key = `${eventId}:${photoId}`;
        setEventFaceLabels((prev) => {
          const next = { ...prev };
          if (label.trim()) {
            next[key] = label.trim();
          } else {
            delete next[key];
          }
          try {
            window.localStorage.setItem("ps_event_face_labels_v1", JSON.stringify(next));
          } catch {
            // ignore
          }
          return next;
        });
      },
      addFamilyFace: (name, relation, options) => {
        const existingSigs = familyFaces.map((f) => f.selfieSignature);
        if (!isDistinctSelfie(options?.selfieSignature, existingSigs)) {
          return {
            ok: false,
            error: "This selfie matches an already enrolled face. Please choose a different person's photo.",
          };
        }
        const next: WebFamilyFace = {
          id: `ff-${Date.now()}`,
          name: name.trim(),
          relation,
          matchedPhotos: 0,
          avatarUrl: options?.avatarUrl || "",
          autoMatch: true,
          selfieSignature: options?.selfieSignature,
        };
        setFamilyFaces((prev) => {
          const updated = [...prev, next];
          try {
            window.localStorage.setItem("ps_family_faces_v1", JSON.stringify(updated));
          } catch {
            // ignore
          }
          return updated;
        });
        return { ok: true };
      },
      toggleFamilyAutoMatch: (id) =>
        setFamilyFaces((prev) => prev.map((f) => (f.id === id ? { ...f, autoMatch: !f.autoMatch } : f))),
      removeFamilyFace: (id) => setFamilyFaces((prev) => prev.filter((f) => f.id !== id)),
      toggleFavourite: (id) => {
        setFavouriteIds((prev) => {
          const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
          window.localStorage.setItem("ps_favs", JSON.stringify(next));
          return next;
        });
      },
      bulkFavourite: (ids) => {
        setFavouriteIds((prev) => {
          const next = Array.from(new Set([...prev, ...ids]));
          window.localStorage.setItem("ps_favs", JSON.stringify(next));
          return next;
        });
      },
      toggleAlbumPick: (id) => {
        setAlbumPickIds((prev) => {
          const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
          window.localStorage.setItem("ps_album_picks", JSON.stringify(next));
          return next;
        });
      },
      bulkAlbumPick: (ids) => {
        setAlbumPickIds((prev) => {
          const next = Array.from(new Set([...prev, ...ids]));
          window.localStorage.setItem("ps_album_picks", JSON.stringify(next));
          return next;
        });
      },
      joinEventByCode: (raw) => {
        const parsed = eventCodeSchema.safeParse(raw);
        if (!parsed.success) return null;
        const code = parsed.data;
        return events.find((e) => e.code.toUpperCase() === code) ?? null;
      },
      createEvent: ({ title, date, category, isPublic }) => {
        const code = `${title.replace(/[^A-Za-z]/g, "").slice(0, 4).toUpperCase() || "EVNT"}${Math.floor(10 + Math.random() * 89)}`;
        const created: WebEvent = {
          id: `ev-${Date.now()}`,
          code,
          title: title.trim(),
          date: date.trim() || "Upcoming",
          category: category.trim() || "Wedding",
          photoCount: 0,
          accessLabel: "Full Access",
          coverUrl: "",
          matchedCount: 0,
          allowGuestUploads: true,
          destination: "Cloud R2",
          isPublic,
        };
        setEvents((prev) => [created, ...prev]);
        log("EVENT_CREATE", `Created ${isPublic ? "public" : "private"} event "${created.title}" (${created.code})`);
        return created;
      },
      updateEvent: (id, patch) => {
        setEvents((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));
        log("EVENT_UPDATE", `Updated event ${id}`);
      },
      addParticipant: (eventId, name, email, role) => {
        const created: WebParticipant = {
          id: `u-${Date.now()}`,
          eventId,
          name: name.trim(),
          email: email.trim(),
          role: normalizeToFourRole(role),
          inviteStatus: "Invited",
          usedMb: 0,
          quotaMb: 2048,
        };
        setParticipants((prev) => [created, ...prev]);
        log("ROLE_CHANGE", `Invited ${created.name} as ${created.role}`);
      },
      markNotificationRead: (id) => {
        setNotifications((prev) => {
          const next = prev.map((n) => (n.id === id ? { ...n, unread: false } : n));
          try {
            const readIds = next.filter((n) => !n.unread).map((n) => n.id);
            window.localStorage.setItem("ps_read_notifs", JSON.stringify(readIds));
          } catch {
            // ignore
          }
          return next;
        });
      },
      markAllRead: () => {
        setNotifications((prev) => {
          const next = prev.map((n) => ({ ...n, unread: false }));
          try {
            window.localStorage.setItem("ps_read_notifs", JSON.stringify(next.map((n) => n.id)));
          } catch {
            // ignore
          }
          return next;
        });
      },
      submitUpload: (eventId, caption, category) => {
        const actorRole = normalizeToFourRole(demoRole);
        const isStaff = actorRole === "Studio Admin" || actorRole === "Studio Staff";
        const id = `wup-${Date.now()}`;
        const uploadedBy = demoRole === "client" ? "Guest Upload" : "Purusharth Studio";
        const matchingParticipant = participants.find(
          (p) => p.eventId === eventId && p.name === uploadedBy
        );
        const quotaBytes =
          matchingParticipant !== undefined
            ? matchingParticipant.quotaMb === null
              ? null
              : matchingParticipant.quotaMb * 1024 * 1024
            : DEFAULT_GUEST_QUOTA_BYTES;
        const submission = createUploadSubmission(
          {
            id,
            eventId,
            filename: `${caption.trim() || "Uploaded Moment"}.jpg`,
            caption: caption.trim() || "Uploaded Moment",
            category,
            mimeType: "image/jpeg",
            fileSizeBytes: 4_400_000,
            uploadedBy,
            uploadedByRole: actorRole,
            countsTowardUserQuota: !isStaff,
          },
          {
            existingPhotos: photos.map(webPhotoToRawDbRow),
            quotaBytes,
            enforceUploadLimits,
          }
        );
        const record = createSubmissionLifecycleRecord(submission, {
          nowIso: new Date().toISOString(),
          policy: { autoApproveStaff, quarantineRetentionDays: 30 },
        });
        const created: WebPhoto = {
          id,
          eventId,
          url: "",
          caption: submission.caption,
          category,
          dateGroup: "Today",
          moderationStatus: record.photo.moderation_status,
          uploadedBy: submission.uploadedBy,
          countsTowardUserQuota: record.photo.counts_toward_user_quota,
          sizeBytes: record.photo.file_size_bytes,
          sizeMb: 4.4,
          originalLocation: record.photo.original_location,
          storageKeyThumb: record.photo.storage_key_thumb,
          aiStatus: record.photo.ai_status,
          simulatedJobsCount: record.queuedJobs.length > 0 ? record.queuedJobs.length : undefined,
          purgeAfter: record.photo.purge_after ?? undefined,
          reviewedBy: record.photo.reviewed_by ?? undefined,
          reviewedAt: record.photo.reviewed_at ?? undefined,
        };
        const persistPhotos = (next: WebPhoto[]) => {
          try {
            const serializable = next.map((p) =>
              p.blobStorageKey ? { ...p, url: "" } : p
            );
            window.localStorage.setItem("ps_photos_v1", JSON.stringify(serializable));
          } catch {
            // ignore
          }
        };
        setPhotos((prev) => {
          const next = [created, ...prev];
          persistPhotos(next);
          return next;
        });
        log(
          "UPLOAD",
          created.moderationStatus === "approved"
            ? `Published "${created.caption}"`
            : `Quarantined "${created.caption}" for approval`
        );
        return created;
      },
      uploadRealPhoto: async (eventId, file, caption, category) => {
        const actorRole = normalizeToFourRole(demoRole);
        const isStaff = actorRole === "Studio Admin" || actorRole === "Studio Staff";
        const id = `wup-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        const uploadedBy = demoRole === "client" ? "Guest Upload" : "Purusharth Studio";
        const matchingParticipant = participants.find(
          (p) => p.eventId === eventId && p.name === uploadedBy
        );
        const quotaBytes =
          matchingParticipant !== undefined
            ? matchingParticipant.quotaMb === null
              ? null
              : matchingParticipant.quotaMb * 1024 * 1024
            : DEFAULT_GUEST_QUOTA_BYTES;
        const submission = createUploadSubmission(
          {
            id,
            eventId,
            filename: file.name,
            caption: caption.trim() || file.name,
            category,
            mimeType: file.type || "image/jpeg",
            fileSizeBytes: file.size,
            uploadedBy,
            uploadedByRole: actorRole,
            countsTowardUserQuota: !isStaff,
          },
          {
            existingPhotos: photos.map(webPhotoToRawDbRow),
            quotaBytes,
            enforceUploadLimits,
          }
        );
        try {
          await savePhotoBlob(id, file);
        } catch {
          throw new Error(
            "Unable to save photo in browser storage. Check available disk space or storage permissions."
          );
        }
        const record = createSubmissionLifecycleRecord(submission, {
          nowIso: new Date().toISOString(),
          policy: { autoApproveStaff, quarantineRetentionDays: 30 },
        });
        const url = URL.createObjectURL(file);
        objectUrlsRef.current.add(url);
        const created: WebPhoto = {
          id,
          eventId,
          url,
          blobStorageKey: id,
          caption: submission.caption,
          category,
          dateGroup: "Today",
          moderationStatus: record.photo.moderation_status,
          uploadedBy: submission.uploadedBy,
          countsTowardUserQuota: record.photo.counts_toward_user_quota,
          sizeBytes: file.size,
          sizeMb: Number((file.size / 1_000_000).toFixed(2)) || 0.4,
          originalLocation: record.photo.original_location,
          storageKeyThumb: record.photo.storage_key_thumb,
          aiStatus: record.photo.ai_status,
          simulatedJobsCount: record.queuedJobs.length > 0 ? record.queuedJobs.length : undefined,
          purgeAfter: record.photo.purge_after ?? undefined,
          reviewedBy: record.photo.reviewed_by ?? undefined,
          reviewedAt: record.photo.reviewed_at ?? undefined,
        };
        setPhotos((prev) => {
          const next = [created, ...prev];
          try {
            const serializable = next.map((p) =>
              p.blobStorageKey ? { ...p, url: "" } : p
            );
            window.localStorage.setItem("ps_photos_v1", JSON.stringify(serializable));
          } catch {
            // ignore
          }
          return next;
        });
        log(
          "UPLOAD",
          created.moderationStatus === "approved"
            ? `Uploaded "${created.caption}"`
            : `Quarantined "${created.caption}" for approval`
        );
        return created;
      },
      approvePhoto: (id) => {
        const nowIso = new Date().toISOString();
        setPhotos((prev) => {
          const next = prev.map((p) => {
            if (p.id !== id) return p;
            const baseRow = webPhotoToRawDbRow(p);
            const rowToApprove =
              baseRow.moderation_status === "rejected"
                ? { ...baseRow, moderation_status: "pending" as const, rejection_reason: null }
                : baseRow;
            const { photo: approved, queuedJobs } = approvePhotoTransition(
              rowToApprove,
              demoRole,
              nowIso
            );
            return {
              ...p,
              moderationStatus: approved.moderation_status,
              rejectionReason: undefined,
              aiStatus: approved.ai_status,
              simulatedJobsCount: queuedJobs.length,
              purgeAfter: undefined,
              reviewedBy: approved.reviewed_by ?? undefined,
              reviewedAt: approved.reviewed_at ?? undefined,
            };
          });
          try {
            const serializable = next.map((p) =>
              p.blobStorageKey ? { ...p, url: "" } : p
            );
            window.localStorage.setItem("ps_photos_v1", JSON.stringify(serializable));
          } catch {
            // ignore
          }
          return next;
        });
        log("APPROVE", `Approved upload ${id} into gallery`);
      },
      batchApprove: (ids) => {
        const targetSet = ids ? new Set(ids) : null;
        const nowIso = new Date().toISOString();
        const count = targetSet
          ? photos.filter((p) => targetSet.has(p.id) && p.moderationStatus === "pending").length
          : photos.filter((p) => p.moderationStatus === "pending").length;
        setPhotos((prev) => {
          const next = prev.map((p) => {
            if (p.moderationStatus !== "pending" || (targetSet && !targetSet.has(p.id))) {
              return p;
            }
            const { photo: approved, queuedJobs } = approvePhotoTransition(
              webPhotoToRawDbRow(p),
              demoRole,
              nowIso
            );
            return {
              ...p,
              moderationStatus: approved.moderation_status,
              rejectionReason: undefined,
              aiStatus: approved.ai_status,
              simulatedJobsCount: queuedJobs.length,
              purgeAfter: undefined,
              reviewedBy: approved.reviewed_by ?? undefined,
              reviewedAt: approved.reviewed_at ?? undefined,
            };
          });
          try {
            const serializable = next.map((p) =>
              p.blobStorageKey ? { ...p, url: "" } : p
            );
            window.localStorage.setItem("ps_photos_v1", JSON.stringify(serializable));
          } catch {
            // ignore
          }
          return next;
        });
        log("APPROVE", `Batch approved ${count} uploads`);
      },
      rejectPhoto: (id, reason) => {
        const nowIso = new Date().toISOString();
        setPhotos((prev) => {
          const next = prev.map((p) => {
            if (p.id !== id) return p;
            const rejected = rejectPhotoTransition(webPhotoToRawDbRow(p), demoRole, reason, {
              nowIso,
              quarantineRetentionDays: 30,
            });
            return {
              ...p,
              moderationStatus: rejected.moderation_status,
              rejectionReason: rejected.rejection_reason ?? reason,
              aiStatus: rejected.ai_status,
              simulatedJobsCount: undefined,
              purgeAfter: rejected.purge_after ?? undefined,
              reviewedBy: rejected.reviewed_by ?? undefined,
              reviewedAt: rejected.reviewed_at ?? undefined,
            };
          });
          try {
            const serializable = next.map((p) =>
              p.blobStorageKey ? { ...p, url: "" } : p
            );
            window.localStorage.setItem("ps_photos_v1", JSON.stringify(serializable));
          } catch {
            // ignore
          }
          return next;
        });
        log("REJECT", `Rejected upload ${id} (${reason})`);
      },
      batchReject: (ids, reason) => {
        const targetSet = new Set(ids);
        const nowIso = new Date().toISOString();
        setPhotos((prev) => {
          const next = prev.map((p) => {
            if (!targetSet.has(p.id)) return p;
            const rejected = rejectPhotoTransition(webPhotoToRawDbRow(p), demoRole, reason, {
              nowIso,
              quarantineRetentionDays: 30,
            });
            return {
              ...p,
              moderationStatus: rejected.moderation_status,
              rejectionReason: rejected.rejection_reason ?? reason,
              aiStatus: rejected.ai_status,
              simulatedJobsCount: undefined,
              purgeAfter: rejected.purge_after ?? undefined,
              reviewedBy: rejected.reviewed_by ?? undefined,
              reviewedAt: rejected.reviewed_at ?? undefined,
            };
          });
          try {
            const serializable = next.map((p) =>
              p.blobStorageKey ? { ...p, url: "" } : p
            );
            window.localStorage.setItem("ps_photos_v1", JSON.stringify(serializable));
          } catch {
            // ignore
          }
          return next;
        });
        log("REJECT", `Batch rejected ${ids.length} uploads (${reason})`);
      },
      runSimulatedExpiryPurge: (nowIso) => {
        const effectiveNow = nowIso ?? new Date().toISOString();
        const nowMs = Date.parse(effectiveNow);
        let purgedCount = 0;
        let freedBytes = 0;
        const next = photos.map((p) => {
          if (
            p.moderationStatus === "approved" ||
            p.originalLocation === "purged" ||
            !p.purgeAfter
          ) {
            return p;
          }
          const purgeMs = Date.parse(p.purgeAfter);
          if (Number.isNaN(purgeMs) || nowMs < purgeMs) {
            return p;
          }
          const { photo: purged } = purgeExpiredPhotoTransition(
            webPhotoToRawDbRow(p),
            effectiveNow
          );
          purgedCount += 1;
          freedBytes += purged.file_size_bytes;
          if (p.blobStorageKey) {
            void deletePhotoBlob(p.blobStorageKey);
          }
          return {
            ...p,
            originalLocation: purged.original_location,
            storageKeyThumb: null,
            simulatedJobsCount: undefined,
          };
        });
        if (purgedCount > 0) {
          setPhotos(next);
          try {
            const serializable = next.map((p) =>
              p.blobStorageKey ? { ...p, url: "" } : p
            );
            window.localStorage.setItem("ps_photos_v1", JSON.stringify(serializable));
          } catch {
            // ignore
          }
          log("PURGE_SIMULATED", `Simulated expiry purge marked ${purgedCount} item(s) as Purged`);
        }
        return { purgedCount, freedBytes };
      },
      changeRole: (participantId, role) => {
        const normalised = normalizeToFourRole(role);
        setParticipants((prev) => {
          const next = prev.map((p) => (p.id === participantId ? { ...p, role: normalised } : p));
          try {
            window.localStorage.setItem("ps_participants_v1", JSON.stringify(next));
          } catch {
            // ignore
          }
          return next;
        });
        log("ROLE_CHANGE", `Updated participant ${participantId} to ${normalised}`);
      },
      changeQuota: (participantId, quotaMb) => {
        setParticipants((prev) => {
          const next = prev.map((p) => (p.id === participantId ? { ...p, quotaMb } : p));
          try {
            window.localStorage.setItem("ps_participants_v1", JSON.stringify(next));
          } catch {
            // ignore
          }
          return next;
        });
        log("QUOTA_CHANGE", `Set quota to ${quotaMb ? `${Math.round(quotaMb / 1024)} GB` : "Unlimited"}`);
      },
    };
  }, [events, photos, servicePackages, dbConfigured, dbLoading, favouriteIds, albumPickIds, participants, notifications, auditLogs, familyFaces, closeFriends, faceConsentAccepted, selfiePreviewUrl, faceMatchDecisions, eventFaceLabels, fontTheme, colorTheme, demoRole, downloadOriginal, autoApproveStaff, enforceUploadLimits]);

  return <StudioStoreContext.Provider value={value}>{children}</StudioStoreContext.Provider>;
}

export function useStudioStore() {
  const ctx = useContext(StudioStoreContext);
  if (!ctx) throw new Error("useStudioStore must sit inside StudioStoreProvider");
  return ctx;
}
