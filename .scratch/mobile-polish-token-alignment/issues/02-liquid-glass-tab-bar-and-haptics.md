# 02 Upgrade floating Liquid Glass tab bar with spring active pill and haptics

Status: done
Blocked by: 01

**What to build:** Elevate the shared `LiquidGlassSurface` floating pill tab bar to feel genuinely tactile and fluid in both light and dark modes. Install `expo-haptics` via `npx expo install`, add a UI-thread Reanimated 4 sliding active indicator and spring press feedback respecting `ReduceMotion.System`, fire a subtle selection haptic on tab switches, remove the unused `isDark` destructure, and make the auth loading screen in `apps/mobile/src/app/(app)/_layout.tsx` respect dynamic light/dark theme colors.

## Acceptance criteria

- [x] `expo-haptics` is installed via `npx expo install expo-haptics` (SDK 58 compatible) and used for subtle selection feedback when switching to a non-active tab.
- [x] `FloatingTabBar` keeps `LiquidGlassSurface` and renders a Reanimated 4 sliding active pill indicator between `Events`, `Favourites`, and `Profile` with spring press feedback.
- [x] Every added Reanimated transition passes `ReduceMotion.System`.
- [x] `FloatingTabBar` has no unused `isDark` variable and displays crisp contrast on both light (`#F8F6F1`) and dark (`#1A1615`) surfaces.
- [x] `apps/mobile/src/app/(app)/_layout.tsx` loader uses `useTheme()` colors instead of static light-only `colors.canvas`.
- [x] `npm run typecheck --workspace=apps/mobile && npm run lint --workspace=apps/mobile` passes with zero errors.

## Comments

- Installed `expo-haptics` via `npx expo install expo-haptics` (SDK 58 compatible).
- Rebuilt `apps/mobile/src/components/floating-tab-bar.tsx` with `onLayout`-measured slot width, UI-thread Reanimated 4 `withSpring` sliding active pill + press scale (`ReduceMotion.System`), native-guarded `Haptics.selectionAsync()`, and removed unused `isDark`.
- Updated `apps/mobile/src/app/(app)/_layout.tsx` to use `useTheme()` for loader background and `photo/[id]` content background.
- Verified: `npm run verify --workspace=apps/mobile` passed (0 errors; 2 suites, 11 tests passed).
