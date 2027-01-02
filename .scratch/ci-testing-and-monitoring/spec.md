# CI, Testing & Monitoring — Spec

**Status:** ready-for-execution (`01`, `02`, `04` unblocked; `03` CI DB job waits for `supabase-unified-schema`)  
**Owner scope:** `apps/web/e2e/`, `apps/mobile/__tests__/`, `.github/workflows/`, and web/mobile observability wrappers  
**Skills:** `playwright-skill`, `test-driven-development`, `verification-before-completion`

## Outcome

Three verification gaps exist in this checkout right now:
1. `apps/web/package.json` defines `test:e2e: playwright test`, yet **`apps/web/e2e/` does not exist**.
2. `apps/mobile/package.json` defines `test: jest --watchAll=false`, yet **`apps/mobile/__tests__/` does not exist** (zero `*.test.*` files in `apps/mobile`).
3. No `.github/workflows/ci.yml` exists to catch regressions on PRs, and no error-monitoring wrapper (Sentry SDK → Better Stack / GlitchTip DSN) is wired.

### Acceptance criteria (feature-level)
1. `apps/web/e2e/` contains a passing Playwright smoke suite covering landing, auth gate, gallery navigation, and mobile viewport overflow.
2. `apps/mobile/__tests__/` contains passing Jest tests covering permissions, quotas, token defaults, and phone/storage helpers.
3. `.github/workflows/ci.yml` runs `db-verify` (Supabase reset + pgTAP), `js-verify` (typecheck + lint + test), and `web-e2e` on PRs.
4. Thin observability helpers in `apps/web` and `apps/mobile` forward unhandled errors to a Sentry-compatible DSN when configured via env, and no-op cleanly when unset (zero secrets hardcoded).

## Slices

| # | File | Title | Blocked by |
|---|---|---|---|
| 01 | `issues/01-playwright-e2e-smoke.md` | Restore baseline Playwright E2E smoke suite under `apps/web/e2e/` | none |
| 02 | `issues/02-mobile-jest-baseline.md` | Restore baseline mobile Jest tests under `apps/mobile/__tests__/` | none |
| 03 | `issues/03-github-actions-ci-workflow.md` | Add `.github/workflows/ci.yml` (`db-verify`, `js-verify`, `web-e2e`) | `supabase-unified-schema/03`, `01`, `02` |
| 04 | `issues/04-error-monitoring-abstraction.md` | Wire Sentry-compatible error reporting (Better Stack / GlitchTip DSN) | none |

## Boundaries
- Keep CI free-tier friendly (no paid Supabase PR Preview Branching required).
- Do not commit live Sentry/Better Stack DSNs or auth tokens to the repo.
