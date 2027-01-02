# Web Showcase & Studio Console Polish — Spec

**Status:** blocked (by `mobile-polish-token-alignment/01` for `packages/tokens` default)  
**Owner scope:** `apps/web`  
**Skills:** `top-design` (public landing/hero only), `ui-design` (Studio Console & app screens), `product-design` (flows/states), `ui-animation` (web motion), `typography-audit` (4 themes + Gujarati), `ui-verification` + `web-perf` (proof & CWV)

## Outcome

Turn `apps/web` into a two-tier experience with distinct discipline:
1. **Showpiece public landing (`public-landing.tsx`, `app/page.tsx`)** — Awwwards-level editorial craft via `top-design` + `ui-animation`: monumental type scale, asymmetric gallery rhythm, bespoke easing, purposeful scroll storytelling, and crisp 60fps loading.
2. **Product app (`events/[id]`, `favourites`, `profile`, `admin` Studio Console)** — Fast, quiet-luxury operational craft via `product-design` + `ui-design`: clear density, keyboard & bulk workflows, stress-tested worst-case data, and zero clutter.

### Acceptance criteria (feature-level)
1. Zero `Inter` font references; all 4 typography themes (`modern-studio` default = `Bricolage Grotesque` + `DM Sans`) load cleanly with `Noto Sans Gujarati` fallback.
2. Public landing delivers a screenshot-worthy hero + choreographed scroll reveal, respects `prefers-reduced-motion`, and hits LCP < 2.5s / CLS ≈ 0.
3. Editorial auth, Event Gallery, Favourites, Profile, and Studio Console share `packages/tokens` colors (never pure `#000000`), complete empty/loading/error states, and British spelling (`Favourite` / `Favourites`).
4. `ui-verification` browser probes pass with zero horizontal overflow, visible focus states, adequate hit targets, and zero console/network errors.

## Slices

| # | File | Title | Blocked by |
|---|---|---|---|
| 01 | `issues/01-web-tokens-and-typography-audit.md` | Audit web tokens, font loading, 4 themes, and Gujarati fallback | `mobile-polish-token-alignment/01` |
| 02 | `issues/02-awwwards-public-landing.md` | Craft Awwwards-level public landing & cover reveal (`top-design` + `ui-animation`) | `01` |
| 03 | `issues/03-editorial-auth-polish.md` | Polish editorial sign-in/sign-up/callback screens to match landing craft | `01` |
| 04 | `issues/04-gallery-favourites-profile-polish.md` | Polish Event Gallery, Lightbox, Favourites, and Profile (`product-design` + `ui-design`) | `01` |
| 05 | `issues/05-studio-console-moderation-polish.md` | Polish Studio Console moderation queue, audit log & stress-test worst-case data | `01` |
| 06 | `issues/06-web-browser-verification-and-cwv.md` | Run `ui-verification` browser probes, `web-perf` CWV audit, and full web checks | `02`, `03`, `04`, `05` |

*(Slices `02`, `03`, `04`, and `05` can run in parallel once `01` closes.)*

## Boundaries
- Do **not** alter auth backend logic during UI polish (Clerk → Supabase migration lives in `auth-migration-supabase`).
- Do **not** apply `top-design` showpiece gimmicks (scroll hijacking, giant hero scales, decorative parallax) inside Studio Console tables, forms, or moderation queues.
