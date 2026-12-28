# 04 — Locked Backend Architecture, Schema & Storage Flow

## 1. Locked Stack Decisions (From `/grill-me`)
| Layer | Decision |
| :--- | :--- |
| **Auth** | **Clerk** (`Purusharth Studio`, `app_3O1LuP1Hi5vdJ0alzHoEATumjQy`) — **Email Code OTP + Google Sign-In only** (no SMS/DLT cost for now). Synced into `public.profiles` via **webhook + lazy upsert fallback**. |
| **Database** | **Supabase Postgres 17 + `pgvector`** — local SQL migrations live in `supabase/migrations/`. Plan a **fresh Mumbai (`ap-south-1`)** project for production *(do not restore paused Seoul project `jddzvxctbrqtpodscnnp`)*. |
| **Hybrid Storage** | **Cloudflare R2** for fast WebP thumbnails, private selfies, and quarantined `pending/` guest uploads. **Studio NAS** (exposed via **Cloudflare Tunnel**) for full-resolution originals. |
| **AI Face Matching** | **Self-hosted Python InsightFace worker** (Docker on Studio PC/GPU) polling `public.background_jobs` (`SKIP LOCKED`) → writes 512-d ArcFace embeddings into `pgvector`. |
| **Retention** | Pending / rejected uploads purged after **30 days**. Delivered events auto-archive after **12 months**. |

## 2. Exact Storage Prefix Contract
```text
Cloudflare R2 (zero egress, globally fast):
  pending/{event_id}/{uploader_id}/{photo_id}.{ext}   # Quarantined — signed admin/uploader URLs only
  events/{event_id}/thumbs/{photo_id}.webp            # ~1200px gallery preview
  selfies/{clerk_user_id}/{face_profile_id}.jpg       # Private face enrollment image

Studio NAS (served only via signed Cloudflare Tunnel proxy):
  Events/{slug}/{folder}/{photo_id}.{ext}             # Original HD / RAW archive
```

## 3. Moderation Quarantine Flow (Hybrid R2 + NAS)
1. **Guest / Full Access Upload:** App requests a presigned R2 `PUT` URL from Next.js API → uploads straight to `pending/{event_id}/{uploader_id}/{photo_id}.{ext}` → DB row saved with `moderation_status = 'pending'`, `original_location = 'r2_pending'`, `counts_toward_user_quota = true`, `purge_after = now() + 30 days`. *(Works even if Studio PC / NAS is offline!)*
2. **Admin Clicks `Approve`:**
   - DB updates `moderation_status = 'approved'`, `reviewed_by`, `reviewed_at`, `purge_after = null`, `ai_status = 'queued'`.
   - Enqueues `generate_thumb` (creates R2 WebP preview), `nas_pull` (Studio PC pulls original to NAS and marks `original_location = 'nas_synced'`, then removes R2 `pending/` copy), and `ai_face_index` (InsightFace extracts 512-d vectors → `face_detections` + `face_matches`).
   - Writes immutable `audit_logs` entry + inserts `notifications`.
3. **Admin Clicks `Reject`:**
   - DB updates `moderation_status = 'rejected'`, `rejection_reason`, `purge_after = now() + 30 days`, writes `audit_logs` entry. Never indexed, never visible in galleries, purged automatically by `purge_expired` job.

## 4. Tables Created in `supabase/migrations/20261228000001_initial_schema.sql`
- `studio_policies` *(singleton)* · `profiles` *(Clerk `id TEXT PK`, `font_theme`)* · `events` · `event_folders` · `event_members`
- `photos` *(hybrid paths, quarantine, quota flag, quality flag, AI state)* · `favourites`
- `face_profiles` + `face_detections` + `face_matches` *(`pgvector` 512-d HNSW indexes)*
- `notifications` · `background_jobs` *(`claim_next_jobs` RPC)* · `audit_logs` *(immutable append-only trigger)*
- `get_user_quota_usage_bytes(p_user_id)` RPC — counts **only** personal uploads (`counts_toward_user_quota = true` AND `moderation_status in ('pending', 'approved')`).

## 5. Security & RLS Summary (`20261228000002_rls_policies.sql`)
- Every table has RLS enabled, keyed off Clerk's verified JWT (`auth.jwt() ->> 'sub'`).
- `guest` reads `approved` photos only if inside a `Highlights` folder OR matched via `face_matches` to their own `face_profiles`.
- `staff` moderates assigned events only; cannot edit `studio_policies`, change staff roles, or delete events.
- `owner_admin` has full Studio Console visibility.
- `audit_logs` blocks `UPDATE` and `DELETE` via trigger.
- `claim_next_jobs` is revoked from `anon`/`authenticated` (worker uses `service_role` only).
