import * as SecureStore from 'expo-secure-store';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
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
  type RawDbPhotoRow,
} from '@purusharth/shared';

import {
  DEFAULT_FONT_THEME_ID,
  FONT_THEMES,
  FontThemeId,
} from '@/constants/font-themes';
import { cloudApi } from '@/lib/api';
import {
  AuditLogEntry,
  DemoRole,
  EventAccessRole,
  EventPhoto,
  FACE_MATCH_PHOTOS,
  FamilyFace,
  INITIAL_AUDIT_LOGS,
  INITIAL_EVENTS,
  INITIAL_FAMILY_FACES,
  INITIAL_NOTIFICATIONS,
  INITIAL_PARTICIPANTS,
  INITIAL_PHOTOS,
  INITIAL_UPLOAD_QUEUE,
  JOINABLE_EVENT,
  normalizeToFourRole,
  NotificationItem,
  StudioEvent,
  UploadQueueItem,
} from '@/data/mock-data';

function eventPhotoToRawDbRow(photo: EventPhoto): RawDbPhotoRow {
  return {
    id: photo.id,
    event_id: photo.eventId,
    folder_id: null,
    uploaded_by: photo.uploadedBy,
    source: photo.countsTowardUserQuota ? 'guest' : 'studio_mobile',
    filename: photo.caption,
    mime_type: 'image/jpeg',
    file_size_bytes: photo.sizeBytes ?? Math.round(photo.sizeMb * 1_000_000),
    width: null,
    height: null,
    storage_key_pending: null,
    storage_key_thumb: photo.storageKeyThumb ?? null,
    nas_relative_path: null,
    original_location: photo.originalLocation ?? 'r2_pending',
    moderation_status: photo.moderationStatus,
    rejection_reason: photo.rejectionReason ?? null,
    reviewed_by: photo.reviewedBy ?? null,
    reviewed_at: photo.reviewedAt ?? null,
    purge_after: photo.purgeAfter ?? null,
    counts_toward_user_quota: photo.countsTowardUserQuota,
    quality_flag: null,
    ai_status: photo.aiStatus ?? 'waiting',
    captured_at: null,
    created_at: new Date().toISOString(),
  };
}

const FONT_STORAGE_KEY = 'purusharth_font_theme';
const THEME_STORAGE_KEY = 'purusharth_gallery_theme';
const DEMO_ROLE_KEY = 'purusharth_demo_role';
const FAVORITES_KEY = 'purusharth_favourites';
const JOINED_EVENTS_KEY = 'purusharth_joined_events';
const READ_NOTIFS_KEY = 'purusharth_read_notifs';
const PHOTOS_STORAGE_KEY = 'purusharth_photos_v1';
const FACE_CONSENT_KEY = 'purusharth_face_consent_v1';
const FACE_DECISIONS_KEY = 'purusharth_face_decisions_v1';
const EVENT_FACE_LABELS_KEY = 'purusharth_event_face_labels_v1';
const FAMILY_FACES_KEY = 'purusharth_family_faces_v1';

async function readPref(key: string): Promise<string | null> {
  try {
    if (Platform.OS === 'web') {
      return typeof window !== 'undefined' ? window.localStorage.getItem(key) : null;
    }
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

async function writePref(key: string, value: string): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') window.localStorage.setItem(key, value);
      return;
    }
    await SecureStore.setItemAsync(key, value);
  } catch {
    // Ignore storage errors silently
  }
}

function nowTimeLabel() {
  return 'Just now';
}

