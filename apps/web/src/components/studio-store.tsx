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
} from "@purusharth/shared";
import { deletePhotoBlob, loadPhotoBlobUrl, savePhotoBlob } from "@/lib/photo-blob-store";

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

const SEED_EVENTS: WebEvent[] = [
  {
    id: "vidhi-raj",
    code: "OXSUB0",
    title: "Vidhi & Raj",
    date: "10 Dec 2025",
    category: "Wedding",
    photoCount: 108,
    accessLabel: "Guest Access",
    newPhotosCount: 74,
    coverUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBz-C2kYKaViwKgnd21DARq9ga7Cdb8O4ryH5s28WWAt7gyTPJZNytB881DeJqd5rqA1KhFmGtZyoIh2IGqNL6m_XdY2OB9C2g9PGG6N5AM_swju3_gFE2RLdmd4ZdFecRzhhDi8VvFEpcgC7Y3066xs9eP92wSb4py5vFpb2-c6P71M6jusU5LLGMaWfQqIxUQYb48zDRYT9zar4RxCYarSfTtfHGqm6hQ0-bhRJlouoQ_bNtQXppcjcw8ChKldg",
    matchedCount: 12,
    allowGuestUploads: true,
    destination: "Both",
    isPublic: false,
  },
  {
    id: "parth-prashansha",
    code: "PRTH25",
    title: "Parth & Prashansha",
    date: "22 Nov 2025",
    category: "Engagement",
    photoCount: 240,
    accessLabel: "Full Access",
    coverUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDM4dhx9uF5cruFb1FIzoaEKT-x-4LU8Ws6vYUcNDbehtSdE4GX8G4OBR_0NSimS3JGE9bO4eet4_W-2Fs8MyX8Mx-20wk1iuyYoJfDIDqTJsz8ZIv-gpK_gXkXWbwxQ0oPnClVKnwDS_YHWzqKkF8zLgQUyICkZTCRvnDAzUhMp9i3pnFp9heQBn0R_jz7uwAXTBYUhu9lyXFrQ67QnpTTpd0CLbIqhcH5SS1-QlV4D7joeQ_s4uT-N0k3KKDoZw",
    matchedCount: 8,
    allowGuestUploads: true,
    destination: "Cloud R2",
    isPublic: true,
  },
  {
    id: "udaipur-royal",
    code: "UDPR25",
    title: "Aanya & Dev",
    date: "14 Oct 2025",
    category: "Wedding",
    photoCount: 162,
    accessLabel: "Full Access",
    coverUrl: "https://purusharth-studio-api.purusharth-studio.workers.dev/media/events/udaipur/udaipur-02.jpg",
    matchedCount: 0,
    allowGuestUploads: false,
    destination: "Cloud R2",
    isPublic: true,
  },
  {
    id: "oberoi-soiree",
    code: "OBRI25",
    title: "Meera & Rohan",
    date: "29 Sep 2025",
    category: "Reception",
    photoCount: 118,
    accessLabel: "Full Access",
    coverUrl: "https://purusharth-studio-api.purusharth-studio.workers.dev/media/events/oberoi/oberoi-01.jpg",
    matchedCount: 0,
    allowGuestUploads: false,
    destination: "Cloud R2",
    isPublic: true,
  },
];

