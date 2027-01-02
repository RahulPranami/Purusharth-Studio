# 06 Run `ui-verification` browser probes, `web-perf` CWV audit, and web checks

Status: open
Blocked by: 02, 03, 04, 05

**What to build:** Run `ui-verification` and `web-perf` against the built `apps/web` app across mobile (`390×844`) and desktop (`1440×900`) viewports, checking focus traps/visibility, hit targets, horizontal overflow, console/network errors, `prefers-reduced-motion`, theme rendering, and LCP/CLS/INP attribution. Fix any confirmed P0/P1 defects found or log them clearly in `## Comments` with file:line references.

## Acceptance criteria

- [ ] `ui-verification` probes pass across public landing, sign-in, event gallery, favourites, profile, and Studio Console with zero horizontal overflow and zero console/network errors.
- [ ] Keyboard-only traversal shows visible focus indicators on every interactive element, and Escape closes modals/lightboxes cleanly.
- [ ] `web-perf` reports measured LCP/CLS/INP targets (aiming LCP < 2.5s, CLS < 0.1) with any remaining bottleneck recorded clearly.
- [ ] `npm run typecheck --workspace=apps/web && npm run lint --workspace=apps/web && npm run test --workspace=apps/web && npm run build --workspace=apps/web` passes (plus Playwright smoke once `ci-testing-and-monitoring/01` exists).

## Comments
