# 02 Replace Clerk across all 11 files in `apps/web/src/`

Status: done
Blocked by: 01

**What to build:** Migrate every Clerk usage inside `apps/web/src/` (11 files) to Supabase Auth: `sign-in`, `sign-up`, `sso-callback`, `editorial-auth.tsx`, `app-shell.tsx`, `studio-store.tsx`, `proxy.ts`, and any protected route handlers/pages. Support **Email OTP** and **Google SSO**, preserve the signed-out public landing showcase (`app/page.tsx`), and enforce server-side session refresh via `@supabase/ssr` cookies (never trust client-supplied role headers).

## Acceptance criteria

- [ ] `grep -rn "@clerk/" apps/web/src` returns **0** matches.
- [ ] `apps/web/src/proxy.ts` refreshes Supabase sessions cleanly and protects authenticated routes without blocking the public landing page or auth routes.
- [ ] Users can sign in with Email OTP or Google SSO (`sso-callback` exchanges the OAuth code cleanly) and sign out back to the public landing page.
- [ ] `studio-store.tsx` derives active user identity (`uuid`) and role from Supabase session + DB (`profiles`, `studio_members`, `event_members`), never trusting client role headers.
- [ ] `npm run typecheck --workspace=apps/web && npm run lint --workspace=apps/web && npm run test --workspace=apps/web && npm run build --workspace=apps/web` passes.

## Comments
