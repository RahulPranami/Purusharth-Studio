# 01 Add Supabase Auth clients for web and mobile

Status: done
Blocked by: supabase-unified-schema/01, supabase-unified-schema/02, supabase-unified-schema/04

**What to build:** Install `@supabase/supabase-js` and `@supabase/ssr` in `apps/web` (mobile already has `@supabase/supabase-js`), then create clean auth client modules for both platforms: server/browser/proxy clients on web (`@supabase/ssr` cookies) and a secure session-persisted client on mobile (`expo-secure-store`, chunking safely above SecureStore's 2048-byte limit). Keep Clerk untouched in this ticket so the repo stays green (expand step before migrating call sites).

## Acceptance criteria

- [ ] `@supabase/supabase-js` and `@supabase/ssr` are installed in `apps/web/package.json`.
- [ ] Web exposes browser client, server client, and `proxy.ts`-compatible session refresh helpers using only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (or publishable key — zero service-role keys).
- [ ] Mobile `apps/mobile/src/lib/supabase.ts` persists Supabase Auth sessions via `expo-secure-store` (handling values >2048 bytes safely) with `autoRefreshToken: true` and `detectSessionInUrl: false` on native.
- [ ] `apps/web/.env.example` and `apps/mobile/.env.example` document the required public Supabase env vars without committing secrets.
- [ ] `npm run typecheck` and `npm run test --workspace=apps/web` pass with zero regressions.

## Comments
