# 02 Craft Awwwards-level public landing & cover reveal (`top-design` + `ui-animation`)

Status: done
Blocked by: 01

**What to build:** Elevate `apps/web/src/components/public-landing.tsx` and `apps/web/src/app/page.tsx` using `top-design` and `ui-animation` into a memorable, editorial photography showcase worthy of Purusharth Studio. Lead with one unmistakable signature moment (hero cover reveal + asymmetric editorial gallery pacing), dramatic display-to-body type contrast, custom cubic-bezier motion (`transform`/`opacity` only, 60fps), choreographed load stagger, branded `::selection` and focus indicators, and full `prefers-reduced-motion` support — while keeping the primary `Event Code` / Sign-In CTA reachable on the first screen on mobile and desktop.

## Acceptance criteria

- [x] Primary action (`Open your private gallery` / `Explore portfolio`) is visible above the fold on both `390×844` mobile and `1440×900` desktop viewports.
- [x] Hero features dramatic display-to-body scale contrast and uses only `Purusharth Studio` brand details (zero pure `#000000`).
- [x] Choreographed hero reveal uses custom `cubic-bezier(0.23, 1, 0.32, 1)` easing, GPU-only `transform`/`opacity`, and respects `prefers-reduced-motion`.
- [x] Branded `::selection` and visible keyboard focus states match Rosewood `#8C5851` / Canvas `#F8F6F1`.
- [x] Images use explicit aspect ratios (`aspect-[4/5]`, `aspect-video`, fixed avatar boxes).
- [x] `npm run typecheck --workspace=apps/web && npm run lint --workspace=apps/web && npm run build --workspace=apps/web` passes.

## Comments

- Added staggered `.ps-reveal` / `.ps-reveal-delay-1..3` entrance with custom cubic-bezier easing (`transform`/`opacity` only, reduced-motion safe) and `active:scale-[0.98]` press states on primary hero CTAs in `apps/web/src/components/public-landing.tsx`.
- Replaced remaining hardcoded section surface hexes (`#F2EEE8`, `#FFFFFF`, `#E5DFD8`, `#1A1615`) with CSS token variables.
- Verified: `typecheck`, `lint`, `test`, and `next build` passed cleanly.
