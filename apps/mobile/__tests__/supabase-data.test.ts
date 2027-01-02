import type { SupabaseClient } from '@supabase/supabase-js';
import { mobileSupabaseData } from '../src/lib/supabase';

function makeQueryMock(result: { data?: unknown; error?: { message: string } | null }) {
  const chain: Record<string, unknown> = {
    select: () => chain,
    order: () => chain,
    eq: () => chain,
    limit: () => chain,
    maybeSingle: async () => ({ data: result.data ?? null, error: result.error ?? null }),
    then: (resolve: (val: unknown) => void) =>
      resolve({ data: result.data ?? [], error: result.error ?? null }),
  };
  return chain;
}

function makeClient(rows: Record<string, unknown[]>): SupabaseClient {
  return {
    from: (table: string) => makeQueryMock({ data: rows[table] ?? [] }),
  } as unknown as SupabaseClient;
}

describe('Mobile Supabase Data Layer', () => {
  it('returns empty arrays when Supabase has zero records (no mock fallback)', async () => {
    const emptyClient = {
      from: () => makeQueryMock({ data: null, error: null }),
    } as unknown as SupabaseClient;

    const payload = await mobileSupabaseData.loadBootstrap(emptyClient, 'user_1');
    expect(payload.events).toEqual([]);
    expect(payload.photos).toEqual([]);
    expect(payload.favouriteIds).toEqual([]);
    expect(payload.notifications).toEqual([]);
    expect(payload.auditLogs).toEqual([]);
  });

  it('maps real Supabase event, photo, and favourite rows with database counts', async () => {
    const client = {
      from: (table: string) => {
        if (table === 'events') {
          return makeQueryMock({
            data: [
              {
                id: 'evt-real-1',
                title: 'Real Studio Test',
                invite_code: 'REAL01',
                event_date: '2026-12-29',
                category: 'Wedding',
                allow_guest_uploads: true,
                is_public: true,
                created_at: '2026-12-29T10:00:00Z',
                updated_at: '2026-12-29T10:00:00Z',
              },
            ],
          });
        }
        if (table === 'photos') {
          return makeQueryMock({
            data: [
              {
                id: 'ph-real-1',
                event_id: 'evt-real-1',
                uploaded_by: 'user_1',
                filename: 'mandap.jpg',
                file_size_bytes: 33031,
                storage_key_pending: 'events/evt-real-1/mandap.jpg',
                storage_key_thumb: null,
                original_location: 'r2_pending',
                moderation_status: 'approved',
                counts_toward_user_quota: false,
                created_at: '2026-12-29T10:05:00Z',
              },
            ],
          });
        }
        if (table === 'favourites') {
          return makeQueryMock({ data: [{ photo_id: 'ph-real-1', is_album_pick: false }] });
        }
        return makeQueryMock({ data: null, error: null });
      },
    } as unknown as SupabaseClient;

    const payload = await mobileSupabaseData.loadBootstrap(client, 'user_1');
    expect(payload.events).toHaveLength(1);
    expect(payload.events[0].photoCount).toBe(1);
    expect(payload.events[0].title).toBe('Real Studio Test');
    expect(payload.photos[0].url).toBe(
      'https://purusharth-studio.rahulpranami.in/events/evt-real-1/mandap.jpg'
    );
    expect(payload.favouriteIds).toEqual(['ph-real-1']);
  });

  it('throws clear error on Supabase query failure', async () => {
    const failingClient = {
      from: () => makeQueryMock({ error: { message: 'relation "public.events" does not exist' } }),
    } as unknown as SupabaseClient;

    await expect(mobileSupabaseData.loadBootstrap(failingClient, 'user_1')).rejects.toThrow(
      'relation "public.events" does not exist'
    );
  });

  it('creates an event with uppercase invite_code, adds creator as admin, and throws on error', async () => {
    const ops: Array<{ op: string; table: string; payload: unknown }> = [];
    const client = {
      from: (table: string) => ({
        insert: async (payload: unknown) => {
          ops.push({ op: 'insert', table, payload });
          return { error: null };
        },
        upsert: async (payload: unknown) => {
          ops.push({ op: 'upsert', table, payload });
          return { error: null };
        },
      }),
    } as unknown as SupabaseClient;

    await mobileSupabaseData.createEventRecord(client, {
      id: 'evt-new-1',
      slug: 'rajkot-test-1234',
      title: 'Rajkot Test',
      eventDate: '2026-12-29',
      category: 'Wedding',
      inviteCode: 'rk99aa',
      isPublic: false,
      allowGuestUploads: true,
      createdBy: 'user_admin_1',
    });

    expect(ops).toHaveLength(2);
    expect(ops[0]).toEqual({
      op: 'insert',
      table: 'events',
      payload: {
        id: 'evt-new-1',
        slug: 'rajkot-test-1234',
        title: 'Rajkot Test',
        event_date: '2026-12-29',
        category: 'Wedding',
        invite_code: 'RK99AA',
        is_public: false,
        allow_guest_uploads: true,
        created_by: 'user_admin_1',
      },
    });
    expect(ops[1]).toEqual({
      op: 'upsert',
      table: 'event_members',
      payload: {
        event_id: 'evt-new-1',
        user_id: 'user_admin_1',
        role: 'admin',
      },
    });

    const failingClient = {
      from: () => ({
        insert: async () => ({ error: { message: 'duplicate key' } }),
      }),
    } as unknown as SupabaseClient;

    await expect(
      mobileSupabaseData.createEventRecord(failingClient, {
        id: 'evt-new-1',
        slug: 'rajkot-test-1234',
        title: 'Rajkot Test',
        eventDate: '2026-12-29',
        category: 'Wedding',
        inviteCode: 'RK99AA',
        isPublic: false,
        allowGuestUploads: true,
        createdBy: 'user_admin_1',
      })
    ).rejects.toThrow('Create event failed: duplicate key');
  });

  it('updates only existing event columns, handles save failures, and reloads mapped settings', async () => {
    const updates: Array<{ table: string; payload: unknown; col: string; val: string }> = [];
    const okClient = {
      from: (table: string) => ({
        update: (payload: unknown) => ({
          eq: async (col: string, val: string) => {
            updates.push({ table, payload, col, val });
            return { error: null };
          },
        }),
      }),
    } as unknown as SupabaseClient;

    await mobileSupabaseData.updateEventRecord(okClient, 'evt-uuid-1', {
      title: 'Updated Wedding',
      eventDate: '2026-12-30',
      allowGuestUploads: false,
    });

    expect(updates).toEqual([
      {
        table: 'events',
        payload: {
          title: 'Updated Wedding',
          event_date: '2026-12-30',
          allow_guest_uploads: false,
        },
        col: 'id',
        val: 'evt-uuid-1',
      },
    ]);

    const failingClient = {
      from: () => ({
        update: () => ({
          eq: async () => ({ error: { message: 'permission denied for table events' } }),
        }),
      }),
    } as unknown as SupabaseClient;

    await expect(
      mobileSupabaseData.updateEventRecord(failingClient, 'evt-uuid-1', {
        title: 'Should Fail',
      })
    ).rejects.toThrow('Update event failed: permission denied for table events');

    const reloadedClient = makeClient({
      events: [
        {
          id: 'evt-uuid-1',
          title: 'Updated Wedding',
          event_date: '2026-12-30',
          category: 'Wedding',
          invite_code: 'UP1234',
          allow_guest_uploads: false,
          updated_at: '2026-12-30T10:00:00Z',
        },
      ],
      photos: [],
      event_members: [],
      studio_policies: [{ id: 1, auto_approve_staff: true, enforce_upload_limits: false }],
      favourites: [],
      notifications: [],
      audit_logs: [],
    });

    const reloaded = await mobileSupabaseData.loadBootstrap(reloadedClient, 'user_1');
    expect(reloaded.events[0]).toMatchObject({
      id: 'evt-uuid-1',
      title: 'Updated Wedding',
      eventDateIso: '2026-12-30',
      allowGuestUploads: false,
    });
  });
});
