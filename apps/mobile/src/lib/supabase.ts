import { formatCaptionFromFilename, formatIsoDateLabel, mapDbRoleToDomainRole } from '@purusharth/shared';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

import type {
  AuditLogEntry,
  EventParticipant,
  EventPhoto,
  FamilyFace,
  NotificationItem,
  StudioEvent,
} from '@/data/mock-data';
import { resolveR2MediaUrl } from '@/lib/analyzer';

export function getSupabaseUrl(): string {
  return (process.env.EXPO_PUBLIC_SUPABASE_URL || '').trim().replace(/\/+$/, '');
}

export function getSupabaseAnonKey(): string {
  return (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '').trim();
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseUrl().length > 0 && getSupabaseAnonKey().length > 0;
}

export function createSupabaseDataClient(
  getToken: () => Promise<string | null>
): SupabaseClient {
  return createClient(getSupabaseUrl(), getSupabaseAnonKey(), {
    accessToken: async () => (await getToken()) ?? '',
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export interface SupabaseBootstrapPayload {
  events: StudioEvent[];
  photos: EventPhoto[];
  participants: EventParticipant[];
  familyFaces: FamilyFace[];
  favouriteIds: string[];
  albumPickIds: string[];
  notifications: NotificationItem[];
  auditLogs: AuditLogEntry[];
  profileQuotaBytes: number;
  policies: {
    autoApproveStaff: boolean;
    enforceUploadLimits: boolean;
  };
}

function toDbEventRole(role: string): 'event_admin' | 'event_guest' {
  const lower = role.toLowerCase();
  if (lower === 'admin' || lower === 'event_admin' || lower === 'studio_admin' || lower === 'studio_staff') {
    return 'event_admin';
  }
  return 'event_guest';
}

function toSlug(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `event-${Date.now()}`;
}

export const mobileSupabaseData = {
  async ensureProfile(
    client: SupabaseClient,
    profile: { id: string; fullName: string; email?: string | null; avatarUrl?: string | null }
  ): Promise<void> {
    const { error } = await client.from('profiles').upsert(
      {
        id: profile.id,
        full_name: profile.fullName || 'Purusharth Guest',
        email: profile.email ?? null,
        avatar_url: profile.avatarUrl ?? null,
      },
      { onConflict: 'id' }
    );
    if (error) {
      throw new Error(`Profile sync failed: ${error.message}`);
    }
  },

  async loadBootstrap(
    client: SupabaseClient,
    userId: string | null
  ): Promise<SupabaseBootstrapPayload> {
    const [eventsRes, mediaRes, foldersRes, membersRes, policiesRes] = await Promise.all([
      client
        .from('events')
        .select('*')
        .is('deleted_at', null)
        .order('featured_order', { ascending: true, nullsFirst: false })
        .order('event_date', { ascending: false }),
      client
        .from('media')
        .select('*')
        .is('deleted_at', null)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false }),
      client.from('event_folders').select('id, event_id, name').is('deleted_at', null),
      client.from('event_members').select('*'),
      client.from('studio_policies').select('*').eq('id', 1).maybeSingle(),
    ]);

    if (eventsRes.error) throw new Error(eventsRes.error.message);
    if (mediaRes.error) throw new Error(mediaRes.error.message);
    if (membersRes.error) throw new Error(membersRes.error.message);
    if (policiesRes.error) throw new Error(policiesRes.error.message);

    const folderNameById = new Map<string, string>();
    for (const f of (foldersRes.data ?? []) as Record<string, unknown>[]) {
      folderNameById.set(String(f.id), String(f.name));
    }

    const [favsRes, notifsRes, logsRes, ownProfileRes] = userId
      ? await Promise.all([
          client.from('favourites').select('media_id').eq('user_id', userId),
          client
            .from('notifications')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false }),
          client.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(50),
          client.from('profiles').select('storage_quota_bytes').eq('id', userId).maybeSingle(),
        ])
      : [
          { data: [], error: null },
          { data: [], error: null },
          { data: [], error: null },
          { data: null, error: null },
        ];

    if (favsRes.error) throw new Error(favsRes.error.message);
    if (notifsRes.error) throw new Error(notifsRes.error.message);

    const mediaRows = (mediaRes.data ?? []) as Record<string, unknown>[];
    const approvedCountByEvent = new Map<string, number>();
    const photos: EventPhoto[] = mediaRows.map((p) => {
      const eventId = String(p.event_id);
      const modStatus = (p.moderation_status as EventPhoto['moderationStatus']) ?? 'pending';
      if (modStatus === 'approved') {
        approvedCountByEvent.set(eventId, (approvedCountByEvent.get(eventId) ?? 0) + 1);
      }
      const mimeType = p.mime_type ? String(p.mime_type) : undefined;
      const objectKey = p.object_key ? String(p.object_key) : '';
      const thumbKey = p.thumb_key ? String(p.thumb_key) : '';
      const externalUrl = p.external_url ? String(p.external_url) : '';
      const mediaUrl = externalUrl || (objectKey ? resolveR2MediaUrl(objectKey) : '') || (thumbKey ? resolveR2MediaUrl(thumbKey) : '');
      const thumbUrl = thumbKey ? resolveR2MediaUrl(thumbKey) : mediaUrl || undefined;
      const fileSizeBytes = Number(p.size_bytes ?? 0);
      const folderId = p.folder_id ? String(p.folder_id) : '';
      const category = (folderId ? folderNameById.get(folderId) : undefined) || (p.media_type === 'video' ? 'Video' : 'Highlights');
      const caption = p.caption ? String(p.caption) : formatCaptionFromFilename(objectKey || 'Photo');

      return {
        id: String(p.id),
        eventId,
        url: mediaUrl,
        thumbUrl,
        mimeType,
        caption,
        category,
        dateGroup: formatIsoDateLabel(String(p.captured_at ?? p.created_at ?? '')),
        moderationStatus: modStatus,
        rejectionReason: p.rejection_reason ? String(p.rejection_reason) : undefined,
        uploadedBy: p.uploaded_by ? String(p.uploaded_by) : '',
        countsTowardUserQuota: Boolean(p.counts_toward_user_quota),
        sizeBytes: fileSizeBytes,
        sizeMb: Number((fileSizeBytes / 1_000_000).toFixed(2)),
        originalLocation: 'r2_pending',
        storageKeyThumb: thumbKey || objectKey || null,
        aiStatus: 'waiting',
        purgeAfter: p.purge_after ? String(p.purge_after) : null,
        reviewedBy: p.moderated_by ? String(p.moderated_by) : null,
        reviewedAt: p.moderated_at ? String(p.moderated_at) : null,
      };
    });

    const photoUrlById = new Map<string, string>(photos.map((p) => [p.id, p.thumbUrl || p.url]));
    const eventRows = (eventsRes.data ?? []) as Record<string, unknown>[];
    const memberRows = (membersRes.data ?? []) as Record<string, unknown>[];
    const eventTitleById = new Map<string, string>();

    const events: StudioEvent[] = eventRows.map((e) => {
      const id = String(e.id);
      const title = String(e.title);
      eventTitleById.set(id, title);
      const firstPhoto = photos.find((p) => p.eventId === id && p.moderationStatus === 'approved' && p.url);
      const coverMediaId = e.cover_media_id ? String(e.cover_media_id) : null;
      const resolvedCover = String((coverMediaId ? photoUrlById.get(coverMediaId) : undefined) || firstPhoto?.thumbUrl || firstPhoto?.url || '');
      const member = userId
        ? memberRows.find((m) => String(m.event_id) === id && String(m.user_id) === userId)
        : undefined;
      return {
        id,
        code: String(e.event_code ?? '').toUpperCase(),
        title,
        date: formatIsoDateLabel(String(e.event_date ?? '')),
        eventDateIso: e.event_date ? String(e.event_date) : undefined,
        category: String(e.category ?? 'Wedding'),
        photoCount: approvedCountByEvent.get(id) ?? 0,
        accessLabel: mapDbRoleToDomainRole(member ? String(member.role) : 'event_guest'),
        newPhotosCount: 0,
        lastUpdated: formatIsoDateLabel(String(e.updated_at ?? e.created_at ?? '')),
        coverUrl: resolvedCover,
        coverPhotoId: coverMediaId,
        avatarUrl: resolvedCover,
        matchedCount: 0,
        allowGuestUploads: Boolean(e.allow_guest_uploads ?? true),
        tags: ['Highlights', String(e.category ?? 'Wedding')],
        destination: 'Cloud R2',
        nasStatus: 'Online',
        isPublic: Boolean(e.is_public ?? false),
      };
    });

    const memberUserIds = Array.from(new Set(memberRows.map((m) => String(m.user_id)).filter(Boolean)));
    const profilesRes =
      userId && memberUserIds.length > 0
        ? await client
            .from('profiles')
            .select('id, full_name, email, avatar_url, storage_quota_bytes')
            .in('id', memberUserIds)
        : { data: [], error: null };

    const profileById = new Map<string, Record<string, unknown>>();
    for (const row of (profilesRes.data ?? []) as Record<string, unknown>[]) {
      profileById.set(String(row.id), row);
    }

    const favRows = (favsRes.data ?? []) as Record<string, unknown>[];
    const favouriteIds = favRows.map((f) => String(f.media_id));

    const participants: EventParticipant[] = memberRows.map((m) => {
      const uid = String(m.user_id);
      const eid = String(m.event_id);
      const prof = profileById.get(uid);
      const quotaBytes = Number(prof?.storage_quota_bytes ?? 2 * 1024 * 1024 * 1024);
      const userPhotos = photos.filter((p) => p.eventId === eid && p.uploadedBy === uid && p.countsTowardUserQuota);
      const usedBytes = userPhotos.reduce((sum, p) => sum + (p.sizeBytes ?? 0), 0);
      return {
        id: `${eid}:${uid}`,
        eventId: eid,
        name: prof?.full_name ? String(prof.full_name) : 'Purusharth Guest',
        email: prof?.email ? String(prof.email) : '',
        role: mapDbRoleToDomainRole(String(m.role)),
        avatarUrl: prof?.avatar_url ? String(prof.avatar_url) : '',
        joinedDate: formatIsoDateLabel(String(m.joined_at ?? '')),
        photosUploaded: userPhotos.length,
        usedMb: Number((usedBytes / 1_000_000).toFixed(1)),
        quotaMb: Math.round(quotaBytes / 1_000_000),
      };
    });

    const notifRows = (notifsRes.data ?? []) as Record<string, unknown>[];
    const notifications: NotificationItem[] = notifRows.map((n) => ({
      id: String(n.id),
      eventId: n.event_id ? String(n.event_id) : '',
      eventTitle: n.event_id ? eventTitleById.get(String(n.event_id)) ?? 'Event Update' : 'Purusharth Studio',
      title: String(n.title),
      timeAgo: formatIsoDateLabel(String(n.created_at ?? '')),
      unread: n.read_at === null,
      section: n.read_at === null ? 'RECENT' : 'EARLIER',
      avatarUrl: '',
    }));

    const logRows = (logsRes.error ? [] : (logsRes.data ?? [])) as Record<string, unknown>[];
    const auditLogs: AuditLogEntry[] = logRows.map((l) => ({
      id: String(l.id),
      actor: String(l.actor_role ?? l.actor_id ?? 'System'),
      action: (String(l.action ?? 'upload') as AuditLogEntry['action']),
      targetType: (String(l.target_type ?? 'photo') as AuditLogEntry['targetType']),
      targetId: String(l.target_id ?? ''),
      summary: String(l.summary ?? l.action ?? ''),
      createdAt: formatIsoDateLabel(String(l.created_at ?? '')),
    }));

    const policyRow = policiesRes.data as Record<string, unknown> | null;
    const ownProfile = ownProfileRes.data as Record<string, unknown> | null;
    return {
      events,
      photos,
      participants,
      familyFaces: [], // Face-match tables are deferred out of v1 schema.
      favouriteIds,
      albumPickIds: [],
      notifications,
      auditLogs,
      profileQuotaBytes: Number(ownProfile?.storage_quota_bytes ?? 2 * 1024 * 1024 * 1024),
      policies: {
        autoApproveStaff: policyRow ? Boolean(policyRow.auto_approve_staff) : true,
        enforceUploadLimits: policyRow ? Boolean(policyRow.enforce_upload_limits) : false,
      },
    };
  },

  async createEventRecord(
    client: SupabaseClient,
    input: {
      id: string;
      slug: string;
      title: string;
      eventDate: string;
      category: string;
      inviteCode: string;
      isPublic: boolean;
      allowGuestUploads: boolean;
      createdBy: string;
      coverUrl?: string | null;
    }
  ): Promise<void> {
    const code = input.inviteCode.trim().toUpperCase();
    const { error } = await client.from('events').insert({
      id: input.id,
      slug: toSlug(input.slug || input.title),
      title: input.title,
      event_date: input.eventDate || null,
      category: input.category,
      event_code: code.length >= 6 && code.length <= 10 ? code : undefined,
      is_public: input.isPublic,
      allow_guest_uploads: input.allowGuestUploads,
      created_by: input.createdBy,
    });
    if (error) throw new Error(`Create event failed: ${error.message}`);
  },

  async updateEventRecord(
    client: SupabaseClient,
    eventId: string,
    patch: {
      title?: string;
      eventDate?: string;
      allowGuestUploads?: boolean;
      isPublic?: boolean;
      coverPhotoId?: string | null;
      coverUrl?: string | null;
      tags?: string[];
    }
  ): Promise<void> {
    const dbPatch: Record<string, unknown> = {};
    if (patch.title !== undefined) dbPatch.title = patch.title;
    if (patch.eventDate !== undefined) dbPatch.event_date = patch.eventDate;
    if (patch.isPublic !== undefined) dbPatch.is_public = patch.isPublic;
    if (patch.allowGuestUploads !== undefined) {
      dbPatch.allow_guest_uploads = patch.allowGuestUploads;
    }
    if (patch.coverPhotoId !== undefined) dbPatch.cover_media_id = patch.coverPhotoId;
    if (Object.keys(dbPatch).length === 0) return;

    const { error } = await client.from('events').update(dbPatch).eq('id', eventId);
    if (error) throw new Error(`Update event failed: ${error.message}`);
  },

  async joinEventByCodeRecord(
    client: SupabaseClient,
    rawCode: string,
    _userId: string
  ): Promise<string | null> {
    const code = rawCode.trim().toUpperCase();
    const { data, error } = await client.rpc('join_event_by_code', {
      p_code: code,
    });
    if (error) throw new Error(`Join event lookup failed: ${error.message}`);
    const row = data as { id?: string } | null;
    return row?.id ? String(row.id) : null;
  },

  async createPhotoRecord(
    client: SupabaseClient,
    input: {
      id: string;
      eventId: string;
      uploadedBy: string;
      filename: string;
      mimeType: string;
      fileSizeBytes: number;
      storageKeyPending: string | null;
      moderationStatus: 'pending' | 'approved' | 'rejected';
      countsTowardUserQuota: boolean;
      purgeAfter: string | null;
      tag?: string | null;
      caption?: string | null;
    }
  ): Promise<void> {
    const isVideo = input.mimeType.toLowerCase().startsWith('video/');
    const { error } = await client.from('media').insert({
      id: input.id,
      event_id: input.eventId,
      uploaded_by: input.uploadedBy,
      media_type: isVideo ? 'video' : 'photo',
      storage_provider: 'r2',
      object_key: input.storageKeyPending,
      mime_type: input.mimeType,
      size_bytes: input.fileSizeBytes,
      caption: input.caption ?? input.filename,
      moderation_status: input.moderationStatus,
      counts_toward_user_quota: input.countsTowardUserQuota,
      purge_after: input.purgeAfter,
    });
    if (error) throw new Error(`Save media failed: ${error.message}`);
  },

  async deleteEventRecord(client: SupabaseClient, eventId: string): Promise<void> {
    const { error } = await client
      .from('events')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', eventId);
    if (error) throw new Error(`Delete event failed: ${error.message}`);
  },

  async deletePhotoRecord(client: SupabaseClient, photoId: string): Promise<void> {
    const { error } = await client
      .from('media')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', photoId);
    if (error) throw new Error(`Delete media failed: ${error.message}`);
  },

  async bulkDeletePhotosRecord(client: SupabaseClient, photoIds: string[]): Promise<void> {
    if (photoIds.length === 0) return;
    const { error } = await client
      .from('media')
      .update({ deleted_at: new Date().toISOString() })
      .in('id', photoIds);
    if (error) throw new Error(`Delete media failed: ${error.message}`);
  },

  async inviteParticipantRecord(
    client: SupabaseClient,
    input: { eventId: string; name: string; email: string; role: 'guest' | 'admin'; invitedBy: string }
  ): Promise<string> {
    const { data, error } = await client
      .from('event_invites')
      .insert({
        event_id: input.eventId,
        grant_role: toDbEventRole(input.role),
        created_by: input.invitedBy,
      })
      .select('id')
      .single();
    if (error) throw new Error(`Create invite failed: ${error.message}`);
    return String(data.id);
  },

  async updateParticipantRoleRecord(
    client: SupabaseClient,
    memberKey: string,
    role: 'guest' | 'admin' | 'studio_staff' | 'studio_admin'
  ): Promise<void> {
    const [eventId, userId] = memberKey.split(':');
    if (!eventId || !userId) {
      throw new Error('Invalid event membership identifier.');
    }
    const { error } = await client
      .from('event_members')
      .update({ role: toDbEventRole(role) })
      .eq('event_id', eventId)
      .eq('user_id', userId);
    if (error) throw new Error(`Update role failed: ${error.message}`);
  },

  async createFamilyFaceRecord(
    _client: SupabaseClient,
    _input: { ownerUserId: string; label: string; relation: string; selfieStorageKey?: string | null }
  ): Promise<string> {
    throw new Error('Family face matching is deferred to a later migration.');
  },

  async createNotificationRecord(
    client: SupabaseClient,
    input: { userId: string; eventId?: string | null; type: string; title: string; body?: string }
  ): Promise<void> {
    await client.from('notifications').insert({
      user_id: input.userId,
      event_id: input.eventId ?? null,
      type: input.type,
      title: input.title,
      body: input.body ?? '',
    });
  },

  async savePushTokenRecord(client: SupabaseClient, userId: string, token: string): Promise<void> {
    const platform = Platform.OS === 'ios' ? 'ios' : Platform.OS === 'android' ? 'android' : 'web';
    await client.from('push_tokens').upsert(
      {
        user_id: userId,
        token,
        platform,
        last_seen_at: new Date().toISOString(),
      },
      { onConflict: 'token' }
    );
  },

  async saveNotificationPrefsRecord(
    client: SupabaseClient,
    userId: string,
    prefs: Record<string, boolean>
  ): Promise<void> {
    const { error } = await client.from('notification_preferences').upsert(
      {
        user_id: userId,
        new_photos: prefs.upload ?? true,
        moderation_updates: prefs.moderation ?? true,
        booking_updates: prefs.event_deleted ?? true,
        event_invites: prefs.photo_removed ?? true,
      },
      { onConflict: 'user_id' }
    );
    if (error) throw new Error(`Save notification prefs failed: ${error.message}`);
  },

  async toggleFavouriteRecord(
    client: SupabaseClient,
    userId: string,
    mediaId: string,
    wasFavourite: boolean
  ): Promise<void> {
    if (wasFavourite) {
      const { error } = await client
        .from('favourites')
        .delete()
        .eq('user_id', userId)
        .eq('media_id', mediaId);
      if (error) throw new Error(`Remove favourite failed: ${error.message}`);
    } else {
      const { data: mediaRow } = await client
        .from('media')
        .select('event_id')
        .eq('id', mediaId)
        .maybeSingle();
      if (!mediaRow?.event_id) throw new Error('Media item not found.');
      const { error } = await client.from('favourites').upsert(
        {
          user_id: userId,
          media_id: mediaId,
          event_id: String(mediaRow.event_id),
        },
        { onConflict: 'user_id,media_id' }
      );
      if (error) throw new Error(`Save favourite failed: ${error.message}`);
    }
  },

  async markNotificationsRead(client: SupabaseClient, userId: string, ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    const { error } = await client
      .from('notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('user_id', userId)
      .in('id', ids);
    if (error) throw new Error(`Update notifications failed: ${error.message}`);
  },

  async approvePhotoRecord(
    client: SupabaseClient,
    photoId: string,
    reviewedBy: string,
    reviewedAt: string
  ): Promise<void> {
    const { error } = await client
      .from('media')
      .update({
        moderation_status: 'approved',
        rejection_reason: null,
        purge_after: null,
        moderated_by: reviewedBy,
        moderated_at: reviewedAt,
      })
      .eq('id', photoId);
    if (error) throw new Error(`Approve media failed: ${error.message}`);
  },

  async rejectPhotoRecord(
    client: SupabaseClient,
    photoId: string,
    reviewedBy: string,
    reason: string,
    purgeAfter: string | null,
    reviewedAt: string
  ): Promise<void> {
    const { error } = await client
      .from('media')
      .update({
        moderation_status: 'rejected',
        rejection_reason: reason,
        purge_after: purgeAfter,
        moderated_by: reviewedBy,
        moderated_at: reviewedAt,
      })
      .eq('id', photoId);
    if (error) throw new Error(`Reject media failed: ${error.message}`);
  },
};
