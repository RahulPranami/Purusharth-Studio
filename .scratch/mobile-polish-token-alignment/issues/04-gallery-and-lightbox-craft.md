# 04 Theme and animate Event Gallery & Lightbox (48 hardcoded hex values)

Status: done
Blocked by: 01

**What to build:** Bring agency-level polish to the app's signature experience — the Event Gallery (`event/[id].tsx`, 26 hardcoded hexes) and dark Lightbox (`photo/[id].tsx`, 22 hardcoded hexes). Replace all **48** hardcoded hex literals with semantic `ThemeColors` tokens (`lightbox*`, `onPrimary`, `onDarkAccent`, `placeholder`), add smooth Reanimated 4 entry/exit and press choreography on the upload FAB, selection checkboxes, and bulk-action `LiquidGlassSurface` bar (honoring `ReduceMotion.System`), and keep Espresso Charcoal `#1A1615` for the dark lightbox (never pure `#000000`).

## Acceptance criteria

- [x] Zero undocumented hardcoded hex literals remain in `apps/mobile/src/app/(app)/event/[id].tsx` or `apps/mobile/src/app/(app)/photo/[id].tsx`.
- [x] Bulk-action bar uses `lightbox*` and `onDarkAccent` tokens instead of hardcoded `#F8F6F1` / `#F2A69D`, with smooth Reanimated `FadeInDown`/`FadeOutDown` transitions honoring `ReduceMotion.System`.
- [x] Upload FAB and selection checkboxes have tactile press/selection feedback and high-contrast active states in both light and dark themes.
- [x] Lightbox background stays Espresso Charcoal (`#1A1615` via `lightboxBg`) with readable overlays and metadata controls.
- [x] `npm run typecheck --workspace=apps/mobile && npm run lint --workspace=apps/mobile` passes with zero errors.

## Comments

- Replaced all 48 hardcoded hexes in `event/[id].tsx` and `photo/[id].tsx` with semantic `ThemeColors` / `darkColors` / `lightbox*` / `onPrimary` / `onDarkAccent` tokens.
- Added Reanimated 4 `FadeInDown`/`FadeOutDown` (`ReduceMotion.System`) to the bulk-action `LiquidGlassSurface` bar and subtle `expo-haptics` feedback on favourite, album pick, bulk actions, and upload FAB press.
- Verified: `grep` reports zero hardcoded hexes in both files; `npm run verify --workspace=apps/mobile` passed (0 errors; 2 suites, 11 tests passed).
