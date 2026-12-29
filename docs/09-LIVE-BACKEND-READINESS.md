# 09 — Slice 8: Live Backend Readiness Plan

> **Status:** Planning & Readiness Gate (no live services modified; no backend cutover executed).  
> **Scope:** Readiness assessment for moving **Purusharth Studio** (`apps/web`, `apps/mobile`, `packages/shared`, `packages/tokens`) from Phase 1 prototype storage (`localStorage` / `IndexedDB` / `SecureStore`) to the locked Phase 2 architecture (**Next.js API + Clerk + Supabase Postgres 17 `pgvector` + Cloudflare R2 + Studio Analyzer & NAS**), while retiring `apps/api` (Cloudflare D1).

---

## 1. Current Web & Mobile Prototype Capabilities (Slices 1–7)

| Capability | Web (`apps/web`) | Mobile (`apps/mobile`) | Persistence (Phase 1) |
| :--- | :--- | :--- | :--- |
| **Shared Foundation (`packages/shared`, `packages/tokens`)** | Types, Zod schemas, 4-role permissions (`Guest`, `Admin`, `Studio Staff`, `Studio Admin`), quota math, Quiet Luxury typography (`Instrument Serif` + `DM Sans`) | Same shared `@purusharth/shared` & `@purusharth/tokens` | Compile-time & unit-tested (`24` Vitest + `15` Jest) |
| **Auth & Public Discovery** | Clerk Email OTP + Google SSO; public portfolio landing (`/`) | Clerk Expo OTP + Google SSO; public portfolio preview | Clerk dev keys; joined events in `localStorage` / `SecureStore` |
| **Join & Notifications** | 6-char `Event Code` validation, `Sample: KANKU9`, unread bell popover, mark-read | `join-event` sheet, `notifications` screen with `By Event` grouping | `ps_joined_events`, `ps_read_notifs` / `SecureStore` |
| **Gallery, Lightbox & Bulk Download** | `All Photos` / `My Photos` / `Favourites` / folder filters, sort, date groups, `#1A1615` lightbox, `JSZip` bulk ZIP (`Original HD` vs `Preview` + `Content-Type` extensions) | Same filters, Reanimated gesture lightbox, `expo-file-system` + `expo-media-library` native save preserving `PNG`/`HEIC`/`JPEG`/`WebP` | `ps_favs`, `ps_album_picks` / `SecureStore` |
| **Sharing, Settings & Participants** | `LuxuryQR`, Copy Link/Code, 4-role invite tabs, Event Settings with cover preview, Participants list (`Active`/`Invited`) | `invite.tsx`, `settings.tsx` with cover preview & `isPublic`, `participants.tsx` with 4-role sheet | `localStorage` / `SecureStore` |
| **Uploads & Moderation Quarantine** | Multi-file picker, previews, count & size, progress & retry, `Submissions` modal; Studio Console `Pending`/`Approved`/`Rejected` + Rejection Reason modal | `File.pickFileAsync` multi-select, `Submissions` modal; Studio Console `Approvals` + Rejection Reason modal | `ps_photos_v1` + **IndexedDB** (`purusharth-studio-media-v1`) on Web; `SecureStore` on Mobile |
| **Face Match & Optional Face Naming** | Selfie onboarding & consent modal, synthetic `My Photos`, `Confirm` / `Not Me`, event-specific face labels, `Family Faces` distinct-face check | Same onboarding & consent modal, `Confirm` / `Not Me`, event-specific face labels, `Save All` | `ps_face_consent_v1`, `ps_face_decisions_v1`, `ps_event_face_labels_v1`, `ps_family_faces_v1` |
| **Studio Console & Storage Reporting** | Live KPIs, Personal Uploads vs Studio Delivery Storage breakdown, Events & Users search/filters, `≥80%` quota warning, Activity History filters | Same `Overview`, `Approvals`, `Events`, `Live Upload`, `Users & Quotas`, `Audit Log` tabs | `ps_participants_v1`, `ps_audit_logs_v1`, `ps_policies_v1` |

---

## 2. Remaining Gaps Before Production

