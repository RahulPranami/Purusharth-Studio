# 05 Polish Studio Console moderation queue & stress-test worst-case data

Status: done
Blocked by: 01

**What to build:** Use `product-design` and `ui-design` (including `Break` / worst-case stress testing) on `apps/web/src/app/admin/page.tsx` (`Studio Console`). Prioritize fast operational scanning: clear moderation quarantine queue (`pending` / `approved` / `rejected`), explicit destructive confirmations, readable `audit_logs` timeline, quota/policy cards for `Studio Admin` (read-only/hidden for `Studio Staff`), and clean resilience against long Gujarati/English titles, 0-photo events, and huge queues — **zero showpiece scroll gimmicks or parallax**.

## Acceptance criteria

- [x] Moderation queue supports fast single & bulk approve/reject with explicit rejection reason input and inline confirmation feedback.
- [x] Role gating strictly matches `packages/shared/src/permissions.ts` (`Studio Staff` sees disabled role selector and cannot edit quotas via `canManagePoliciesAndQuotas(actorRole)`).
- [x] Audit log table wraps long summaries (`min-w-[200px] break-words`) while keeping action/actor/timestamp columns crisp and `whitespace-nowrap`.
- [x] Quota counts and `audit_logs` timestamps use `ps-tabular` (`font-variant-numeric: tabular-nums`).
- [x] `npm run typecheck --workspace=apps/web && npm run lint --workspace=apps/web && npm run test --workspace=apps/web && npm run build --workspace=apps/web` passes.

## Comments

- Imported and applied `canManagePoliciesAndQuotas(actorRole)` in `apps/web/src/app/admin/page.tsx` to gate both the role `<select>` and quota-mutation chips strictly to `Studio Admin`.
- Added `.ps-tabular` on quota usage figures and audit log timestamps, plus `break-words` / `whitespace-nowrap` layout resilience on the audit table.
- Verified: `typecheck`, `lint`, `test` (3 passed), and `next build` passed cleanly.
