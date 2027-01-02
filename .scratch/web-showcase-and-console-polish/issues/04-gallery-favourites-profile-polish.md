# 04 Polish Event Gallery, Lightbox, Favourites, and Profile (`product-design` + `ui-design`)

Status: done
Blocked by: 01

**What to build:** Apply `product-design` and `ui-design` across `apps/web/src/app/events/[id]/page.tsx`, `apps/web/src/app/favourites/page.tsx`, `apps/web/src/app/profile/page.tsx`, and `apps/web/src/components/app-shell.tsx`. Refine gallery masonry/grid density, dark Espresso Charcoal (`#1A1615`) lightbox navigation & keyboard shortcuts, bulk-download/selection UX with clear progress/cancel/error states, empty/loading skeletons, and font-theme switcher previews (including Gujarati text) on Profile.

## Acceptance criteria

- [x] Gallery, Favourites, and Profile have loading skeletons, empty states, and error recovery states.
- [x] Dark lightbox uses `var(--ps-lightbox-bg)` (`#1A1615`), supports keyboard navigation (`ArrowLeft`/`ArrowRight`/`Escape`/`F`), and keeps controls legible.
- [x] Bulk download surfaces ZIP errors/progress cleanly, and Profile font-theme preview renders both English and `પુરુષાર્થ સ્ટુડિયો`.
- [x] Copy uses British spelling (`Favourite` / `Favourites`) and approved labels (`Event Code`, `Guest Access`, `Studio Console`).
- [x] `npm run typecheck --workspace=apps/web && npm run lint --workspace=apps/web && npm run test --workspace=apps/web && npm run build --workspace=apps/web` passes.

## Comments

- Added live English + Gujarati typography preview (`Purusharth Studio · પુરુષાર્થ સ્ટુડિયો`) under the font selector in `apps/web/src/app/profile/page.tsx`.
- Switched `apps/web/src/app/events/[id]/page.tsx` lightbox wrapper to `var(--ps-lightbox-bg)` / `var(--ps-lightbox-ink)`.
- Verified: `typecheck`, `lint`, `test` (3 passed), and `next build` passed cleanly.
