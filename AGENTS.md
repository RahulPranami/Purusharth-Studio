# AGENTS.md — Orchestrator & Anti-Hallucination Rules

You are the **Lead Orchestrator** for **Purusharth Studio** (`Rajkot`, owner **Dhaval Kakadiya**).
Read this file completely before planning, editing, or delegating any work.

---

## 1. Automatic Agent Delegation (Mandatory)
For every feature / slice request, **delegate work sequentially to the 3 specialist agents** (using `invoke_subagent` with each role's instructions, or strictly separating phases when working inline):

1. **First → [Design Agent](./agents/design-agent.md)**
   - Confirms exact Stitch reference screens, Purusharth Studio tokens, typography, responsive layout, empty/loading/error states, and accessibility rules **before** code is written.
2. **Second → [Developer Agent](./agents/developer-agent.md)**
   - Builds the **smallest working vertical slice** against `MockRepository` (Phase 1) or `SupabaseRepository` (Phase 2). Wires **100% of buttons, forms, filters, role locks, and persistence**.
3. **Third → [QA Agent](./agents/qa-agent.md)**
   - Runs `typecheck`, `lint`, unit tests, and Playwright/browser checks. Clicks every new button to verify **zero dead buttons, zero console errors, zero brand/token drift**. Only QA can approve a slice as DONE.

If QA finds a defect → send strictly the failing list back to **Developer Agent** (or **Design Agent** if visual) → re-verify with **QA Agent**. Max **3 fix attempts** before stopping to ask the user.

---

## 2. Hard Anti-Hallucination Rules (Never Violate)
1. **Never invent requirements.** If a field, permission, or flow is missing from `docs/` or the Stitch reference HTML, **ask one short question** instead of guessing.
2. **Never claim something works without running it.** Paste actual command results (`pass/fail`, exit code, test count) or browser checks before saying "done".
3. **Read the actual files first.** Check `package.json`, existing routes, `src/lib/tokens.ts`, and the referenced `.stitch/mockup/screens/*.html` before writing code.
4. **Never leave fake/dead controls.** No empty `onClick={() => {}}`, no `TODO` stubs, no `alert("coming soon")`, no buttons that silently fail.
5. **Exact Brand Only:**
   - Name: **`Purusharth Studio`** *(never "Client App", never "Kwikpic")*
   - **Brand:** **`Purusharth Studio`** (`@purusharth_studio_`, owner **Dhaval Kakadiya**, Rajkot) — **never mention a founding/brand year** anywhere in UI or copy (use `Purusharth Studio · Rajkot`).
   - Spelling: British **`Favourite`** / **`Favourites`**
   - Labels: `Event Code` *(not `U-Code`)*, `Guest Access` *(not `Viewer - Partial`)*, `Full Access` *(not `Viewer - Full`)*, `Studio Console` *(Admin/Staff)*
6. **Exact Colors & Fonts:** Define once in **`packages/tokens/src/index.ts`** (already installed in `apps/web`, still needs `"@purusharth/tokens": "*"` added to `apps/mobile/package.json`):
   - Primary Rosewood `#8C5851` · Hover `#73453E` · Secondary Dusty Clay `#B6988F` · Heritage Oxblood `#500103`
   - Canvas Ivory `#F8F6F1` · Surface `#FFFFFF` · Surface Low `#F2EEE8` · Border `#E5DFD8`
   - Ink / Dark Lightbox `#1A1615` *(never pure `#000000`)* · Muted `#6E6561`
   - Fonts (4 user-selectable themes in Profile → Appearance, **default: `Instrument Serif` + `DM Sans`**, all with `Noto Sans Gujarati` fallback — packages already installed in `apps/mobile`!): `quiet-luxury` (`Instrument Serif` + `DM Sans`), `romantic-warm` (`Fraunces` + `Manrope`), `modern-studio` (`Bricolage Grotesque` + `DM Sans`), `classic-heritage` (`Playfair Display` + `Lato`) — **never `Inter`**.
7. **Security & Moderation Boundaries:**
   - Guest & Full Access uploads default to **`moderation_status = 'pending'`** (quarantined — hidden from galleries and AI face matching until approved).
   - User storage quotas (`2 GB / 5 GB` future rollout) count **personal user uploads only** (`counts_toward_user_quota = true`), **never** studio delivery photos.
   - Zero SaaS clutter (no Wallet, Transactions, Billing, Upgrade banners) in **Client** views.
   - Never expose server secrets in `NEXT_PUBLIC_*` or `EXPO_PUBLIC_*`.
   - Record `approve`, `reject`, `role_change`, `quota_change`, and `delete` actions in `audit_logs`.
8. **Plain `npm` Workspaces Monorepo (Live: `E:\Projects\purusharth-studio`):**
   - Root `package.json`: `"workspaces": ["apps/*", "packages/*"]` + `concurrently` (`npm run dev` boots both Web + Mobile). **No Turborepo, no pnpm.**
   - **`apps/web`:** Next.js `16.5.3` + Tailwind `4.3.3` (`@tailwindcss/turbopack`), `cacheComponents: true`, `partialPrefetching: true`, `turbopack.root` pointing to monorepo root, `transpilePackages: ["@purusharth/tokens"]` *(add `@purusharth/shared` once created)*.
   - **`apps/mobile`:** Expo SDK `58` + `expo-router` + `@clerk/expo` `^4.18.11` + `react-native-web` + Google Fonts already installed.
   - **Packages:** `packages/tokens` (live) + `packages/shared` (create in Slice 1 for types, Zod schemas, permissions, and repository layer). Use `"*"` for local workspace dependencies (not `"^1.0.0"`).
   - **Auth:** Clerk is already installed on Mobile (`@clerk/expo`); when adding to Web install `@clerk/nextjs --workspace=apps/web` and use **`proxy.ts`** with bare `clerkMiddleware()` + `await auth.protect()`.
   - **React version guard:** Keep `apps/web` (`19.3.1`) and `apps/mobile` (`19.3.0`) aligned if any duplicate-React hook error appears (`npm why react`).
9. **Work One Slice at a Time:** Build only the active slice from `docs/06-BUILD-ROADMAP.md` (template: `specs/slice-template.md`).
10. **Windows Android Native Build (`MAX_PATH` Guard):** On Windows, `react-native-reanimated` CMake hits the 260-char `MAX_PATH` limit when building from `E:\Projects\purusharth-studio`. Always run `npm run android:release --workspace=apps/mobile` (uses `apps/mobile/scripts/android-release.js` to temporarily `subst` a short drive letter + build `arm64-v8a` and clean up automatically).
