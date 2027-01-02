# Purusharth Studio — Master Ticket Index

All feature specs and implementation tickets live under `.scratch/<feature-slug>/`. Work through tickets one by one in dependency order; tickets with no open blockers can run in parallel.

> **Locked cross-cutting decisions**
> - **Roles:** Strictly 4 active roles — `Guest` (`event_guest`), `Admin` (`event_admin`), `Studio Staff` (`studio_staff`), `Studio Admin` (`studio_admin`). `Full Access` is dropped across new schema, code, and docs.
> - **Default typography theme:** `modern-studio` / `bricolage` (`Bricolage Grotesque` + `DM Sans`, `Noto Sans Gujarati` fallback; never `Inter`) across both `packages/tokens` and `apps/mobile`.
> - **Colors:** Source of truth is `packages/tokens/src/index.ts` (Rosewood `#8C5851`, Canvas `#F8F6F1`, Espresso Charcoal `#1A1615` — never pure `#000000`).
> - **Mobile tab bar:** Keep & upgrade custom `LiquidGlassSurface` floating pill (Reanimated 4 sliding indicator + springs + `expo-haptics`).
> - **Auth target:** Supabase Auth (`auth.users` UUID + `(select auth.uid())` RLS) replacing Clerk.
> - **Tenancy:** Single studio only (no `studios` / `studio_id`).
> - **Analyzer (`services/analyzer/`):** Inside monorepo (outside `npm` workspaces), Python 3.12 + `uv` + `ruff` + `pytest`, default `INSIGHTFACE_MODEL=buffalo_l` (accuracy-first), `background_jobs` (`SKIP LOCKED`) worker + auth-guarded HTTP API + env/auth-gated `/ui` diagnostics page.

## Feature Packs (33 tickets total)

| Pack | Spec | Tickets | Depends on | Status |
|---|---|---|---|---|
| **Mobile Polish & Token Alignment** | [spec.md](./mobile-polish-token-alignment/spec.md) | 6 (`01`–`06`) | none | done (device QA checklist attached in `06`) |
| **Supabase Unified Schema** | [spec.md](./supabase-unified-schema/spec.md) | 5 (`01`–`05`) | none | rebuilt from scratch ([ADR 0001](../docs/adr/0001-database-v1-schema.md)); pgTAP pending Docker |
| **Auth Migration (Clerk → Supabase)** | [spec.md](./auth-migration-supabase/spec.md) | 5 (`01`–`05`) | `supabase-unified-schema` | **done** (`01`–`04` done; `05` skipped/deferred) |
| **Storage & Analyzer (`services/analyzer/`)** | [spec.md](./storage-and-analyzer-integration/spec.md) | 7 (`01`–`07`) | `04` unblocked; `01`–`03`, `05`–`07` wired by deps | deferred for now |
| **Web Showcase & Console Polish** | [spec.md](./web-showcase-and-console-polish/spec.md) | 6 (`01`–`06`) | `mobile-polish-token-alignment/01` (for `packages/tokens` default) | in progress (`01`–`05` done; `06` Chromium/browser gate open) |
| **CI, Testing & Monitoring** | [spec.md](./ci-testing-and-monitoring/spec.md) | 4 (`01`–`04`) | `03` CI active for JS/E2E (`db`/`analyzer` auto-skip until ready) | in progress (`02`–`04` done; `01` pending Chromium) |

## Ready-to-Start Frontier (no blockers)

1. `mobile-polish-token-alignment/issues/01-align-tokens-and-font-defaults.md` — unblocks both mobile polish (`02`–`05`) AND web polish (`01`–`06`)
2. `supabase-unified-schema/issues/01-unified-v1-schema.md` — unblocks schema RLS, auth migration, analyzer worker, and CI DB job
3. `storage-and-analyzer-integration/issues/04-scaffold-services-analyzer.md` — scaffolds `services/analyzer/` cleanly with `uv` + salvaged core + `StorageBackend`
4. `ci-testing-and-monitoring/issues/01-playwright-e2e-smoke.md` — restores missing `apps/web/e2e/` suite
5. `ci-testing-and-monitoring/issues/02-mobile-jest-baseline.md` — restores missing `apps/mobile/__tests__/` baseline
6. `ci-testing-and-monitoring/issues/04-error-monitoring-abstraction.md` — Sentry SDK ready for Better Stack / GlitchTip DSN

## Recommended Execution Waves

- **Wave 1 (Foundation):** `mobile-polish-token-alignment/01`, `supabase-unified-schema/01`–`05`, `storage-and-analyzer-integration/04`, `ci-testing-and-monitoring/01`–`02`
- **Wave 2 (Core Backend, Analyzer & UI):** `auth-migration-supabase/01`–`05`, `storage-and-analyzer-integration/01`, `05`, `07`, `mobile-polish-token-alignment/02`–`05`, `web-showcase-and-console-polish/01`–`05`
- **Wave 3 (End-to-End Integration & CI):** `storage-and-analyzer-integration/02`, `03`, `06`, `ci-testing-and-monitoring/03`–`04`
- **Wave 4 (Final Verification Gates):** `mobile-polish-token-alignment/06`, `web-showcase-and-console-polish/06`

*(Tooling prerequisites for local full-stack testing: `supabase` CLI, `docker` (for local Postgres / RustFS NAS simulation), and `uv` (Python 3.12) are not currently required until executing DB/Analyzer tickets.)*
