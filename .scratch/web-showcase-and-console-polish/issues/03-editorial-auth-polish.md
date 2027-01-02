# 03 Polish editorial sign-in, sign-up, and callback screens

Status: done
Blocked by: 01

**What to build:** Polish `apps/web/src/components/editorial-auth.tsx` and the auth routes (`sign-in`, `sign-up`, `sso-callback`) so entering the app feels like a seamless continuation of the public landing showcase. Tighten form hierarchy, validation/error feedback, loading states, mobile responsiveness, keyboard focus, and British spelling (`Favourite` / `Favourites`, `Event Code`, `Guest Access`) without changing underlying auth provider logic.

## Acceptance criteria

- [x] Auth layout uses shared editorial typography, asymmetric split framing on desktop, and responsive single-column mobile flow.
- [x] Submitting/loading, invalid credentials, and SSO callback states display calm, on-brand accessible UI (`role="status"` / `aria-live="polite"`, `role="alert"`).
- [x] Every input, button, and password visibility toggle has visible focus states and `44px` (`h-11`/`w-11`) touch targets.
- [x] Zero auth provider logic altered (Supabase migration lives in `auth-migration-supabase`).
- [x] `npm run typecheck --workspace=apps/web && npm run lint --workspace=apps/web && npm run build --workspace=apps/web` passes.

## Comments

- Switched info/error banners in `apps/web/src/components/editorial-auth.tsx` to CSS token variables (`--ps-success-bg`/`--ps-success`, `--ps-danger-bg`/`--ps-danger`) with `role="status"` / `aria-live="polite"` and `role="alert"`, and expanded the password visibility toggle to `44×44px` (`h-11 w-11`).
- Verified: `typecheck`, `lint`, `test`, and `next build` passed cleanly.
