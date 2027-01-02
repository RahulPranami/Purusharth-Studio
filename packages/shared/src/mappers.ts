import { summarizeStudioStorage, type StudioStorageSummary } from "./quotas";
import type {
  DbEventRole,
  DbRole,
  DbStudioRole,
  EventStatus,
  ModerationStatus,
  QualityFlag,
  Role,
  StorageProvider,
  StudioEvent,
  StudioNotification,
  StudioPhoto,
  StudioPolicy,
  UploadDestination,
} from "./types";

// ---------------------------------------------------------------------------
// 1. Raw SQL Row Contracts (Unified v1 Postgres 17 + Supabase Auth Schema)
// ---------------------------------------------------------------------------
// Note: Each RawDb*Row interface describes the selected SQL columns required by
// the application data contract. All user IDs are `auth.users` UUID strings.

/** Selected columns from `public.profiles`. */
export interface RawDbProfileRow {
  id: string; // uuid -> auth.users(id)
  full_name: string;
  email: string | null;
  phone: string | null; // E.164 when present
  avatar_url: string | null;
  font_theme: "modern-studio" | "quiet-luxury" | "romantic-warm" | "classic-heritage";
  storage_quota_bytes: number | null;
  status: "active" | "suspended" | "deactivated";
  last_active_at: string | null;
  created_at: string;
  updated_at: string;
}

/** Selected columns from `public.studio_members`. */
export interface RawDbStudioMemberRow {
  user_id: string; // uuid -> profiles(id)
  role: DbStudioRole;
  auto_approve: boolean;
  created_at: string;
  updated_at: string;
}

/** Selected columns from `public.event_members`. */
export interface RawDbEventMemberRow {
  id: string;
  event_id: string;
  user_id: string; // uuid -> profiles(id)
  role: DbEventRole;
  muted: boolean;
  joined_at: string;
}

/** Selected columns from `public.memory_telemetry`. */
export interface RawDbMemoryTelemetryRow {
  id: string;
  worker_id: string;
  job_id: string | null;
  stage: string;
  rss_mb: number;
  peak_rss_mb: number;
  duration_ms: number | null;
  oom_risk: boolean;
  metadata: Record<string, unknown>;
  created_at: string;
}

/** Selected columns from `public.events` (plus planned additive `is_public` / `cover_url`). */
export interface RawDbEventRow {
  id: string;
  slug: string;
  title: string;
  event_date: string; // SQL `date` (ISO YYYY-MM-DD)
  category: string;
  invite_code: string;
  allow_guest_uploads: boolean;
  status: EventStatus;
  cover_photo_id: string | null;
  nas_relative_path: string | null;
  created_by: string;
  created_at: string; // SQL `timestamptz` (ISO 8601)
  updated_at: string;
  // Planned additive columns (existing applied migrations remain unchanged):
  is_public?: boolean;
  cover_url?: string | null;
}

/** Raw `public.photos` row using exact SQL column names. */
export interface RawDbPhotoRow {
  id: string;
  event_id: string;
  folder_id: string | null;
  uploaded_by: string;
  source: "studio_web" | "studio_mobile" | "nas_watch" | "guest";
  filename: string;
  mime_type: string;
  file_size_bytes: number;
  width: number | null;
  height: number | null;
  storage_provider?: StorageProvider;
  storage_key_pending: string | null;
  storage_key_thumb: string | null;
  nas_relative_path: string | null;
  original_location: "r2_pending" | "nas_synced" | "purged";
  moderation_status: ModerationStatus;
  rejection_reason: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  purge_after: string | null;
  counts_toward_user_quota: boolean;
  quality_flag: QualityFlag | null;
  ai_status: "waiting" | "queued" | "indexed" | "failed";
  captured_at: string | null; // SQL `timestamptz` (ISO 8601)
  created_at: string; // SQL `timestamptz` (ISO 8601)
}

/** Raw `public.favourites` row. */
export interface RawDbFavouriteRow {
  user_id: string;
  photo_id: string;
  is_album_pick: boolean;
  created_at: string;
}

/** Raw `public.notifications` row (`event_id` and `body` are nullable). */
export interface RawDbNotificationRow {
  id: string;
  user_id: string;
  event_id: string | null;
  type: string;
  title: string;
  body: string | null;
  read_at: string | null;
  created_at: string; // SQL `timestamptz` (ISO 8601)
}

