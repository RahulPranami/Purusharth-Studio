# 01 Restore baseline Playwright E2E smoke suite under `apps/web/e2e/`

Status: pending-verification
Blocked by: none, can start immediately

**What to build:** Create `apps/web/e2e/smoke.spec.ts` (matching the existing `apps/web/playwright.config.ts`) so `npm run test:e2e --workspace=apps/web` executes real browser checks instead of failing on a missing directory. Cover public landing load, British spelling/brand presence, `Event Code` / sign-in navigation, zero console/page errors, and zero horizontal overflow on mobile (`390×844`) and desktop (`1440×900`).

## Acceptance criteria

- [x] `apps/web/e2e/smoke.spec.ts` exists and tests landing render, brand title (`Purusharth Studio`), CTA reachability, zero console/uncaught errors, and zero horizontal overflow on mobile and desktop viewports.
- [x] Avoids hardcoding real credentials or depending on live external Clerk/Supabase production accounts (mock/public routes only for smoke).
- [ ] `npm run test:e2e --workspace=apps/web` runs and passes cleanly (blocked locally: `~/.cache/ms-playwright` Chromium is not installed in this environment).

## Comments

- Created `apps/web/e2e/smoke.spec.ts` covering desktop (`1440×900`) and mobile (`390×844`) smoke checks.
- Verified TypeScript compiles via `npm run typecheck --workspace=apps/web`.
- Run `npx playwright install chromium && npm run test:e2e --workspace=apps/web` once Chromium is installed.
