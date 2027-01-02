<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project delta (`apps/web`)
- **Stack:** Next.js `16.5.3` (`cacheComponents: true`, `partialPrefetching: true`, Turbopack root at monorepo root), React `19.3.1`, Tailwind `4.3.3` via `@tailwindcss/turbopack`, Supabase Auth (`@supabase/ssr`, `@supabase/supabase-js`), Vitest `5.1.2`, Playwright `1.66.1`.
- **Auth middleware:** Uses `src/proxy.ts` with Supabase SSR `updateSession()` (not `middleware.ts`).
- **Workspace packages:** Consumes `@purusharth/shared` and `@purusharth/tokens` via `transpilePackages` in `next.config.ts`.
- **Commands (from repo root with `--workspace=apps/web`):**
  - `npm run dev --workspace=apps/web`
  - `npm run typecheck --workspace=apps/web`
  - `npm run lint --workspace=apps/web`
  - `npm run test --workspace=apps/web` *(Vitest; `src/**/*.test.{ts,tsx}`)*
  - `npm run test:e2e --workspace=apps/web` *(Playwright; `e2e/`)*
  - `npm run build --workspace=apps/web`
  - `npm run verify --workspace=apps/web` *(typecheck + lint + unit tests; excludes E2E and build)*
- **Skills:** Use `vercel-react-best-practices` and `vercel-composition-patterns` for React/Next code; `ui-design` / `refactoring-ui` / `typography-audit` for product UI; `top-design` for `src/components/public-landing.tsx` and hero/showcase sections only; `playwright-skill` and `ui-verification` for browser verification.
