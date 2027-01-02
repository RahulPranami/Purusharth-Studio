This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

This monorepo uses **plain `npm` workspaces** (`package-lock.json` at repo root; no `bun.lock`).

```bash
npx expo install <package>              # ALWAYS use instead of npm install for Expo/RN packages — resolves SDK-compatible versions
npm run dev:mobile                      # start Expo dev server (from repo root)
npm run typecheck --workspace=apps/mobile
npm run lint --workspace=apps/mobile    # expo lint
npm run test --workspace=apps/mobile    # jest --watchAll=false
npm run verify --workspace=apps/mobile  # typecheck + lint + jest
npx expo-doctor                         # diagnose dependency and config issues
npx expo install --fix                  # fix incompatible package versions
```

Run `verify` before declaring any mobile task done.

## Repo conventions & skills
- **Shared packages:** Uses `@purusharth/shared` and `@purusharth/tokens` (both wired in `package.json`).
- **Default font theme:** `src/constants/font-themes.ts` defaults to `bricolage` (`Bricolage Grotesque` + `DM Sans`), matching `packages/tokens`'s `DEFAULT_TYPOGRAPHY_THEME_ID` (`"modern-studio"`), with `Noto Sans Gujarati` fallback.
- **Liquid Glass:** Shared surface lives in `src/components/liquid-glass.tsx`; consult `ios-hig-design` when changing floating tab bar, sheets, badges, or lightbox chrome.
- **Mobile skills:** Start with `expo-overview`, then load the relevant specialist (`expo-router`, `expo-native-ui`, `expo-ui`, `expo-data-fetching`, `expo-animation`, `expo-design-system`, `vercel-react-native-skills`, `expo-dev-client`, `eas-workflows`, `eas-app-stores`).
- **Windows builds:** If `react-native-reanimated` CMake hits the Windows 260-char path limit, build from a short drive path (`subst`).

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
