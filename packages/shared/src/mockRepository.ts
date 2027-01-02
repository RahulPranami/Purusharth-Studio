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

/** Empty defaults — runtime data must come from Supabase Postgres. */
export const DEFAULT_SEED_EVENTS: readonly StudioEvent[] = [];

export const DEFAULT_SEED_NOTIFICATIONS: readonly StudioNotification[] = [];

export const DEFAULT_SEED_PHOTOS: readonly StudioPhoto[] = [];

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
    return all.find((e) => e.code.toUpperCase() === code) ?? null;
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
