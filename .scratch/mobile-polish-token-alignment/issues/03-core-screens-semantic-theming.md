# 03 Theme core screens with semantic tokens (44 hardcoded hex values)

Status: done
Blocked by: 01

**What to build:** Replace hardcoded hex literals across the core guest/user screens so every surface, button label, placeholder, border, and badge adapts seamlessly to light and dark modes using `ThemeColors`. Scope covers `(tabs)/index.tsx` (10), `(tabs)/favourites.tsx` (6), `(tabs)/profile.tsx` (7), `(auth)/sign-in.tsx` (7), `notifications.tsx` (4), `join-event.tsx` (7), and `luxury-qr-card.tsx` (3) — **44 occurrences** total. Tighten press feedback (`pressed` scale/opacity) and empty/loading states where screens currently feel flat.

## Acceptance criteria

- [x] Zero undocumented hardcoded hex literals remain in `(tabs)/index.tsx`, `(tabs)/favourites.tsx`, `(tabs)/profile.tsx`, `(auth)/sign-in.tsx`, `notifications.tsx`, `join-event.tsx`, or `luxury-qr-card.tsx`.
- [x] Camera/viewfinder and overlay surfaces in `join-event.tsx` use `lightbox*` / `onPrimary` tokens with crisp contrast in both light and dark modes.
- [x] Interactive cards and primary CTAs use `colors.onPrimary` / `colors.lightboxInk` so text stays readable in both light and dark modes.
- [x] Loading/avatar/tile surfaces use semantic `colors.surfaceHigh` (no hardcoded `#EAE5DE` placeholders).
- [x] `npm run typecheck --workspace=apps/mobile && npm run lint --workspace=apps/mobile` passes with zero errors.

## Comments

- Replaced all undocumented hardcoded hexes across `(tabs)/index.tsx`, `(tabs)/favourites.tsx`, `(tabs)/profile.tsx`, `(auth)/sign-in.tsx`, `notifications.tsx`, `join-event.tsx`, and `luxury-qr-card.tsx`.
- Documented intentional contrast exceptions: Google `"G"` mark backing (`#F2EEE8` / `#1A1615` in `sign-in.tsx`) and white QR quiet zone / logo halo (`#FFFFFF` in `luxury-qr-card.tsx`).
- Verified: `npm run verify --workspace=apps/mobile` passed (0 errors; 2 suites, 11 tests passed).
