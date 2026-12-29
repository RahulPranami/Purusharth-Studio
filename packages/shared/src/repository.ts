import type { StudioStorageSummary } from "./quotas";
import type { StudioEvent, StudioNotification, StudioPhoto } from "./types";

export interface StorageAdapter {
  getItem(key: string): string | null | Promise<string | null>;
  setItem(key: string, value: string): void | Promise<void>;
}

export interface StudioRepository {
  listEvents(): Promise<StudioEvent[]>;
  listPublicEvents(): Promise<StudioEvent[]>;
  joinEventByCode(rawCode: string): Promise<StudioEvent | null>;
  listPhotos(eventId?: string): Promise<StudioPhoto[]>;
  listFavouritePhotoIds(): Promise<string[]>;
  toggleFavourite(photoId: string): Promise<boolean>;
  listNotifications(): Promise<StudioNotification[]>;
  markNotificationRead(id: string): Promise<void>;
  markAllNotificationsRead(): Promise<void>;
  getStorageSummary(): Promise<StudioStorageSummary>;
}
