import type { HighlightCategory } from "@purusharth/tokens";

/** Locked 4-role model across Web, Mobile, and Studio Console. */
export type Role = "Guest" | "Admin" | "Studio Staff" | "Studio Admin";

/** Database role enums in unified v1 Postgres schema. */
export type DbStudioRole = "studio_admin" | "studio_staff";
export type DbEventRole = "event_admin" | "event_guest";
export type DbRole = DbStudioRole | DbEventRole;

export type StorageProvider = "r2" | "local_s3" | "smb";
export type MediaType = "photo" | "video";
export type ModerationStatus = "pending" | "approved" | "rejected";
export type OriginalLocation = "r2_pending" | "nas_synced" | "purged";
export type EventStatus = "live" | "delivering" | "delivered" | "archived" | "indexing";
export type UploadDestination = "Cloud R2" | "Studio NAS Sync" | "Both";
export type QualityFlag = "sharp" | "blurry" | "duplicate";
export type FamilyRelation = "PRIMARY" | "PARENT" | "SPOUSE" | "FAMILY";
export type FaceMatchDecision = "suggested" | "confirmed" | "reported";

export type DevicePlatform = "ios" | "android" | "web";
export type InquiryStatus = "new" | "contacted" | "quoted" | "won" | "lost" | "spam";
export type QuoteStatus = "draft" | "sent" | "viewed" | "accepted" | "rejected" | "expired";
export type BookingStatus = "tentative" | "confirmed" | "in_progress" | "completed" | "cancelled";
export type PaymentType = "advance" | "milestone" | "final" | "refund";
export type PaymentMethod = "upi" | "bank_transfer" | "cash" | "card" | "other";
export type PaymentStatus = "pending" | "received" | "failed" | "refunded";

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
  featuredOrder?: number | null;
}

export interface EventFolder {
  id: string;
  eventId: string;
  name: string;
  slug: string;
  sortOrder: number;
  coverMediaId: string | null;
}

export interface EventInvite {
  id: string;
  eventId: string;
  token: string;
  grantRole: DbEventRole;
  maxUses: number | null;
  usesCount: number;
  expiresAt: string | null;
  revokedAt: string | null;
}

export interface MediaItem {
  id: string;
  eventId: string;
  folderId: string | null;
  mediaType: MediaType;
  storageProvider: string | null;
  objectKey: string | null;
  thumbKey: string | null;
  externalUrl: string | null;
  mimeType: string | null;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  durationSeconds: number | null;
  checksumSha256: string | null;
  caption: string;
  capturedAt: string | null;
  uploadedBy: string | null;
  moderationStatus: ModerationStatus;
  rejectionReason: string | null;
  countsTowardUserQuota: boolean;
  sortOrder: number;
  expiresAt: string | null;
  purgeAfter: string | null;
  createdAt: string;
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
  storageProvider?: StorageProvider;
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

export interface NotificationPreferences {
  userId: string;
  newPhotos: boolean;
  moderationUpdates: boolean;
  bookingUpdates: boolean;
  eventInvites: boolean;
  pushEnabled: boolean;
  emailEnabled: boolean;
}

export interface PushToken {
  id: string;
  userId: string;
  token: string;
  platform: DevicePlatform;
  deviceName: string | null;
  lastSeenAt: string;
}

export interface ServicePackage {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  basePricePaise: number;
  currency: string;
  deliverables: string[];
  isActive: boolean;
  sortOrder: number;
}

export interface Inquiry {
  id: string;
  clientUserId: string | null;
  fullName: string;
  email: string | null;
  phone: string;
  eventType: string;
  eventStartDate: string | null;
  eventEndDate: string | null;
  city: string | null;
  guestCountEstimate: number | null;
  packageId: string | null;
  message: string | null;
  source: string;
  status: InquiryStatus;
  assignedTo: string | null;
  internalNotes: string | null;
  createdAt: string;
}

export interface QuoteItem {
  id: string;
  quoteId: string;
  title: string;
  description: string | null;
  quantity: number;
  unitPricePaise: number;
  lineTotalPaise: number;
  sortOrder: number;
}

export interface Quote {
  id: string;
  quoteNumber: string;
  inquiryId: string | null;
  clientUserId: string | null;
  packageId: string | null;
  shareToken: string;
  status: QuoteStatus;
  subtotalPaise: number;
  discountPaise: number;
  taxPaise: number;
  totalPaise: number;
  currency: string;
  validUntil: string | null;
  terms: string | null;
  items?: QuoteItem[];
  createdAt: string;
}

export interface Booking {
  id: string;
  bookingNumber: string;
  quoteId: string | null;
  inquiryId: string | null;
  eventId: string | null;
  clientUserId: string | null;
  title: string;
  eventType: string;
  startDate: string;
  endDate: string;
  venue: string | null;
  city: string | null;
  status: BookingStatus;
  totalAmountPaise: number;
  currency: string;
  createdAt: string;
}

export interface Payment {
  id: string;
  bookingId: string;
  amountPaise: number;
  currency: string;
  paymentType: PaymentType;
  method: PaymentMethod;
  referenceNumber: string | null;
  status: PaymentStatus;
  paidAt: string | null;
  notes: string | null;
  createdAt: string;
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
    | "event.archived"
    | "event.public_toggled"
    | "crm.updated";
  targetType: "photo" | "media" | "participant" | "event" | "policy" | "inquiry" | "quote" | "booking" | "payment";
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