export const SEED_PHOTOS: WebPhoto[] = [
  { id: "p1", eventId: "vidhi-raj", url: "https://lh3.googleusercontent.com/aida-public/AB6AXuCWTtr3CEna41pmbOxnSUkXQthEuepvmXi7yy7KisEnvgx-aZsiJQ7C_zhCnSQnlOMH_HxpXAeaYmx1KNGqrrLiRg1vqTnvR3u8kba5_o6Wevg5OKXTkpHF7cYRk92yHekhUDKp5kIUxYdWKtmPF0SB-r43cHzPgbzodrdwyOa90Json6k7iNcPoVUMApupM3P9M2OxYxPdRswpC1aG_Z5i5cBv3WMVHh-czuKUsh8yGUhDLPqjoU9eSWSgdxGTHA", caption: "Sacred Mandap", category: "Wedding", dateGroup: "12 December 2025", matchedFace: true, moderationStatus: "approved", uploadedBy: "Purusharth Studio", countsTowardUserQuota: false, sizeMb: 4.8 },
  { id: "p2", eventId: "vidhi-raj", url: "https://lh3.googleusercontent.com/aida-public/AB6AXuDut48-ftGvi0Osp5KO9snGVXu6Gu1d7f4_yn7wUeu61up6fMFtHTBC-1iQ_amfIfJ65fkMU-8y02hwpFs2B0dGCr52JOiUnoRop8G1Nk2UnEjMdmzvF-S7oIiKZBsSjJiksNWBZ1sLl3GilLHc7dzCF6xMtcbNeyFqcA1p-rqqpj1J48l_QVBIJJvI57kTmtDtKsBkcsxlyFgl0dEfjrjgC2S8MsGmOY-insRVryJ0DnHman4gUGKTF0GlKyut9g", caption: "Bridal Golden Veil", category: "Highlights", dateGroup: "12 December 2025", matchedFace: true, moderationStatus: "approved", uploadedBy: "Purusharth Studio", countsTowardUserQuota: false, sizeMb: 5.1 },
  { id: "p3", eventId: "vidhi-raj", url: "https://lh3.googleusercontent.com/aida-public/AB6AXuBTXDJJmK_wKF9zSdL79CakRr-EI7s4pFtFf_0LYRkm80hkT4dPs4prq8U51J2ixVUUuB9IIEmqVZuoF0tCX1Inu75MRkOz57L78XvY52IS5n5-kzsmhzAAiGddL9W7Ctb9ZqN8x530rWK_LQE8bl7j_gdv7rQzg9CzXtdgLPc74wYqVWYfG6L53TR_2AzcxU4IVUMcaxPTvydBlzOKeufhSMG8y0lfrDgrqsq5ju0F3iYntFvq6w_sFON6MjHwUA", caption: "Twilight Vows", category: "Wedding", dateGroup: "12 December 2025", matchedFace: true, moderationStatus: "approved", uploadedBy: "Purusharth Studio", countsTowardUserQuota: false, sizeMb: 4.5 },
  { id: "p4", eventId: "vidhi-raj", url: "https://lh3.googleusercontent.com/aida-public/AB6AXuBy5iGGynIfTxIjeQZZWwy7cB7SExia5SadJrScwKQxWzjVatSIMvPnQDb1C3BX0ONQHUNxKpz7BV6ADYIpombJ1ZUIaqRcIee2V6FnOL3wjPnuUpmu3fKMbo0U_CSbAXRQq-MyAm3s1uZWkMPZL09_g90GoCRG9zZnABZp3lVlUxeyResaK3cpR7jYNNP8zdNe3fdcsKQgwENHHgmRsGwvCMco9ZhXK51dEVTACUxF_sRPwLgZCFK0tJnF7rTC6Q", caption: "Heirloom Mehendi", category: "Highlights", dateGroup: "10 December 2025", moderationStatus: "approved", uploadedBy: "Purusharth Studio", countsTowardUserQuota: false, sizeMb: 4.2 },
  { id: "p5", eventId: "vidhi-raj", url: "https://lh3.googleusercontent.com/aida-public/AB6AXuAsTED8jENfWMI1SJYFuBkMK0JWIaktKfRULEgKrJcviXZgSVgI5tXyU0r-kagf3FYTbpJD2gWsnUfAz8PxCjaBMrKWS_OUn0cgvpl6W7PotdHDZJsOkosmFJQKFUbSj4mcp_S8spcqYRR4GczM_mwxVgY6ZKi6Inqc7fFtkcN3IFM-INUpPNmt2lBUpgeIRbUsUKIGVmDtbS_KhPFzE6T8FMbflsjB4P3cCkObliJp-h9HE7ywlfWo6a3-s8DYgA", caption: "Family Blessings", category: "Wedding", dateGroup: "10 December 2025", matchedFace: true, moderationStatus: "approved", uploadedBy: "Purusharth Studio", countsTowardUserQuota: false, sizeMb: 4.9 },
  { id: "p6", eventId: "parth-prashansha", url: "https://lh3.googleusercontent.com/aida-public/AB6AXuDM4dhx9uF5cruFb1FIzoaEKT-x-4LU8Ws6vYUcNDbehtSdE4GX8G4OBR_0NSimS3JGE9bO4eet4_W-2Fs8MyX8Mx-20wk1iuyYoJfDIDqTJsz8ZIv-gpK_gXkXWbwxQ0oPnClVKnwDS_YHWzqKkF8zLgQUyICkZTCRvnDAzUhMp9i3pnFp9heQBn0R_jz7uwAXTBYUhu9lyXFrQ67QnpTTpd0CLbIqhcH5SS1-QlV4D7joeQ_s4uT-N0k3KKDoZw", caption: "Candlelit Pavilion", category: "Engagement", dateGroup: "22 November 2025", matchedFace: true, moderationStatus: "approved", uploadedBy: "Purusharth Studio", countsTowardUserQuota: false, sizeMb: 5.0 },
  { id: "pub-u1", eventId: "udaipur-royal", url: "https://purusharth-studio-api.purusharth-studio.workers.dev/media/events/udaipur/udaipur-01.jpg", caption: "Courtyard Portrait", category: "Wedding", dateGroup: "14 October 2025", moderationStatus: "approved", uploadedBy: "Purusharth Studio", countsTowardUserQuota: false, sizeMb: 4.9 },
  { id: "pub-u2", eventId: "udaipur-royal", url: "https://purusharth-studio-api.purusharth-studio.workers.dev/media/events/udaipur/udaipur-02.jpg", caption: "Golden Hour Walk", category: "Wedding", dateGroup: "14 October 2025", moderationStatus: "approved", uploadedBy: "Purusharth Studio", countsTowardUserQuota: false, sizeMb: 5.1 },
  { id: "pub-u3", eventId: "udaipur-royal", url: "https://purusharth-studio-api.purusharth-studio.workers.dev/media/events/udaipur/udaipur-03.jpg", caption: "Twilight Celebration", category: "Highlights", dateGroup: "14 October 2025", moderationStatus: "approved", uploadedBy: "Purusharth Studio", countsTowardUserQuota: false, sizeMb: 4.7 },
  { id: "pub-o1", eventId: "oberoi-soiree", url: "https://purusharth-studio-api.purusharth-studio.workers.dev/media/events/oberoi/oberoi-01.jpg", caption: "Evening Toast", category: "Highlights", dateGroup: "29 September 2025", moderationStatus: "approved", uploadedBy: "Purusharth Studio", countsTowardUserQuota: false, sizeMb: 4.6 },
  { id: "pub-o2", eventId: "oberoi-soiree", url: "https://purusharth-studio-api.purusharth-studio.workers.dev/media/events/oberoi/oberoi-02.jpg", caption: "First Dance", category: "Highlights", dateGroup: "29 September 2025", moderationStatus: "approved", uploadedBy: "Purusharth Studio", countsTowardUserQuota: false, sizeMb: 4.8 },
  { id: "pend-w1", eventId: "vidhi-raj", url: "https://lh3.googleusercontent.com/aida-public/AB6AXuC9zaZzImFvRcKy4vukHS2hmISC8dkJ5w8kC3DEXFyKAofG28TjBFEhmQmtXpApCDJEC3bLn8jlEVdwUFHdtLCUgY6maT_yy-iNnYcsbi0aV7tOLsdoOEU4Wm-uV_TsqocXkGdRYM_3R25oKtZYMznqy_luqv7JDfAZfGWmfJbKGp1wxU-VCdOnwl1M6lxneGHFGCE-PJmNsTSmgqSEL_jK7AgGVQot0u-Njqrx26HhY4g8_408SU_EcJYHTlOSOQ", caption: "Guest Candid · Baraat", category: "Wedding", dateGroup: "12 December 2025", moderationStatus: "pending", uploadedBy: "Jisha Shah (Guest)", countsTowardUserQuota: true, sizeMb: 6.4 },
  { id: "pend-w2", eventId: "vidhi-raj", url: "https://lh3.googleusercontent.com/aida-public/AB6AXuBMFJD7-BmLazFNtZAM5Qlw6KmVdYejcRUJpcSuTZKCsTkSTsCa-SHSwAmdghjQuymZRJfkc5U2v2D3qtySFRPnLN1d5pZsIohxdkIhCkjSTzoEIU4hSramIWkN_NtvrQdgZe0tg62eKXmBmwlt6hQ9wEsHhcChqLImmuY1kmljM1up6eMUCzCsJz_dbmWqAf-PFPZkSuKZU63zxMd9RZqfW58gLZwWvHCw1-8_9fZerb4OGEDNUGzHseKIQ_hgBg", caption: "Phone Shot · Flower Shower", category: "Highlights", dateGroup: "12 December 2025", moderationStatus: "pending", uploadedBy: "Rohan Mehta (Full Access)", countsTowardUserQuota: true, sizeMb: 5.2 },
];

