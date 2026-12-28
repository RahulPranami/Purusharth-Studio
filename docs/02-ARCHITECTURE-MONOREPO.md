# 02 — Live Architecture: `npm` Workspaces Monorepo (`purusharth-studio`)

This repo (`E:\Projects\purusharth-studio`) is a **plain `npm` workspaces monorepo** — **no `pnpm`, no Turborepo**.

## 1. Live Folder Structure
```text
E:\Projects\purusharth-studio\
├── AGENTS.md                 # Orchestrator + real repo rules (auto-loaded)
├── agents/                   # design-agent, developer-agent, qa-agent
├── docs/                     # Product rules, design system, schema, testing, roadmap
├── specs/                    # slice-template.md
├── Brand/                    # Official @purusharth_studio_ logo & archive
├── .stitch/                  # 48 Stitch HTML screens + interactive mockup (start-mockup.bat)
├── package.json              # workspaces: ["apps/*", "packages/*"], concurrently dev script
├── apps/
│   ├── web/                  # Next.js 16.5.3 + Tailwind 4.3.3 (@tailwindcss/turbopack) → Vercel
│   └── mobile/               # Expo SDK 58 + expo-router + @clerk/expo ^4.18.11 → Expo EAS
└── packages/
    ├── tokens/               # LIVE: @purusharth/tokens (colors, radius, spacing, brand, categories)
    └── shared/               # TO CREATE (Slice 1): types, Zod schemas, permissions, repositories
```

## 2. Live Commands
- Run both Web + Mobile together: `npm run dev` *(uses `concurrently`)*
- Run Web alone: `npm run dev:web` (`http://localhost:3000`)
- Run Mobile alone (interactive QR keys): `npm run dev:mobile`
- Install packages from root:
  - Web-only: `npm install <pkg> --workspace=apps/web`
  - Mobile-only: `npm install <pkg> --workspace=apps/mobile` (or `npx expo install <pkg>` inside `apps/mobile`)
  - Shared: `npm install <pkg> --workspace=packages/shared`

## 3. Small Config Fixes Still Pending (Do in Slice 1)
1. Link `@purusharth/tokens` inside `apps/mobile/package.json` (`"@purusharth/tokens": "*"`) and change `apps/web/package.json` from `"^1.0.0"` to `"*"` so npm always resolves locally.
2. Add **`typographyThemes`** (all 4 Profile themes with `Instrument Serif + DM Sans` default and `Noto Sans Gujarati` fallback) into `packages/tokens/src/index.ts`.
3. Never mention any brand/founding year anywhere in UI or copy (`Purusharth Studio · Rajkot`).
4. Create `packages/shared` (`types`, `schemas`, `permissions`, `repositories/mockRepository`) and add `"@purusharth/shared"` to `apps/web/next.config.ts` `transpilePackages`.
5. Keep `react` versions aligned if duplicate-React errors ever appear (`apps/web` currently `19.3.1`, `apps/mobile` `19.3.0` — check via `npm why react`).

## 4. Deployment
### Web → Vercel
1. Connect this GitHub repo to Vercel.
2. Set **Root Directory** to `apps/web` and keep **"Include source files outside of the Root Directory"** ON.
3. Optional **Ignored Build Step**: `git diff --quiet HEAD^ HEAD ./apps/web ./packages`
4. Set Clerk/Supabase/R2 env vars (never put secrets in `NEXT_PUBLIC_*`).

### Mobile → Expo EAS
Run inside `apps/mobile`:
```powershell
npm install -g eas-cli
eas login
eas init
eas build:configure
```
- Test APK: `eas build --profile preview --platform android`
- Store build: `eas build --profile production --platform all` → `eas submit`
- Instant JS/UI updates: `eas update --branch production --message "..."`
- Remember: enable **Native API** in Clerk Dashboard → *Native applications*, and set `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` in `apps/mobile/.env.local`.

## 5. Repository Pattern (Zero Dead Buttons)
- **Phase 1:** `MockRepository` inside `packages/shared` (`localStorage` on Web / `AsyncStorage` on Mobile) seeded with `Vidhi & Raj`, `Parth & Prashansha`, `Kanku Pagla`.
- **Phase 2:** Swap `SupabaseRepository` behind the exact same TypeScript interface — **zero UI rewrite**.
