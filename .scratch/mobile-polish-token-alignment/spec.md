# Mobile Visual Polish & Token Alignment — Spec

**Status:** approved-for-execution  
**Owner scope:** `packages/tokens`, `apps/mobile`, and `AGENTS.md` (Typography line)  
**Target aesthetic:** Native, quiet-luxury studio photography app — crisp light/dark parity, tactile 60/120fps Reanimated 4 motion, subtle haptics, and zero hardcoded color drift.

## Outcome

Today `apps/mobile` has:
- **131 hardcoded hex colors across 15 files** in `apps/mobile/src/app` and `apps/mobile/src/components` (though **0** pure `#000`/`#000000` occurrences — good baseline).
- **Missing semantic tokens** in `ThemeColors` (`onPrimary`, `lightboxBg`, `lightboxSurface`, `lightboxBorder`, `lightboxInk`, `lightboxInkMuted`, `placeholder`, `onDarkAccent`), even though the `lightbox*` values already live in `packages/tokens/src/index.ts`.
- **Default typography mismatch:** `packages/tokens/src/index.ts:96` sets `DEFAULT_TYPOGRAPHY_THEME_ID = "quiet-luxury"` (`Instrument Serif` + `DM Sans`), while `apps/mobile/src/constants/font-themes.ts:125` sets `DEFAULT_FONT_THEME_ID = 'bricolage'` (`Bricolage Grotesque` + `DM Sans`).
- **Stale web-CSS fallback:** `apps/mobile/src/global.css:3` lists `Spline Sans, Inter, ui-sans-serif...`, violating the repo convention (*never `Inter`*).
- **Unused font packages (unverified in native configs/web):** `@expo-google-fonts/bodoni-moda` and `@expo-google-fonts/plus-jakarta-sans` appear in `apps/mobile/package.json` with zero references in `apps/mobile/src/`.
- **Motion & haptics gap:** `expo-haptics` is not installed. Only 3 files use `react-native-reanimated` (`photo/[id].tsx`, `luxury-qr-card.tsx`, `skeleton-shimmer.tsx`), and all 3 already respect `ReduceMotion.System`.
- **Native UI gap:** `@expo/ui` (`~58.2.1`) is installed with **0 imports** across `apps/mobile/src/`, and **14 custom `<Modal>`** sheets live across 10 files alongside `Alert.alert` calls for routine confirmations.

### Acceptance criteria (feature-level)
1. `packages/tokens` and `apps/mobile` agree on `modern-studio` / `bricolage` (`Bricolage Grotesque` + `DM Sans`, `Noto Sans Gujarati` fallback) as the default typography theme.
2. Zero unexpected hardcoded hex literals remain in `apps/mobile/src/app` or `apps/mobile/src/components` (documented exceptions only: brand swatch previews or QR contrast backing if explicitly annotated).
3. Zero `Inter` references remain in `apps/mobile/src/`.
4. `FloatingTabBar` retains `LiquidGlassSurface` and upgrades with a Reanimated 4 sliding active indicator, spring press feedback, `ReduceMotion.System`, and `expo-haptics` selection feedback.
5. Light and dark modes render cleanly across every mobile tab, gallery, lightbox, modal/sheet, and Studio Console screen (including `(app)/_layout.tsx` auth loader).
6. High-value sheets and confirmations move off jarring `Alert.alert` / brittle `<Modal>` patterns toward `@expo/ui` `BottomSheet` / Expo Router `formSheet` (with graceful fallback where platform support requires it) and inline/toast feedback.
7. Every Reanimated animation added honors `ReduceMotion.System`.

## Approach

Deliver in **6 vertical slices**, starting with a thin token/typography prefactor (`01`), unlocking parallel work on the tab bar (`02`), core screens (`03`), and gallery/lightbox (`04`), followed by native sheets + management screens (`05`) and a final verification gate (`06`).

- **Token layer:** Extend `ThemeColors` in `apps/mobile/src/constants/theme.ts` using `@purusharth/tokens` as source of truth so light/dark values are never duplicated inside screen styles.
- **Typography:** Update `DEFAULT_TYPOGRAPHY_THEME_ID` in `packages/tokens/src/index.ts` from `"quiet-luxury"` to `"modern-studio"`. Confirm no file in `packages/tokens`, `apps/web/src`, or `apps/mobile/src` asserts `"quiet-luxury"` (grep confirmed **0** references outside `packages/tokens/src/index.ts`).
- **Motion & Haptics:** Install `expo-haptics` via `npx expo install expo-haptics` (SDK 58 compatible). Keep all motion on UI thread via Reanimated 4 + `ReduceMotion.System`.
- **Native Sheets:** Prefer `@expo/ui` `BottomSheet` or Expo Router `formSheet` where appropriate; keep graceful Android/web fallbacks without pulling in `@gorhom/bottom-sheet`.

## Decisions

