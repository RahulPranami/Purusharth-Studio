# 05 Update `supabase/AGENTS.md`, root `AGENTS.md`, and migration runbook

Status: done
Blocked by: 02, 03, 04

**What to build:** Eliminate stale documentation drift across `supabase/AGENTS.md` and root `AGENTS.md`: replace Clerk Third-Party Auth notes with native Supabase Auth `(select auth.uid())`, remove the `Full Access` label from root `AGENTS.md` (matching the locked 4-role decision), document `supabase start && supabase db reset && supabase test db`, and record how generated TS types flow into `packages/shared`.

## Acceptance criteria

- [x] `supabase/AGENTS.md` documents native `(select auth.uid())` RLS, `studio_members`, `memory_telemetry`, 4 active roles, and `supabase/tests/rls.test.sql` (zero `current_clerk_user_id` mentions).
- [x] Root `AGENTS.md` removes `Full Access` from the Brand & copy labels bullet and states the 4 locked roles clearly.
- [x] Local prerequisite note states that `supabase` CLI + Docker are required to run `supabase start` / `db reset` / `test db`.
- [x] Every path and script named in both `AGENTS.md` files resolves cleanly in the repo.

## Comments

- Updated `supabase/AGENTS.md` and root `AGENTS.md` to reflect native Supabase Auth, the 4 locked roles, `studio_members`, `memory_telemetry`, `supabase/tests/rls.test.sql`, and local CLI+Docker prerequisites.
