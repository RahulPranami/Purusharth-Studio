# 04 Uninstall `@clerk/*`, remove plugin/env vars, and update `AGENTS.md`

Status: done
Blocked by: 02, 03

**What to build:** Contract step after both web and mobile are cleanly off Clerk: uninstall `@clerk/nextjs` and `@clerk/expo`, remove the `@clerk/expo` plugin from `apps/mobile/app.json`, delete dead Clerk env var references from `.env.example` files, confirm zero `@clerk/` references remain repo-wide, and update root `AGENTS.md` monorepo summary.

## Acceptance criteria

- [ ] `grep -rnE "@clerk/|CLERK_" apps/ packages/ supabase/ AGENTS.md` returns **0** matches (excluding lockfile if regenerated cleanly, and zero matches in `package-lock.json` after `npm install`).
- [ ] `apps/mobile/app.json` no longer lists `@clerk/expo` in `plugins`.
- [ ] Root `AGENTS.md` lists Supabase Auth (`@supabase/supabase-js` / `@supabase/ssr`) instead of Clerk.
- [ ] `npm run verify && npm run lint --workspace=apps/mobile && npm run build --workspace=apps/web` passes cleanly.

## Comments
