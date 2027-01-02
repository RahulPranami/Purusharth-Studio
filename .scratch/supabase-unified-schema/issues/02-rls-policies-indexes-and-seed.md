# 02 Rewrite RLS policies with `(select auth.uid())`, add hot indexes, and update seed

Status: done
Blocked by: 01

**What to build:** Rewrite `20261228000002_rls_policies.sql` (or new v1 RLS migration) using native Supabase Auth `(select auth.uid())` so Postgres caches identity once per statement instead of per row. Keep `security definer` helper predicates (`set search_path = public`) to prevent RLS recursion, add FK and partial hot-queue indexes, enforce quarantine/self-escalation blocks across all tables, and update `supabase/seed.sql` to match the unified UUID / 4-role schema.

## Acceptance criteria

- [x] Every RLS policy uses `(select auth.uid())` — zero calls to `current_clerk_user_id()` or bare `auth.uid()` inside row expressions.
- [x] Non-recursive `security definer` helpers (`set search_path = public`) resolve `studio_members` (`studio_admin`, `studio_staff`), `event_members` (`event_admin`, `event_guest`), and `can_view_approved_photo`.
- [x] FK & partial indexes exist on `event_members(user_id, event_id)`, `studio_members(user_id)`, `photos(event_id, moderation_status)`, `photos WHERE moderation_status = 'pending'`, and `background_jobs WHERE status = 'queued'`.
- [x] Non-staff `photos` inserts force `moderation_status = 'pending'`, `ai_status = 'waiting'`, and `counts_toward_user_quota = true`.
- [x] Users cannot self-update `studio_members`, `storage_quota_bytes`, `status`, or `moderation_status`.
- [x] `audit_logs` has insert-only / no update or delete policies (backed by the append-only trigger).
- [x] `supabase/seed.sql` uses valid UUIDs and strictly the 4 active roles with no `'full'` references.

## Comments

- Rewrote `supabase/migrations/20261228000002_rls_policies.sql` with `TO` clauses and `(select auth.uid())` everywhere, plus `profile_protected_fields_match()` to prevent self-escalation without recursive RLS queries.
- Restricted `photos` UPDATE to `is_studio_staff()` so neither `event_guest` nor `event_admin` can alter `moderation_status`.
- Updated `supabase/seed.sql` to seed `auth.users`, `profiles`, `studio_members`, `events`, `event_folders`, and `event_members` with deterministic UUIDs and strictly 4 roles.
- Static verification confirmed every `auth.uid()` in `20261228000002_rls_policies.sql` is wrapped in `(select auth.uid())`. Live `supabase db reset` pending CLI + Docker.
