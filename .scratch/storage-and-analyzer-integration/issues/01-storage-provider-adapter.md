# 01 Define storage provider interface (`r2` | `local_s3` | `smb`) in `packages/shared`

Status: open
Blocked by: supabase-unified-schema/04

**What to build:** Add a concise, testable `StorageProvider` interface and media-URL resolver in `packages/shared` supporting `r2` (production Cloudflare R2 custom domain), `local_s3` (RustFS Docker simulation), and `smb` (future Synology/QNAP/TrueNAS adapter). Replace any hardcoded R2 bucket or domain assumptions in `apps/web` and `apps/mobile` helpers with the shared resolver.

## Acceptance criteria

- [ ] `packages/shared` defines `StorageProviderId` (`'r2' | 'local_s3' | 'smb'`), object-key helpers (`pending/`, `thumbs/`, `selfies/`), and a provider-agnostic media URL resolver with Zod config validation.
- [ ] No route handler, screen, or face-match helper in `apps/web/src` or `apps/mobile/src` hardcodes `R2_BUCKET_NAME` or SMB filesystem paths.
- [ ] Unit tests in `apps/web` verify URL resolution for `r2` and `local_s3` plus clear error handling for invalid/missing base URLs or unimplemented `smb` direct URL calls.
- [ ] `npm run typecheck && npm run test --workspace=apps/web` passes.

## Comments
