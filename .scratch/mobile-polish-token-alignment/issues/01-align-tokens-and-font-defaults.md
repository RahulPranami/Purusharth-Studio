# 01 Align mobile semantic tokens & typography defaults

Status: done
Blocked by: none, can start immediately

**What to build:** Make `@purusharth/tokens` and `apps/mobile` share one source of truth for default typography and semantic light/dark color roles so screens can stop hardcoding hex values. Update the default typography theme in `packages/tokens` to `modern-studio` (`Bricolage Grotesque` + `DM Sans`) to match mobile, extend `ThemeColors` with the missing semantic roles (`onPrimary`, `lightboxBg`, `lightboxSurface`, `lightboxBorder`, `lightboxInk`, `lightboxInkMuted`, `placeholder`, `onDarkAccent`), strip `Inter` and `Spline Sans` from `apps/mobile/src/global.css`, audit unused Google font dependencies (`bodoni-moda`, `plus-jakarta-sans`), and keep root `AGENTS.md` Typography line truthful.

## Acceptance criteria

- [x] `DEFAULT_TYPOGRAPHY_THEME_ID` in `packages/tokens` equals `"modern-studio"` (`Bricolage Grotesque` + `DM Sans`), matching `apps/mobile`'s default font theme.
- [x] `ThemeColors.light` and `ThemeColors.dark` expose `onPrimary`, `lightboxBg`, `lightboxSurface`, `lightboxBorder`, `lightboxInk`, `lightboxInkMuted`, `placeholder`, and `onDarkAccent` (sourcing shared values from `@purusharth/tokens` instead of duplicating literals).
- [x] `apps/mobile/src/global.css` no longer references `Inter` or `Spline Sans`.
- [x] Unused `@expo-google-fonts/bodoni-moda` and `@expo-google-fonts/plus-jakarta-sans` entries in `apps/mobile/package.json` are removed (zero imports across the repo).
- [x] Root `AGENTS.md` Typography note reflects the reconciled cross-platform default (no stale "default differs by platform" text).
- [x] `npm run typecheck` (all workspaces) and `npm run lint --workspace=apps/mobile` pass with zero errors.

## Comments

- Added `darkColors` plus `onPrimary`, `placeholder`, `onDarkAccent` to `packages/tokens/src/index.ts` and updated `DEFAULT_TYPOGRAPHY_THEME_ID` to `"modern-studio"`.
- Wired `apps/mobile/src/constants/theme.ts` directly to `colors` and `darkColors` from `@purusharth/tokens` (including `Shadows` using `colors.ink`).
- Removed `Spline Sans` and `Inter` from `apps/mobile/src/global.css`.
- Removed unused `@expo-google-fonts/bodoni-moda` and `@expo-google-fonts/plus-jakarta-sans` from `apps/mobile/package.json` (run `npm install` when updating lockfile).
- Fixed pre-existing `import/namespace` lint errors in `apps/mobile/src/lib/notifications.ts` by switching to named imports from `expo-notifications`.
- Verified: `npm run typecheck` passed (0 errors across `packages/shared`, `apps/web`, `apps/mobile`); `npm run lint --workspace=apps/mobile` exited 0 (0 errors, 17 pre-existing warnings).
