# 04 Align `packages/shared` types, mappers, and repositories with unified schema

Status: done
Blocked by: 01

**What to build:** Sync `packages/shared` (`types.ts`, `mappers.ts`, `schemas.ts`, `syntheticSqlRepository.ts`, `mockRepository.ts`) with the unified UUID / `studio_members` / 4-role Postgres schema (`storage_provider`, nullable `phone`, `modern-studio` font theme, `memory_telemetry` only if surfaced to admin) without breaking existing web or mobile consumers.

## Acceptance criteria

- [x] `packages/shared` maps cleanly between the 4 DB role slugs (`studio_admin`, `studio_staff`, `event_admin`, `event_guest`) and app `Role` labels (`Studio Admin`, `Studio Staff`, `Admin`, `Guest`) — zero `'full'` / `Full Access` mappings remain.
- [x] Mappers and `schemas.ts` accept `storage_provider` (`r2` | `local_s3` | `smb`) and nullable E.164 `phone`.
- [x] `syntheticSqlRepository.ts` reflects `studio_members` and UUID `profiles.id` conventions without referencing Clerk IDs.
- [x] `npm run typecheck` and `npm run test --workspace=apps/web` pass with zero regressions.

## Comments

- Added `DbStudioRole`, `DbEventRole`, `DbRole`, and `StorageProvider` to `packages/shared/src/types.ts`.
- Added `dbStudioRoleSchema`, `dbEventRoleSchema`, `storageProviderSchema`, `e164PhoneSchema`, and optional `storageProvider` on `uploadPhotoSchema` in `packages/shared/src/schemas.ts`.
- Added `RawDbProfileRow`, `RawDbStudioMemberRow`, `RawDbEventMemberRow`, `RawDbMemoryTelemetryRow`, `storage_provider`, and `mapDomainRoleToDbRole` in `packages/shared/src/mappers.ts`; removed legacy `'full'` and `'client'` role mappings.
- Updated `SyntheticSqlState` in `packages/shared/src/syntheticSqlRepository.ts` with optional `profiles` and `studioMembers` using `auth.users` UUID IDs.
- Verified: `npm run typecheck`, `npm run test --workspace=apps/mobile` (11 passed), `npm run test --workspace=apps/web` (3 passed).
