# 04 Wire Sentry-compatible error monitoring abstraction

Status: done
Blocked by: none, can start immediately

**What to build:** Add a thin, env-gated error-monitoring abstraction in `apps/web` and `apps/mobile` compatible with any Sentry DSN (e.g. **Better Stack** 100k free exceptions/mo or **GlitchTip**). When no DSN env var is set, it no-ops cleanly in local dev/CI; when configured, it captures unhandled exceptions and tagged domain errors without sending photos, selfies, phone numbers, or tokens (PII scrubbing enabled).

## Acceptance criteria

- [x] Error-reporting wrappers exist for both `apps/web` (`NEXT_PUBLIC_SENTRY_DSN` optional) and `apps/mobile` (`EXPO_PUBLIC_SENTRY_DSN` optional), using a clean typed adapter ready for DSN drop-in.
- [x] Default behaviour with unset DSN is a silent zero-crash no-op (verified by unit test / typecheck).
- [x] PII scrubber strips emails, phone numbers, selfie URLs, and auth headers before reporting events.
- [x] `.env.example` files document the optional DSN variable without committing any real DSN or auth token.
- [x] `npm run typecheck && npm run test --workspace=apps/web && npm run lint --workspace=apps/mobile` passes.

## Comments

- Implemented shared `packages/shared/src/monitoring.ts` (exported via `packages/shared/src/index.ts`) with `isValidSentryDsn`, `scrubPiiString`, `scrubPiiValue`, `scrubMonitoringEvent`, and `createErrorMonitor`.
- Added thin adapters `apps/web/src/lib/monitoring.ts` and `apps/mobile/src/lib/monitoring.ts`.
- Created `apps/web/.env.example` and updated `apps/mobile/.env.example` with optional Sentry DSN variables.
- Added `apps/web/src/lib/__tests__/monitoring.test.ts` (3 Vitest tests passed).
- Verified: `npm run typecheck` (0 errors), `npm run test --workspace=apps/web` (3 passed), `npm run lint --workspace=apps/mobile` (0 errors, 17 pre-existing warnings).