1. **No Live Data Repository (`SupabaseRepository`):** `packages/shared` only implements `MockRepository` for Slice 2; `@supabase/supabase-js` is not installed in `apps/web` or `apps/mobile`.
2. **Legacy `apps/api` (Cloudflare D1) Still Referenced:** `apps/web/src/components/studio-store.tsx` and `apps/mobile/src/lib/api.ts` still issue best-effort `fetch` calls to `purusharth-studio-api.purusharth-studio.workers.dev` with an unverified `x-actor-role` header.
3. **Clerk Webhook & Profile Sync Missing:** `/api/webhooks/clerk` (`user.created`, `user.updated`, `user.deleted`) and lazy profile upsert inside Next.js API routes are not yet built.
4. **Supabase Schema Drift Against Locked Decisions:** `supabase/migrations/20261228000001_initial_schema.sql` and `02_rls_policies.sql` still use legacy `owner_admin` / `full` / `guest_selfie` / `full_access` enums and lack `events.is_public`, `events.cover_url`, `face_match_decisions`, and `event_face_labels`.
5. **No R2 Presigned Upload / Signed Download API:** Next.js route handlers for R2 `PUT` presigned URLs (`pending/`) and `GET` signed preview/original URLs do not exist yet.
6. **No Studio Analyzer / NAS Connector in Repo:** The Python InsightFace worker (`generate_thumb`, `nas_pull`, `ai_face_index`, `purge_expired`) and `cloudflared` NAS proxy are documented in `docs/07-BACKEND-SETUP-RUNBOOK.md` but have no implementation in the repository.
7. **Prototype `demoRole` Switcher Still Active:** Web Profile and Mobile Profile expose a client-side `demoRole` switcher that must be removed or gated behind server-verified `profiles.studio_role` before production.

---

## 3. Service Responsibilities

| Service | Production Responsibility | Boundary / Security Rule |
| :--- | :--- | :--- |
| **Clerk** | Authentication (Email Code OTP + Google SSO), session JWTs (`sub` claim), user lifecycle webhooks (`svix` verified) | Never trust client-supplied role headers (`x-actor-role` retired); Native API enabled for `@clerk/expo`. |
| **Supabase (Postgres 17 + `pgvector`, Mumbai `ap-south-1`)** | System of record for `profiles`, `events`, `event_folders`, `event_members`, `photos`, `favourites`, `face_profiles`, `face_detections`, `face_matches`, `notifications`, `background_jobs`, `audit_logs` | RLS enabled on all tables keyed off `auth.jwt() ->> 'sub'`; `claim_next_jobs` revoked from `anon`/`authenticated`; `audit_logs` append-only trigger. |
| **Cloudflare R2 (`purusharth-studio-media`)** | Private object storage for `pending/{event_id}/{uploader_id}/{photo_id}.{ext}`, `events/{event_id}/thumbs/{photo_id}.webp`, and `selfies/{clerk_user_id}/{face_profile_id}.jpg` | Private bucket only; short-lived presigned `PUT`/`GET` URLs issued by authenticated Next.js API routes; 35-day safety lifecycle on `pending/`. |
| **Studio Analyzer (Studio PC Python Worker)** | Polls `background_jobs` (`SKIP LOCKED` via `service_role`): generates 1200px WebP thumbnails, runs Laplacian blur check, extracts 512-d ArcFace embeddings (InsightFace `buffalo_l`), writes `face_detections` + `face_matches`, runs `purge_expired` | Runs outbound-only against Supabase + R2; never exposes inbound ports; processes `approved` photos only. |
| **Studio NAS + `cloudflared` Tunnel** | Stores full-resolution original HD/RAW files under `Events/{slug}/{folder}/{photo_id}.{ext}` and serves them on explicit Download | Never exposes raw SMB/NAS ports; serves originals strictly through an HMAC-signed `cloudflared` file proxy validated by Next.js API. |

---

## 4. Data Migration & Media Lifecycle Requirements

1. **Prototype-to-Production Boundary:** Browser `localStorage` / `IndexedDB` and Mobile `SecureStore` data are prototype-only and **will not** be migrated; production starts from a clean Mumbai (`ap-south-1`) Supabase database seeded with initial studio policies and real studio events.
2. **Media Lifecycle State Machine:**
   - **Upload:** Guest/Admin upload → R2 `pending/` (`moderation_status = 'pending'`, `original_location = 'r2_pending'`, `counts_toward_user_quota = true`, `purge_after = now() + 30 days`).
   - **Approve:** Studio Staff/Admin approves → `moderation_status = 'approved'`, `purge_after = null`, enqueues `generate_thumb` + `nas_pull` + `ai_face_index`.
   - **NAS Sync Complete:** `nas_pull` copies original to NAS, sets `original_location = 'nas_synced'`, deletes R2 `pending/` object.
   - **Reject / Expire:** `moderation_status = 'rejected'` sets `purge_after = now() + 30 days`; `purge_expired` job deletes R2 object and sets `original_location = 'purged'`.
   - **Archive:** Delivered events auto-archive after `12 months` (`event_archive_after_months = 12`).
3. **Retire `apps/api` (D1):** Remove D1 references from `apps/web` and `apps/mobile` once Next.js `/api/*` + Supabase + R2 endpoints are live.

