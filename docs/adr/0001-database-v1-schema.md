# ADR 0001: Purusharth Studio v1 Database Schema

- **Status:** Accepted
- **Date:** 2027-01-02
- **Scope:** `supabase/`, `packages/shared/`, `apps/web/`, `apps/mobile/`

## Context

Purusharth Studio previously carried legacy Clerk Third-Party Auth SQL (`text` IDs, `current_clerk_user_id()`, legacy `'full'`/`'staff'` enums) alongside hardcoded mock arrays across `packages/shared`, `apps/web`, and `apps/mobile`. We rebuilt the Postgres 17 schema from scratch before production launch.

## Decisions

1. **Identity & Auth:** Native Supabase Auth `auth.users(id)` UUIDs with `(select auth.uid())` in RLS. Zero Clerk references in the database.
2. **Tenancy:** Single studio only (no `studios` table or `studio_id` column).
3. **Locked 4-role model with per-event scoping:**
   - `public.studio_members` holds global roles: `studio_admin` | `studio_staff`.
   - `public.event_members` holds per-event roles: `event_admin` | `event_guest` (a user can be `event_admin` on one event and `event_guest` on another).
4. **Public showcase:** No separate `portfolio_items` or YouTube table. Public showcase work consists solely of `public.events` marked `is_public = true` by `studio_admin` or `studio_staff`, holding local photos and videos.
5. **Event creation & access:** Any signed-in user can create an event and automatically becomes its `event_admin` (via trigger). `events.event_code` lets signed-in users join as `event_guest`. `event_invites` supports expiring/capped invite tokens for `event_guest` or `event_admin`.
6. **Event hierarchy & media:** 1-level `event_folders` (ceremonies). Storage-agnostic `public.media` supports both `photo` and `video` with nullable `storage_provider`, `object_key`, `thumb_key`, `external_url`, dimensions, duration, and SHA-256 checksum.
7. **Quarantine & quota invariants:** Guest uploads default to `moderation_status = 'pending'` and `counts_toward_user_quota = true`. Both `event_admin` (for their event) and `studio_staff`/`studio_admin` can approve/reject. Guard triggers block privilege escalation on `events.is_public`, `events.featured_order`, `media.moderation_status`, and `media.counts_toward_user_quota`.
8. **Full CRM in v1:** `service_packages` (active rows public-read), `inquiries` (public insert, studio triage, optional client read), `quotes` (with unguessable `share_token` + `quote_items`), `bookings` (date range + linked `event_id`), and `payments` ledger — all monetary amounts in integer paise (`bigint`, `INR`).
9. **Deletion & audit:** Soft delete (`deleted_at`) on `events`, `event_folders`, `media`, `quotes`, and `bookings`; `expires_at` / `purge_after` on `media`; append-only `audit_logs` enforced by trigger blocking `UPDATE` and `DELETE`.
10. **Notifications:** `notifications`, `push_tokens` (per device/platform), and `notification_preferences`.
11. **Security Definer isolation:** Internal RLS predicates live in the non-exposed `private` schema with `SET search_path = ''`. Public RPCs (`join_event_by_code`, `accept_event_invite`, `get_quote_by_share_token`, `get_user_storage_usage`) explicitly revoke `PUBLIC` execute privileges and validate caller identity inside the function body.

## Deferred (explicitly out of v1)

- Storage provider bindings and NAS/R2 sync state tables
- Face-match / `pgvector` embeddings / `background_jobs` / `memory_telemetry`
- Client album proofing / print selection lists
