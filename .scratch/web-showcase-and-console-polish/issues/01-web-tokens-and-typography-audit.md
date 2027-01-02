# 01 Audit web tokens, font loading, 4 themes, and Gujarati fallback

Status: done
Blocked by: mobile-polish-token-alignment/01

**What to build:** Run `typography-audit` + token alignment across `apps/web/src/app/layout.tsx` and `apps/web/src/app/globals.css`. Ensure `apps/web` consumes `packages/tokens` (`modern-studio` default = `Bricolage Grotesque` + `DM Sans`, plus `quiet-luxury`, `romantic-warm`, `classic-heritage`), loads `Noto Sans Gujarati` cleanly with proper fallback stack, removes any `Inter` or pure `#000000` literals, and fixes CSS custom properties so Tailwind v4 tokens match the brand palette across light and dark contexts.

## Acceptance criteria

- [x] `apps/web/src/app/layout.tsx` and `globals.css` load all 4 typography themes with `modern-studio` (`Bricolage Grotesque` + `DM Sans`) as default and `Noto Sans Gujarati` fallback on every theme.
- [x] `grep -rnE "Inter\b|#000000|#000\b" apps/web/src/` returns zero matches.
- [x] Hardcoded brand/surface hex values in `apps/web/src/app/globals.css` map cleanly to `packages/tokens/src/index.ts` values (Rosewood `#8C5851`, Hover `#73453E`, Canvas `#F8F6F1`, Ink/Lightbox `#1A1615`).
- [x] Mixed English + Gujarati sample (`Purusharth Studio · પુરુષાર્થ સ્ટુડિયો`) has clean baseline alignment, measure, and `text-rendering: optimizeLegibility`.
- [x] `npm run typecheck --workspace=apps/web && npm run lint --workspace=apps/web && npm run build --workspace=apps/web` passes.

## Comments

- Fixed `[data-font="bricolage"]` bug in `apps/web/src/app/globals.css` (previously pointed to `--font-instrument` instead of `--font-bricolage`) and changed default `data-font` in `apps/web/src/app/layout.tsx` to `"bricolage"` matching `packages/tokens` and `studio-store.tsx`.
- Added full semantic token parity (`--ps-surface-high`, `--ps-dusty-clay`, `--ps-deep-oxblood`, `--ps-on-primary`, `--ps-lightbox-*`, dark-mode semantic tokens), branded `::selection`, `:focus-visible`, `.ps-tabular`, and `--ps-ease-out` / `.ps-reveal` keyframes respecting `prefers-reduced-motion`.
- Verified: `typecheck`, `lint`, `test` (3 passed), and `next build` (14/14 static pages) passed cleanly.