---

## 5. Analyzer Integration Assessment (Python InsightFace Worker)

- **Readiness Status:** **Not implemented in repo** (architecture specified in `docs/04-DATA-MODEL-AND-API.md` & `docs/07-BACKEND-SETUP-RUNBOOK.md`).
- **Required Deliverables:**
  1. `workers/analyzer/` Python service (Dockerized) with `SUPABASE_SERVICE_ROLE_KEY`, R2 S3 credentials, and InsightFace `buffalo_l` model weights cached locally.
  2. Idempotent job handlers for `generate_thumb`, `nas_pull`, `ai_face_index`, `purge_expired`, `archive_event` with exponential backoff and dead-letter visibility (`attempts >= max_attempts`) in Studio Console.
  3. **Selfie Enrollment Pipeline:** When a user uploads a selfie to R2 `selfies/`, enqueue an embedding job so `face_profiles.embedding` (`vector(512)`) is populated and validated (`isDistinctSelfie` at vector cosine-similarity threshold) before matching.
  4. **Degraded Mode:** If the Studio PC is offline, guest uploads still succeed to R2 `pending/`, and approved photos queue cleanly in `background_jobs` until the worker reconnects.

---

## 6. Backup, Recovery & Operational Ownership

| Component | Backup / Recovery Strategy | Operational Owner |
| :--- | :--- | :--- |
| **Supabase Postgres** | Enable automated daily backups + Point-in-Time Recovery (PITR) on the Mumbai (`ap-south-1`) project; test `pg_dump` / restore drill on staging before launch. | Studio Admin / Engineering |
| **Studio NAS (Originals)** | RAID redundancy on Synology/QNAP + scheduled off-site/cold backup for `Events/{slug}/...` originals. | Dhaval Kakadiya (Studio Admin) |
| **Cloudflare R2** | Thumbnails (`events/{id}/thumbs/`) are reproducible from NAS originals via `generate_thumb` re-enqueue; `pending/` has a 35-day lifecycle rule. | Engineering |
| **Clerk & Secrets** | Store production keys (`CLERK_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, R2 keys, NAS HMAC secret) strictly in Vercel / worker env vaults — never in `NEXT_PUBLIC_*` or `EXPO_PUBLIC_*`. | Engineering |

---

## 7. Performance Targets Requiring Approval

These targets are proposed baselines and require sign-off before load testing:
1. **Gallery First Paint (Web & Mobile):** `< 1.5s` for 100 WebP thumbnails (~1200px wide, cached via R2/CDN).
2. **Presigned Upload Start:** `< 300ms` from file selection submit to R2 `PUT` start.
3. **ZIP Bulk Download (Web):** Support up to `50` photos or `500 MB` per browser-side `JSZip` archive without tab OOM *(larger selections should split into batches or stream server-side — needs decision)*.
4. **AI Face Match Latency:** `< 15s` per 100 newly approved photos on Studio PC GPU (or `< 90s` CPU fallback).

---

## 8. Security Review Blockers & Outstanding Product Decisions

### Mandatory Blockers Requiring Qualified Security Review (Do Not Deploy Live Until Resolved)
1. **Retire Client-Side `demoRole` & Unverified `x-actor-role` Header:** All authorization must derive strictly from Clerk-verified JWT (`auth.jwt() ->> 'sub'`) and server-side `profiles.studio_role` / `event_members.role`.
2. **Update Supabase SQL & RLS for Locked 4-Role Model:** Align `20261228000001_initial_schema.sql` and `02_rls_policies.sql` with `Guest`, `Admin`, `Studio Staff`, `Studio Admin` (removing `full`, `guest_selfie`, `full_access`), add `events.is_public`, and enforce `Admin` photo deletion scope (`Admin` can delete `Guest`-uploaded photos only, never studio originals).
3. **Studio Staff Scoping & Auto-Approve Precedence:** Resolve whether `studio_policies.auto_approve_staff` or `profiles.staff_auto_approve` takes precedence, and enforce assigned-event RLS for `Studio Staff`.
4. **NAS `cloudflared` HMAC Proxy Hardening:** Verify short-lived HMAC token expiry, path traversal prevention (`Events/{slug}/...` allowlist), and rate limiting on original file downloads.
5. **Clerk Webhook Signature Verification:** Enforce `svix` signature verification on `/api/webhooks/clerk` before mutating `profiles`.

### Outstanding Product Decisions (Consent, Retention & Labels)
1. **Biometric Selfie Consent & Retention:** Confirm retention window for `selfies/` and 512-d `pgvector` embeddings after event archival (12 months), and whether withdrawing consent triggers immediate embedding deletion.
2. **Shared vs. Private Event Face Labels:** Confirm whether `event_face_labels` remain private to the user who labelled them or can be shared event-wide by `Admin` / `Studio Staff`.
3. **Bulk Download Cap:** Approve max photo count / ZIP size for Web bulk downloads.

---

## 9. Hydration & IndexedDB Reload Investigation (Resolved)

- **Confirmed Root Cause 1 (Hydration Mismatch):** `StudioStoreProvider` sits in `apps/web/src/app/layout.tsx` above `<Suspense>` boundaries. When its `useEffect` read `ps_photos_v1` from `localStorage` and updated `photos` before a streamed `<Suspense>` child (`EventDetailContent`) finished hydrating, the client rendered `dateLabel = "Today"` against server-rendered `"22 November 2025"` at `apps/web/src/app/events/[id]/page.tsx:700`.
  - **Fix:** Added `useIsHydrated()` (`useSyncExternalStore`) in `apps/web/src/lib/use-is-hydrated.ts` so `EventDetailContent` renders `SEED_PHOTOS` during SSR and initial client hydration, then swaps to `photos` immediately after hydration.
- **Confirmed Root Cause 2 (IndexedDB Reload Timeout):** `syncApi("/api/bootstrap")` in `studio-store.tsx` returned asynchronously ~2s after page load and overwrote `photos` via `setPhotos([...mappedPhotos, ...extraPhotos])`, wiping out locally stored `blobStorageKey` photos (`IDB Reload Photo`).
  - **Fix:** Updated `syncApi("/api/bootstrap")` merge in `studio-store.tsx` to preserve local `blobStorageKey` photos and local joined events.
- **Confirmed Verification:** Added `attachHydrationErrorWatcher` (`pageerror` + `console.error` detection) in `apps/web/e2e/smoke.spec.ts` and ran `npx playwright test --repeat-each=3` (`9/9` passed, `exit:0`).
- **Remaining Hypothesis / Slice 8 Note:** Other routes inside `<Suspense>` (`HomePage`, `FavouritesPage`, `StudioAdminPage`) could encounter the same `useEffect`-before-`<Suspense>` timing if `localStorage` alters initial server-rendered text under slow streaming; Slice 8 `SupabaseRepository` SSR/client alignment eliminates `localStorage` hydration from gallery/event lists.

---

## 10. Physical-Device & Authenticated UI Testing Gaps

1. **Physical Device Native Media Save:** `expo-file-system` + `expo-media-library` (`PNG`, `HEIC`, `JPEG`, `WebP` filename preservation and OS permission prompts) are verified via Jest mocks only; no physical iOS/Android device or EAS dev-client build was tested.
2. **Authenticated Playwright E2E:** Sign-in-gated Web flows (`/events/[id]` upload/sharing/settings/participants, `/favourites`, `/profile`, `/admin`) are verified via isolated `@testing-library/react` + `jsdom` integration tests (`24` Vitest tests) rather than live Clerk-authenticated Playwright E2E. A Clerk test-user fixture is needed for staging E2E.

---

## 11. Proposed Rollout Milestones & Rollback Considerations

| Milestone | Scope | Rollback Strategy |
| :--- | :--- | :--- |
| **M1 — Schema & Auth Cutover** | Finalize SQL migrations (4 roles, `is_public`, RLS), deploy Clerk webhook + Next.js API routes against staging Supabase (Mumbai). | Keep `MockRepository` feature flag (`NEXT_PUBLIC_USE_MOCK=true`) for instant UI fallback during staging QA. |
| **M2 — R2 Media & Quarantine** | Wire presigned R2 `PUT` uploads (`pending/`), signed WebP preview `GET` URLs, and Studio Console approval/rejection mutations. | Disable `allow_guest_uploads` globally via `studio_policies` if upload/moderation issues arise. |
| **M3 — Studio Analyzer & NAS** | Deploy Dockerized Python InsightFace worker + `cloudflared` NAS proxy on Studio PC; run `generate_thumb` / `nas_pull` / `ai_face_index` smoke test. | Pause `background_jobs` worker; serve WebP previews from R2 while NAS connector is offline. |
| **M4 — Staging E2E & Mobile EAS** | Run Clerk-authenticated Playwright E2E on Vercel Preview + physical iOS/Android EAS `preview` build test (bulk save, camera QR, push/notifications). | Roll back Vercel deployment to previous alias; roll back OTA via `eas update`. |
| **M5 — Production Launch & Cleanup** | Cut over production Vercel + EAS `production`, retire `apps/api` (D1) worker, remove `demoRole` switcher. | Restore Supabase PITR snapshot if schema/data corruption occurs; re-enable maintenance banner. |
