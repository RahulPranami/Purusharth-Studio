import type { ServicePackage } from "@purusharth/shared";

export interface DbPublicEventRow {
  id: string;
  slug: string;
  event_code: string;
  title: string;
  category: string;
  event_date: string | null;
  cover_media_id: string | null;
  allow_guest_uploads: boolean;
  is_public: boolean;
  featured_order: number | null;
}

export interface DbMediaRow {
  id: string;
  event_id: string;
  folder_id: string | null;
  media_type: "photo" | "video";
  object_key: string | null;
  thumb_key: string | null;
  external_url: string | null;
  mime_type: string | null;
  size_bytes: number;
  caption: string;
  captured_at: string | null;
  uploaded_by: string | null;
  moderation_status: "pending" | "approved" | "rejected";
  rejection_reason: string | null;
  counts_toward_user_quota: boolean;
  created_at: string;
}

export interface DbServicePackageRow {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  base_price_paise: number;
  currency: string;
  deliverables: unknown;
  is_active: boolean;
  sort_order: number;
}

export function getWebSupabaseConfig(): { url: string; anonKey: string } | null {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim().replace(/\/+$/, "");
  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "").trim();
  if (!url || !anonKey) return null;
  return { url, anonKey };
}

export function isWebSupabaseConfigured(): boolean {
  return getWebSupabaseConfig() !== null;
}

function buildMediaUrl(keyOrUrl: string | null | undefined): string {
  if (!keyOrUrl) return "";
  if (/^https?:\/\//i.test(keyOrUrl)) return keyOrUrl;
  const base = (process.env.NEXT_PUBLIC_R2_PUBLIC_URL ?? "").trim().replace(/\/+$/, "");
  if (!base) return "";
  return `${base}/${keyOrUrl.replace(/^\/+/, "")}`;
}

async function restGet<T>(path: string): Promise<T[] | null> {
  const cfg = getWebSupabaseConfig();
  if (!cfg) return null;
  try {
    const res = await fetch(`${cfg.url}/rest/v1/${path}`, {
      method: "GET",
      headers: {
        apikey: cfg.anonKey,
        Authorization: `Bearer ${cfg.anonKey}`,
        Accept: "application/json",
      },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as T[];
    return Array.isArray(data) ? data : [];
  } catch {
    return null;
  }
}

export async function fetchPublicEventsFromDb(): Promise<DbPublicEventRow[] | null> {
  return restGet<DbPublicEventRow>(
    "events?select=id,slug,event_code,title,category,event_date,cover_media_id,allow_guest_uploads,is_public,featured_order&is_public=eq.true&deleted_at=is.null&order=featured_order.asc.nullslast,event_date.desc"
  );
}

export async function fetchApprovedMediaFromDb(eventId?: string): Promise<DbMediaRow[] | null> {
  const eventFilter = eventId ? `&event_id=eq.${encodeURIComponent(eventId)}` : "";
  return restGet<DbMediaRow>(
    `media?select=id,event_id,folder_id,media_type,object_key,thumb_key,external_url,mime_type,size_bytes,caption,captured_at,uploaded_by,moderation_status,rejection_reason,counts_toward_user_quota,created_at&moderation_status=eq.approved&deleted_at=is.null${eventFilter}&order=sort_order.asc,created_at.desc`
  );
}

export async function fetchActiveServicePackagesFromDb(): Promise<ServicePackage[] | null> {
  const rows = await restGet<DbServicePackageRow>(
    "service_packages?select=id,slug,name,category,description,base_price_paise,currency,deliverables,is_active,sort_order&is_active=eq.true&order=sort_order.asc"
  );
  if (!rows) return null;
  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category,
    description: row.description,
    basePricePaise: Number(row.base_price_paise ?? 0),
    currency: row.currency || "INR",
    deliverables: Array.isArray(row.deliverables) ? row.deliverables.map(String) : [],
    isActive: Boolean(row.is_active),
    sortOrder: Number(row.sort_order ?? 0),
  }));
}

export async function submitInquiryToDb(payload: {
  full_name: string;
  email?: string | null;
  phone: string;
  event_type: string;
  event_start_date?: string | null;
  city?: string | null;
  package_id?: string | null;
  message?: string | null;
}): Promise<{ ok: boolean; error?: string }> {
  const cfg = getWebSupabaseConfig();
  if (!cfg) {
    return { ok: false, error: "Database is not configured yet. Please reach us directly by phone or email." };
  }
  try {
    const res = await fetch(`${cfg.url}/rest/v1/inquiries`, {
      method: "POST",
      headers: {
        apikey: cfg.anonKey,
        Authorization: `Bearer ${cfg.anonKey}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify({ ...payload, status: "new", source: "website" }),
    });
    if (!res.ok) {
      return { ok: false, error: "Could not submit your inquiry. Please try again." };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Network error while submitting your inquiry." };
  }
}

export { buildMediaUrl };