const SEED_PARTICIPANTS: WebParticipant[] = [
  { id: "u1", eventId: "vidhi-raj", name: "Vidhi Patel", email: "vidhi.patel@gmail.com", role: "Admin", inviteStatus: "Active", usedMb: 1240, quotaMb: 2048 },
  { id: "u2", eventId: "vidhi-raj", name: "Jisha Shah", email: "jisha.shah@gmail.com", role: "Guest", inviteStatus: "Active", usedMb: 1740, quotaMb: 2048 },
  { id: "u3", eventId: "vidhi-raj", name: "Rohan Mehta", email: "rohan.mehta@gmail.com", role: "Guest", inviteStatus: "Invited", usedMb: 860, quotaMb: 2048 },
];

const SEED_NOTIFS: WebNotification[] = [
  { id: "n1", eventId: "vidhi-raj", title: "12 new photos of you found", eventTitle: "Vidhi & Raj", timeAgo: "2h ago", unread: true },
  { id: "n2", eventId: "vidhi-raj", title: "74 wedding photos uploaded by Purusharth Studio", eventTitle: "Vidhi & Raj", timeAgo: "Yesterday", unread: true },
  { id: "n3", eventId: "parth-prashansha", title: "You were granted Full Access", eventTitle: "Parth & Prashansha", timeAgo: "3d ago", unread: true },
];

