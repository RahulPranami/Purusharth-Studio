# AGENTS.md — Purusharth Studio

## Monorepo shape
Plain `npm` workspaces (`apps/*`, `packages/*`) — no pnpm, no Turborepo.
- `apps/web` — Next.js `16.5.3`, React `19.3.1`, Tailwind `4.3.3`, Supabase Auth (`@supabase/ssr`, `@supabase/supabase-js`), Vitest, Playwright. See [apps/web/AGENTS.md](./apps/web/AGENTS.md).
- `apps/mobile` — Expo SDK `58`, React Native `0.88.2`, React `19.3.0`, Expo Router, Supabase Auth (`@supabase/supabase-js` + chunked `expo-secure-store`), `@expo/ui`, Reanimated `4.7.1`, Jest. See [apps/mobile/AGENTS.md](./apps/mobile/AGENTS.md).
- `packages/shared` — Shared types, Zod v4 schemas, repository interfaces/mappers, permissions, quotas, ZIP limits.
- `packages/tokens` — Shared brand colors, spacing, radii, highlight categories, typography themes.
- `supabase/` — Postgres 17 schema, RLS policies, seed, and `send-push-notification` Edge Function. See [supabase/AGENTS.md](./supabase/AGENTS.md).
- `studio-assets/` — Brand profile (`studio-assets/PURUSHARTH_STUDIO_PROFILE.md`) and media assets.

*(Note: `apps/api` is not currently present in the workspace.)*

## Commands (run from repo root)
- `npm run dev` — boots `apps/web` and `apps/mobile` via `concurrently`
- `npm run dev:web` / `npm run dev:mobile` — run one app
- `npm run typecheck` — `tsc --noEmit` in `packages/shared`, `apps/web`, and `apps/mobile`
- `npm run test` — Vitest (`apps/web`) + Jest (`apps/mobile`)
- `npm run verify` — runs `typecheck`, `apps/web` lint, and `test`. **Does not cover:** `npm run lint --workspace=apps/mobile`, `npm run build --workspace=apps/web`, or `npm run test:e2e --workspace=apps/web`.
- Run `npm run lint --workspace=apps/mobile` explicitly after mobile edits.

## Non-negotiable conventions
- **Workspace deps:** Use `"*"` for `@purusharth/shared` and `@purusharth/tokens` inside workspace `package.json` files. Keep React versions aligned if hook-duplication errors appear (`npm why react`).
- **Brand & copy:** Name is `Purusharth Studio`. British spelling (`Favourite` / `Favourites`). Labels: `Event Code`, `Guest Access`, `Studio Console`. Locked 4 active roles: `Guest` (`event_guest`), `Admin` (`event_admin`), `Studio Staff` (`studio_staff`), `Studio Admin` (`studio_admin`). Check `studio-assets/PURUSHARTH_STUDIO_PROFILE.md` before inventing studio details.
- **Colors & tokens:** Source of truth is `packages/tokens/src/index.ts` (Rosewood `#8C5851`, Hover `#73453E`, Dusty Clay `#B6988F`, Deep Oxblood `#500103`, Canvas `#F8F6F1`, Surface `#FFFFFF`, Border `#E5DFD8`, Ink / Dark Lightbox `#1A1615` — never pure `#000000`).
- **Typography:** Four themes (`modern-studio`, `quiet-luxury`, `romantic-warm`, `classic-heritage`) with `Noto Sans Gujarati` fallback; never `Inter`. Cross-platform default is `modern-studio` / legacy id `bricolage` (`Bricolage Grotesque` + `DM Sans`) in both `packages/tokens` (`DEFAULT_TYPOGRAPHY_THEME_ID`) and `apps/mobile/src/constants/font-themes.ts`.
- **Security & moderation:**
  - Client/guest uploads default to `moderation_status = 'pending'` (quarantined until approved).
  - User storage quotas count personal uploads only (`counts_toward_user_quota = true`).
  - Record moderation/role/quota/delete mutations in `audit_logs`.
  - Never expose server secrets in `NEXT_PUBLIC_*` or `EXPO_PUBLIC_*`.
