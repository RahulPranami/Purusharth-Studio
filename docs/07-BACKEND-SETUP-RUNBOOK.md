# 07 — Backend Setup Runbook (Clerk + Supabase + R2 + NAS Worker)

Follow this when moving from `MockRepository` (Phase 1) to live backend (Phase 2).

## 1. Clerk Setup (Already Created: `app_3O1LuP1Hi5vdJ0alzHoEATumjQy`)
1. Open **Clerk Dashboard → User & authentication**: enable **Email verification code** and **Google** only (keep SMS off to avoid DLT/SMS costs).
2. Open **Clerk Dashboard → Native applications**: turn **Native API ON** (required for `@clerk/expo`).
3. Create a **Webhook** pointing to `https://<your-domain>/api/webhooks/clerk` for `user.created`, `user.updated`, `user.deleted` (keep lazy upsert fallback inside Next.js API routes for local dev!).
4. Copy `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` → `apps/mobile/.env.local` and both `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` + `CLERK_SECRET_KEY` → `apps/web/.env.local`.

## 2. Supabase Setup (Target: Fresh Mumbai `ap-south-1` Project)
1. Create a new Supabase project in **`ap-south-1` (Mumbai)** *(leave paused Seoul project `jddzvxctbrqtpodscnnp` untouched)*.
2. Enable **Clerk Third-Party Auth** in **Supabase Dashboard → Authentication → Sign In / Providers → Add provider → Clerk** using your Clerk domain.
3. Run migrations from `E:\Projects\purusharth-studio`:
   ```powershell
   npx supabase link --project-ref <NEW_MUMBAI_REF>
   npx supabase db push
   ```
4. For local Postgres testing via Docker: `npx supabase start` → applies both migrations + `seed.sql` automatically!

## 3. Cloudflare R2 + Tunnel Setup
1. Create **1 private R2 bucket**: `purusharth-studio-media` (zero egress fees).
2. Add an **R2 lifecycle rule** for `pending/` safety cleanup at 35 days (belt-and-suspenders alongside the `purge_expired` job).
3. On the **Studio PC / Synology NAS**, run **Cloudflare Tunnel (`cloudflared`)** exposing a minimal signed-URL file endpoint (never expose raw SMB/ports to the internet!) that serves originals from `Events/{slug}/...` after validating a short-lived HMAC token from Next.js.

## 4. Studio PC Python Worker (Docker)
One lightweight container polling `public.claim_next_jobs(worker_id, job_types, limit)` using `SUPABASE_SERVICE_ROLE_KEY`:
- **`generate_thumb`:** downloads `pending/...`, writes ~1200px WebP to R2 `events/{event_id}/thumbs/{photo_id}.webp`, runs simple Laplacian blur check (`quality_flag`).
- **`nas_pull`:** downloads original from R2 `pending/...` → saves to NAS `Events/{slug}/{folder}/` → updates `original_location = 'nas_synced'` → deletes R2 `pending/` object.
- **`ai_face_index`:** runs **InsightFace (`buffalo_l` / ArcFace 512-d)** → stores vectors in `face_detections` → cosine similarity match against `face_profiles.embedding` → inserts `face_matches`.
- **`purge_expired`:** daily sweep removing expired `pending/`/`rejected/` blobs from R2 and marking `original_location = 'purged'`.
