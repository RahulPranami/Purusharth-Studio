# 03 Add pgTAP RLS test suite proving quarantine, role, and audit invariants

Status: pending-verification
Blocked by: 02

**What to build:** Create `supabase/tests/rls.test.sql` using pgTAP so every critical security boundary is regression-tested automatically against Postgres 17. Cover guest visibility quarantine, face-match scoping, staff vs studio-admin privilege separation, self-escalation prevention, `claim_next_jobs` revocation, and append-only `audit_logs`.

## Acceptance criteria

- [x] `supabase/tests/rls.test.sql` creates isolated test users across `studio_admin`, `studio_staff`, `event_admin`, `event_guest`, and an unassociated user.
- [x] Proves `event_guest` cannot read `pending` or `rejected` photos.
- [x] Proves `event_guest` cannot read non-highlight approved photos unless matched via `face_matches`.
- [x] Proves `studio_staff` cannot edit `studio_policies` or delete events.
- [x] Proves `event_guest` / `event_admin` cannot self-escalate into `studio_members` or modify their own `storage_quota_bytes` / `moderation_status`.
- [x] Proves `audit_logs` rejects `UPDATE` and `DELETE`.
- [x] Proves `anon` and `authenticated` cannot execute `claim_next_jobs()`.
- [ ] Exact `supabase test db` output is recorded once `supabase` CLI + Docker are available (currently absent from PATH in this environment).

## Comments

- Created `supabase/tests/rls.test.sql` with 18 pgTAP assertions covering trigger provisioning, `claim_next_jobs()` revocation, `audit_logs` immutability, guest quarantine, face-match scoping, role separation, self-escalation prevention, and outsider isolation.
- Pending live execution: `supabase` CLI and `docker` are not installed in this environment.
