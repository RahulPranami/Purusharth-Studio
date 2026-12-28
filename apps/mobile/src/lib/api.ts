export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  'https://purusharth-studio-api.purusharth-studio.workers.dev';

async function request<T>(path: string, options: RequestInit = {}, role = 'owner'): Promise<T | null> {
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
        'x-actor-role': role,
        ...(options.headers || {}),
      },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export const cloudApi = {
  bootstrap: () => request<{
    events: Array<Record<string, unknown>>;
    photos: Array<Record<string, unknown>>;
    participants: Array<Record<string, unknown>>;
    favouriteIds: string[];
    notifications: Array<Record<string, unknown>>;
    auditLogs: Array<Record<string, unknown>>;
    policies: Record<string, boolean>;
  }>('/api/bootstrap'),
  joinEvent: (code: string) =>
    request('/api/events/join', { method: 'POST', body: JSON.stringify({ code }) }),
  updateEvent: (id: string, patch: Record<string, unknown>, role: string) =>
    request(`/api/events/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }, role),
  uploadPhoto: (payload: { eventId: string; caption: string; category: string }, role: string) =>
    request('/api/photos', { method: 'POST', body: JSON.stringify(payload) }, role),
  approvePhoto: (id: string, role: string) =>
    request(`/api/photos/${id}/approve`, { method: 'POST' }, role),
  batchApprove: (role: string) =>
    request('/api/photos/batch-approve', { method: 'POST' }, role),
  rejectPhoto: (id: string, reason: string, role: string) =>
    request(`/api/photos/${id}/reject`, { method: 'POST', body: JSON.stringify({ reason }) }, role),
  deletePhoto: (id: string, role: string) =>
    request(`/api/photos/${id}`, { method: 'DELETE' }, role),
  toggleFavourite: (photoId: string) =>
    request('/api/favourites/toggle', { method: 'POST', body: JSON.stringify({ photoId }) }),
  markAllNotificationsRead: () =>
    request('/api/notifications/read-all', { method: 'POST' }),
  addParticipant: (payload: { eventId: string; name: string; email: string; role: string }, actorRole: string) =>
    request('/api/participants', { method: 'POST', body: JSON.stringify(payload) }, actorRole),
  patchParticipant: (id: string, patch: Record<string, unknown>, actorRole: string) =>
    request(`/api/participants/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }, actorRole),
  updatePolicies: (patch: Record<string, boolean>, actorRole: string) =>
    request('/api/policies', { method: 'PATCH', body: JSON.stringify(patch) }, actorRole),
};
