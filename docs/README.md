# Purusharth Studio — Project Handoff Docs

Master index for building **Purusharth Studio** as **two clean standalone repos** — **`purusharth-web`** (Next.js + Tailwind → Vercel) and **`purusharth-mobile`** (Expo → EAS) — with **zero dead buttons** and tests built in from Slice 1.

## 1. Document Map
| File | Purpose |
| :--- | :--- |
| [01-PRODUCT-RULES.md](./01-PRODUCT-RULES.md) | Brand identity, 3 roles, permissions, moderation quarantine, quota & audit rules |
| [02-ARCHITECTURE-MONOREPO.md](./02-ARCHITECTURE-MONOREPO.md) | Live `npm` workspaces setup (`apps/web` + `apps/mobile` + `packages/*`), Vercel + EAS |
| [03-DESIGN-SYSTEM.md](./03-DESIGN-SYSTEM.md) | Exact colors, fonts, spacing, 48-screen route map, known Stitch fixes |
| [04-DATA-MODEL-AND-API.md](./04-DATA-MODEL-AND-API.md) | Postgres/Supabase tables, R2 storage prefixes, approval state machine, RLS rules |
| [05-TESTING-AND-QUALITY-BAR.md](./05-TESTING-AND-QUALITY-BAR.md) | Definition of Done, zero-dead-button rule, Vitest / Playwright / Jest test gates |
| [06-BUILD-ROADMAP.md](./06-BUILD-ROADMAP.md) | 8 vertical slices (Web first → mirror Mobile) from Auth to NAS Sync |
| [07-BACKEND-SETUP-RUNBOOK.md](./07-BACKEND-SETUP-RUNBOOK.md) | Step-by-step wiring for Clerk + Mumbai Supabase + R2 + Tunnel + Python InsightFace worker |
| [AGENTS.md](./AGENTS.md) | Drop into the root of **both** repos so future AI sessions follow every rule automatically |

## 2. Exact Starter Prompts (Use in Each Repo)

### In `E:\Projects\purusharth-web` (Start Here First!)
> Read `AGENTS.md`, `docs/01-PRODUCT-RULES.md`, `docs/02-ARCHITECTURE-TWO-REPOS.md`, `docs/03-DESIGN-SYSTEM.md`, `docs/05-TESTING-AND-QUALITY-BAR.md`, and `docs/06-BUILD-ROADMAP.md`. Check my setup, create `src/lib/tokens.ts`, `src/lib/permissions.ts`, `src/lib/schemas.ts`, and `MockRepository`, load `Bodoni Moda` + `Plus Jakarta Sans`, configure `vitest` + `playwright`, and build **Slice 1 (Web)** end-to-end with passing tests. No dead buttons.

### In `E:\Projects\purusharth-mobile` (Right After Web Slice 1 Passes)
> Read `AGENTS.md`, `docs/01-PRODUCT-RULES.md`, `docs/02-ARCHITECTURE-TWO-REPOS.md`, `docs/03-DESIGN-SYSTEM.md`, `docs/05-TESTING-AND-QUALITY-BAR.md`, and `docs/06-BUILD-ROADMAP.md`. Match the exact contract/tokens/rules used by `purusharth-web` (`src/lib/tokens.ts`, `permissions.ts`, `schemas.ts`, `MockRepository` backed by `AsyncStorage`), load `Bodoni Moda` + `Plus Jakarta Sans`, configure Jest tests, and build **Slice 1 (Mobile)** end-to-end. No dead buttons.

## 3. Reference Prototype
- Open `E:\Projects\Purusharth\.stitch\mockup\start-mockup.bat` to click through all **48 Stitch screens** (24 Mobile + 24 Desktop; Client + Studio Console).
- Stitch Project ID: `4714850438645165046` · Design System: `assets/17781440894283178873`.
