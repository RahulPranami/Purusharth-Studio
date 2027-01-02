# 02 Restore baseline mobile Jest tests under `apps/mobile/__tests__/`

Status: done
Blocked by: none, can start immediately

**What to build:** Restore a focused Jest test baseline under `apps/mobile/__tests__/` matching `apps/mobile/jest.config.js` so `npm run test --workspace=apps/mobile` validates real mobile invariants instead of finding zero test files. Cover `getFontTheme` / Gujarati fallback (`font-themes.ts`), `ThemeColors` light/dark key parity (`theme.ts`), and `packages/shared` permission/quota/ZIP rules used by mobile (`canApproveUploads`, `canDeletePhoto`, `shouldAutoApproveUpload`, `isDistinctSelfie`).

## Acceptance criteria

- [x] `apps/mobile/__tests__/` contains passing Jest suites covering font themes + Gujarati fallback, `ThemeColors` light/dark key parity, and core 4-role permission + quarantine invariants.
- [x] Tests stay fast, deterministic, and independent of live network or native device hardware.
- [x] `npm run test --workspace=apps/mobile` exits 0 with non-zero passing test count recorded.

## Comments

- Added `apps/mobile/__tests__/theme-and-fonts.test.ts` and `apps/mobile/__tests__/permissions-and-quarantine.test.ts` (with `/// <reference types="jest" />` for TypeScript 6 compatibility).
- Verified: `npm run test --workspace=apps/mobile` passed — **2 test suites passed, 11 tests passed** (2.014 s).
