import type { SupabaseClient } from '@supabase/supabase-js';
import { mobileSupabaseData } from '../src/lib/supabase';

describe('Mobile persistence writes', () => {
  it('creates private events on older schemas without publishing them', async () => {
    const insert = jest.fn()
      .mockResolvedValueOnce({ error: { code: 'PGRST204', message: 'Missing is_public column' } })
      .mockResolvedValueOnce({ error: null });
    const upsert = jest.fn().mockResolvedValue({ error: null });
    const client = {
      from: (table: string) => table === 'events' ? { insert } : { upsert },
    } as unknown as SupabaseClient;
    const input = {
      id: 'event-1', slug: 'studio-test', title: 'Studio test',
      eventDate: '2026-12-30', category: 'Wedding', inviteCode: 'TEST01',
      isPublic: false, allowGuestUploads: true, createdBy: 'user-1',
    };
    await mobileSupabaseData.createEventRecord(client, input);
    expect(insert).toHaveBeenCalledTimes(2);
    expect(insert.mock.calls[1][0]).not.toHaveProperty('is_public');
    expect(upsert).toHaveBeenCalledTimes(1);

    insert.mockReset().mockResolvedValue({
      error: { code: 'PGRST204', message: 'Missing is_public column' },
    });
    await expect(mobileSupabaseData.createEventRecord(client, { ...input, isPublic: true }))
      .rejects.toThrow('Create event failed');
    expect(insert).toHaveBeenCalledTimes(1);
  });

  it('saves supported event settings and reports failed updates', async () => {
    const eq = jest.fn().mockResolvedValue({ error: null });
    const update = jest.fn().mockReturnValue({ eq });
    const from = jest.fn().mockReturnValue({ update });
    const client = { from } as unknown as SupabaseClient;
    await mobileSupabaseData.updateEventRecord(client, 'event-1', {
      title: 'Studio event', eventDate: '2026-12-29', allowGuestUploads: false, isPublic: true,
    });
    expect(from).toHaveBeenCalledWith('events');
    expect(update).toHaveBeenCalledWith({
      title: 'Studio event', event_date: '2026-12-29', allow_guest_uploads: false, is_public: true,
    });
    expect(eq).toHaveBeenCalledWith('id', 'event-1');
    eq.mockResolvedValue({ error: { message: 'write failed' } });
    await expect(mobileSupabaseData.updateEventRecord(client, 'event-1', { title: 'Changed' }))
      .rejects.toThrow('Update event failed: write failed');
  });

  it('saves favourites and reports database failures', async () => {
    const upsert = jest.fn().mockResolvedValue({ error: null });
    const from = jest.fn().mockReturnValue({ upsert });
    const client = { from } as unknown as SupabaseClient;
    await mobileSupabaseData.toggleFavouriteRecord(client, 'user-1', 'photo-1', false);
    expect(from).toHaveBeenCalledWith('favourites');
    expect(upsert).toHaveBeenCalledWith(
      { user_id: 'user-1', photo_id: 'photo-1' },
      { onConflict: 'user_id,photo_id' }
    );
    upsert.mockResolvedValue({ error: { message: 'write failed' } });
    await expect(mobileSupabaseData.toggleFavouriteRecord(client, 'user-1', 'photo-1', false))
      .rejects.toThrow('Save favourite failed: write failed');
  });

  it('persists notification read timestamps and propagates failures', async () => {
    const inIds = jest.fn().mockResolvedValue({ error: null });
    const eq = jest.fn().mockReturnValue({ in: inIds });
    const update = jest.fn().mockReturnValue({ eq });
    const from = jest.fn().mockReturnValue({ update });
    const client = { from } as unknown as SupabaseClient;
    await mobileSupabaseData.markNotificationsRead(client, 'user-1', ['notification-1']);
    expect(from).toHaveBeenCalledWith('notifications');
    expect(update).toHaveBeenCalledWith({ read_at: expect.any(String) });
    expect(eq).toHaveBeenCalledWith('user_id', 'user-1');
    expect(inIds).toHaveBeenCalledWith('id', ['notification-1']);
    inIds.mockResolvedValue({ error: { message: 'write failed' } });
    await expect(mobileSupabaseData.markNotificationsRead(client, 'user-1', ['notification-1']))
      .rejects.toThrow('Update notifications failed: write failed');
  });
});