type StudioContextValue = {
  events: StudioEvent[];
  photos: EventPhoto[];
  faceMatchPhotos: EventPhoto[];
  favouriteIds: string[];
  albumPickIds: string[];
  notifications: NotificationItem[];
  familyFaces: FamilyFace[];
  faceConsentAccepted: boolean;
  selfiePreviewUri: string | null;
  faceMatchDecisions: Record<string, FaceMatchDecision>;
  eventFaceLabels: Record<string, string>;
  participants: EventParticipantWithEvent[];
  auditLogs: AuditLogEntry[];
  uploadQueue: UploadQueueItem[];
  downloadOriginal: boolean;
  galleryTheme: 'light' | 'dark';
  fontThemeId: FontThemeId;
  demoRole: DemoRole;
  autoApproveStaff: boolean;
  enforceUploadLimits: boolean;
  wifiOnlyUploads: boolean;
  queuePaused: boolean;
  unreadCount: number;
  pendingCount: number;
  toggleFavourite: (photoId: string) => void;
  bulkFavourite: (photoIds: string[]) => void;
  toggleAlbumPick: (photoId: string) => void;
  bulkAlbumPick: (photoIds: string[]) => void;
  markAllNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;
  toggleFamilyAutoMatch: (id: string) => void;
  addFamilyFace: (
    name: string,
    relation: FamilyFace['relation'],
    options?: { avatarUrl?: string; selfieSignature?: string }
  ) => { ok: boolean; error?: string };
  setFaceConsentAccepted: (value: boolean) => void;
  setSelfiePreviewUri: (uri: string | null) => void;
  confirmFaceMatch: (photoId: string) => void;
  reportIncorrectFaceMatch: (photoId: string) => void;
  setEventFaceLabel: (eventId: string, photoId: string, label: string) => void;
  joinEventByCode: (code: string) => StudioEvent | null;
  updateEvent: (id: string, patch: Partial<Pick<StudioEvent, 'title' | 'date' | 'coverUrl' | 'allowGuestUploads' | 'destination' | 'isPublic'>>) => void;
  addParticipant: (eventId: string, name: string, email: string, role: EventAccessRole) => void;
  changeParticipantRole: (participantId: string, role: EventAccessRole) => void;
  updateUserQuota: (participantId: string, quotaMb: number | null) => void;
  submitGuestUpload: (
    eventId: string,
    caption: string,
    category: string,
    uploaderName: string,
    options?: { uri?: string; sizeMb?: number }
  ) => EventPhoto;
  approvePhoto: (photoId: string) => void;
  batchApprovePhotos: (photoIds: string[]) => void;
  rejectPhoto: (photoId: string, reason: string) => void;
  batchRejectPhotos: (photoIds: string[], reason: string) => void;
  runSimulatedExpiryPurge: (nowIso?: string) => { purgedCount: number; freedBytes: number };
  deletePhoto: (photoId: string) => void;
  setDownloadOriginal: (value: boolean) => void;
  setGalleryTheme: (theme: 'light' | 'dark') => void;
  setFontThemeId: (id: FontThemeId) => void;
  setDemoRole: (role: DemoRole) => void;
  setAutoApproveStaff: (value: boolean) => void;
  setEnforceUploadLimits: (value: boolean) => void;
  setWifiOnlyUploads: (value: boolean) => void;
  setQueuePaused: (value: boolean) => void;
  simulateQueueTick: () => void;
};

type EventParticipantWithEvent = (typeof INITIAL_PARTICIPANTS)[number];

const StudioContext = createContext<StudioContextValue | null>(null);

