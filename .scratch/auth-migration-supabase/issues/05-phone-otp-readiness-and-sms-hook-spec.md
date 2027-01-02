# 05 Add E.164 phone normalization and document MSG91 `Send SMS Hook` contract

Status: skipped (deferred — no Twilio/SMS provider access yet)
Blocked by: 02, 03

**What to build:** Prepare the app for future India **Phone OTP** (Rajkot / `+91`) without blocking launch on TRAI DLT approval. Add a shared E.164 phone normalizer/validator in `packages/shared`, wire optional `phone` editing on web & mobile profile screens (persisting to `profiles.phone`), and document the signed `Send SMS Hook` → **MSG91** Edge Function contract (Cloudflare Turnstile CAPTCHA, `+91` allowlist, rate limits, secret names) under `supabase/functions/` docs — leaving live SMS sending disabled until DLT templates are approved.

## Acceptance criteria

- [ ] `packages/shared` exports a tested E.164 phone normalizer/validator (accepts `+9198...` / 10-digit Indian numbers, rejects invalid input cleanly).
- [ ] Web and mobile profile screens allow viewing/updating an optional phone number persisted to `profiles.phone`.
- [ ] `supabase/functions/README.md` (or `docs/adr/` entry) documents the `Send SMS Hook` payload verification, MSG91 integration, Turnstile CAPTCHA requirement, and `+91` allowlist/rate limits.
- [ ] No fake SMS credentials or hardcoded phone OTP bypasses are committed anywhere.
- [ ] `npm run typecheck && npm run test --workspace=apps/web` passes.

## Comments
