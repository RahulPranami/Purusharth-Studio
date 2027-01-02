# Auth Migration (Clerk → Supabase Auth) — Spec

**Status:** blocked (by `supabase-unified-schema`)  
**Owner scope:** `apps/web`, `apps/mobile`, `supabase/functions/`, `AGENTS.md`  
**Skills:** `supabase`, `vercel-react-best-practices`, `expo-overview`, `expo-data-fetching`

## Outcome

Clerk is currently imported in **11 files in `apps/web/src/`** and **13 files in `apps/mobile/src/`** (plus `@clerk/nextjs`, `@clerk/expo`, and the `@clerk/expo` plugin in `apps/mobile/app.json`). Removing Clerk consolidates auth, sessions, and Postgres RLS onto **Supabase Auth** (`auth.users` UUID) with **Email OTP + Google SSO** at launch, and keeps India **Phone OTP** ready via a future `Send SMS Hook` → **MSG91** Edge Function once TRAI DLT registration completes.

### Acceptance criteria (feature-level)
1. Zero `@clerk/` imports, packages, plugins, or env vars remain anywhere in `apps/web`, `apps/mobile`, or `packages/`.
2. Web supports Email OTP + Google SSO via `@supabase/supabase-js` + `@supabase/ssr` with secure server-side cookie handling in `apps/web/src/proxy.ts`.
3. Mobile supports Email OTP + Google SSO via `@supabase/supabase-js` + `expo-secure-store` session persistence and clean sign-out / token refresh.
4. `profiles.phone` stores normalized E.164 phone numbers (`+91...`) when supplied, and the MSG91 `Send SMS Hook` contract is documented without requiring live SMS credentials yet.
5. No server secrets or `service_role` keys appear in any `NEXT_PUBLIC_*` or `EXPO_PUBLIC_*` variable.

## Decisions

| Question | Choice | Decided by / when |
|---|---|---|
| Launch auth methods | Email OTP + Google SSO | Master Plan, locked |
| Phone OTP timing | Post-launch via `Send SMS Hook` → MSG91 after TRAI DLT | Master Plan, locked |
| Session storage (web) | `@supabase/ssr` HTTP-only cookies | Best practice for Next.js 16 App Router |
| Session storage (mobile) | `expo-secure-store` adapter (chunked if >2048 bytes) | Expo SDK 58 / Supabase RN guidance |

## Slices

| # | File | Title | Blocked by |
|---|---|---|---|
| 01 | `issues/01-supabase-auth-clients-foundation.md` | Add Supabase Auth clients for web (`@supabase/ssr`) and mobile (`expo-secure-store`) | `supabase-unified-schema/01`, `02`, `04` |
| 02 | `issues/02-migrate-web-off-clerk.md` | Replace Clerk across all 11 files in `apps/web/src/` | `01` |
| 03 | `issues/03-migrate-mobile-off-clerk.md` | Replace Clerk across all 13 files in `apps/mobile/src/` | `01` |
| 04 | `issues/04-remove-clerk-deps-and-update-docs.md` | Uninstall `@clerk/*`, remove plugin/env vars, and update `AGENTS.md` | `02`, `03` |
| 05 | `issues/05-phone-otp-readiness-and-sms-hook-spec.md` | Add E.164 phone normalization and document MSG91 `Send SMS Hook` contract | `02`, `03` |

## Recovery
- Do **not** remove `@clerk/nextjs` or `@clerk/expo` (ticket `04`) until both web (`02`) and mobile (`03`) pass typecheck, lint, tests, and real sign-in/sign-out smoke checks.
