import {
  mapDbEventToStudioEvent,
  mapDbFavouriteToPhotoId,
  mapDbNotificationToStudioNotification,
  mapDbPhotoToStudioPhoto,
  mapDbPhotosToStorageSummary,
  type ProjectedDbEventRow,
  type ProjectedDbNotificationRow,
  type ProjectedDbPhotoRow,
  type RawDbFavouriteRow,
  type RawDbProfileRow,
  type RawDbStudioMemberRow,
} from "./mappers";
import type { StudioStorageSummary } from "./quotas";
import type { StudioRepository } from "./repository";
import { eventCodeSchema } from "./schemas";
import type { StudioEvent, StudioNotification, StudioPhoto } from "./types";

export interface SyntheticSqlState {
  events: ProjectedDbEventRow[];
  photos: ProjectedDbPhotoRow[];
  favourites: RawDbFavouriteRow[];
  notifications: ProjectedDbNotificationRow[];
  profiles?: RawDbProfileRow[];
  studioMembers?: RawDbStudioMemberRow[];
  /** `auth.users` UUID string matching `profiles.id`. */
  currentUserId: string;
}

export interface SyntheticSqlRepositoryOptions {
  /** Optional fault-injection hook for contract tests verifying error propagation. */
  beforeOperation?: (operation: string) => void | Promise<void>;
}

/**
 * Non-live, SQL-shaped in-memory repository adapter.
 * Stores raw/projected Postgres-shaped rows and delegates all domain conversions
 * to the approved M1 mappers in `packages/shared/src/mappers.ts`.
 */
export class SyntheticSqlRepository implements StudioRepository {
  private readonly state: SyntheticSqlState;
  private readonly beforeOperation?: (operation: string) => void | Promise<void>;

  constructor(
    initialState: SyntheticSqlState,
    options: SyntheticSqlRepositoryOptions = {}
  ) {
    this.state = initialState;
    this.beforeOperation = options.beforeOperation;
  }

  private async guard(operation: string): Promise<void> {
    if (this.beforeOperation) {
      await this.beforeOperation(operation);
    }
  }

  async listEvents(): Promise<StudioEvent[]> {
    await this.guard("listEvents");
    return this.state.events.map((row) => mapDbEventToStudioEvent(row));
  }

  async listPublicEvents(): Promise<StudioEvent[]> {
    await this.guard("listPublicEvents");
    return this.state.events
      .filter((row) => Boolean(row.is_public))
      .map((row) => mapDbEventToStudioEvent(row));
  }

  async joinEventByCode(rawCode: string): Promise<StudioEvent | null> {
    await this.guard("joinEventByCode");
    const parsed = eventCodeSchema.safeParse(rawCode);
    if (!parsed.success) return null;

    const code = parsed.data;
    const match = this.state.events.find(
      (row) => row.invite_code.toUpperCase() === code
    );
    return match ? mapDbEventToStudioEvent(match) : null;
  }

  async listPhotos(eventId?: string): Promise<StudioPhoto[]> {
    await this.guard("listPhotos");
    const rows = eventId
      ? this.state.photos.filter((row) => row.event_id === eventId)
      : this.state.photos;
    return rows.map((row) => mapDbPhotoToStudioPhoto(row));
  }

  async listFavouritePhotoIds(): Promise<string[]> {
    await this.guard("listFavouritePhotoIds");
    return this.state.favourites
      .filter((row) => row.user_id === this.state.currentUserId)
      .map((row) => mapDbFavouriteToPhotoId(row));
  }

  async toggleFavourite(photoId: string): Promise<boolean> {
    await this.guard("toggleFavourite");
    const photoExists = this.state.photos.some((p) => p.id === photoId);
    if (!photoExists) {
      throw new Error(`Photo not found: ${photoId}`);
    }

    const idx = this.state.favourites.findIndex(
      (row) =>
        row.user_id === this.state.currentUserId && row.photo_id === photoId
    );
    if (idx >= 0) {
      this.state.favourites.splice(idx, 1);
      return false;
    }

    this.state.favourites.push({
      user_id: this.state.currentUserId,
      photo_id: photoId,
      is_album_pick: false,
      created_at: new Date().toISOString(),
    });
    return true;
  }

  async listNotifications(): Promise<StudioNotification[]> {
    await this.guard("listNotifications");
    const eventTitleById = new Map(
      this.state.events.map((evt) => [evt.id, evt.title])
    );

    return this.state.notifications
      .filter((row) => row.user_id === this.state.currentUserId)
      .map((row) =>
        mapDbNotificationToStudioNotification(row, {
          eventTitle:
            row.event_title ??
            (row.event_id ? eventTitleById.get(row.event_id) : undefined),
        })
      );
  }

  async markNotificationRead(id: string): Promise<void> {
    await this.guard("markNotificationRead");
    const target = this.state.notifications.find(
      (row) => row.id === id && row.user_id === this.state.currentUserId
    );
    if (!target) {
      throw new Error(`Notification not found: ${id}`);
    }
    if (target.read_at === null) {
      target.read_at = new Date().toISOString();
    }
  }

  async markAllNotificationsRead(): Promise<void> {
    await this.guard("markAllNotificationsRead");
    const now = new Date().toISOString();
    for (const row of this.state.notifications) {
      if (row.user_id === this.state.currentUserId && row.read_at === null) {
        row.read_at = now;
      }
    }
  }

  async getStorageSummary(): Promise<StudioStorageSummary> {
    await this.guard("getStorageSummary");
    return mapDbPhotosToStorageSummary(this.state.photos);
  }
}
