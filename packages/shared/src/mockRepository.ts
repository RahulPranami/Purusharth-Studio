import { summarizeStudioStorage, type StudioStorageSummary } from "./quotas";
import { eventCodeSchema } from "./schemas";
import type { StorageAdapter, StudioRepository } from "./repository";
import type { StudioEvent, StudioNotification, StudioPhoto } from "./types";

const JOINED_EVENTS_KEY = "ps_repo_joined_events_v1";
const READ_NOTIFS_KEY = "ps_repo_read_notifs_v1";
const FAVOURITES_KEY = "ps_repo_favs_v1";

export class InMemoryStorageAdapter implements StorageAdapter {
  private readonly store = new Map<string, string>();

  getItem(key: string): string | null {
    return this.store.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.store.set(key, value);
  }
}

export const DEFAULT_SEED_EVENTS: readonly StudioEvent[] = [
  {
    id: "vidhi-raj",
    slug: "vidhi-raj",
    code: "OXSUB0",
    title: "Vidhi & Raj",
    date: "10 Dec 2025",
    category: "Wedding",
    photoCount: 108,
    newPhotosCount: 74,
    matchedCount: 12,
    coverUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBz-C2kYKaViwKgnd21DARq9ga7Cdb8O4ryH5s28WWAt7gyTPJZNytB881DeJqd5rqA1KhFmGtZyoIh2IGqNL6m_XdY2OB9C2g9PGG6N5AM_swju3_gFE2RLdmd4ZdFecRzhhDi8VvFEpcgC7Y3066xs9eP92wSb4py5vFpb2-c6P71M6jusU5LLGMaWfQqIxUQYb48zDRYT9zar4RxCYarSfTtfHGqm6hQ0-bhRJlouoQ_bNtQXppcjcw8ChKldg",
    allowGuestUploads: true,
    destination: "Both",
    status: "live",
    isPublic: false,
  },
  {
    id: "parth-prashansha",
    slug: "parth-prashansha",
    code: "PRTH25",
    title: "Parth & Prashansha",
    date: "22 Nov 2025",
    category: "Engagement",
    photoCount: 240,
    newPhotosCount: 0,
    matchedCount: 8,
    coverUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDM4dhx9uF5cruFb1FIzoaEKT-x-4LU8Ws6vYUcNDbehtSdE4GX8G4OBR_0NSimS3JGE9bO4eet4_W-2Fs8MyX8Mx-20wk1iuyYoJfDIDqTJsz8ZIv-gpK_gXkXWbwxQ0oPnClVKnwDS_YHWzqKkF8zLgQUyICkZTCRvnDAzUhMp9i3pnFp9heQBn0R_jz7uwAXTBYUhu9lyXFrQ67QnpTTpd0CLbIqhcH5SS1-QlV4D7joeQ_s4uT-N0k3KKDoZw",
    allowGuestUploads: true,
    destination: "Cloud R2",
    status: "indexing",
    isPublic: true,
  },
];

export const DEFAULT_SEED_NOTIFICATIONS: readonly StudioNotification[] = [
  {
    id: "n1",
    eventId: "vidhi-raj",
    title: "12 new photos of you found",
    eventTitle: "Vidhi & Raj",
    timeAgo: "2h ago",
    unread: true,
  },
  {
    id: "n2",
    eventId: "vidhi-raj",
    title: "74 wedding photos uploaded by Purusharth Studio",
    eventTitle: "Vidhi & Raj",
    timeAgo: "Yesterday",
    unread: true,
  },
  {
    id: "n3",
    eventId: "parth-prashansha",
    title: "You were added as Guest",
    eventTitle: "Parth & Prashansha",
    timeAgo: "3d ago",
    unread: true,
  },
];

export const DEFAULT_SEED_PHOTOS: readonly StudioPhoto[] = [
  {
    id: "p-seed-1",
    eventId: "vidhi-raj",
    url: "https://lh3.googleusercontent.com/aida-public/AB6AXuBz-C2kYKaViwKgnd21DARq9ga7Cdb8O4ryH5s28WWAt7gyTPJZNytB881DeJqd5rqA1KhFmGtZyoIh2IGqNL6m_XdY2OB9C2g9PGG6N5AM_swju3_gFE2RLdmd4ZdFecRzhhDi8VvFEpcgC7Y3066xs9eP92wSb4py5vFpb2-c6P71M6jusU5LLGMaWfQqIxUQYb48zDRYT9zar4RxCYarSfTtfHGqm6hQ0-bhRJlouoQ_bNtQXppcjcw8ChKldg",
    caption: "Mandap Entry — Vidhi & Raj",
    category: "Wedding",
    dateGroup: "10 Dec 2025",
    matchedFace: true,
    moderationStatus: "approved",
    uploadedBy: "studio-staff-1",
    uploadedByRole: "Studio Staff",
    countsTowardUserQuota: false,
    sizeBytes: 4_800_000,
    qualityFlag: "sharp",
  },
  {
    id: "p-seed-2",
    eventId: "vidhi-raj",
    url: "https://lh3.googleusercontent.com/aida-public/AB6AXuDM4dhx9uF5cruFb1FIzoaEKT-x-4LU8Ws6vYUcNDbehtSdE4GX8G4OBR_0NSimS3JGE9bO4eet4_W-2Fs8MyX8Mx-20wk1iuyYoJfDIDqTJsz8ZIv-gpK_gXkXWbwxQ0oPnClVKnwDS_YHWzqKkF8zLgQUyICkZTCRvnDAzUhMp9i3pnFp9heQBn0R_jz7uwAXTBYUhu9lyXFrQ67QnpTTpd0CLbIqhcH5SS1-QlV4D7joeQ_s4uT-N0k3KKDoZw",
    caption: "Guest Candid — Sangeet",
    category: "Wedding",
    dateGroup: "10 Dec 2025",
    matchedFace: false,
    moderationStatus: "pending",
    uploadedBy: "guest-1",
    uploadedByRole: "Guest",
    countsTowardUserQuota: true,
    sizeBytes: 2_400_000,
    qualityFlag: "sharp",
  },
];

