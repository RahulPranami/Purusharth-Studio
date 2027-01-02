# 03 Replace Clerk across all 13 files in `apps/mobile/src/`

Status: done
Blocked by: 01

**What to build:** Migrate every Clerk usage inside `apps/mobile/src/` (13 files) to Supabase Auth with `expo-secure-store` persistence: root `_layout.tsx`, `(app)/_layout.tsx` (also fix the unused `isSignedIn` guard so unauthenticated users redirect cleanly to `(auth)/sign-in`), `(auth)/sign-in.tsx`, `sso-callback.tsx`, `studio-context.tsx`, `floating-tab-bar.tsx`, and remaining screens. Support **Email OTP** and **Google SSO** via `expo-web-browser` / `expo-auth-session` with the `purusharth://` scheme.

## Acceptance criteria

- [ ] `grep -rn "@clerk/" apps/mobile/src` returns **0** matches.
- [ ] Root `_layout.tsx` no longer throws on missing `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` or wraps the tree in `ClerkProvider`.
- [ ] `(app)/_layout.tsx` redirects unauthenticated sessions cleanly to `(auth)/sign-in` while preserving session restore on cold start.
- [ ] Email OTP flow (enter email → enter OTP code) and Google OAuth redirect (`purusharth://sso-callback`) complete end-to-end without silent stalls, plus clean sign-out clears SecureStore.
- [ ] `npm run typecheck --workspace=apps/mobile && npm run lint --workspace=apps/mobile` passes with zero errors.

## Comments
