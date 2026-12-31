import type { HighlightCategory } from "@purusharth/tokens";

/** Locked 4-role model across Web, Mobile, and Studio Console. */
export type Role = "Guest" | "Admin" | "Studio Staff" | "Studio Admin";

export type ModerationStatus = "pending" | "approved" | "rejected";
export type OriginalLocation = "r2_pending" | "nas_synced" | "purged";
export type EventStatus = "live" | "indexing" | "delivered" | "archived";
export type UploadDestination = "Cloud R2" | "Studio NAS Sync" | "Both";
export type QualityFlag = "sharp" | "blurry" | "duplicate";
export type FamilyRelation = "PRIMARY" | "PARENT" | "SPOUSE" | "FAMILY";
export type FaceMatchDecision = "suggested" | "confirmed" | "reported";

export interface StudioEvent {
  id: string;
  slug: string;
  code: string;
  title: string;
  date: string;
  category: HighlightCategory | (string & {});
  photoCount: number;
  newPhotosCount: number;
  matchedCount: number;
  coverUrl: string;
  allowGuestUploads: boolean;
  destination: UploadDestination;
  status: EventStatus;
  isPublic: boolean;
}

export interface StudioPhoto {
  id: string;
  eventId: string;
  url: string;
  thumbUrl?: string;
  mimeType?: string;
  caption: string;
  category: string;
  dateGroup: string;
  matchedFace?: boolean;
  moderationStatus: ModerationStatus;
  rejectionReason?: string;
  uploadedBy: string;
  uploadedByRole: Role;
  countsTowardUserQuota: boolean;
  sizeBytes: number;
  qualityFlag?: QualityFlag;
  originalLocation?: OriginalLocation;
}

export interface EventParticipant {
  id: string;
  eventId: string;
  name: string;
  email: string;
  role: Role;
  usedBytes: number;
  quotaBytes: number | null;
}

export interface FamilyFace {
  id: string;
  name: string;
  relation: FamilyRelation;
  matchedPhotos: number;
  avatarUrl: string;
  autoMatch: boolean;
  selfieSignature?: string;
}

export interface StudioNotification {
  id: string;
  eventId: string | null;
  title: string;
  eventTitle: string;
  timeAgo: string;
  unread: boolean;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorName: string;
  action:
    | "photo.approved"
    | "photo.rejected"
    | "photo.deleted"
    | "role.changed"
    | "quota.updated"
    | "event.created"
    | "event.updated"
    | "event.archived";
  targetType: "photo" | "participant" | "event" | "policy";
  targetId: string;
  summary: string;
  createdAt: string;
}

export interface StudioPolicy {
  defaultGuestQuotaBytes: number;
  enforceUploadLimits: boolean;
  autoApproveStaff: boolean;
  autoFlagBlurry: boolean;
  quarantineRetentionDays: number;
  eventArchiveAfterMonths: number;
  defaultDownloadQuality: "original" | "web";
}
