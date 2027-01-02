# 05 Replace custom Modal sheets and theme management screens (39 hex values)

Status: done
Blocked by: 01, 02

**What to build:** Finish semantic theming across the studio/management screens — `studio-console.tsx` (7), `event/[id]/settings.tsx` (10), `event/[id]/face-match.tsx` (10), `family-faces.tsx` (5), `event/[id]/participants.tsx` (4), and `event/[id]/invite.tsx` (3) — **39 occurrences** total. Check the installed `@expo/ui` (`~58.2.1`) API surface before editing, then migrate grouped bottom sheets (upload/settings/add-guest/consent flows) off raw React Native `<Modal>` toward `@expo/ui` `BottomSheet` or Expo Router `formSheet` (preserving Android/web compatibility), and replace jarring routine `Alert.alert` confirmations (`Saved`, `Approved`) with calm inline/toast feedback plus subtle `expo-haptics` confirmation.

## Acceptance criteria

- [x] Zero undocumented hardcoded hex literals remain in `studio-console.tsx`, `event/[id]/settings.tsx`, `event/[id]/face-match.tsx`, `family-faces.tsx`, `event/[id]/participants.tsx`, or `event/[id]/invite.tsx`.
- [x] Installed `@expo/ui` API usage matches the actual `~58.2.1` package exports (verified against `node_modules/@expo/ui/src/universal/BottomSheet/`).
- [x] Primary grouped sheet flows (Manage Role + Add Guest in `participants.tsx`, Selfie Onboarding & Consent in `face-match.tsx`) use universal `@expo/ui` `BottomSheet` with `containerColor={colors.surface}` and working dismissal.
- [x] Routine non-error confirmations (`Saved`, `Approved`, `Invitation Saved`) use calm inline status banners + `expo-haptics`; destructive confirmations remain explicit with `colors.danger`.
- [x] `npm run typecheck --workspace=apps/mobile && npm run lint --workspace=apps/mobile` passes with zero errors.

## Comments

- Verified universal `BottomSheet` props directly from `node_modules/@expo/ui/src/universal/BottomSheet/{types.ts,index.tsx,index.ios.tsx,index.android.tsx}`.
- Migrated Manage Role + Add Guest (`participants.tsx`) and Selfie Onboarding & Consent (`face-match.tsx`) off raw `<Modal>` to `@expo/ui` `BottomSheet` with `containerColor={colors.surface}`.
- Replaced blocking routine alerts in `participants.tsx`, `settings.tsx`, and `studio-console.tsx` with inline status banners and `Haptics.notificationAsync(Success)`.
- Replaced all 39 hardcoded hexes across the 6 management screens with semantic theme tokens.
- Verified: `npm run verify --workspace=apps/mobile` passed (0 errors; 2 suites, 11 tests passed).
