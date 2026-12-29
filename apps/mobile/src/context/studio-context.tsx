import { useAuth, useUser } from '@clerk/expo';
import * as SecureStore from 'expo-secure-store';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import {
  DEFAULT_GUEST_QUOTA_BYTES,
  approvePhotoTransition,
  createEventSchema,
  createSubmissionLifecycleRecord,
  createUploadSubmission,
  eventCodeSchema,
  formatIsoDateLabel,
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
import {
  AuditLogEntry,
  DemoRole,
  EventAccessRole,
  EventParticipant,
  EventPhoto,
  FamilyFace,
  NotificationItem,
  normalizeToFourRole,
  StudioEvent,
  UploadQueueItem,
} from '@/data/mock-data';
import { resolveR2MediaUrl } from '@/lib/analyzer';
import {
  createClerkSupabaseClient,
  isSupabaseConfigured,
  mobileSupabaseData,
} from '@/lib/supabase';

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

function generateUuid(): string {
  const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (c && typeof c.randomUUID === 'function') {
    return c.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
    const r = Math.floor(Math.random() * 16);
    const v = ch === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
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
  dataLoading: boolean;
  dataError: string | null;
  refreshData: () => Promise<void>;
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
  createEvent: (input: {
    title: string;
    date: string;
    category: string;
    isPublic?: boolean;
    allowGuestUploads?: boolean;
    destination?: StudioEvent['destination'];
  }) => Promise<{ ok: boolean; event?: StudioEvent; error?: string }>;
  joinEventByCode: (code: string) => Promise<StudioEvent | null>;
  updateEvent: (
    id: string,
    patch: Partial<Pick<StudioEvent, 'title' | 'date' | 'coverUrl' | 'allowGuestUploads' | 'destination' | 'isPublic'>>
  ) => Promise<{ ok: boolean; error?: string }>;
  addParticipant: (eventId: string, name: string, email: string, role: EventAccessRole) => void;
  changeParticipantRole: (participantId: string, role: EventAccessRole) => void;
  updateUserQuota: (participantId: string, quotaMb: number | null) => void;
  submitGuestUpload: (
    eventId: string,
    caption: string,
    category: string,
    uploaderName: string,
    options?: { uri?: string; sizeMb?: number; storageKeyPending?: string; mimeType?: string; fileSizeBytes?: number; filename?: string }
  ) => Promise<EventPhoto>;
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

type EventParticipantWithEvent = EventParticipant;

const StudioContext = createContext<StudioContextValue | null>(null);

export function StudioProvider({ children }: { children: React.ReactNode }) {
  const { getToken, userId, isSignedIn } = useAuth();
  const { user } = useUser();

  const [events, setEvents] = useState<StudioEvent[]>([]);
  const [photos, setPhotos] = useState<EventPhoto[]>([]);
  const [favouriteIds, setFavouriteIds] = useState<string[]>([]);
  const [albumPickIds, setAlbumPickIds] = useState<string[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [familyFaces, setFamilyFaces] = useState<FamilyFace[]>([]);
  const [participants, setParticipants] = useState<EventParticipantWithEvent[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [uploadQueue, setUploadQueue] = useState<UploadQueueItem[]>([]);
  const [dataLoading, setDataLoading] = useState<boolean>(true);
  const [dataError, setDataError] = useState<string | null>(null);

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

  const refreshData = useCallback(async () => {
    if (!isSupabaseConfigured()) {
      setDataError('Supabase is not configured (set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY).');
      setDataLoading(false);
      return;
    }
    setDataLoading(true);
    setDataError(null);
    try {
      const client = createClerkSupabaseClient(getToken);
      if (isSignedIn && userId) {
        const fullName = user?.fullName || user?.firstName || 'Purusharth Guest';
        const email = user?.primaryEmailAddress?.emailAddress ?? null;
        await mobileSupabaseData.ensureProfile(client, {
          id: userId,
          fullName,
          email,
          avatarUrl: user?.imageUrl ?? null,
        });
      }
      const data = await mobileSupabaseData.loadBootstrap(client, userId ?? null);
      setEvents(data.events);
      setPhotos(data.photos);
      setParticipants(data.participants);
      setFavouriteIds(data.favouriteIds);
      setAlbumPickIds(data.albumPickIds);
      setNotifications(data.notifications);
      setAuditLogs(data.auditLogs);
      setAutoApproveStaff(data.policies.autoApproveStaff);
      setEnforceUploadLimits(data.policies.enforceUploadLimits);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Unable to load records from Supabase.');
    } finally {
      setDataLoading(false);
    }
  }, [getToken, isSignedIn, userId, user]);

  useEffect(() => {
    let active = true;
    (async () => {
      const [
        savedFont,
        savedTheme,
        savedRole,
        savedFaceConsent,
        savedFaceDecisions,
        savedFaceLabels,
      ] = await Promise.all([
        readPref(FONT_STORAGE_KEY),
        readPref(THEME_STORAGE_KEY),
        readPref(DEMO_ROLE_KEY),
        readPref(FACE_CONSENT_KEY),
        readPref(FACE_DECISIONS_KEY),
        readPref(EVENT_FACE_LABELS_KEY),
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
      await refreshData();
    })();
    return () => {
      active = false;
    };
  }, [refreshData]);

  const appendLog = useCallback((entry: Omit<AuditLogEntry, 'id' | 'createdAt' | 'actor'>) => {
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
  }, [demoRole]);

  const value = useMemo<StudioContextValue>(() => {
    const toggleFavourite = (photoId: string) => {
      if (!isSupabaseConfigured() || !userId) {
        setDataError('Sign in to save favourites.');
        return;
      }
      const wasFav = favouriteIds.includes(photoId);
      setFavouriteIds((prev) =>
        wasFav ? prev.filter((id) => id !== photoId) : [...prev, photoId]
      );
      const client = createClerkSupabaseClient(getToken);
      void mobileSupabaseData.toggleFavouriteRecord(client, userId, photoId, wasFav).catch((err) => {
        setFavouriteIds((prev) => wasFav
          ? Array.from(new Set([...prev, photoId]))
          : prev.filter((id) => id !== photoId));
        setDataError(err instanceof Error ? err.message : 'Unable to save favourite.');
      });
    };

    const bulkFavourite = (photoIds: string[]) => {
      if (!isSupabaseConfigured() || !userId) {
        setDataError('Sign in to save favourites.');
        return;
      }
      const newIds = Array.from(new Set(photoIds)).filter((id) => !favouriteIds.includes(id));
      setFavouriteIds((prev) => Array.from(new Set([...prev, ...newIds])));
      const client = createClerkSupabaseClient(getToken);
      for (const id of newIds) {
        void mobileSupabaseData.toggleFavouriteRecord(client, userId, id, false).catch((err) => {
          setFavouriteIds((prev) => prev.filter((item) => item !== id));
          setDataError(err instanceof Error ? err.message : 'Unable to save favourite.');
        });
      }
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
      const ids = notifications.filter((n) => n.unread).map((n) => n.id);
      setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
      if (isSupabaseConfigured() && userId) {
        const client = createClerkSupabaseClient(getToken);
        void mobileSupabaseData.markNotificationsRead(client, userId, ids).catch((err) => {
          setNotifications((prev) => prev.map((n) => ids.includes(n.id) ? { ...n, unread: true } : n));
          setDataError(err instanceof Error ? err.message : 'Unable to update notifications.');
        });
      }
    };

    const markNotificationRead = (id: string) => {
      if (!notifications.some((n) => n.id === id && n.unread)) return;
      setNotifications((prev) => prev.map((n) => n.id === id ? { ...n, unread: false } : n));
      if (isSupabaseConfigured() && userId) {
        const client = createClerkSupabaseClient(getToken);
        void mobileSupabaseData.markNotificationsRead(client, userId, [id]).catch((err) => {
          setNotifications((prev) => prev.map((n) => n.id === id ? { ...n, unread: true } : n));
          setDataError(err instanceof Error ? err.message : 'Unable to update notification.');
        });
      }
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
        avatarUrl: options?.avatarUrl || '',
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

    const createEvent: StudioContextValue['createEvent'] = async (input) => {
      const parsed = createEventSchema.safeParse({
        title: input.title,
        date: input.date,
        category: input.category,
        isPublic: input.isPublic ?? false,
        allowGuestUploads: input.allowGuestUploads ?? true,
        destination: input.destination ?? 'Both',
      });
      if (!parsed.success) {
        return {
          ok: false,
          error: parsed.error.issues[0]?.message ?? 'Please enter valid event details.',
        };
      }
      const { title, date, category, isPublic, allowGuestUploads, destination } = parsed.data;
      const id = generateUuid();
      const slugBase = title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 40);
      const slug = `${slugBase || 'event'}-${Math.random().toString(36).slice(2, 6)}`;
      const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      let inviteCode = '';
      for (let i = 0; i < 6; i += 1) {
        inviteCode += alphabet[Math.floor(Math.random() * alphabet.length)];
      }

      if (isSupabaseConfigured()) {
        if (!userId) {
          return { ok: false, error: 'Sign in required to create an event.' };
        }
        try {
          const client = createClerkSupabaseClient(getToken);
          await mobileSupabaseData.createEventRecord(client, {
            id,
            slug,
            title,
            eventDate: date,
            category,
            inviteCode,
            isPublic,
            allowGuestUploads,
            createdBy: userId,
          });
        } catch (err) {
          return {
            ok: false,
            error: err instanceof Error ? err.message : 'Unable to create event in database.',
          };
        }
      }

      const newEvent: StudioEvent = {
        id,
        code: inviteCode,
        title,
        date,
        eventDateIso: date,
        category,
        photoCount: 0,
        accessLabel: 'Admin',
        lastUpdated: 'Just now',
        coverUrl: '',
        avatarUrl: '',
        matchedCount: 0,
        allowGuestUploads,
        destination,
        nasStatus: 'Online',
        isPublic,
      };
      setEvents((prev) => [newEvent, ...prev]);
      appendLog({
        action: 'event_update',
        targetType: 'event',
        targetId: id,
        summary: `Created event "${title}" (${inviteCode})`,
      });
      return { ok: true, event: newEvent };
    };

    const joinEventByCode = async (rawCode: string): Promise<StudioEvent | null> => {
      const parsed = eventCodeSchema.safeParse(rawCode);
      if (!parsed.success) return null;
      const normalized = parsed.data;
      if (!isSupabaseConfigured() || !userId) throw new Error('Sign in to join an event.');
      const client = createClerkSupabaseClient(getToken);
      const foundId = await mobileSupabaseData.joinEventByCodeRecord(client, normalized, userId);
      if (!foundId) return null;
      const data = await mobileSupabaseData.loadBootstrap(client, userId);
      setEvents(data.events);
      void refreshData();
      return data.events.find((event) => event.id === foundId) ?? null;
    };

    const updateEvent: StudioContextValue['updateEvent'] = async (id, patch) => {
      const existing = events.find((e) => e.id === id);
      if (!existing) return { ok: false, error: 'Event not found.' };
      if (!isSupabaseConfigured() || !userId) {
        return { ok: false, error: 'Sign in to save event settings to the database.' };
      }
      if (patch.coverUrl !== undefined || patch.destination !== undefined) {
        return { ok: false, error: 'This setting is not available in the database.' };
      }
      const isoDate = patch.date?.trim();
      if (isoDate !== undefined && (
        !/^\d{4}-\d{2}-\d{2}$/.test(isoDate) ||
        !Number.isFinite(Date.parse(isoDate)) ||
        new Date(isoDate).toISOString().slice(0, 10) !== isoDate
      )) return { ok: false, error: 'Enter a valid event date in YYYY-MM-DD format.' };

      try {
          const client = createClerkSupabaseClient(getToken);
          await mobileSupabaseData.updateEventRecord(client, id, {
            title: patch.title,
            eventDate: isoDate,
            allowGuestUploads: patch.allowGuestUploads,
            isPublic: patch.isPublic,
          });
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Unable to save event settings.',
        };
      }

      setEvents((prev) =>
        prev.map((e) =>
          e.id === id
            ? {
                ...e,
                ...patch,
                date: isoDate ? formatIsoDateLabel(isoDate) : e.date,
                eventDateIso: isoDate ?? e.eventDateIso,
              }
            : e
        )
      );
      appendLog({
        action: 'event_update',
        targetType: 'event',
        targetId: id,
        summary: `Updated event settings for ${id}`,
      });
      return { ok: true };
    };

    const addParticipant: StudioContextValue['addParticipant'] = (eventId, name, email, role) => {
      const newParticipant: EventParticipantWithEvent = {
        id: `u-${Date.now()}`,
        eventId,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        role,
        avatarUrl: '',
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

    const submitGuestUpload: StudioContextValue['submitGuestUpload'] = async (
      eventId,
      caption,
      category,
      uploaderName,
      options
    ) => {
      const actorRole = normalizeToFourRole(demoRole);
      const isStaff = actorRole === 'Studio Admin' || actorRole === 'Studio Staff';
      const id = generateUuid();
      const sizeMb = options?.sizeMb ?? 4.2;
      const sizeBytes = options?.fileSizeBytes ?? Math.round(sizeMb * 1_000_000);
      const mimeType = options?.mimeType || 'image/jpeg';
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
          filename: options?.filename || `${caption.trim() || 'Uploaded Moment'}.jpg`,
          caption: caption.trim() || 'Uploaded Moment',
          category,
          mimeType,
          fileSizeBytes: sizeBytes,
          uploadedBy: userId || uploaderName,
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
      const resolvedUrl = options?.storageKeyPending
        ? resolveR2MediaUrl(options.storageKeyPending)
        : options?.uri || '';
      const newPhoto: EventPhoto = {
        id,
        eventId,
        url: resolvedUrl,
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
      if (!isSupabaseConfigured() || !userId || !options?.storageKeyPending) {
        throw new Error('Sign in and upload a real photo before saving the submission.');
      }
      const client = createClerkSupabaseClient(getToken);
      await mobileSupabaseData.createPhotoRecord(client, {
            id,
            eventId,
            uploadedBy: userId,
            filename: submission.filename,
            mimeType,
            fileSizeBytes: sizeBytes,
            storageKeyPending: options?.storageKeyPending ?? null,
            moderationStatus: record.photo.moderation_status,
            countsTowardUserQuota: record.photo.counts_toward_user_quota,
            purgeAfter: record.photo.purge_after,
      });
      setPhotos((prev) => [newPhoto, ...prev]);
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
      const target = photos.find((p) => p.id === photoId);
      const nowIso = new Date().toISOString();
      setPhotos((prev) =>
        prev.map((p) => {
          if (p.id !== photoId) return p;
          const baseRow = eventPhotoToRawDbRow(p);
          const rowToApprove =
            baseRow.moderation_status === 'rejected'
              ? { ...baseRow, moderation_status: 'pending' as const, rejection_reason: null }
              : baseRow;
          const { photo: approved, queuedJobs } = approvePhotoTransition(
            rowToApprove,
            userId || demoRole,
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
        })
      );
      if (isSupabaseConfigured() && userId) {
        const client = createClerkSupabaseClient(getToken);
        void mobileSupabaseData.approvePhotoRecord(client, photoId, userId, nowIso);
      }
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
      const target = photos.find((p) => p.id === photoId);
      const nowIso = new Date().toISOString();
      let purgeAfter: string | null = null;
      setPhotos((prev) =>
        prev.map((p) => {
          if (p.id !== photoId) return p;
          const rejected = rejectPhotoTransition(eventPhotoToRawDbRow(p), userId || demoRole, reason, {
            nowIso,
            quarantineRetentionDays: 30,
          });
          purgeAfter = rejected.purge_after;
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
        })
      );
      if (isSupabaseConfigured() && userId) {
        const client = createClerkSupabaseClient(getToken);
        void mobileSupabaseData.rejectPhotoRecord(client, photoId, userId, reason, purgeAfter, nowIso);
      }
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
      const target = photos.find((p) => p.id === photoId);
      setPhotos((prev) => prev.filter((p) => p.id !== photoId));
      setFavouriteIds((prev) => prev.filter((id) => id !== photoId));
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
      faceMatchPhotos: [],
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
      dataLoading,
      dataError,
      refreshData,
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
      createEvent,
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
    dataLoading,
    dataError,
    refreshData,
    appendLog,
    getToken,
    userId,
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