export function StudioProvider({ children }: { children: React.ReactNode }) {
  const [events, setEvents] = useState<StudioEvent[]>(INITIAL_EVENTS);
  const [photos, setPhotos] = useState<EventPhoto[]>(INITIAL_PHOTOS);
  const [favouriteIds, setFavouriteIds] = useState<string[]>(['p1', 'p3', 'p8', 'p13']);
  const [albumPickIds, setAlbumPickIds] = useState<string[]>(['p1', 'p3', 'p8']);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [familyFaces, setFamilyFaces] = useState<FamilyFace[]>(INITIAL_FAMILY_FACES);
  const [participants, setParticipants] = useState<EventParticipantWithEvent[]>(INITIAL_PARTICIPANTS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);
  const [uploadQueue, setUploadQueue] = useState<UploadQueueItem[]>(INITIAL_UPLOAD_QUEUE);

  const [downloadOriginal, setDownloadOriginal] = useState(true);
  const [galleryTheme, setGalleryThemeState] = useState<'light' | 'dark'>('light');
  const [fontThemeId, setFontThemeIdState] = useState<FontThemeId>(DEFAULT_FONT_THEME_ID);
  const [demoRole, setDemoRoleState] = useState<DemoRole>('owner');
  const [autoApproveStaff, setAutoApproveStaff] = useState(true);
  const [enforceUploadLimits, setEnforceUploadLimits] = useState(false);
  const [wifiOnlyUploads, setWifiOnlyUploads] = useState(true);
  const [queuePaused, setQueuePaused] = useState(false);
  const [faceConsentAccepted, setFaceConsentAcceptedState] = useState(false);
  const [selfiePreviewUri, setSelfiePreviewUriState] = useState<string | null>(null);
  const [faceMatchDecisions, setFaceMatchDecisions] = useState<Record<string, FaceMatchDecision>>({});
  const [eventFaceLabels, setEventFaceLabels] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    (async () => {
      const [
        savedFont,
        savedTheme,
        savedRole,
        savedFavs,
        savedJoined,
        savedReadNotifs,
        savedPhotos,
        savedFaceConsent,
        savedFaceDecisions,
        savedFaceLabels,
        savedFamilyFaces,
      ] = await Promise.all([
        readPref(FONT_STORAGE_KEY),
        readPref(THEME_STORAGE_KEY),
        readPref(DEMO_ROLE_KEY),
        readPref(FAVORITES_KEY),
        readPref(JOINED_EVENTS_KEY),
        readPref(READ_NOTIFS_KEY),
        readPref(PHOTOS_STORAGE_KEY),
        readPref(FACE_CONSENT_KEY),
        readPref(FACE_DECISIONS_KEY),
        readPref(EVENT_FACE_LABELS_KEY),
        readPref(FAMILY_FACES_KEY),
      ]);
      if (!active) return;
      if (savedFont && FONT_THEMES.some((t) => t.id === savedFont)) {
        setFontThemeIdState(savedFont as FontThemeId);
      }
      if (savedTheme === 'light' || savedTheme === 'dark') {
        setGalleryThemeState(savedTheme);
      }
      if (savedRole === 'owner' || savedRole === 'staff' || savedRole === 'client') {
        setDemoRoleState(savedRole);
      }
      if (savedFavs) {
        try {
          const parsed = JSON.parse(savedFavs);
          if (Array.isArray(parsed)) setFavouriteIds(parsed);
        } catch {
          // ignore malformed preference
        }
      }
      if (savedJoined) {
        try {
          const parsed = JSON.parse(savedJoined) as StudioEvent[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            setEvents((prev) => {
              const seen = new Set(parsed.map((e) => e.id));
              return [...parsed, ...prev.filter((e) => !seen.has(e.id))];
            });
          }
        } catch {
          // ignore malformed joined events
        }
      }
      if (savedReadNotifs) {
        try {
          const readIds = new Set(JSON.parse(savedReadNotifs) as string[]);
          setNotifications((prev) => prev.map((n) => (readIds.has(n.id) ? { ...n, unread: false } : n)));
        } catch {
          // ignore malformed read notifs
        }
      }
      if (savedPhotos) {
        try {
          const parsed = JSON.parse(savedPhotos) as EventPhoto[];
          if (Array.isArray(parsed) && parsed.length > 0) setPhotos(parsed);
        } catch {
          // ignore malformed photos
        }
      }
      if (savedFaceConsent === 'true') setFaceConsentAcceptedState(true);
      if (savedFaceDecisions) {
        try {
          const parsed = JSON.parse(savedFaceDecisions) as Record<string, FaceMatchDecision>;
          if (parsed && typeof parsed === 'object') setFaceMatchDecisions(parsed);
        } catch {
          // ignore
        }
      }
      if (savedFaceLabels) {
        try {
          const parsed = JSON.parse(savedFaceLabels) as Record<string, string>;
          if (parsed && typeof parsed === 'object') setEventFaceLabels(parsed);
        } catch {
          // ignore
        }
      }
      if (savedFamilyFaces) {
        try {
          const parsed = JSON.parse(savedFamilyFaces) as FamilyFace[];
          if (Array.isArray(parsed) && parsed.length > 0) setFamilyFaces(parsed);
        } catch {
          // ignore
        }
      }

      // Hydrate live state from Cloudflare D1 + R2 when online
      const remote = await cloudApi.bootstrap();
      if (!active || !remote) return;
      if (Array.isArray(remote.events) && remote.events.length > 0) {
        setEvents(
          remote.events.map((e) => ({
            id: String(e.id),
            code: String(e.code),
            title: String(e.title),
            date: String(e.date),
            category: String(e.category),
            photoCount: Number(e.photo_count ?? 0),
            accessLabel: (e.access_label as EventAccessRole) ?? 'Guest Access',
            newPhotosCount: Number(e.new_photos_count ?? 0) || undefined,
            lastUpdated: String(e.last_updated ?? 'Updated recently'),
            coverUrl: String(e.cover_url),
            avatarUrl: String(e.avatar_url),
            matchedCount: Number(e.matched_count ?? 0),
            allowGuestUploads: Boolean(e.allow_guest_uploads),
            destination: (e.destination as StudioEvent['destination']) ?? 'Both',
            nasStatus: (e.nas_status as StudioEvent['nasStatus']) ?? 'Online',
            isPublic:
              e.is_public !== undefined
                ? Boolean(e.is_public)
                : String(e.id) === 'parth-prashansha',
          }))
        );
      }
      if (Array.isArray(remote.photos) && remote.photos.length > 0) {
        setPhotos(
          remote.photos.map((p) => ({
            id: String(p.id),
            eventId: String(p.event_id),
            url: String(p.url),
            caption: String(p.caption),
            category: String(p.category),
            dateGroup: String(p.date_group),
            matchedFace: Boolean(p.matched_face),
            albumPick: Boolean(p.album_pick),
            moderationStatus: (p.moderation_status as EventPhoto['moderationStatus']) ?? 'approved',
            rejectionReason: p.rejection_reason ? String(p.rejection_reason) : undefined,
            uploadedBy: String(p.uploaded_by ?? 'Purusharth Studio'),
            countsTowardUserQuota: Boolean(p.counts_toward_user_quota),
            sizeMb: Number(p.size_mb ?? 0),
          }))
        );
      }
      if (Array.isArray(remote.favouriteIds)) {
        setFavouriteIds(remote.favouriteIds);
      }
      if (remote.policies) {
        if (typeof remote.policies.auto_approve_staff === 'boolean') {
          setAutoApproveStaff(remote.policies.auto_approve_staff);
        }
        if (typeof remote.policies.enforce_upload_limits === 'boolean') {
          setEnforceUploadLimits(remote.policies.enforce_upload_limits);
        }
        if (typeof remote.policies.wifi_only_uploads === 'boolean') {
          setWifiOnlyUploads(remote.policies.wifi_only_uploads);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const appendLog = (entry: Omit<AuditLogEntry, 'id' | 'createdAt' | 'actor'>) => {
    const actor =
      demoRole === 'owner'
        ? 'Dhaval Kakadiya'
        : demoRole === 'staff'
          ? 'Studio Staff'
          : 'Client Host';
    setAuditLogs((prev) => [
      {
        id: `log-${Date.now()}-${Math.floor(Math.random() * 100)}`,
        actor,
        createdAt: nowTimeLabel(),
        ...entry,
      },
      ...prev,
    ]);
  };

  const value = useMemo<StudioContextValue>(() => {
    const persistFavs = (next: string[]) => {
      void writePref(FAVORITES_KEY, JSON.stringify(next));
      return next;
    };

    const toggleFavourite = (photoId: string) => {
      void cloudApi.toggleFavourite(photoId);
      setFavouriteIds((prev) =>
        persistFavs(
          prev.includes(photoId) ? prev.filter((id) => id !== photoId) : [...prev, photoId]
        )
      );
    };

    const bulkFavourite = (photoIds: string[]) => {
      setFavouriteIds((prev) => persistFavs(Array.from(new Set([...prev, ...photoIds]))));
    };

    const toggleAlbumPick = (photoId: string) => {
      setAlbumPickIds((prev) =>
        prev.includes(photoId) ? prev.filter((id) => id !== photoId) : [...prev, photoId]
      );
    };

    const bulkAlbumPick = (photoIds: string[]) => {
      setAlbumPickIds((prev) => Array.from(new Set([...prev, ...photoIds])));
    };

    const markAllNotificationsRead = () => {
      void cloudApi.markAllNotificationsRead();
      setNotifications((prev) => {
        const next = prev.map((n) => ({ ...n, unread: false }));
        void writePref(READ_NOTIFS_KEY, JSON.stringify(next.map((n) => n.id)));
        return next;
      });
    };

    const markNotificationRead = (id: string) => {
      setNotifications((prev) => {
        const next = prev.map((n) => (n.id === id ? { ...n, unread: false } : n));
        void writePref(
          READ_NOTIFS_KEY,
          JSON.stringify(next.filter((n) => !n.unread).map((n) => n.id))
        );
        return next;
      });
    };

    const toggleFamilyAutoMatch = (id: string) => {
      setFamilyFaces((prev) =>
        prev.map((f) => (f.id === id ? { ...f, autoMatch: !f.autoMatch } : f))
      );
    };

    const addFamilyFace: StudioContextValue['addFamilyFace'] = (name, relation, options) => {
      const trimmed = name.trim();
      if (!trimmed) return { ok: false, error: 'Enter a family member name.' };
      const existingSigs = familyFaces.map((f) => (f as FamilyFace & { selfieSignature?: string }).selfieSignature);
      if (!isDistinctSelfie(options?.selfieSignature, existingSigs)) {
        return {
          ok: false,
          error: "This selfie matches an already enrolled face. Please choose a different person's photo.",
        };
      }
      const created: FamilyFace & { selfieSignature?: string } = {
        id: `ff-${Date.now()}`,
        name: trimmed,
        relation,
        matchedPhotos: 0,
        subtitle: 'Scanning event galleries...',
        avatarUrl: options?.avatarUrl || INITIAL_FAMILY_FACES[1].avatarUrl,
        autoMatch: true,
        selfieSignature: options?.selfieSignature,
      };
      setFamilyFaces((prev) => {
        const next = [...prev, created];
        void writePref(FAMILY_FACES_KEY, JSON.stringify(next));
        return next;
      });
      return { ok: true };
    };

    const setFaceConsentAccepted = (value: boolean) => {
      setFaceConsentAcceptedState(value);
      void writePref(FACE_CONSENT_KEY, value ? 'true' : 'false');
    };

    const setSelfiePreviewUri = (uri: string | null) => {
      setSelfiePreviewUriState(uri);
    };

    const confirmFaceMatch = (photoId: string) => {
      setFaceMatchDecisions((prev) => {
        const next = { ...prev, [photoId]: 'confirmed' as const };
        void writePref(FACE_DECISIONS_KEY, JSON.stringify(next));
        return next;
      });
    };

    const reportIncorrectFaceMatch = (photoId: string) => {
      setFaceMatchDecisions((prev) => {
        const next = { ...prev, [photoId]: 'reported' as const };
        void writePref(FACE_DECISIONS_KEY, JSON.stringify(next));
        return next;
      });
      appendLog({
        action: 'face_match_report',
        targetType: 'photo',
        targetId: photoId,
        summary: `Reported photo ${photoId} as incorrect face match`,
      });
    };

    const setEventFaceLabel = (eventId: string, photoId: string, label: string) => {
      const key = `${eventId}:${photoId}`;
      setEventFaceLabels((prev) => {
        const next = { ...prev };
        if (label.trim()) next[key] = label.trim();
        else delete next[key];
        void writePref(EVENT_FACE_LABELS_KEY, JSON.stringify(next));
        return next;
      });
    };

    const joinEventByCode = (rawCode: string): StudioEvent | null => {
      const parsed = eventCodeSchema.safeParse(rawCode);
      if (!parsed.success) return null;
      const normalized = parsed.data;
      void cloudApi.joinEvent(normalized);
      const existing = events.find((e) => e.code.toUpperCase() === normalized);
      if (existing) return existing;
      const newEvent: StudioEvent =
        normalized === JOINABLE_EVENT.code
          ? JOINABLE_EVENT
          : {
              ...JOINABLE_EVENT,
              id: `event-${normalized.toLowerCase()}`,
              code: normalized,
              title: normalized === 'OXSUB0' ? 'Vidhi & Raj' : `Event ${normalized}`,
            };
      setEvents((prev) => {
        const next = [newEvent, ...prev];
        void readPref(JOINED_EVENTS_KEY).then((raw) => {
          try {
            const existingJoined = raw ? (JSON.parse(raw) as StudioEvent[]) : [];
            void writePref(JOINED_EVENTS_KEY, JSON.stringify([newEvent, ...existingJoined]));
          } catch {
            void writePref(JOINED_EVENTS_KEY, JSON.stringify([newEvent]));
          }
        });
        return next;
      });
      return newEvent;
    };

    const updateEvent: StudioContextValue['updateEvent'] = (id, patch) => {
      setEvents((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));
      appendLog({
        action: 'event_update',
        targetType: 'event',
        targetId: id,
        summary: `Updated event settings for ${id}`,
      });
    };

    const addParticipant: StudioContextValue['addParticipant'] = (eventId, name, email, role) => {
      const newParticipant: EventParticipantWithEvent = {
        id: `u-${Date.now()}`,
        eventId,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        role,
        avatarUrl: INITIAL_FAMILY_FACES[0].avatarUrl,
        joinedDate: 'Today',
        photosUploaded: 0,
        usedMb: 0,
        quotaMb: role === 'Full Access' ? 5120 : 2048,
      };
      setParticipants((prev) => [newParticipant, ...prev]);
      appendLog({
        action: 'role_change',
        targetType: 'participant',
        targetId: newParticipant.id,
        summary: `Added ${newParticipant.name} with ${role}`,
      });
    };

    const changeParticipantRole: StudioContextValue['changeParticipantRole'] = (
      participantId,
      role
    ) => {
      const target = participants.find((p) => p.id === participantId);
      setParticipants((prev) =>
        prev.map((p) => (p.id === participantId ? { ...p, role } : p))
      );
      if (target) {
        appendLog({
          action: 'role_change',
          targetType: 'participant',
          targetId: participantId,
          summary: `Changed ${target.name} to ${role}`,
        });
      }
    };

    const updateUserQuota: StudioContextValue['updateUserQuota'] = (participantId, quotaMb) => {
      const target = participants.find((p) => p.id === participantId);
      setParticipants((prev) =>
        prev.map((p) => (p.id === participantId ? { ...p, quotaMb } : p))
      );
      if (target) {
        const label = quotaMb === null ? 'Unlimited' : `${Math.round(quotaMb / 1024)} GB`;
        appendLog({
          action: 'quota_change',
          targetType: 'user',
          targetId: participantId,
          summary: `Updated ${target.name} upload quota to ${label}`,
        });
      }
    };

    const submitGuestUpload: StudioContextValue['submitGuestUpload'] = (
      eventId,
      caption,
      category,
      uploaderName,
      options
    ) => {
      const actorRole = normalizeToFourRole(demoRole);
      const isStaff = actorRole === 'Studio Admin' || actorRole === 'Studio Staff';
      const id = `up-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const sizeMb = options?.sizeMb ?? 4.2;
      const sizeBytes = Math.round(sizeMb * 1_000_000);
      const matchingParticipant = participants.find(
        (p) => p.eventId === eventId && p.name === uploaderName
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
          filename: `${caption.trim() || 'Uploaded Moment'}.jpg`,
          caption: caption.trim() || 'Uploaded Moment',
          category,
          mimeType: 'image/jpeg',
          fileSizeBytes: sizeBytes,
          uploadedBy: uploaderName,
          uploadedByRole: actorRole,
          countsTowardUserQuota: !isStaff,
        },
        {
          existingPhotos: photos.map(eventPhotoToRawDbRow),
          quotaBytes,
          enforceUploadLimits,
        }
      );
      const record = createSubmissionLifecycleRecord(submission, {
        nowIso: new Date().toISOString(),
        policy: { autoApproveStaff, quarantineRetentionDays: 30 },
        source: isStaff ? 'studio_mobile' : 'guest',
      });
      const newPhoto: EventPhoto = {
        id,
        eventId,
        url: options?.uri || INITIAL_PHOTOS[0].url,
        caption: submission.caption,
        category,
        dateGroup: 'Today',
        moderationStatus: record.photo.moderation_status,
        uploadedBy: uploaderName,
        countsTowardUserQuota: record.photo.counts_toward_user_quota,
        sizeBytes,
        sizeMb,
        originalLocation: record.photo.original_location,
        storageKeyThumb: record.photo.storage_key_thumb,
        aiStatus: record.photo.ai_status,
        simulatedJobsCount: record.queuedJobs.length > 0 ? record.queuedJobs.length : undefined,
        purgeAfter: record.photo.purge_after ?? undefined,
        reviewedBy: record.photo.reviewed_by ?? undefined,
        reviewedAt: record.photo.reviewed_at ?? undefined,
      };
      setPhotos((prev) => {
        const next = [newPhoto, ...prev];
        void writePref(PHOTOS_STORAGE_KEY, JSON.stringify(next));
        return next;
      });
      void cloudApi.uploadPhoto({ eventId, caption: newPhoto.caption, category }, demoRole);
      appendLog({
        action: 'upload',
        targetType: 'photo',
        targetId: newPhoto.id,
        summary:
          record.photo.moderation_status === 'approved'
            ? `Published "${newPhoto.caption}" directly`
            : `Quarantined "${newPhoto.caption}" pending approval`,
      });
      return newPhoto;
    };

    const approvePhoto = (photoId: string) => {
      void cloudApi.approvePhoto(photoId, demoRole);
      const target = photos.find((p) => p.id === photoId);
      const nowIso = new Date().toISOString();
      setPhotos((prev) => {
        const next = prev.map((p) => {
          if (p.id !== photoId) return p;
          const baseRow = eventPhotoToRawDbRow(p);
          const rowToApprove =
            baseRow.moderation_status === 'rejected'
              ? { ...baseRow, moderation_status: 'pending' as const, rejection_reason: null }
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
        void writePref(PHOTOS_STORAGE_KEY, JSON.stringify(next));
        return next;
      });
      if (target) {
        appendLog({
          action: 'approve',
          targetType: 'photo',
          targetId: photoId,
          summary: `Approved "${target.caption}" into gallery`,
        });
      }
    };

    const batchApprovePhotos = (photoIds: string[]) => {
      void cloudApi.batchApprove(demoRole);
      const nowIso = new Date().toISOString();
      setPhotos((prev) => {
        const next = prev.map((p) => {
          if (p.moderationStatus !== 'pending' || !photoIds.includes(p.id)) {
            return p;
          }
          const { photo: approved, queuedJobs } = approvePhotoTransition(
            eventPhotoToRawDbRow(p),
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
        void writePref(PHOTOS_STORAGE_KEY, JSON.stringify(next));
        return next;
      });
      appendLog({
        action: 'approve',
        targetType: 'photo',
        targetId: photoIds.join(','),
        summary: `Batch approved ${photoIds.length} uploads`,
      });
    };

    const rejectPhoto = (photoId: string, reason: string) => {
      void cloudApi.rejectPhoto(photoId, reason, demoRole);
      const target = photos.find((p) => p.id === photoId);
      const nowIso = new Date().toISOString();
      setPhotos((prev) => {
        const next = prev.map((p) => {
          if (p.id !== photoId) return p;
          const rejected = rejectPhotoTransition(eventPhotoToRawDbRow(p), demoRole, reason, {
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
        void writePref(PHOTOS_STORAGE_KEY, JSON.stringify(next));
        return next;
      });
      if (target) {
        appendLog({
          action: 'reject',
          targetType: 'photo',
          targetId: photoId,
          summary: `Rejected "${target.caption}" (${reason})`,
        });
      }
    };

    const batchRejectPhotos = (photoIds: string[], reason: string) => {
      const nowIso = new Date().toISOString();
      setPhotos((prev) => {
        const next = prev.map((p) => {
          if (!photoIds.includes(p.id)) return p;
          const rejected = rejectPhotoTransition(eventPhotoToRawDbRow(p), demoRole, reason, {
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
        void writePref(PHOTOS_STORAGE_KEY, JSON.stringify(next));
        return next;
      });
      appendLog({
        action: 'reject',
        targetType: 'photo',
        targetId: photoIds.join(','),
        summary: `Batch rejected ${photoIds.length} uploads (${reason})`,
      });
    };

    const runSimulatedExpiryPurge: StudioContextValue['runSimulatedExpiryPurge'] = (nowIso) => {
      const effectiveNow = nowIso ?? new Date().toISOString();
      const nowMs = Date.parse(effectiveNow);
      let purgedCount = 0;
      let freedBytes = 0;
      const next = photos.map((p) => {
        if (
          p.moderationStatus === 'approved' ||
          p.originalLocation === 'purged' ||
          !p.purgeAfter
        ) {
          return p;
        }
        const purgeMs = Date.parse(p.purgeAfter);
        if (Number.isNaN(purgeMs) || nowMs < purgeMs) {
          return p;
        }
        const { photo: purged } = purgeExpiredPhotoTransition(
          eventPhotoToRawDbRow(p),
          effectiveNow
        );
        purgedCount += 1;
        freedBytes += purged.file_size_bytes;
        return {
          ...p,
          originalLocation: purged.original_location,
          storageKeyThumb: null,
          simulatedJobsCount: undefined,
        };
      });
      if (purgedCount > 0) {
        setPhotos(next);
        void writePref(PHOTOS_STORAGE_KEY, JSON.stringify(next));
        appendLog({
          action: 'delete',
          targetType: 'photo',
          targetId: 'quarantine-purge',
          summary: `Simulated expiry purge marked ${purgedCount} item(s) as Purged`,
        });
      }
      return { purgedCount, freedBytes };
    };

    const deletePhoto = (photoId: string) => {
      void cloudApi.deletePhoto(photoId, demoRole);
      const target = photos.find((p) => p.id === photoId);
      setPhotos((prev) => prev.filter((p) => p.id !== photoId));
      setFavouriteIds((prev) => persistFavs(prev.filter((id) => id !== photoId)));
      if (target) {
        appendLog({
          action: 'delete',
          targetType: 'photo',
          targetId: photoId,
          summary: `Deleted "${target.caption}"`,
        });
      }
    };

    const setGalleryTheme = (theme: 'light' | 'dark') => {
      setGalleryThemeState(theme);
      void writePref(THEME_STORAGE_KEY, theme);
    };

    const setFontThemeId = (id: FontThemeId) => {
      setFontThemeIdState(id);
      void writePref(FONT_STORAGE_KEY, id);
    };

    const setDemoRole = (role: DemoRole) => {
      setDemoRoleState(role);
      void writePref(DEMO_ROLE_KEY, role);
    };

    const simulateQueueTick = () => {
      setUploadQueue((prev) =>
        prev.map((item) => {
          if (item.status === 'uploading') {
            const next = Math.min(100, item.progress + 28);
            return { ...item, progress: next, status: next === 100 ? 'done' : 'uploading' };
          }
          if (item.status === 'queued') {
            return { ...item, status: 'uploading', progress: 22 };
          }
          return item;
        })
      );
    };

    return {
      events,
      photos,
      faceMatchPhotos: FACE_MATCH_PHOTOS,
      favouriteIds,
      albumPickIds,
      notifications,
      familyFaces,
      faceConsentAccepted,
      selfiePreviewUri,
      faceMatchDecisions,
      eventFaceLabels,
      participants,
      auditLogs,
      uploadQueue,
      downloadOriginal,
      galleryTheme,
      fontThemeId,
      demoRole,
      autoApproveStaff,
      enforceUploadLimits,
      wifiOnlyUploads,
      queuePaused,
      unreadCount: notifications.filter((n) => n.unread).length,
      pendingCount: photos.filter((p) => p.moderationStatus === 'pending').length,
      toggleFavourite,
      bulkFavourite,
      toggleAlbumPick,
      bulkAlbumPick,
      markAllNotificationsRead,
      markNotificationRead,
      toggleFamilyAutoMatch,
      addFamilyFace,
      setFaceConsentAccepted,
      setSelfiePreviewUri,
      confirmFaceMatch,
      reportIncorrectFaceMatch,
      setEventFaceLabel,
      joinEventByCode,
      updateEvent,
      addParticipant,
      changeParticipantRole,
      updateUserQuota,
      submitGuestUpload,
      approvePhoto,
      batchApprovePhotos,
      rejectPhoto,
      batchRejectPhotos,
      runSimulatedExpiryPurge,
      deletePhoto,
      setDownloadOriginal,
      setGalleryTheme,
      setFontThemeId,
      setDemoRole,
      setAutoApproveStaff,
      setEnforceUploadLimits,
      setWifiOnlyUploads,
      setQueuePaused,
      simulateQueueTick,
    };
  }, [
    events,
    photos,
    favouriteIds,
    albumPickIds,
    notifications,
    faceConsentAccepted,
    selfiePreviewUri,
    faceMatchDecisions,
    eventFaceLabels,
    familyFaces,
    participants,
    auditLogs,
    uploadQueue,
    downloadOriginal,
    galleryTheme,
    fontThemeId,
    demoRole,
    autoApproveStaff,
    enforceUploadLimits,
    wifiOnlyUploads,
    queuePaused,
  ]);

  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
}

export function useStudio() {
  const ctx = useContext(StudioContext);
  if (!ctx) {
    throw new Error('useStudio must be used inside StudioProvider');
  }
  return ctx;
}
