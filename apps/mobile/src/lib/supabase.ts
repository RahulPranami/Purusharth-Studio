import { formatCaptionFromFilename, formatIsoDateLabel, mapDbRoleToDomainRole } from '@purusharth/shared';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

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

export function createClerkSupabaseClient(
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

function isMissingPortfolioColumn(error: { code?: string; message: string }): boolean {
  return (error.code === 'PGRST204' || error.code === '42703') &&
    error.message.includes('is_public');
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
    const [eventsRes, photosRes, membersRes, policiesRes] = await Promise.all([
      client.from('events').select('*').order('event_date', { ascending: false }),
      client.from('photos').select('*').order('created_at', { ascending: false }),
      client.from('event_members').select('*'),
      client.from('studio_policies').select('*').eq('id', 1).maybeSingle(),
    ]);

    if (eventsRes.error) throw new Error(eventsRes.error.message);
    if (photosRes.error) throw new Error(photosRes.error.message);
    if (membersRes.error) throw new Error(membersRes.error.message);
    if (policiesRes.error) throw new Error(policiesRes.error.message);

    const [favsRes, notifsRes, logsRes, facesRes, ownProfileRes] = userId
      ? await Promise.all([
          client.from('favourites').select('photo_id, is_album_pick').eq('user_id', userId),
          client.from('notifications').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
          client.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(50),
          client.from('face_profiles').select('*').eq('owner_user_id', userId).order('created_at', { ascending: true }),
          client.from('profiles').select('storage_quota_bytes').eq('id', userId).maybeSingle(),
        ])
      : [
          { data: [], error: null },
          { data: [], error: null },
          { data: [], error: null },
          { data: [], error: null },
          { data: null, error: null },
        ];

    if (favsRes.error) throw new Error(favsRes.error.message);
    if (notifsRes.error) throw new Error(notifsRes.error.message);
    if (logsRes.error) throw new Error(logsRes.error.message);

    const photoRows = (photosRes.data ?? []) as Array<Record<string, unknown>>;
    const approvedCountByEvent = new Map<string, number>();
    const photos: EventPhoto[] = photoRows.map((p) => {
      const eventId = String(p.event_id);
      const modStatus = (p.moderation_status as EventPhoto['moderationStatus']) ?? 'pending';
      if (modStatus === 'approved') {
        approvedCountByEvent.set(eventId, (approvedCountByEvent.get(eventId) ?? 0) + 1);
      }
      const mimeType = p.mime_type ? String(p.mime_type) : undefined;
      const isVideo = Boolean(mimeType?.toLowerCase().startsWith('video/'));
      const mediaKey = isVideo
        ? ((p.storage_key_pending || p.storage_key_thumb || '') as string)
        : ((p.storage_key_thumb || p.storage_key_pending || '') as string);
      const thumbKey = (p.storage_key_thumb || '') as string;
      const fileSizeBytes = Number(p.file_size_bytes ?? 0);
      const rawTag = p.tag !== undefined && p.tag !== null ? String(p.tag) : p.folder_name ? String(p.folder_name) : '';
      return {
        id: String(p.id),
        eventId,
        url: mediaKey ? resolveR2MediaUrl(mediaKey) : '',
        thumbUrl: thumbKey ? resolveR2MediaUrl(thumbKey) : undefined,
        mimeType,
        caption: p.caption ? String(p.caption) : formatCaptionFromFilename(String(p.filename ?? 'Photo')),
        category: rawTag,
        dateGroup: formatIsoDateLabel(String(p.captured_at ?? p.created_at ?? '')),
        moderationStatus: modStatus,
        rejectionReason: p.rejection_reason ? String(p.rejection_reason) : undefined,
        uploadedBy: String(p.uploaded_by ?? ''),
        countsTowardUserQuota: Boolean(p.counts_toward_user_quota),
        sizeBytes: fileSizeBytes,
        sizeMb: Number((fileSizeBytes / 1_000_000).toFixed(2)),
        originalLocation: (p.original_location as EventPhoto['originalLocation']) ?? 'r2_pending',
        storageKeyThumb: p.storage_key_thumb ? String(p.storage_key_thumb) : null,
        aiStatus: (p.ai_status as EventPhoto['aiStatus']) ?? 'waiting',
        purgeAfter: p.purge_after ? String(p.purge_after) : null,
        reviewedBy: p.reviewed_by ? String(p.reviewed_by) : null,
        reviewedAt: p.reviewed_at ? String(p.reviewed_at) : null,
      };
    });

    const photoUrlById = new Map<string, string>(photos.map((p) => [p.id, p.url]));
    const eventRows = (eventsRes.data ?? []) as Array<Record<string, unknown>>;
    const memberRows = (membersRes.data ?? []) as Array<Record<string, unknown>>;
    const eventTitleById = new Map<string, string>();
    const events: StudioEvent[] = eventRows.map((e) => {
      const id = String(e.id);
      const title = String(e.title);
      eventTitleById.set(id, title);
      const firstPhoto = photos.find((p) => p.eventId === id && p.moderationStatus === 'approved' && p.url);
      const coverPhotoId = e.cover_photo_id ? String(e.cover_photo_id) : null;
      const coverPhotoUrl = coverPhotoId ? photoUrlById.get(coverPhotoId) : undefined;
      const resolvedCover = String(coverPhotoUrl || e.cover_url || firstPhoto?.url || '');
      const member = userId
        ? memberRows.find((m) => String(m.event_id) === id && String(m.user_id) === userId)
        : undefined;
      const rawTags = Array.isArray(e.tags) ? e.tags.map(String).filter(Boolean) : ['Highlights', 'Wedding', 'Engagement'];
      return {
        id,
        code: String(e.invite_code ?? '').toUpperCase(),
        title,
        date: formatIsoDateLabel(String(e.event_date ?? '')),
        eventDateIso: e.event_date ? String(e.event_date) : undefined,
        category: String(e.category ?? 'Wedding'),
        photoCount: approvedCountByEvent.get(id) ?? 0,
        accessLabel: mapDbRoleToDomainRole(member ? String(member.role) : 'Guest'),
        newPhotosCount: 0,
        lastUpdated: formatIsoDateLabel(String(e.updated_at ?? e.created_at ?? '')),
        coverUrl: resolvedCover,
        coverPhotoId,
        avatarUrl: resolvedCover,
        matchedCount: 0,
        allowGuestUploads: Boolean(e.allow_guest_uploads ?? true),
        tags: rawTags,
        destination: 'Both',
        nasStatus: 'Online',
        isPublic: Boolean(e.is_public ?? false),
      };
    });

    const memberUserIds = Array.from(new Set(memberRows.map((m) => String(m.user_id)).filter(Boolean)));
    const [profilesRes, invitesRes] =
      userId && memberUserIds.length > 0
        ? await Promise.all([
            client.from('profiles').select('id, full_name, email, avatar_url, storage_quota_bytes').in('id', memberUserIds),
            client.from('event_invitations').select('*').order('created_at', { ascending: false }),
          ])
        : [{ data: [], error: null }, { data: [], error: null }];

    const profileById = new Map<string, Record<string, unknown>>();
    for (const row of (profilesRes.data ?? []) as Array<Record<string, unknown>>) {
      profileById.set(String(row.id), row);
    }

    const favRows = (favsRes.data ?? []) as Array<Record<string, unknown>>;
    const favouriteIds = favRows.map((f) => String(f.photo_id));
    const albumPickIds = favRows.filter((f) => Boolean(f.is_album_pick)).map((f) => String(f.photo_id));

    const participants: EventParticipant[] = memberRows.map((m) => {
      const uid = String(m.user_id);
      const prof = profileById.get(uid);
      const quotaBytes = Number(prof?.storage_quota_bytes ?? 2 * 1024 * 1024 * 1024);
      const userPhotos = photos.filter((p) => p.eventId === String(m.event_id) && p.uploadedBy === uid && p.countsTowardUserQuota);
      const usedBytes = userPhotos.reduce((sum, p) => sum + (p.sizeBytes ?? 0), 0);
      return {
        id: String(m.id),
        eventId: String(m.event_id),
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

    for (const inv of (invitesRes.data ?? []) as Array<Record<string, unknown>>) {
      if (String(inv.status) !== 'pending') continue;
      participants.push({
        id: `inv-${String(inv.id)}`,
        eventId: String(inv.event_id),
        name: String(inv.name ?? inv.email ?? 'Invited Guest'),
        email: String(inv.email ?? ''),
        role: mapDbRoleToDomainRole(String(inv.role ?? 'guest')),
        avatarUrl: '',
        joinedDate: 'Today',
        photosUploaded: 0,
        usedMb: 0,
        quotaMb: 2048,
      });
    }

    const familyFaces: FamilyFace[] = ((facesRes.data ?? []) as Array<Record<string, unknown>>).map((f) => ({
      id: String(f.id),
      name: String(f.label ?? 'Family Member'),
      relation: (String(f.relation ?? 'FAMILY').toUpperCase() as FamilyFace['relation']),
      matchedPhotos: 0,
      subtitle: Boolean(f.is_primary) ? 'Primary profile' : 'Family member',
      avatarUrl: f.selfie_storage_key ? resolveR2MediaUrl(String(f.selfie_storage_key)) : '',
      autoMatch: true,
    }));

    const notifRows = (notifsRes.data ?? []) as Array<Record<string, unknown>>;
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

    const logRows = (logsRes.data ?? []) as Array<Record<string, unknown>>;
    const auditLogs: AuditLogEntry[] = logRows.map((l) => ({
      id: String(l.id),
      actor: String(l.actor_id ?? 'System'),
      action: (String(l.action ?? 'upload') as AuditLogEntry['action']),
      targetType: (String(l.target_type ?? 'photo') as AuditLogEntry['targetType']),
      targetId: String(l.target_id ?? ''),
      summary: String((l.metadata as Record<string, unknown> | undefined)?.summary ?? l.action ?? ''),
      createdAt: formatIsoDateLabel(String(l.created_at ?? '')),
    }));

    const policyRow = policiesRes.data as Record<string, unknown> | null;
    const ownProfile = ownProfileRes.data as Record<string, unknown> | null;
    return {
      events,
      photos,
      participants,
      familyFaces,
      favouriteIds,
      albumPickIds,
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
    const row = {
      id: input.id,
      slug: input.slug,
      title: input.title,
      event_date: input.eventDate,
      category: input.category,
      invite_code: input.inviteCode.toUpperCase(),
      is_public: input.isPublic,
      allow_guest_uploads: input.allowGuestUploads,
      created_by: input.createdBy,
      ...(input.coverUrl ? { cover_url: input.coverUrl } : {}),
    };
    let { error } = await client.from('events').insert(row);
    // Older databases may not yet have the portfolio field. Private events can
    // still be created; publishing must wait for the field to exist.
    if (error && !input.isPublic && isMissingPortfolioColumn(error)) {
      const { is_public: _isPublic, ...legacyRow } = row;
      ({ error } = await client.from('events').insert(legacyRow));
    }
    if (error) throw new Error(`Create event failed: ${error.message}`);

    const { error: memberError } = await client.from('event_members').upsert(
      {
        event_id: input.id,
        user_id: input.createdBy,
        role: 'admin',
      },
      { onConflict: 'event_id,user_id' }
    );
    if (memberError) throw new Error(`Create event membership failed: ${memberError.message}`);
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
    if (patch.coverPhotoId !== undefined) dbPatch.cover_photo_id = patch.coverPhotoId;
    if (patch.coverUrl !== undefined) dbPatch.cover_url = patch.coverUrl;
    if (patch.tags !== undefined) dbPatch.tags = patch.tags;
    if (Object.keys(dbPatch).length === 0) return;

    let { error } = await client.from('events').update(dbPatch).eq('id', eventId);
    if (error && patch.isPublic === false && isMissingPortfolioColumn(error)) {
      const { is_public: _isPublic, ...legacyPatch } = dbPatch;
      if (Object.keys(legacyPatch).length === 0) return;
      ({ error } = await client.from('events').update(legacyPatch).eq('id', eventId));
    }
    if (error) throw new Error(`Update event failed: ${error.message}`);
  },

  async joinEventByCodeRecord(
    client: SupabaseClient,
    rawCode: string,
    _userId: string
  ): Promise<string | null> {
    const code = rawCode.trim().toUpperCase();
    const { data, error } = await client.rpc('join_event_by_code', {
      p_invite_code: code,
    });
    if (error) throw new Error(`Join event lookup failed: ${error.message}`);
    return data ? String(data) : null;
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
    const { error } = await client.from('photos').insert({
      id: input.id,
      event_id: input.eventId,
      uploaded_by: input.uploadedBy,
      source: input.countsTowardUserQuota ? 'guest' : 'studio_mobile',
      filename: input.filename,
      mime_type: input.mimeType,
      file_size_bytes: input.fileSizeBytes,
      storage_key_pending: input.storageKeyPending,
      original_location: 'r2_pending',
      moderation_status: input.moderationStatus,
      counts_toward_user_quota: input.countsTowardUserQuota,
      purge_after: input.purgeAfter,
      tag: input.tag ?? null,
      caption: input.caption ?? null,
    });
    if (error) throw new Error(`Save photo failed: ${error.message}`);
  },

  async deleteEventRecord(client: SupabaseClient, eventId: string): Promise<void> {
    const { error } = await client.from('events').delete().eq('id', eventId);
    if (error) throw new Error(`Delete event failed: ${error.message}`);
  },

  async deletePhotoRecord(client: SupabaseClient, photoId: string): Promise<void> {
    const { error } = await client.from('photos').delete().eq('id', photoId);
    if (error) throw new Error(`Delete photo failed: ${error.message}`);
  },

  async bulkDeletePhotosRecord(client: SupabaseClient, photoIds: string[]): Promise<void> {
    if (photoIds.length === 0) return;
    const { error } = await client.from('photos').delete().in('id', photoIds);
    if (error) throw new Error(`Delete photos failed: ${error.message}`);
  },

  async inviteParticipantRecord(
    client: SupabaseClient,
    input: { eventId: string; name: string; email: string; role: 'guest' | 'admin'; invitedBy: string }
  ): Promise<string> {
    const { data, error } = await client
      .from('event_invitations')
      .insert({
        event_id: input.eventId,
        name: input.name.trim(),
        email: input.email.trim().toLowerCase(),
        role: input.role,
        invited_by: input.invitedBy,
      })
      .select('id')
      .single();
    if (error) throw new Error(`Invite participant failed: ${error.message}`);
    return String(data.id);
  },

  async updateParticipantRoleRecord(
    client: SupabaseClient,
    memberId: string,
    role: 'guest' | 'admin' | 'studio_staff' | 'studio_admin'
  ): Promise<void> {
    const { error } = await client.from('event_members').update({ role }).eq('id', memberId);
    if (error) throw new Error(`Update role failed: ${error.message}`);
  },

  async createFamilyFaceRecord(
    client: SupabaseClient,
    input: { ownerUserId: string; label: string; relation: string; selfieStorageKey?: string | null }
  ): Promise<string> {
    const { data, error } = await client
      .from('face_profiles')
      .insert({
        owner_user_id: input.ownerUserId,
        label: input.label.trim(),
        relation: input.relation.toLowerCase(),
        is_primary: false,
        selfie_storage_key: input.selfieStorageKey ?? null,
      })
      .select('id')
      .single();
    if (error) throw new Error(`Add family face failed: ${error.message}`);
    return String(data.id);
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
    await client.from('profiles').update({ push_token: token }).eq('id', userId);
  },

  async saveNotificationPrefsRecord(
    client: SupabaseClient,
    userId: string,
    prefs: Record<string, boolean>
  ): Promise<void> {
    const { error } = await client
      .from('profiles')
      .update({ notification_prefs: prefs })
      .eq('id', userId);
    if (error) throw new Error(`Save notification prefs failed: ${error.message}`);
  },

  async toggleFavouriteRecord(
    client: SupabaseClient,
    userId: string,
    photoId: string,
    wasFavourite: boolean
  ): Promise<void> {
    if (wasFavourite) {
      const { error } = await client
        .from('favourites')
        .delete()
        .eq('user_id', userId)
        .eq('photo_id', photoId);
      if (error) throw new Error(`Remove favourite failed: ${error.message}`);
    } else {
      const { error } = await client.from('favourites').upsert(
        {
          user_id: userId,
          photo_id: photoId,
        },
        { onConflict: 'user_id,photo_id' }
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
      .from('photos')
      .update({
        moderation_status: 'approved',
        rejection_reason: null,
        purge_after: null,
        reviewed_by: reviewedBy,
        reviewed_at: reviewedAt,
      })
      .eq('id', photoId);
    if (error) throw new Error(`Approve photo failed: ${error.message}`);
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
      .from('photos')
      .update({
        moderation_status: 'rejected',
        rejection_reason: reason,
        purge_after: purgeAfter,
        reviewed_by: reviewedBy,
        reviewed_at: reviewedAt,
      })
      .eq('id', photoId);
    if (error) throw new Error(`Reject photo failed: ${error.message}`);
  },
};