| Question | Choice | Decided by / when | Evidence & notes | What would flip it |
|---|---|---|---|---|
| Default typography theme | Keep `bricolage` (`modern-studio`: `Bricolage Grotesque` + `DM Sans`) on mobile and update `packages/tokens` default to `"modern-studio"` | User, 2027-01-02 | `DEFAULT_TYPOGRAPHY_THEME_ID` is only referenced inside `packages/tokens/src/index.ts` right now; zero breakages in `apps/web` or `apps/mobile`. | If a future web brand decision mandates `Instrument Serif` as the cross-platform default. |
| Tab bar direction | Keep & upgrade custom `LiquidGlassSurface` floating pill (sliding active indicator + springs + haptics) | User, 2027-01-02 | Preserves cross-platform brand identity across iOS/Android/web while gaining tactile craft and removing unused `isDark`. | If the team decides to adopt the stock iOS 26 system tab bar (`NativeTabs`). |
| Pure black check | Keep Espresso Charcoal `#1A1615` everywhere (never `#000000`) | Repo convention (`AGENTS.md`) | Already 0 `#000`/`#000000` occurrences in `apps/mobile/src/app` and `components`. | Never — brand rule. |
| Issue tracker location | Local markdown under `.scratch/mobile-polish-token-alignment/` | User, 2027-01-02 | Configured in `docs/agents/issue-tracker.md`. | Switching to GitHub Issues. |

### Open / unverified assumptions
- `apps/mobile` currently has **no `*.test.*` files** (previous `__tests__/` directory is absent from this checkout). Confirm whether `npm run test --workspace=apps/mobile` exits cleanly with no tests or needs `--passWithNoTests` / new unit tests.
- Confirm whether `apps/web` visually depends on `Instrument Serif` directly (outside `DEFAULT_TYPOGRAPHY_THEME_ID`) — out of scope to modify `apps/web` unless slice `01` finds a breakage.
- `@expo/ui` `BottomSheet` exact API surface in `~58.2.1` must be checked against `node_modules/@expo/ui` / Expo SDK 58 docs when executing slice `05` (do not guess props from memory).

## Boundaries (out of scope)
- Migrating auth from Clerk (`@clerk/expo`) to Supabase Auth.
- Supabase schema/RLS changes.
- Editing `apps/web` visual components or landing page (`apps/web` is a separate slice).
- Deleting unused `isSignedIn` auth logic in `apps/mobile/src/app/(app)/_layout.tsx` (only theme the loader color in slice `02`).
- Restructuring `apps/mobile/src/app/` routes beyond sheet presentation options needed in slice `05`.

## Slices

| # | File | Title | Blocked by | Hex count |
|---|---|---|---|---|
| 01 | `issues/01-align-tokens-and-font-defaults.md` | Align mobile semantic tokens & typography defaults with `@purusharth/tokens` | none | — |
| 02 | `issues/02-liquid-glass-tab-bar-and-haptics.md` | Upgrade floating Liquid Glass tab bar with spring active pill, haptics, and themed loader | `01` | — |
| 03 | `issues/03-core-screens-semantic-theming.md` | Theme Events, Favourites, Profile, Sign-In, Notifications, Join Event, and QR Card | `01` | 44 |
| 04 | `issues/04-gallery-and-lightbox-craft.md` | Theme and animate Event Gallery & Lightbox with tactile bulk actions | `01` | 48 |
| 05 | `issues/05-native-sheets-and-management-screens.md` | Replace custom `<Modal>` sheets and theme Studio Console & Event Management screens | `01`, `02` | 39 |
| 06 | `issues/06-mobile-polish-verification.md` | Verify zero hex drift, typography/Gujarati fallback, reduced motion, and mobile checks | `02`, `03`, `04`, `05` | — |

*(Slices `02`, `03`, and `04` are independent once `01` closes. Total audited hardcoded hex literals: 44 + 48 + 39 = **131**.)*

## Verification

- Per slice: run `npm run typecheck --workspace=apps/mobile && npm run lint --workspace=apps/mobile` (plus `npm run typecheck` at repo root after slice `01` since `packages/tokens` changes).
- Final gate (slice `06`):
  - `grep -rnE "#[0-9a-fA-F]{3,8}" apps/mobile/src/app apps/mobile/src/components` returns only documented intentional exceptions (target: 0 undocumented).
  - `grep -rn "Inter\b" apps/mobile/src/` returns no matches.
  - Every `react-native-reanimated` animation uses `ReduceMotion.System`.
  - `npm run typecheck && npm run lint --workspace=apps/mobile` succeeds (plus record exact output of `npm run test --workspace=apps/mobile`).
  - Manual simulator/device checklist across iOS + Android in both Light and Dark modes, plus Gujarati text rendering across all 4 font themes.

## Docs

- Update the **Typography** bullet in root `AGENTS.md` inside slice `01` once `packages/tokens` default matches mobile (`modern-studio` / `bricolage`: `Bricolage Grotesque` + `DM Sans`).
- Do **not** alter `PURUSHARTH-MASTER-PLAN.md` automatically (it sits outside this repo); mention the updated default in slice `01` notes if the user wants to sync it later.

## Recovery

- Every slice is safe to revert cleanly via `git revert` on its commit.
- Installing `expo-haptics` in slice `02` updates `apps/mobile/package.json` and root `package-lock.json`; requires a new dev-client rebuild only when testing haptics natively on device (JS/typecheck still work cleanly).
