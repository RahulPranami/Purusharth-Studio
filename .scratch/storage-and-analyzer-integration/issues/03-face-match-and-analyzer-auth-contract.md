# 03 Wire guest face-match flow and authenticated `analyzer.ts` contract

Status: open
Blocked by: 01, auth-migration-supabase/03

**What to build:** Update `apps/mobile/src/lib/analyzer.ts` (and equivalent web helper if added) to send authenticated requests (verified Supabase JWT / internal API proxy — never exposing `X-Internal-API-Key` inside `EXPO_PUBLIC_*` or `NEXT_PUBLIC_*`), wire `face_profiles` selfie enrollment with distinct-selfie checks, and read matched photos from `face_matches` in `event/[id]/face-match.tsx`, `family-faces.tsx`, and event galleries with clean processing/empty/error states.

## Acceptance criteria

- [ ] No server-only Analyzer API key or secret appears in any `EXPO_PUBLIC_*` or `NEXT_PUBLIC_*` variable.
- [ ] `analyzer.ts` attaches the user's Supabase access token (or calls a server-side proxy) and handles `401`, timeout, and offline errors with actionable UI states.
- [ ] Selfie upload validates distinctness via `isDistinctSelfie` from `packages/shared`, stores the selfie under the `selfies/` key prefix, and inserts/updates `face_profiles`.
- [ ] `event/[id]/face-match.tsx` and `family-faces.tsx` display matched photo counts and states (`waiting` / `queued` / `indexed` / `failed`) from `face_matches`.
- [ ] `npm run typecheck && npm run lint --workspace=apps/mobile` passes.

## Comments
