"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

export type FontThemeId = "bricolage" | "instrument" | "fraunces" | "playfair";
export type DemoRole = "owner" | "staff" | "client";
export type EventAccessRole = "Guest Access" | "Full Access" | "Event Admin";
export type ModerationStatus = "approved" | "pending" | "rejected";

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
  caption: string;
  category: string;
  dateGroup: string;
  matchedFace?: boolean;
  moderationStatus: ModerationStatus;
  uploadedBy: string;
  countsTowardUserQuota: boolean;
  sizeMb: number;
};

export type WebParticipant = {
  id: string;
  eventId: string;
  name: string;
  email: string;
  role: EventAccessRole;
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

const SEED_PHOTOS: WebPhoto[] = [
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
  { id: "u1", eventId: "vidhi-raj", name: "Vidhi Patel", email: "vidhi.patel@gmail.com", role: "Event Admin", usedMb: 1240, quotaMb: 5120 },
  { id: "u2", eventId: "vidhi-raj", name: "Jisha Shah", email: "jisha.shah@gmail.com", role: "Guest Access", usedMb: 1740, quotaMb: 2048 },
  { id: "u3", eventId: "vidhi-raj", name: "Rohan Mehta", email: "rohan.mehta@gmail.com", role: "Full Access", usedMb: 860, quotaMb: 5120 },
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
  participants: WebParticipant[];
  notifications: WebNotification[];
  auditLogs: WebAuditLog[];
  familyFaces: WebFamilyFace[];
  closeFriends: WebCloseFriend[];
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
  addFamilyFace: (name: string, relation: WebFamilyFace["relation"]) => void;
  toggleFamilyAutoMatch: (id: string) => void;
  removeFamilyFace: (id: string) => void;
  toggleFavourite: (id: string) => void;
  joinEventByCode: (code: string) => WebEvent | null;
  createEvent: (input: { title: string; date: string; category: string; isPublic: boolean }) => WebEvent;
  updateEvent: (id: string, patch: Partial<Pick<WebEvent, "title" | "date" | "allowGuestUploads" | "destination" | "isPublic">>) => void;
  addParticipant: (eventId: string, name: string, email: string, role: EventAccessRole) => void;
  markAllRead: () => void;
  submitUpload: (eventId: string, caption: string, category: string) => WebPhoto;
  uploadRealPhoto: (eventId: string, file: File, caption: string, category: string) => Promise<WebPhoto>;
  approvePhoto: (id: string) => void;
  batchApprove: () => void;
  rejectPhoto: (id: string, reason: string) => void;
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

  useEffect(() => {
    const savedFont = window.localStorage.getItem("ps_font_theme") as FontThemeId | null;
    const savedTheme = window.localStorage.getItem("ps_color_theme") as "light" | "dark" | null;
    const savedFavs = window.localStorage.getItem("ps_favs");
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

    let alive = true;
    (async () => {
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
        setEvents([...mapped, ...extraPublic]);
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
        setPhotos([...mappedPhotos, ...extraPhotos]);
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
      setAuditLogs((prev) => [
        {
          id: `l-${Date.now()}`,
          actor: demoRole === "owner" ? "Dhaval Kakadiya" : demoRole === "staff" ? "Studio Staff" : "Client",
          action,
          summary,
          createdAt: "Just now",
        },
        ...prev,
      ]);

    return {
      events,
      photos,
      favouriteIds,
      participants,
      notifications,
      auditLogs,
      familyFaces,
      closeFriends,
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
      setAutoApproveStaff,
      setEnforceUploadLimits,
      addFamilyFace: (name, relation) => {
        const next: WebFamilyFace = {
          id: `ff-${Date.now()}`,
          name,
          relation,
          matchedPhotos: 0,
          avatarUrl: "https://purusharth-studio-api.purusharth-studio.workers.dev/media/events/udaipur/udaipur-03.jpg",
          autoMatch: true,
        };
        setFamilyFaces((prev) => [...prev, next]);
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
      joinEventByCode: (raw) => {
        const code = raw.trim().toUpperCase();
        if (code.length < 4) return null;
        const found = events.find((e) => e.code === code);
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
        setEvents((prev) => [added, ...prev]);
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
          role,
          usedMb: 0,
          quotaMb: role === "Full Access" ? 5120 : 2048,
        };
        setParticipants((prev) => [created, ...prev]);
        log("ROLE_CHANGE", `Invited ${created.name} as ${role}`);
      },
      markAllRead: () => setNotifications((prev) => prev.map((n) => ({ ...n, unread: false }))),
      submitUpload: (eventId, caption, category) => {
        const auto = demoRole === "owner" || (demoRole === "staff" && autoApproveStaff);
        void syncApi("/api/photos", { method: "POST", body: JSON.stringify({ eventId, caption, category }) }, demoRole);
        const created: WebPhoto = {
          id: `wup-${Date.now()}`,
          eventId,
          url: SEED_PHOTOS[0].url,
          caption: caption.trim() || "Uploaded Moment",
          category,
          dateGroup: "Today",
          moderationStatus: auto ? "approved" : "pending",
          uploadedBy: demoRole === "client" ? "Guest Upload" : "Purusharth Studio",
          countsTowardUserQuota: !auto,
          sizeMb: 4.4,
        };
        setPhotos((prev) => [created, ...prev]);
        log("UPLOAD", auto ? `Published "${created.caption}"` : `Quarantined "${created.caption}" for approval`);
        return created;
      },
      uploadRealPhoto: async (eventId, file, caption, category) => {
        const auto = demoRole === "owner" || (demoRole === "staff" && autoApproveStaff);
        const form = new FormData();
        form.append("file", file);
        form.append("eventId", eventId);
        form.append("caption", caption.trim() || file.name);
        form.append("category", category);

        let url = URL.createObjectURL(file);
        let id = `wup-${Date.now()}`;
        try {
          const res = await fetch(`${API_URL}/api/photos`, {
            method: "POST",
            headers: { "x-actor-role": demoRole },
            body: form,
          });
          if (res.ok) {
            const data = (await res.json()) as { photo?: { id?: string; url?: string } };
            if (data.photo?.id) id = data.photo.id;
            if (data.photo?.url) url = data.photo.url;
          }
        } catch {
          // keep local object URL fallback
        }
        const created: WebPhoto = {
          id,
          eventId,
          url,
          caption: caption.trim() || file.name,
          category,
          dateGroup: "Today",
          moderationStatus: auto ? "approved" : "pending",
          uploadedBy: demoRole === "client" ? "Guest Upload" : "Purusharth Studio",
          countsTowardUserQuota: !auto,
          sizeMb: Number((file.size / (1024 * 1024)).toFixed(2)) || 1.2,
        };
        setPhotos((prev) => [created, ...prev]);
        log("UPLOAD", auto ? `Uploaded "${created.caption}" to R2` : `Quarantined "${created.caption}" for approval`);
        return created;
      },
      approvePhoto: (id) => {
        void syncApi(`/api/photos/${id}/approve`, { method: "POST" }, demoRole);
        setPhotos((prev) => prev.map((p) => (p.id === id ? { ...p, moderationStatus: "approved" } : p)));
        log("APPROVE", `Approved upload ${id} into gallery`);
      },
      batchApprove: () => {
        void syncApi("/api/photos/batch-approve", { method: "POST" }, demoRole);
        const ids = photos.filter((p) => p.moderationStatus === "pending").map((p) => p.id);
        setPhotos((prev) => prev.map((p) => (p.moderationStatus === "pending" ? { ...p, moderationStatus: "approved" } : p)));
        log("APPROVE", `Batch approved ${ids.length} uploads`);
      },
      rejectPhoto: (id, reason) => {
        void syncApi(`/api/photos/${id}/reject`, { method: "POST", body: JSON.stringify({ reason }) }, demoRole);
        setPhotos((prev) => prev.map((p) => (p.id === id ? { ...p, moderationStatus: "rejected" } : p)));
        log("REJECT", `Rejected upload ${id} (${reason})`);
      },
      changeRole: (participantId, role) => {
        void syncApi(`/api/participants/${participantId}`, { method: "PATCH", body: JSON.stringify({ role }) }, demoRole);
        setParticipants((prev) => prev.map((p) => (p.id === participantId ? { ...p, role } : p)));
        log("ROLE_CHANGE", `Updated participant ${participantId} to ${role}`);
      },
      changeQuota: (participantId, quotaMb) => {
        void syncApi(`/api/participants/${participantId}`, { method: "PATCH", body: JSON.stringify({ quota_mb: quotaMb }) }, demoRole);
        setParticipants((prev) => prev.map((p) => (p.id === participantId ? { ...p, quotaMb } : p)));
        log("QUOTA_CHANGE", `Set quota to ${quotaMb ? `${Math.round(quotaMb / 1024)} GB` : "Unlimited"}`);
      },
    };
  }, [events, photos, favouriteIds, participants, notifications, auditLogs, familyFaces, closeFriends, fontTheme, colorTheme, demoRole, downloadOriginal, autoApproveStaff, enforceUploadLimits]);

  return <StudioStoreContext.Provider value={value}>{children}</StudioStoreContext.Provider>;
}

export function useStudioStore() {
  const ctx = useContext(StudioStoreContext);
  if (!ctx) throw new Error("useStudioStore must sit inside StudioStoreProvider");
  return ctx;
}
