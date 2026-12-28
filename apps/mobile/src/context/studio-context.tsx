import * as SecureStore from 'expo-secure-store';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';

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
  NotificationItem,
  StudioEvent,
  UploadQueueItem,
} from '@/data/mock-data';

const FONT_STORAGE_KEY = 'purusharth_font_theme';
const THEME_STORAGE_KEY = 'purusharth_gallery_theme';
const DEMO_ROLE_KEY = 'purusharth_demo_role';
const FAVORITES_KEY = 'purusharth_favourites';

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
  addFamilyFace: (name: string, relation: FamilyFace['relation']) => void;
  joinEventByCode: (code: string) => StudioEvent | null;
  updateEvent: (id: string, patch: Partial<Pick<StudioEvent, 'title' | 'date' | 'allowGuestUploads' | 'destination'>>) => void;
  addParticipant: (eventId: string, name: string, email: string, role: EventAccessRole) => void;
  changeParticipantRole: (participantId: string, role: EventAccessRole) => void;
  updateUserQuota: (participantId: string, quotaMb: number | null) => void;
  submitGuestUpload: (eventId: string, caption: string, category: string, uploaderName: string) => EventPhoto;
  approvePhoto: (photoId: string) => void;
  batchApprovePhotos: (photoIds: string[]) => void;
  rejectPhoto: (photoId: string, reason: string) => void;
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

  useEffect(() => {
    let active = true;
    (async () => {
      const [savedFont, savedTheme, savedRole, savedFavs] = await Promise.all([
        readPref(FONT_STORAGE_KEY),
        readPref(THEME_STORAGE_KEY),
        readPref(DEMO_ROLE_KEY),
        readPref(FAVORITES_KEY),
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
      setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
    };

    const markNotificationRead = (id: string) => {
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, unread: false } : n)));
    };

    const toggleFamilyAutoMatch = (id: string) => {
      setFamilyFaces((prev) =>
        prev.map((f) => (f.id === id ? { ...f, autoMatch: !f.autoMatch } : f))
      );
    };

    const addFamilyFace = (name: string, relation: FamilyFace['relation']) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      setFamilyFaces((prev) => [
        ...prev,
        {
          id: `ff-${Date.now()}`,
          name: trimmed,
          relation,
          matchedPhotos: 0,
          subtitle: 'Scanning event galleries...',
          avatarUrl: INITIAL_FAMILY_FACES[1].avatarUrl,
          autoMatch: true,
        },
      ]);
    };

    const joinEventByCode = (rawCode: string): StudioEvent | null => {
      const normalized = rawCode.trim().toUpperCase();
      if (!normalized || normalized.length < 4) return null;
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
      setEvents((prev) => [newEvent, ...prev]);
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
      uploaderName
    ) => {
      const shouldAutoApprove = demoRole === 'owner' || (demoRole === 'staff' && autoApproveStaff);
      const newPhoto: EventPhoto = {
        id: `up-${Date.now()}`,
        eventId,
        url: INITIAL_PHOTOS[0].url,
        caption: caption.trim() || 'Uploaded Moment',
        category,
        dateGroup: 'Today',
        moderationStatus: shouldAutoApprove ? 'approved' : 'pending',
        uploadedBy: uploaderName,
        countsTowardUserQuota: !shouldAutoApprove,
        sizeMb: 4.2,
      };
      setPhotos((prev) => [newPhoto, ...prev]);
      void cloudApi.uploadPhoto({ eventId, caption: newPhoto.caption, category }, demoRole);
      appendLog({
        action: 'upload',
        targetType: 'photo',
        targetId: newPhoto.id,
        summary: shouldAutoApprove
          ? `Published "${newPhoto.caption}" directly`
          : `Quarantined "${newPhoto.caption}" pending approval`,
      });
      return newPhoto;
    };

    const approvePhoto = (photoId: string) => {
      void cloudApi.approvePhoto(photoId, demoRole);
      const target = photos.find((p) => p.id === photoId);
      setPhotos((prev) =>
        prev.map((p) => (p.id === photoId ? { ...p, moderationStatus: 'approved', rejectionReason: undefined } : p))
      );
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
      setPhotos((prev) =>
        prev.map((p) =>
          photoIds.includes(p.id)
            ? { ...p, moderationStatus: 'approved', rejectionReason: undefined }
            : p
        )
      );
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
      setPhotos((prev) =>
        prev.map((p) =>
          p.id === photoId ? { ...p, moderationStatus: 'rejected', rejectionReason: reason } : p
        )
      );
      if (target) {
        appendLog({
          action: 'reject',
          targetType: 'photo',
          targetId: photoId,
          summary: `Rejected "${target.caption}" (${reason})`,
        });
      }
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
      joinEventByCode,
      updateEvent,
      addParticipant,
      changeParticipantRole,
      updateUserQuota,
      submitGuestUpload,
      approvePhoto,
      batchApprovePhotos,
      rejectPhoto,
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