/** Raw `public.studio_policies` singleton row. */
export interface RawDbStudioPolicyRow {
  default_guest_quota_bytes: number;
  enforce_upload_limits: boolean;
  auto_approve_staff: boolean;
  auto_flag_blurry: boolean;
  quarantine_retention_days: number;
  event_archive_after_months: number;
  default_download_quality: "original" | "web";
}

// ---------------------------------------------------------------------------
// 2. Projected Row Contracts (Joined / Computed API Read Models)
// ---------------------------------------------------------------------------

/** Event row enriched with aggregate counts and optional display label. */
export interface ProjectedDbEventRow extends RawDbEventRow {
  photo_count?: number;
  new_photos_count?: number;
  matched_count?: number;
  destination?: UploadDestination | null;
  event_date_label?: string | null;
}

/** Photo row enriched with joined folder name, signed URL, and role/match info. */
export interface ProjectedDbPhotoRow extends RawDbPhotoRow {
  folder_name?: string | null;
  caption?: string | null;
  thumb_url?: string | null;
  uploaded_by_role?: string | null;
  matched_face?: boolean | null;
  date_group_label?: string | null;
}

/** Notification row enriched with joined event title and relative time label. */
export interface ProjectedDbNotificationRow extends RawDbNotificationRow {
  event_title?: string | null;
  time_ago_label?: string | null;
}

// ---------------------------------------------------------------------------
// 3. Deterministic Formatting & Mapping Helpers
// ---------------------------------------------------------------------------

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

/**
 * Formats a SQL `date` (`YYYY-MM-DD`) preserving its calendar date, or formats
 * a `timestamptz` ISO string in UTC (e.g. `"14 Feb 2026"`).
 * Falls back to the raw input string if invalid.
 */
