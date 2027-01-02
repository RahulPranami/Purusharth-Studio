import type { OriginalLocation, RawDbPhotoRow, Role } from '@purusharth/shared';

export type DemoRole = 'owner' | 'staff' | 'client';
export type EventAccessRole = Role | 'Guest Access' | 'Full Access' | 'Event Admin';
export type ModerationStatus = 'approved' | 'pending' | 'rejected';

export function normalizeToFourRole(role: DemoRole | EventAccessRole): Role {
  if (role === 'owner' || role === 'Studio Admin') return 'Studio Admin';
  if (role === 'staff' || role === 'Studio Staff') return 'Studio Staff';
  if (role === 'Admin' || role === 'Event Admin') return 'Admin';
  return 'Guest';
}

export type EventPhoto = {
  id: string;
  eventId: string;
  url: string;
  thumbUrl?: string;
  mimeType?: string;
  caption: string;
  category: string;
  dateGroup: string;
  matchedFace?: boolean;
  albumPick?: boolean;
  moderationStatus: ModerationStatus;
  rejectionReason?: string;
  uploadedBy: string;
  countsTowardUserQuota: boolean;
  sizeBytes?: number;
  sizeMb: number;
  originalLocation?: OriginalLocation;
  storageKeyThumb?: string | null;
  aiStatus?: RawDbPhotoRow['ai_status'];
  simulatedJobsCount?: number;
  purgeAfter?: string | null;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
};

export type StudioEvent = {
  id: string;
  code: string;
  title: string;
  date: string;
  eventDateIso?: string;
  category: string;
  photoCount: number;
  accessLabel: EventAccessRole;
  newPhotosCount?: number;
  lastUpdated: string;
  coverUrl: string;
  coverPhotoId?: string | null;
  avatarUrl: string;
  matchedCount: number;
  allowGuestUploads: boolean;
  tags?: string[];
  destination: 'Cloud R2' | 'Studio NAS Sync' | 'Both';
  nasStatus: 'Online' | 'Syncing' | 'Idle';
  isPublic?: boolean;
};

export type CategoryHighlight = {
  id: string;
  label: string;
  imageUrl: string;
};

export type NotificationItem = {
  id: string;
  eventId: string;
  eventTitle: string;
  title: string;
  timeAgo: string;
  section: 'RECENT' | 'EARLIER';
  unread: boolean;
  avatarUrl: string;
  badgeType?: 'ai' | 'upload';
};

export type FamilyFace = {
  id: string;
  name: string;
  relation: 'PRIMARY' | 'PARENT' | 'SPOUSE' | 'FAMILY';
  matchedPhotos: number;
  subtitle: string;
  avatarUrl: string;
  autoMatch: boolean;
};

export type EventParticipant = {
  id: string;
  eventId: string;
  name: string;
  email: string;
  role: EventAccessRole;
  avatarUrl: string;
  joinedDate: string;
  photosUploaded: number;
  usedMb: number;
  quotaMb: number | null; // null = Unlimited
};

export type AuditLogEntry = {
  id: string;
  actor: string;
  action: 'approve' | 'reject' | 'role_change' | 'quota_change' | 'delete' | 'event_update' | 'upload' | 'face_match_report';
  targetType: 'photo' | 'participant' | 'event' | 'user' | 'policy';
  targetId: string;
  summary: string;
  createdAt: string;
};

export type UploadQueueItem = {
  id: string;
  fileName: string;
  eventId: string;
  eventTitle: string;
  folder: string;
  sizeMb: number;
  progress: number;
  status: 'uploading' | 'queued' | 'paused' | 'done';
  destination?: 'Cloud R2' | 'Studio NAS Sync';
};
