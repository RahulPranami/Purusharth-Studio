# Supabase Unified Schema — Spec

**Status:** ready-for-execution  
**Owner scope:** `supabase/`, `packages/shared/`, `supabase/AGENTS.md`, and root `AGENTS.md` (role-label line)  
**Skills:** `supabase`, `supabase-postgres-best-practices`

## Outcome

Today `supabase/` still reflects the legacy **Clerk Third-Party Auth** design:
- `public.current_clerk_user_id()` (`auth.jwt() ->> 'sub'`) instead of native Supabase Auth `(select auth.uid())`.
- `profiles.id` is `text` instead of `uuid references auth.users(id) on delete cascade`.
- `event_role` enum still contains `'full'` and `'staff'`, contradicting the locked 4-role model already used in `packages/shared/src/types.ts` (`Guest`, `Admin`, `Studio Staff`, `Studio Admin`).
- No `studio_members` table (studio permissions are mixed onto `profiles`).
- No `memory_telemetry` table (Analyzer OOM/RSS metrics live in a separate duplicate schema).
- No `supabase/tests/` pgTAP RLS test suite.

### Acceptance criteria (feature-level)
1. One clean, single-studio Postgres 17 schema under `supabase/migrations/` replaces the Clerk-based schema, using `uuid` `auth.users` IDs and strictly 4 active roles (`studio_admin`, `studio_staff`, `event_admin`, `event_guest`).
2. Every RLS policy uses `(select auth.uid())` and `security definer` predicates (`set search_path = public`) with zero recursion and full FK + partial queue indexing.
3. Quarantine (`moderation_status = 'pending'`, `counts_toward_user_quota = true`), append-only `audit_logs`, and `service_role`-only `claim_next_jobs()` invariants are preserved and proven by pgTAP tests.
4. `packages/shared` types, mappers, and mock/synthetic repositories align with the unified UUID / 4-role model.
5. `supabase/AGENTS.md` and root `AGENTS.md` drop stale Clerk / `Full Access` references.

## Approach

Deliver in 5 vertical tickets (`01`–`05`): write the unified v1 schema (`01`), harden RLS/indexes/seed (`02`), prove invariants via pgTAP (`03`), align `packages/shared` (`04`), and update docs/runbook (`05`).

### Core table set
- `studio_policies` (singleton `id = 1`)
- `profiles` (`id uuid pk fk auth.users(id) on delete cascade`, `full_name`, `email`, nullable E.164 `phone`, `avatar_url`, `font_theme`, `storage_quota_bytes`, `status`) + `on_auth_user_created` trigger
- `studio_members` (`user_id uuid pk fk profiles`, `role`: `studio_admin` | `studio_staff`, `auto_approve`, `created_at`)
- `events`, `event_folders`, `event_members` (`role`: `event_admin` | `event_guest`)
- `photos` (with `storage_provider`, `object_key`, `thumb_key`, `original_location`, `size_bytes`, `counts_toward_user_quota`, `moderation_status`, `quality_flag`, `ai_status`, `purge_after`)
- `favourites`, `face_profiles`, `face_detections` (`vector(512)` HNSW cosine index), `face_matches`
- `notifications`, `background_jobs` (`SKIP LOCKED` claim function), `memory_telemetry`, `audit_logs` (append-only trigger)

## Decisions

| Question | Choice | Decided by / when | Evidence / notes |
|---|---|---|---|
| Tenancy | Single studio only (no `studios` / `studio_id`) | Master Plan, locked | Simplifies FKs, queries, and RLS |
| Active roles | Strictly 4: `studio_admin`, `studio_staff`, `event_admin`, `event_guest` | User, 2027-01-02 | Matches `packages/shared/src/types.ts`; drops `Full Access` |
| Auth identity | `auth.users` UUID + `(select auth.uid())` | Master Plan, locked | Removes Clerk Third-Party Auth dependency |
| Schema strategy | Fresh rebuild of v1 migration before production launch | Master Plan, locked | Salvages `pgvector`, `background_jobs`, `audit_logs`, `studio_policies`, quota RPC + adds `memory_telemetry` |

## Boundaries
- Does **not** migrate `apps/web` or `apps/mobile` off Clerk (owned by `auth-migration-supabase`).
- Does **not** build storage adapters or edit the sibling Analyzer repo (owned by `storage-and-analyzer-integration`).
- Local execution of `supabase start` / `supabase db reset` / `supabase test db` requires installing `supabase` CLI + Docker (not currently present on PATH in this environment).

## Slices

| # | File | Title | Blocked by |
|---|---|---|---|
| 01 | `issues/01-unified-v1-schema.md` | Write unified v1 Supabase schema replacing Clerk identity and legacy enums | none |
| 02 | `issues/02-rls-policies-indexes-and-seed.md` | Rewrite RLS policies with `(select auth.uid())`, add hot indexes, and update seed | `01` |
| 03 | `issues/03-pgtap-rls-security-tests.md` | Add pgTAP RLS test suite proving quarantine, role, and append-only audit invariants | `02` |
| 04 | `issues/04-shared-types-and-mappers-sync.md` | Align `packages/shared` types, mappers, and repositories with unified schema | `01` |
| 05 | `issues/05-supabase-docs-and-role-cleanup.md` | Update `supabase/AGENTS.md`, root `AGENTS.md`, and local migration runbook | `02`, `03`, `04` |

## Verification
- Static check: zero occurrences of `current_clerk_user_id` or `event_role` value `'full'` in `supabase/`.
- Database check (once `supabase` CLI + Docker are available): `supabase start && supabase db reset && supabase test db`.
- Monorepo check: `npm run typecheck && npm run test`.

## Recovery
- Keep a git tag or branch copy of the old `20261228000001_initial_schema.sql` / `20261228000002_rls_policies.sql` history before replacing migrations (never rewrite already-applied migrations on a live production project).