const SEED_LOGS: WebAuditLog[] = [
  { id: "l1", actor: "Dhaval Kakadiya", action: "APPROVE", summary: "Published 74 studio originals to Vidhi & Raj", createdAt: "Today, 10:15 AM" },
  { id: "l2", actor: "Dhaval Kakadiya", action: "ROLE_CHANGE", summary: "Upgraded Rohan Mehta to Full Access", createdAt: "Yesterday, 6:40 PM" },
];

const SEED_FAMILY_FACES: WebFamilyFace[] = [
  {
    id: "ff-1",
    name: "Aanya Shah",
    relation: "PRIMARY",
    matchedPhotos: 28,
    avatarUrl: "https://purusharth-studio-api.purusharth-studio.workers.dev/media/events/udaipur/udaipur-02.jpg",
    autoMatch: true,
  },
  {
    id: "ff-2",
    name: "Kiran Pancholi",
    relation: "PARENT",
    matchedPhotos: 14,
    avatarUrl: "https://purusharth-studio-api.purusharth-studio.workers.dev/media/events/oberoi/oberoi-01.jpg",
    autoMatch: true,
  },
];

const SEED_CLOSE_FRIENDS: WebCloseFriend[] = [
  {
    id: "cf-1",
    name: "Parth & Prashansha",
    sharedEvents: 2,
    avatarUrl: "https://purusharth-studio-api.purusharth-studio.workers.dev/media/events/oberoi/oberoi-02.jpg",
  },
  {
    id: "cf-2",
    name: "Rohan Mehta",
    sharedEvents: 1,
    avatarUrl: "https://purusharth-studio-api.purusharth-studio.workers.dev/media/events/udaipur/udaipur-03.jpg",
  },
];

