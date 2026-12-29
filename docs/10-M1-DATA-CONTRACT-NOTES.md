# 10 — Milestone 1: Local Data Contract & Migration Assumptions

> **Status:** Local M1 data contract aligned to SQL schema (`@purusharth/shared`). Existing SQL files in `supabase/migrations/` remain untouched; no live database, Clerk webhook, or external service was modified.

---

## 1. `StudioRepository` Contract Summary

Defined in [packages/shared/src/repository.ts](file:///E:/Projects/purusharth-studio/packages/shared/src/repository.ts) and implemented by `MockRepository` in [packages/shared/src/mockRepository.ts](file:///E:/Projects/purusharth-studio/packages/shared/src/mockRepository.ts):

- `listEvents()` / `listPublicEvents()` / `joinEventByCode(rawCode)`
- `listPhotos(eventId?)`
- `listFavouritePhotoIds()` / `toggleFavourite(photoId)`
- `listNotifications()` / `markNotificationRead(id)` / `markAllNotificationsRead()`
- `getStorageSummary()`

---

## 2. SQL-to-Domain Column Mapping & Raw vs. Projected Rows

[packages/shared/src/mappers.ts](file:///E:/Projects/purusharth-studio/packages/shared/src/mappers.ts) explicitly separates **Raw SQL Rows** (`RawDbEventRow`, `RawDbPhotoRow`, `RawDbFavouriteRow`, `RawDbNotificationRow`, `RawDbStudioPolicyRow`, describing the selected SQL columns from [20261228000001_initial_schema.sql](file:///E:/Projects/purusharth-studio/supabase/migrations/20261228000001_initial_schema.sql) and omitting unselected table columns like `photos.updated_at` or `studio_policies.id`) from **Projected Read Models** (`ProjectedDbEventRow`, `ProjectedDbPhotoRow`, `ProjectedDbNotificationRow`, carrying joined/computed columns):

| Domain Field | Raw SQL Column (`20261228000001`) | Projected / Fallback Resolution |
| :--- | :--- | :--- |
| `StudioPhoto.uploadedBy` | `photos.uploaded_by` (`text not null`) | Mapped directly from `uploaded_by`. |
| `StudioPhoto.sizeBytes` | `photos.file_size_bytes` (`bigint not null`) | Mapped directly from `file_size_bytes`. |
| `StudioPhoto.category` | `photos.folder_id` (`uuid`, nullable) | Uses `ProjectedDbPhotoRow.folder_name` (from `event_folders.name`) or context override; defaults to `"Highlights"` when `folder_id` is `null`. |
| `StudioPhoto.caption` | `photos.filename` (`text not null`) | SQL has no `caption` column; uses `ProjectedDbPhotoRow.caption` if supplied, otherwise derives from `filename` without extension (`formatCaptionFromFilename`). |
| `StudioNotification.eventId` | `notifications.event_id` (`uuid`, nullable) | Preserved as `string \| null`; when `null`, `eventTitle` defaults to `"Purusharth Studio"`. |
| Date & Time Labels | `events.event_date` (`date`), `photos.captured_at` (`timestamptz` nullable) / `created_at`, `notifications.created_at` | Prefers projected display labels (`event_date_label`, `date_group_label`, `time_ago_label`) when present; otherwise formats ISO strings deterministically in UTC (`formatIsoDateLabel`, e.g. `"14 Feb 2026"`). |

---

## 3. Migration Assumptions (For Future Additive Migration)

Existing applied migrations (`20261228000001_initial_schema.sql`, `20261228000002_rls_policies.sql`) are preserved untouched. When a future additive migration is authored and reviewed by a qualified security reviewer, it is assumed to:

1. **Align to the Locked 4-Role Model:** Normalize `Guest`, `Admin`, `Studio Staff`, `Studio Admin` and retire `full`, `guest_selfie`, and `full_access` access modes.
2. **Add `events.is_public` & `events.cover_url`:** Replace `event_access_mode` portfolio filtering with `events.is_public` (`boolean`).
3. **Single Studio-Wide Staff Auto-Approval:** Use `studio_policies.auto_approve_staff` as the single source of truth, deprecating per-user `profiles.staff_auto_approve` and legacy `default_full_quota_bytes` / `require_full_approval`.
4. **Private Face Labels:** Scope `event_face_labels` strictly to `owner_user_id` (private per user initially).
5. **Quarantine & Quota Accounting:** `StudioStorageSummary` counts `counts_toward_user_quota = true` (`pending` + `approved`) toward personal upload usage (`photos.file_size_bytes`) and `counts_toward_user_quota = false` (`approved`) toward studio delivery storage, excluding `original_location = 'purged'`.
   - **Legacy `sizeMb` Conversion Assumption:** Prototype UI records that pre-date `sizeBytes` store `sizeMb` only. `resolvePhotoQuotaBytes` prefers exact `sizeBytes` (including `File.size` on new uploads) and falls back to decimal `Math.round(sizeMb * 1_000_000)` so quota math stays consistent with the `500 MB = 500,000,000 bytes` ZIP cap.
6. **ZIP Download Guardrail:** Client-side Web ZIP bulk downloads enforce `50` photos or `500,000,000` bytes, whichever comes first, and cover approved photos available to the requesting guest.

---

## 4. Security Work Left for Qualified Reviewer

- Postgres RLS policies for `Guest`, `Admin` (guest-upload deletion only), `Studio Staff` (assigned events only), and `Studio Admin`.
- Clerk JWT claim enforcement (`auth.jwt() ->> 'sub'`), `/api/webhooks/clerk` `svix` signature verification, and removal of `demoRole` / `x-actor-role`.

---

## 5. Future Adapter Integration Pattern (Non-Live Today)

`SyntheticSqlRepository` ([packages/shared/src/syntheticSqlRepository.ts](file:///E:/Projects/purusharth-studio/packages/shared/src/syntheticSqlRepository.ts)) implements the exact `StudioRepository` interface against SQL-shaped rows using [mappers.ts](file:///E:/Projects/purusharth-studio/packages/shared/src/mappers.ts). Existing Web (`studio-store.tsx`) and Mobile (`studio-context.tsx`) behaviour remains untouched on `MockRepository`.

When live integration begins after security review:
1. Introduce a repository factory (`createStudioRepository`) returning `MockRepository` when `NEXT_PUBLIC_USE_MOCK=true` and `SupabaseRepository` when disabled.
2. Replace `SyntheticSqlRepository`'s in-memory `SyntheticSqlState` arrays with authenticated Supabase queries (server/client), keeping the exact same `RawDb*Row` / `ProjectedDb*Row` mappers.
3. Wire [zipLimits.ts](file:///E:/Projects/purusharth-studio/packages/shared/src/zipLimits.ts) (`validateZipSelection`: `50` photos or `500 MB`, whichever comes first) into Web bulk-download triggers in Milestone 2.

---

## 6. Outstanding Decisions

- **Maximum Biometric Retention Window:** Still undecided (`selfies/` and `vector(512)` embeddings are deleted immediately upon consent withdrawal, but the maximum retention duration when consent is *not* withdrawn requires approval before Milestone 3).
- **Performance Targets:** `< 1.5s` gallery paint, `< 300ms` presign start, and `< 15s` GPU (`< 90s` CPU) face indexing remain provisional until benchmarked on staging.