/** Persistent Phase 1 repository backed by StorageAdapter (localStorage / SecureStore / memory). */
export class MockRepository implements StudioRepository {
  private readonly storage: StorageAdapter;
  private readonly seedEvents: readonly StudioEvent[];
  private readonly seedNotifications: readonly StudioNotification[];
  private readonly seedPhotos: readonly StudioPhoto[];

  constructor(
    storage: StorageAdapter = new InMemoryStorageAdapter(),
    seedEvents: readonly StudioEvent[] = DEFAULT_SEED_EVENTS,
    seedNotifications: readonly StudioNotification[] = DEFAULT_SEED_NOTIFICATIONS,
    seedPhotos: readonly StudioPhoto[] = DEFAULT_SEED_PHOTOS
  ) {
    this.storage = storage;
    this.seedEvents = seedEvents;
    this.seedNotifications = seedNotifications;
    this.seedPhotos = seedPhotos;
  }

  private async readJson<T>(key: string, fallback: T): Promise<T> {
    try {
      const raw = await this.storage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }

  async listEvents(): Promise<StudioEvent[]> {
    const joined = await this.readJson<StudioEvent[]>(JOINED_EVENTS_KEY, []);
    const seen = new Set(joined.map((e) => e.id));
    return [...joined, ...this.seedEvents.filter((e) => !seen.has(e.id))];
  }

  async listPublicEvents(): Promise<StudioEvent[]> {
    const all = await this.listEvents();
    return all.filter((e) => e.isPublic);
  }

  async joinEventByCode(rawCode: string): Promise<StudioEvent | null> {
    const parsed = eventCodeSchema.safeParse(rawCode);
    if (!parsed.success) return null;

    const code = parsed.data;
    const all = await this.listEvents();
    const existing = all.find((e) => e.code.toUpperCase() === code);
    if (existing) return existing;

    const created: StudioEvent = {
      id: `event-${code.toLowerCase()}`,
      slug: `event-${code.toLowerCase()}`,
      code,
      title: code === "KANKU9" ? "Kanku Pagla — Patel Family" : `Event ${code}`,
      date: "02 Dec 2025",
      category: "Kanku Pagla",
      photoCount: 64,
      newPhotosCount: 0,
      matchedCount: 5,
      coverUrl:
        "https://lh3.googleusercontent.com/aida-public/AB6AXuB_j8dvF9fuW7csEaeM-I5Gv9MDwZmqhc8twZE2JGXTa7ZAf8A6AK088RPrTv7EnjuXa7BoeGzQr9whf2VE5pzh1gH2uyMoWWSFNAKsIw7Cz-aB_TRJBbGg3UKevHfezN7WYa4-KgnoB6ebsdwCQjPEqBSOuQ5ezXmkA0uEfTcHdzRqySg-XhR6QWU0yOg4kuq9wDFUhqpdssOdIjqcjP7O6wjZT0QgmHQdTrDo7YPl8aUDlsBeAP_87wS15VyOaw",
      allowGuestUploads: true,
      destination: "Studio NAS Sync",
      status: "delivered",
      isPublic: false,
    };

    const joined = await this.readJson<StudioEvent[]>(JOINED_EVENTS_KEY, []);
    await this.storage.setItem(JOINED_EVENTS_KEY, JSON.stringify([created, ...joined]));
    return created;
  }

  async listNotifications(): Promise<StudioNotification[]> {
    const readIds = new Set(await this.readJson<string[]>(READ_NOTIFS_KEY, []));
    return this.seedNotifications.map((n) => ({
      ...n,
      unread: readIds.has(n.id) ? false : n.unread,
    }));
  }

  async markNotificationRead(id: string): Promise<void> {
    const readIds = await this.readJson<string[]>(READ_NOTIFS_KEY, []);
    if (!readIds.includes(id)) {
      await this.storage.setItem(READ_NOTIFS_KEY, JSON.stringify([...readIds, id]));
    }
  }

  async markAllNotificationsRead(): Promise<void> {
    const allIds = this.seedNotifications.map((n) => n.id);
    await this.storage.setItem(READ_NOTIFS_KEY, JSON.stringify(allIds));
  }

  async listPhotos(eventId?: string): Promise<StudioPhoto[]> {
    if (!eventId) return [...this.seedPhotos];
    return this.seedPhotos.filter((photo) => photo.eventId === eventId);
  }

  async listFavouritePhotoIds(): Promise<string[]> {
    return this.readJson<string[]>(FAVOURITES_KEY, []);
  }

  async toggleFavourite(photoId: string): Promise<boolean> {
    const current = await this.listFavouritePhotoIds();
    const exists = current.includes(photoId);
    const next = exists ? current.filter((id) => id !== photoId) : [...current, photoId];
    await this.storage.setItem(FAVOURITES_KEY, JSON.stringify(next));
    return !exists;
  }

  async getStorageSummary(): Promise<StudioStorageSummary> {
    return summarizeStudioStorage(this.seedPhotos);
  }
}
