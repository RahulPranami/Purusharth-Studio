# 02 Wire upload → quarantine → moderation → `audit_logs` end-to-end

Status: open
Blocked by: 01, auth-migration-supabase/02, auth-migration-supabase/03

**What to build:** Connect the full photo lifecycle against the unified Supabase schema on both web and mobile: guest/event-admin uploads insert with `moderation_status = 'pending'`, `ai_status = 'waiting'`, and `counts_toward_user_quota = true`, enforce per-user quota checks, enqueue `background_jobs` (`generate_thumb`, `ai_face_index`), allow `Studio Staff` / `Studio Admin` to approve or reject from Studio Console, and record every moderation/delete/quota mutation in append-only `audit_logs`.

## Acceptance criteria

- [ ] Guest/Admin upload persists a `pending` photo row with `counts_toward_user_quota = true` and blocks upload cleanly when the user's quota is exceeded.
- [ ] Approved uploads become visible to authorised event viewers and insert a `photo.approved` row in `audit_logs`.
- [ ] Rejected uploads persist `rejection_reason`, remain invisible to `event_guest`, and insert a `photo.rejected` row in `audit_logs`.
- [ ] `Studio Admin` can delete any photo; `event_admin` can delete only guest-uploaded photos (`counts_toward_user_quota = true`) — enforced in UI and DB RLS alike.
- [ ] `background_jobs` rows are enqueued for thumbnail/indexing without blocking the UI upload response.
- [ ] `npm run verify && npm run lint --workspace=apps/mobile` passes.

## Comments
