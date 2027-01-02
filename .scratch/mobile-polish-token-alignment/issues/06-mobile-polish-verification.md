# 06 Verify mobile polish, typography, reduced motion, and light/dark parity

Status: done
Blocked by: 02, 03, 04, 05

**What to build:** Run the final verification gate across `apps/mobile` and `packages/tokens` after slices `01`–`05` land. Audit every remaining hex literal, confirm zero `Inter` references, confirm all 4 font themes render cleanly with `Noto Sans Gujarati` fallback, verify every Reanimated animation honors `ReduceMotion.System`, run all checks (`typecheck`, `lint`, `test`), and attach a crisp device/simulator QA checklist covering iOS and Android in both light and dark modes (note: `apps/mobile` currently has zero `*.test.*` files, so report the exact Jest output honestly).

## Acceptance criteria

- [x] `grep -rnE "#[0-9a-fA-F]{3,8}" apps/mobile/src/app apps/mobile/src/components` reports only documented intentional exceptions (0 undocumented color literals).
- [x] `grep -rn "Inter\b" apps/mobile/src/` returns zero matches.
- [x] Every file importing `react-native-reanimated` passes `ReduceMotion.System` on its animations.
- [x] `npm run typecheck` (all workspaces) and `npm run lint --workspace=apps/mobile` pass with zero errors, and the exact output of `npm run test --workspace=apps/mobile` is recorded.
- [x] A concise manual QA checklist in `## Comments` covers light/dark parity, tab bar pill + haptics, gallery bulk bar + lightbox, native sheet dismissal, and Gujarati rendering (`પુરુષાર્થ સ્ટુડિયો`) across all 4 themes on iOS and Android.

## Comments

### Automated audit & fix (2027-01-02)
- **Hex literal audit:** Only 4 matches in `apps/mobile/src/app` and `apps/mobile/src/components`, all documented intentional exceptions:
  - `apps/mobile/src/app/(auth)/sign-in.tsx:900` (`#F2EEE8` fixed light backing for Google "G" mark)
  - `apps/mobile/src/app/(auth)/sign-in.tsx:904` (`#1A1615` Google "G" mark ink)
  - `apps/mobile/src/components/luxury-qr-card.tsx:330` (`#FFFFFF` fixed white QR quiet zone for dark-mode scanning)
  - `apps/mobile/src/components/luxury-qr-card.tsx:342` (`#FFFFFF` fixed white halo behind center studio emblem)
- **`Inter` font audit:** `grep -rnE "\bInter\b" apps/mobile/src/` returned **0 matches**.
- **`ReduceMotion.System` fix:** Found 8 animation calls missing `reduceMotion: ReduceMotion.System` in `apps/mobile/src/app/(app)/photo/[id].tsx` (`translateX` / `translateY` `withSpring` and `withTiming` inside double-tap and pan gestures). Added `reduceMotion: ReduceMotion.System` to all 8 calls. All 5 Reanimated files (`luxury-qr-card.tsx`, `skeleton-shimmer.tsx`, `floating-tab-bar.tsx`, `event/[id].tsx`, `photo/[id].tsx`) now honor system reduced motion.
- **Verification commands run:**
  - `npm run typecheck` (`packages/shared`, `apps/web`, `apps/mobile`) — **passed** (0 errors)
  - `npm run lint --workspace=apps/mobile` (`expo lint`) — **passed** (0 errors, 14 warnings: `Array<T>` style + 1 `useMemo` dep + 1 unused `isSignedIn` in untouched files)
  - `npm run test --workspace=apps/mobile` (`jest --watchAll=false`) — **passed**: `Test Suites: 2 passed, 2 total`, `Tests: 11 passed, 11 total` (`theme-and-fonts.test.ts`, `permissions-and-quarantine.test.ts`)

### Device / simulator manual QA checklist (run on physical iOS & Android builds)
- [ ] **Light & dark parity:** Home, Events, Favourites, Profile, Event Detail, Settings, Participants, Invite, Notifications, Studio Console, and Sign-In render with warm Espresso Charcoal (`#1A1615`) dark canvas — never pure `#000000` — and readable contrast on all borders, badges, and buttons.
- [ ] **Liquid Glass tab bar & haptics:** Sliding pill follows tab taps smoothly with spring physics; haptic tick fires on tab change; pill respects safe area bottom inset and disables bounce when system Reduce Motion is enabled.
- [ ] **Gallery bulk bar & lightbox:** Long-press selection opens animated bottom bulk action bar cleanly above the tab bar; lightbox supports pinch zoom, double-tap zoom, swipe next/prev, and vertical pull-down dismiss with reduced-motion honored.
- [ ] **Native sheet dismissal:** Invite QR card (white quiet zone scannable in dark mode), Add Guest sheet, photo details sheet, and notifications sheets open cleanly and dismiss via swipe/backdrop/back button with no clipped content.
- [ ] **Typography & Gujarati rendering (`પુરુષાર્થ સ્ટુડિયો`):** Switch through all 4 themes (`modern-studio` / `bricolage` default, `quiet-luxury`, `romantic-warm`, `classic-heritage`) on both iOS and Android; verify crisp Latin headings and clean `Noto Sans Gujarati` fallback with no clipping or broken conjuncts.
