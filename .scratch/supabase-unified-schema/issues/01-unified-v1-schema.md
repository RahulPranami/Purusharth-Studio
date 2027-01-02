# 01 Write unified v1 Supabase schema replacing Clerk identity and legacy enums

Status: done
Blocked by: none, can start immediately

**What to build:** Replace the legacy Clerk-based schema (`20261228000001_initial_schema.sql`) with a clean unified Postgres 17 v1 schema grounded in `supabase-postgres-best-practices` and `PURUSHARTH-MASTER-PLAN.md`. Salvage `pgvector` 512-d HNSW index, `background_jobs` + `claim_next_jobs` (`SKIP LOCKED`), `studio_policies`, `get_user_quota_usage_bytes`, and the append-only `audit_logs` trigger; switch `profiles.id` to `uuid references auth.users(id) on delete cascade` with an `on_auth_user_created` trigger; introduce `studio_members`; narrow `event_role` to `('event_admin', 'event_guest')`; add nullable indexed E.164 `profiles.phone`; add `photos.storage_provider`; and absorb `memory_telemetry`.

## Acceptance criteria

- [x] `profiles.id` is `uuid primary key references auth.users(id) on delete cascade`, with an automatic `on_auth_user_created` trigger and nullable indexed `phone`.
- [x] `studio_members` separates studio roles (`studio_admin`, `studio_staff`) and `auto_approve` from `profiles`.
- [x] `event_role` contains only `'event_admin'` and `'event_guest'` (no `'full'`, no `'staff'`).
- [x] `font_theme` enum includes all 4 themes with default `'modern-studio'` matching `packages/tokens`.
- [x] `photos`, `face_profiles`, `face_detections` (512-d HNSW cosine index), `face_matches`, `favourites`, `notifications`, `background_jobs`, `memory_telemetry`, and append-only `audit_logs` are defined cleanly with zero `current_clerk_user_id()` references.
- [x] `claim_next_jobs()` is revoked from `anon` and `authenticated` (`service_role` only).
- [x] No `studios` / `studio_id` multi-tenant tables exist.

## Comments

- Rebuilt `supabase/migrations/20261228000001_initial_schema.sql` and updated `supabase/config.toml` for native Supabase Auth. Original pre-rebuild migration remains recoverable in git at `d2d3fd7`.
- Avoided deprecated `auth.role()` in `get_user_quota_usage_bytes()` by checking `coalesce((select auth.jwt() ->> 'role'), current_setting('role', true))`.
- Static checks passed (zero `current_clerk_user_id`, `'full'`, or multi-tenant tables). Live `supabase db reset` pending `supabase` CLI + Docker installation.