- **Execution hygiene:** Read actual files before editing. Never leave stub/no-op handlers (`onClick={() => {}}`, `TODO` buttons). Report command output directly — never claim a check passed without running it.

## Skill routing (`.agents/skills/` — 35 skills)
Load only the skill that owns the current task; follow the single owner when two overlap.

| Task | Primary skill | Scope / boundary |
|---|---|---|
| Plan a feature or multi-step change | `planning` | Vertical slices grounded in repo files; write specs/tickets to `.scratch/<feature-slug>/` |
| Debug a bug or failing test | `systematic-debugging` | Reproduce and root-cause before patching |
| Write a feature or bugfix | `test-driven-development` | Write failing test first (`vitest` / `jest`) |
| Finish any task | `verification-before-completion` | Run real checks before claiming done |
| Review a diff or PR | `tidy` | `file:line` confirmed/plausible findings |
| Module boundaries & guardrails | `codebase-architecture` | Cross-package structure and lint/check gates (use `GLOSSARY.md`, not `CONTEXT.md`) |
| Edit `AGENTS.md` files | `agents-md` | Size budget, verified commands, drift checks |
| Harness / `verify` / `doctor` work | `app-verification` | Repo-owned verification scripts |
| Browser probes (focus/overflow/themes) | `ui-verification` | Rendered checks in a real browser |
| Decide flow, undo, empty/error states | `product-design` | What the UI should do before styling |
| Build, extract tokens, audit, stress-test UI | `ui-design` | Primary web product UI skill (`Direction`, `Extract`, `Build`, `Audit`/Deslop, `Break`) |
| Quick spacing/hierarchy/contrast polish | `refactoring-ui` | Structural web UI already works; visual craft feels off |
| Public showcase / hero / cover reveal | `top-design` | Editorial/hero web pages only — not tables, forms, or Studio Console |
| Font loading, scale, Gujarati fallback | `typography-audit` | Typography-only 78-rule audit |
| Web/shared motion & gestures | `ui-animation` | Springs, easing, scroll/drag motion review (web only; mobile uses `expo-animation`) |
| Accessibility & web guideline check | `web-design-guidelines` | Quick web UI compliance checklist |
| Next.js / React 19 patterns & perf | `vercel-react-best-practices`, `vercel-composition-patterns` | App Router, server/client boundaries, component APIs |
| Web Core Web Vitals & loading perf | `web-perf` | Bundle, LCP/CLS/INP diagnosis |
| Web E2E / Playwright automation | `playwright-skill` | Specs under `apps/web/e2e/` |
| Expo SDK 58 / EAS entry point | `expo-overview` | Load first for any Expo/RN/EAS task |
| Mobile routing, native UI, `@expo/ui` | `expo-router`, `expo-native-ui`, `expo-ui`, `ios-hig-design` | `expo-native-ui` implements APIs; `ios-hig-design` owns Liquid Glass & iOS HIG craft |
| Mobile data, motion, tokens, RN perf | `expo-data-fetching`, `expo-animation`, `expo-design-system`, `vercel-react-native-skills` | Mobile implementation & Reanimated 4 |
| Mobile dev builds, upgrades, EAS | `expo-dev-client`, `expo-upgrade`, `eas-workflows`, `eas-app-stores` | Native builds, SDK upgrades, store releases |
| Supabase schema, RLS, Edge Functions | `supabase`, `supabase-postgres-best-practices` | Migrations, policies, `send-push-notification` |

## Agent skills

### Issue tracker

Local markdown files under `.scratch/<feature-slug>/`. See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context layout (`GLOSSARY.md` and `docs/adr/` at the repo root). See `docs/agents/domain.md`.
