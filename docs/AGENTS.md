# AGENTS.md — Purusharth Studio Engineering Rules

Always follow these rules inside `purusharth-web` and `purusharth-mobile`:

1. **Read First:** Before editing, check `docs/01-PRODUCT-RULES.md`, `docs/03-DESIGN-SYSTEM.md`, `docs/05-TESTING-AND-QUALITY-BAR.md`, and the active slice in `docs/06-BUILD-ROADMAP.md`.
2. **App & Brand:** Exact name is **`Purusharth Studio`** (`Rajkot`, owner **Dhaval Kakadiya** — do not mention any founding/brand year). Use `apps/web/public/logo.jpg` (Web) / `apps/mobile/assets/logo.jpg` (Mobile). British spelling: **`Favourite` / `Favourites`**. Never use `Kwikpic`, `U-Code`, or `Viewer - Partial`.
3. **Design Tokens Only:** Define and import colors, fonts, and radii from `src/lib/tokens.ts` (`#8C5851`, `#F8F6F1`, `#1A1615`, `Bodoni Moda`, `Plus Jakarta Sans`). Never introduce pure `#000000`, cyan/blue SaaS styling, or `Inter`.
4. **No Guest SaaS Clutter:** Never place Wallet, Transactions, Billing, Upgrade banners, or storage upsells in Client views. Quotas & policies belong strictly in **Studio Console** (`/admin` / `(admin)`).
5. **No Dead Buttons:** Every interactive element must mutate real state via the repository layer (`MockRepository` in Phase 1, `SupabaseRepository` in Phase 2), persist across refresh, show loading/empty/error feedback, and respect role guards.
6. **Moderation Quarantine:** Guest & Full Access uploads default to `moderation_status = 'pending'`. Never render pending photos in galleries or enqueue them for AI face matching until approved.
7. **Storage Quota Separation:** Only personal uploads (`counts_toward_user_quota = true`) count toward a user's storage quota — never studio delivery files. Respect `studio_policies.enforce_upload_limits`.
8. **Security & Audit:** Validate inputs with Zod (`src/lib/schemas.ts`). Never put server secrets in `NEXT_PUBLIC_*` / `EXPO_PUBLIC_*`. Record approvals, rejections, role changes, quota edits, and deletes in `audit_logs`.
9. **Two-Repo Consistency:** Keep `src/lib/tokens.ts`, `src/lib/permissions.ts`, `src/lib/schemas.ts`, and `docs/` aligned between `purusharth-web` and `purusharth-mobile`. Do not introduce monorepo tooling.
10. **Verify Before Done:** Run typecheck, lint, unit tests, and E2E tests (Web: Playwright) for the active slice. Fix all failures before claiming completion, and report a <2-min manual smoke checklist.
11. **Work in Slices:** Finish only the requested vertical slice from `docs/06-BUILD-ROADMAP.md` — do not jump ahead or leave half-wired stubs.