export function formatIsoDateLabel(isoInput: string): string {
  const trimmed = isoInput.trim();
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (dateOnly) {
    const year = Number(dateOnly[1]);
    const monthIdx = Number(dateOnly[2]) - 1;
    const dayNum = Number(dateOnly[3]);
    const month = MONTHS_SHORT[monthIdx];
    if (month && year > 0 && dayNum >= 1 && dayNum <= 31) {
      return `${dateOnly[3]} ${month} ${year}`;
    }
    return isoInput;
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return isoInput;
  const day = String(parsed.getUTCDate()).padStart(2, "0");
  const month = MONTHS_SHORT[parsed.getUTCMonth()];
  const year = parsed.getUTCFullYear();
  return `${day} ${month} ${year}`;
}

/** Derives a clean default caption from `photos.filename` when no projected caption exists. */
export function formatCaptionFromFilename(filename: string): string {
  const trimmed = filename.trim();
  if (!trimmed) return "Event Photo";
  const lastDot = trimmed.lastIndexOf(".");
  if (lastDot <= 0) return trimmed;
  return trimmed.slice(0, lastDot);
}

/**
 * Normalizes unified v1 Postgres role slugs (`studio_admin`, `studio_staff`,
 * `event_admin`, `event_guest`) and app `Role` labels to the locked 4-role model.
 * Security enforcement remains server/RLS only.
 */
export function mapDbRoleToDomainRole(rawRole: string | null | undefined): Role {
  switch (rawRole) {
    case "Studio Admin":
    case "studio_admin":
    case "owner_admin":
    case "owner":
      return "Studio Admin";
    case "Studio Staff":
    case "studio_staff":
    case "staff":
      return "Studio Staff";
    case "Admin":
    case "event_admin":
    case "admin":
      return "Admin";
    case "Guest":
    case "event_guest":
    case "guest":
    default:
      return "Guest";
  }
}

/** Maps a domain `Role` label to its canonical Postgres enum slug. */
export function mapDomainRoleToDbRole(role: Role): DbRole {
  switch (role) {
    case "Studio Admin":
      return "studio_admin";
    case "Studio Staff":
      return "studio_staff";
    case "Admin":
      return "event_admin";
    case "Guest":
    default:
      return "event_guest";
  }
}

export function mapDbEventToStudioEvent(
  row: RawDbEventRow | ProjectedDbEventRow,
  overrides: {
    photoCount?: number;
    newPhotosCount?: number;
    matchedCount?: number;
    coverUrl?: string;
    destination?: UploadDestination;
    dateLabel?: string;
  } = {}
): StudioEvent {
  const projected = row as ProjectedDbEventRow;
  return {
    id: row.id,
    slug: row.slug,
    code: row.invite_code.toUpperCase(),
    title: row.title,
    date: overrides.dateLabel ?? projected.event_date_label ?? formatIsoDateLabel(row.event_date),
    category: row.category,
    photoCount: overrides.photoCount ?? projected.photo_count ?? 0,
    newPhotosCount: overrides.newPhotosCount ?? projected.new_photos_count ?? 0,
    matchedCount: overrides.matchedCount ?? projected.matched_count ?? 0,
    coverUrl: overrides.coverUrl ?? row.cover_url ?? "",
    allowGuestUploads: row.allow_guest_uploads,
    destination: overrides.destination ?? projected.destination ?? "Both",
    status: row.status,
    isPublic: row.is_public ?? false,
  };
}

export function mapDbPhotoToStudioPhoto(
  row: RawDbPhotoRow | ProjectedDbPhotoRow,
  context: {
    url?: string;
    folderName?: string;
    caption?: string;
    dateGroup?: string;
    uploadedByRole?: Role;
    matchedFace?: boolean;
  } = {}
): StudioPhoto {
  const projected = row as ProjectedDbPhotoRow;
  const isoTimestamp = row.captured_at ?? row.created_at;
  return {
    id: row.id,
    eventId: row.event_id,
    url: context.url ?? projected.thumb_url ?? "",
    thumbUrl: projected.thumb_url ?? undefined,
    mimeType: row.mime_type || undefined,
    caption:
      context.caption ??
      projected.caption ??
      formatCaptionFromFilename(row.filename),
    category: context.folderName ?? projected.folder_name ?? "Highlights",
    dateGroup:
      context.dateGroup ??
      projected.date_group_label ??
      formatIsoDateLabel(isoTimestamp),
    matchedFace: context.matchedFace ?? projected.matched_face ?? undefined,
    moderationStatus: row.moderation_status,
    rejectionReason: row.rejection_reason ?? undefined,
    uploadedBy: row.uploaded_by,
    uploadedByRole:
      context.uploadedByRole ??
      mapDbRoleToDomainRole(projected.uploaded_by_role),
    countsTowardUserQuota: row.counts_toward_user_quota,
    sizeBytes: row.file_size_bytes,
    qualityFlag: row.quality_flag ?? undefined,
    originalLocation: row.original_location,
    storageProvider: row.storage_provider,
  };
}

export function mapDbFavouriteToPhotoId(row: RawDbFavouriteRow): string {
  return row.photo_id;
}

export function mapDbNotificationToStudioNotification(
  row: RawDbNotificationRow | ProjectedDbNotificationRow,
  context: {
    eventTitle?: string;
    timeAgo?: string;
  } = {}
): StudioNotification {
  const projected = row as ProjectedDbNotificationRow;
  const defaultTitle = row.event_id === null ? "Purusharth Studio" : "Event Update";
  return {
    id: row.id,
    eventId: row.event_id,
    title: row.title,
    eventTitle: context.eventTitle ?? projected.event_title ?? defaultTitle,
    timeAgo:
      context.timeAgo ??
      projected.time_ago_label ??
      formatIsoDateLabel(row.created_at),
    unread: row.read_at === null,
  };
}

export function mapDbPhotosToStorageSummary(
  rows: readonly (Pick<
    RawDbPhotoRow,
    "counts_toward_user_quota" | "moderation_status" | "file_size_bytes"
  > & { original_location?: RawDbPhotoRow["original_location"] })[]
): StudioStorageSummary {
  return summarizeStudioStorage(
    rows.map((row) => ({
      countsTowardUserQuota: row.counts_toward_user_quota,
      moderationStatus: row.moderation_status,
      sizeBytes: row.file_size_bytes,
      originalLocation: row.original_location,
    }))
  );
}

/**
 * Maps singleton `studio_policies` row.
 * Uses single studio-wide `auto_approve_staff` policy per approved M1 decision.
 */
export function mapDbPolicyToStudioPolicy(row: RawDbStudioPolicyRow): StudioPolicy {
  return {
    defaultGuestQuotaBytes: row.default_guest_quota_bytes,
    enforceUploadLimits: row.enforce_upload_limits,
    autoApproveStaff: row.auto_approve_staff,
    autoFlagBlurry: row.auto_flag_blurry,
    quarantineRetentionDays: row.quarantine_retention_days,
    eventArchiveAfterMonths: row.event_archive_after_months,
    defaultDownloadQuality: row.default_download_quality,
  };
}