type StoreValue = {
  events: WebEvent[];
  photos: WebPhoto[];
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

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  "https://purusharth-studio-api.purusharth-studio.workers.dev";

async function syncApi(path: string, options: RequestInit = {}, role = "owner") {
  try {
    const res = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        "x-actor-role": role,
        ...(options.headers || {}),
      },
    });
    return res.ok ? res.json() : null;
  } catch {
    return null;
  }
}

export function StudioStoreProvider({ children }: { children: React.ReactNode }) {
  const [events, setEvents] = useState<WebEvent[]>(SEED_EVENTS);
  const [photos, setPhotos] = useState<WebPhoto[]>(SEED_PHOTOS);
  const [favouriteIds, setFavouriteIds] = useState<string[]>(["p1", "p3"]);
  const [albumPickIds, setAlbumPickIds] = useState<string[]>(["p1"]);
  const [participants, setParticipants] = useState<WebParticipant[]>(SEED_PARTICIPANTS);
  const [notifications, setNotifications] = useState<WebNotification[]>(SEED_NOTIFS);
  const [auditLogs, setAuditLogs] = useState<WebAuditLog[]>(SEED_LOGS);
  const [familyFaces, setFamilyFaces] = useState<WebFamilyFace[]>(SEED_FAMILY_FACES);
  const [closeFriends] = useState<WebCloseFriend[]>(SEED_CLOSE_FRIENDS);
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

      const remote = (await syncApi("/api/bootstrap")) as {
        events?: Array<Record<string, unknown>>;
        photos?: Array<Record<string, unknown>>;
        favouriteIds?: string[];
      } | null;
      if (!alive || !remote) return;
      if (Array.isArray(remote.events) && remote.events.length > 0) {
        const mapped = remote.events.map((e) => ({
          id: String(e.id),
          code: String(e.code),
          title: String(e.title),
          date: String(e.date),
          category: String(e.category),
          photoCount: Number(e.photo_count ?? 0),
          accessLabel: (e.access_label as EventAccessRole) ?? "Guest Access",
          isPublic:
            e.is_public !== undefined
              ? Boolean(e.is_public)
              : String(e.id) === "parth-prashansha",
          newPhotosCount: Number(e.new_photos_count ?? 0) || undefined,
          coverUrl: String(e.cover_url),
          matchedCount: Number(e.matched_count ?? 0),
          allowGuestUploads: Boolean(e.allow_guest_uploads),
          destination: (e.destination as WebEvent["destination"]) ?? "Both",
        }));
        const remoteIds = new Set(mapped.map((m) => m.id));
        const extraPublic = SEED_EVENTS.filter((s) => s.isPublic && !remoteIds.has(s.id));
        setEvents((prev) => {
          const localOnly = prev.filter((e) => !remoteIds.has(e.id) && !SEED_EVENTS.some((s) => s.id === e.id));
          return [...localOnly, ...mapped, ...extraPublic];
        });
      }
      if (Array.isArray(remote.photos) && remote.photos.length > 0) {
        const mappedPhotos = remote.photos.map((p) => ({
          id: String(p.id),
          eventId: String(p.event_id),
          url: String(p.url),
          caption: String(p.caption),
          category: String(p.category),
          dateGroup: String(p.date_group),
          matchedFace: Boolean(p.matched_face),
          moderationStatus: (p.moderation_status as ModerationStatus) ?? "approved",
          uploadedBy: String(p.uploaded_by ?? "Purusharth Studio"),
          countsTowardUserQuota: Boolean(p.counts_toward_user_quota),
          sizeMb: Number(p.size_mb ?? 0),
        }));
        const photoIds = new Set(mappedPhotos.map((p) => p.id));
        const extraPhotos = SEED_PHOTOS.filter((s) => s.id.startsWith("pub-") && !photoIds.has(s.id));
        setPhotos((prev) => {
          const localBlobPhotos = prev.filter((p) => Boolean(p.blobStorageKey));
          const localIds = new Set(localBlobPhotos.map((p) => p.id));
          return [
            ...localBlobPhotos,
            ...mappedPhotos.filter((p) => !localIds.has(p.id)),
            ...extraPhotos.filter((p) => !localIds.has(p.id)),
          ];
        });
      }
      if (Array.isArray(remote.favouriteIds)) {
        setFavouriteIds(remote.favouriteIds);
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
          avatarUrl:
            options?.avatarUrl ||
            "https://purusharth-studio-api.purusharth-studio.workers.dev/media/events/udaipur/udaipur-03.jpg",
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
        void syncApi("/api/favourites/toggle", { method: "POST", body: JSON.stringify({ photoId: id }) });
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
        const found = events.find((e) => e.code.toUpperCase() === code);
        if (found) return found;
        const added: WebEvent = {
          id: `event-${code.toLowerCase()}`,
          code,
          title: code === "KANKU9" ? "Kanku Pagla — Patel Family" : `Event ${code}`,
          date: "02 Dec 2025",
          category: "Kanku Pagla",
          photoCount: 64,
          accessLabel: "Guest Access",
          coverUrl:
            "https://lh3.googleusercontent.com/aida-public/AB6AXuB_j8dvF9fuW7csEaeM-I5Gv9MDwZmqhc8twZE2JGXTa7ZAf8A6AK088RPrTv7EnjuXa7BoeGzQr9whf2VE5pzh1gH2uyMoWWSFNAKsIw7Cz-aB_TRJBbGg3UKevHfezN7WYa4-KgnoB6ebsdwCQjPEqBSOuQ5ezXmkA0uEfTcHdzRqySg-XhR6QWU0yOg4kuq9wDFUhqpdssOdIjqcjP7O6wjZT0QgmHQdTrDo7YPl8aUDlsBeAP_87wS15VyOaw",
          matchedCount: 5,
          allowGuestUploads: true,
          destination: "Studio NAS Sync",
        };
        setEvents((prev) => {
          const next = [added, ...prev];
          try {
            const existingRaw = window.localStorage.getItem("ps_joined_events");
            const existingJoined = existingRaw ? (JSON.parse(existingRaw) as WebEvent[]) : [];
            window.localStorage.setItem("ps_joined_events", JSON.stringify([added, ...existingJoined]));
          } catch {
            // ignore
          }
          return next;
        });
        return added;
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
          coverUrl: "https://purusharth-studio-api.purusharth-studio.workers.dev/media/events/udaipur/udaipur-01.jpg",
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
        void syncApi(`/api/events/${id}`, { method: "PATCH", body: JSON.stringify(patch) }, demoRole);
        setEvents((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));
        log("EVENT_UPDATE", `Updated event ${id}`);
      },
      addParticipant: (eventId, name, email, role) => {
        void syncApi("/api/participants", { method: "POST", body: JSON.stringify({ eventId, name, email, role }) }, demoRole);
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
        void syncApi("/api/photos", { method: "POST", body: JSON.stringify({ eventId, caption, category }) }, demoRole);
        const created: WebPhoto = {
          id,
          eventId,
          url: SEED_PHOTOS[0].url,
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
        void syncApi(`/api/photos/${id}/approve`, { method: "POST" }, demoRole);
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
        void syncApi("/api/photos/batch-approve", { method: "POST" }, demoRole);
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
        void syncApi(`/api/photos/${id}/reject`, { method: "POST", body: JSON.stringify({ reason }) }, demoRole);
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
        void syncApi(`/api/participants/${participantId}`, { method: "PATCH", body: JSON.stringify({ role }) }, demoRole);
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
        void syncApi(`/api/participants/${participantId}`, { method: "PATCH", body: JSON.stringify({ quota_mb: quotaMb }) }, demoRole);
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
  }, [events, photos, favouriteIds, albumPickIds, participants, notifications, auditLogs, familyFaces, closeFriends, faceConsentAccepted, selfiePreviewUrl, faceMatchDecisions, eventFaceLabels, fontTheme, colorTheme, demoRole, downloadOriginal, autoApproveStaff, enforceUploadLimits]);

  return <StudioStoreContext.Provider value={value}>{children}</StudioStoreContext.Provider>;
}

export function useStudioStore() {
  const ctx = useContext(StudioStoreContext);
  if (!ctx) throw new Error("useStudioStore must sit inside StudioStoreProvider");
  return ctx;
}
