# Purusharth Studio — Product Specification

> **Scope:** Cross-platform photography platform across **Web** (`apps/web`), **Mobile** (`apps/mobile`), and **Studio Console** (`Purusharth Studio · Rajkot`, owner **Dhaval Kakadiya**).  
> **Monorepo:** Plain `npm` workspaces (`apps/*`, `packages/*`).  
> **Evidence Basis:** Direct inspection of `docs/`, `supabase/`, `packages/tokens/`, `apps/web/`, `apps/mobile/`, and `apps/api/`. External services (Clerk, Supabase, Cloudflare R2/D1/Workers, NAS) are **not** claimed as configured or live in production beyond static config/code references observed in the repository.

---

## 1. Current Implementation Inventory (Observed in Repository)

### 1.1 Monorepo & Packages
| Path | Current State | Notes / Gaps |
| :--- | :--- | :--- |
| [package.json](file:///E:/Projects/purusharth-studio/package.json) | **Implemented** (`workspaces: ["apps/*", "packages/*"]`) | `concurrently` boots `dev:web` and `dev:mobile`. No root `verify`, `test`, or `typecheck` scripts. |
| [packages/tokens/src/index.ts](file:///E:/Projects/purusharth-studio/packages/tokens/src/index.ts) | **Implemented** (`colors`, `radius`, `spacing`, `brand`, `highlightCategories`) | Missing `typographyThemes` (4 font themes currently duplicated in `apps/web` and `apps/mobile`). |
| `packages/shared` | **Not created** | Referenced in [docs/02-ARCHITECTURE-MONOREPO.md](file:///E:/Projects/purusharth-studio/docs/02-ARCHITECTURE-MONOREPO.md) and [AGENTS.md](file:///E:/Projects/purusharth-studio/AGENTS.md) for Slice 1 (`types`, Zod `schemas`, `permissions`, `repositories`). |

### 1.2 Web App (`apps/web`)
- **Framework:** Next.js `16.5.3`, React `19.3.1`, Tailwind `4.3.3` ([apps/web/package.json](file:///E:/Projects/purusharth-studio/apps/web/package.json), [apps/web/next.config.ts](file:///E:/Projects/purusharth-studio/apps/web/next.config.ts)).
- **Auth & Middleware:** `@clerk/nextjs` (`^7.15.3`) with bare `clerkMiddleware()` in [apps/web/src/proxy.ts](file:///E:/Projects/purusharth-studio/apps/web/src/proxy.ts), plus routes `sign-in`, `sign-up`, `sso-callback`, and custom editorial auth UI in [apps/web/src/components/editorial-auth.tsx](file:///E:/Projects/purusharth-studio/apps/web/src/components/editorial-auth.tsx).
- **Routes Implemented:**
  - `/` ([apps/web/src/app/page.tsx](file:///E:/Projects/purusharth-studio/apps/web/src/app/page.tsx)): Public portfolio landing (`PublicLanding`) when signed out; signed-in Events gallery grid/list, search, category filter (`All`, `Wedding`, `Engagement`, `Kanku Pagla`), Join with Code modal, QR modal.
  - `/events/[id]` ([apps/web/src/app/events/%5Bid%5D/page.tsx](file:///E:/Projects/purusharth-studio/apps/web/src/app/events/%5Bid%5D/page.tsx)): Gallery folder/category filters, `Photos of You` scan simulation, dark Espresso lightbox (keyboard `Esc`/`←`/`→`/`F`), upload modal (quarantined to `pending`), QR share modal, event settings modal, participants modal.
  - `/favourites` ([apps/web/src/app/favourites/page.tsx](file:///E:/Projects/purusharth-studio/apps/web/src/app/favourites/page.tsx)): Private saved photos grid with un-favourite toggle. **No bulk download / ZIP export implemented.**
  - `/profile` ([apps/web/src/app/profile/page.tsx](file:///E:/Projects/purusharth-studio/apps/web/src/app/profile/page.tsx)): Profile edit, `Family Faces` (add/toggle/remove), `Close Friends` (static list), `Preferences` (4 font themes, light/dark, download quality toggle, `demoRole` switcher), Support links.
  - `/admin` ([apps/web/src/app/admin/page.tsx](file:///E:/Projects/purusharth-studio/apps/web/src/app/admin/page.tsx)): Studio Console with tabs (`overview`, `approvals`, `events`, `uploads`, `users`, `audit`), create/update event, single/batch approve & reject, quota & role editors, `autoApproveStaff` / `enforceUploadLimits` toggles.
- **State & Persistence:** [apps/web/src/components/studio-store.tsx](file:///E:/Projects/purusharth-studio/apps/web/src/components/studio-store.tsx) uses React Context + `localStorage` (`ps_web_store_v1`) + best-effort `fetch` calls to `NEXT_PUBLIC_API_URL` (defaults to `https://purusharth-studio-api.purusharth-studio.workers.dev`).
- **Missing in Web:** `@purusharth/tokens` is linked as `"^1.0.0"` instead of `"*"`; no Vitest or Playwright test harness/tests; no bulk download; no face naming on detected faces; no real Supabase client.

### 1.3 Mobile App (`apps/mobile`)
- **Framework:** Expo SDK `58`, React `19.3.0`, `expo-router`, `@clerk/expo` `^4.18.11`, Google Fonts packages ([apps/mobile/package.json](file:///E:/Projects/purusharth-studio/apps/mobile/package.json), [apps/mobile/app.json](file:///E:/Projects/purusharth-studio/apps/mobile/app.json), [apps/mobile/eas.json](file:///E:/Projects/purusharth-studio/apps/mobile/eas.json)).
- **Routes Implemented:**
  - `(auth)/sign-in` ([apps/mobile/src/app/(auth)/sign-in.tsx](file:///E:/Projects/purusharth-studio/apps/mobile/src/app/(auth)/sign-in.tsx)) + `sso-callback.tsx`: Email code OTP & Google SSO via Clerk.
  - `(app)/(tabs)/index.tsx`, `favourites.tsx`, `profile.tsx`: Events home (with search, category highlights, notifications bell), Favourites tab, Profile tab.
  - `(app)/join-event.tsx`, `(app)/notifications.tsx`, `(app)/family-faces.tsx`: Join by code, notifications list + mark-all-read, Family Faces management.
  - `(app)/event/[id].tsx`, `invite.tsx`, `participants.tsx`, `settings.tsx`, `face-match.tsx`: Event gallery (folder filters, date grouping, sort, multi-select bulk Favourite & Album Pick, guest upload modal), QR invite, participants/roles, event settings, face match view.
  - `(app)/photo/[id].tsx`: Lightbox viewer.
  - `(app)/studio-console.tsx`: Tabs (`approvals`, `uploads`, `users`, `audit`) with live upload queue simulation (`wifiOnlyUploads`, `queuePaused`, `simulateQueueTick`).
- **State & Persistence:** [apps/mobile/src/context/studio-context.tsx](file:///E:/Projects/purusharth-studio/apps/mobile/src/context/studio-context.tsx) uses React Context + `SecureStore`/`localStorage` + [apps/mobile/src/lib/api.ts](file:///E:/Projects/purusharth-studio/apps/mobile/src/lib/api.ts) pointing to `EXPO_PUBLIC_API_URL` (`purusharth-studio-api.purusharth-studio.workers.dev`).
- **Missing in Mobile:** `@purusharth/tokens` is not yet in `apps/mobile/package.json` (uses local [apps/mobile/src/constants/theme.ts](file:///E:/Projects/purusharth-studio/apps/mobile/src/constants/theme.ts)); no Jest / RNTL tests; no real image picker upload to R2 or bulk download.

### 1.4 Backend APIs & Database Definitions (Divergent Tracks)
- **Track A — Prototyped Cloudflare Worker (`apps/api`, To Be Retired):**
  - [apps/api/cloudflare.config.ts](file:///E:/Projects/purusharth-studio/apps/api/cloudflare.config.ts) defines Worker `purusharth-studio-api`, D1 `purusharth-studio-db`, and R2 bucket `purusharth-studio`.
  - [apps/api/schema.sql](file:///E:/Projects/purusharth-studio/apps/api/schema.sql) defines SQLite/D1 tables (`events`, `photos`, `participants`, `favourites`, `notifications`, `audit_logs`, `policies`).
  - [apps/api/src/index.ts](file:///E:/Projects/purusharth-studio/apps/api/src/index.ts) implements REST endpoints (`/api/health`, `/media/*`, `/api/media`, `/api/bootstrap`, `/api/events/join`, etc.) using an **unverified `x-actor-role` header** (`owner` / `staff` / `client`) and hardcoded `'demo-user'` for favourites.
- **Track B — Target Backend (`supabase/` & `docs/04-DATA-MODEL-AND-API.md`):**
  - [supabase/migrations/20261228000001_initial_schema.sql](file:///E:/Projects/purusharth-studio/supabase/migrations/20261228000001_initial_schema.sql) + [supabase/migrations/20261228000002_rls_policies.sql](file:///E:/Projects/purusharth-studio/supabase/migrations/20261228000002_rls_policies.sql) + [supabase/seed.sql](file:///E:/Projects/purusharth-studio/supabase/seed.sql) define Postgres 17 + `pgvector` (512-d ArcFace), Clerk JWT RLS (`auth.jwt() ->> 'sub'`), `background_jobs` (`claim_next_jobs`), and immutable `audit_logs`.
  - **Not yet implemented in repo:** No Python InsightFace worker, no Studio NAS `cloudflared` / sync daemon, no Next.js Clerk webhook (`/api/webhooks/clerk`) or Supabase repository adapter.

---

## 2. Product Glossary & Locked 4-Role Model

### 2.1 Core Domain Terms
- **Purusharth Studio:** Official studio brand (`@purusharth_studio_`, Rajkot, owner Dhaval Kakadiya). Never mention a founding/brand year in UI or copy.
- **Event Code:** 6-character uppercase alphanumeric invite code (e.g. `OXSUB0`) used to join a private event. *(Never `U-Code`.)*
- **Favourite / Favourites:** British spelling for user-shortlisted photos; includes optional `Album Pick` flag for couple/print selection.
- **Quarantine (`pending`):** Default moderation state for non-staff uploads; invisible in public/guest galleries and excluded from AI face indexing until approved.
- **Studio Console:** Dedicated workspace (`/admin` on Web, `studio-console` on Mobile) for `Studio Staff` and `Studio Admin`.
- **Personal Upload Quota:** Storage accounting (`counts_toward_user_quota = true`) tracking only client-uploaded photos (`pending` + `approved`), never studio-delivered photos.

### 2.2 Locked 4-Role Model vs. Legacy Repo Terminology
The locked role taxonomy is strictly **4 roles**: **`Guest`**, **`Admin`**, **`Studio Staff`**, and **`Studio Admin`**. The legacy `Guest Access` / `Full Access` split is **retired** (`Guest` is a single client viewer/uploader role per event).

| Locked Role | Legacy Repo Equivalents | Resolution & Remaining Schema Cleanup |
| :--- | :--- | :--- |
| **Guest** | `Guest Access` (`guest`), `Full Access` (`full`), `client` (`DemoRole`) | **Collapsed:** Legacy `Guest Access` vs `Full Access` split is removed. All `Guest` members of an event share the same gallery folder visibility and default upload quota. |
| **Admin** | `Event Admin` (`admin` in SQL `event_role`) | **Event-Scoped Host:** Couple/host for a specific event. Can manage event participants and settings for their event; cannot access Studio Console or other clients' events. |
| **Studio Staff** | `Studio Staff`, `staff` (SQL `studio_role` & `event_role`, `DemoRole`) | **Assigned Events Only:** Photographer/editor assigned to specific events. Cannot change global quotas, staff roles, or delete events. |
| **Studio Admin** | `Owner Admin`, `owner_admin` (SQL `studio_role`), `owner` (`DemoRole`) | **Full Studio Control:** Manages all events, policies, quotas, staff assignments, and deletions across Studio Console. |

---

## 3. User Journeys

1. **Public Event Discovery (Unauthenticated Visitor)**
   - Lands on Web `/` (`PublicLanding`) or Mobile guest preview → browses curated public portfolio events (`is_public = true`), Instagram category highlights (`Wedding`, `Engagement`, `Brides`, `Baby Shower`, `Kanku Pagla`, `Stories`, `BTS`, `Panchmasi`), and wedding films → clicks a public gallery to view approved photos, or clicks Sign In to unlock private events.
2. **Account Onboarding & Personal Event Dashboard (`Guest` / `Admin`)**
   - Signs in via Clerk (Email verification code OTP or Google SSO) → lands on Personal Event Dashboard (`Your Galleries`) → searches/filters joined events, views unread notification badge, switches appearance font theme (`Instrument Serif + DM Sans` default + `Noto Sans Gujarati` fallback) in Profile.
3. **Event Creation & Joining**
   - **Creation (`Studio Admin`):** Opens Studio Console → Events → creates event with title, date, category, `is_public` portfolio flag, destination (`Cloud R2` / `Studio NAS Sync` / `Both`) → system generates 6-char `Event Code`.
   - **Joining (`Guest` / `Admin`):** Clicks `Join with Code`, scans QR or enters `Event Code` (e.g. `OXSUB0`) → event is added to personal dashboard and persisted.
4. **Event Sharing (Code, QR & Link)**
   - Opens Event Share modal/screen → copies `Event Code`, copies invite link, or displays branded `LuxuryQR` card. Role-guarded invite controls prevent `Guest` from issuing elevated (`Admin` / `Studio Staff`) invites.
5. **Photo Galleries, Lightbox, Favourites & Bulk Downloads**
   - Opens event → filters by folder (`All Photos`, `Highlights`, `Wedding`, `Engagement`, `Photos of You`) and date group → opens full-bleed Espresso Charcoal (`#1A1615`) lightbox (`←`/`→`/`F`/`Esc` on Web, swipe on Mobile) → hearts photos to `Favourites` or marks `Album Pick` (single or multi-select) → downloads WebP preview or Original HD *(bulk ZIP download is specified, not yet built)*.
6. **Photo Submissions & Moderation Quarantine**
   - `Guest` / `Admin` uploads photo (if `allow_guest_uploads` is enabled) → stored in `pending` quarantine (invisible in gallery, excluded from AI indexing, counted toward personal upload quota).
   - `Studio Staff` / `Studio Admin` opens Studio Console → Approvals → reviews pending queue → clicks `Approve` (publishes to gallery, triggers thumbnail/NAS/AI jobs, writes `audit_logs`) or `Reject` with reason (scheduled for 30-day purge, writes `audit_logs`).
7. **Participant Management (`Admin` / `Studio Admin`)**
   - Opens Event Participants → adds participant by email/role or changes existing participant role → role changes write to `audit_logs`.
8. **AI Face Matching & Optional Face Naming**
   - User opens `Family Faces` or Event `Find My Photos` → enrolls primary selfie (with distinct-face check) and optional family member faces → views skeleton-shimmer scan state → browses matched `Photos of You`. *(Optional shared face naming across an event is provisional pending Slice 6 feasibility/privacy check.)*
9. **Storage Usage Reporting & Studio Operations (`Studio Staff` / `Studio Admin`)**
   - `Studio Admin` views KPI overview, manages `Users & Quotas` (inspects `usedMb / quotaMb` excluding studio-delivered photos, warns at ≥80%, toggles `enforce_upload_limits`), monitors `Live Upload / NAS Sync` queue (`Pause`/`Resume`, `Wi-Fi Only`), and audits immutable `audit_logs`.

---

## 4. Screen Inventory (Web, Mobile & Studio Console)

Reference design map in [docs/03-DESIGN-SYSTEM.md](file:///E:/Projects/purusharth-studio/docs/03-DESIGN-SYSTEM.md) covers **48 Stitch screens** (36 Client + 12 Studio Console). Below is the cross-platform route mapping against current code:

| Area | Web Route (`apps/web`) | Mobile Route (`apps/mobile`) | Stitch Ref(s) | Status in Repo |
| :--- | :--- | :--- | :--- | :--- |
| Public Landing & Events Home | `/` | `(app)/(tabs)/index.tsx` | `d1`, `m2` | **Implemented (Mock/API)** |
| Auth (Sign-In / Sign-Up / OTP / SSO) | `/sign-in`, `/sign-up`, `/sso-callback` | `(auth)/sign-in.tsx`, `sso-callback.tsx` | `d11`, `d12`, `m1`, `m13` | **Implemented (Clerk)** |
| Join Event by Code | Modal on `/` | `(app)/join-event.tsx` | `d13`, `m14` | **Implemented** |
| Notifications | Popover in `AppShell` | `(app)/notifications.tsx` | `d14`, `m15` | **Implemented** |
| Event Gallery & Lightbox | `/events/[id]` | `(app)/event/[id].tsx`, `photo/[id].tsx` | `d2`, `d6`, `d18`, `m3`, `m4`, `m16` | **Implemented (No Bulk Download)** |
| Event Share & QR | Modal on `/events/[id]` | `(app)/event/[id]/invite.tsx` | `d4`, `m5` | **Implemented** |
| Event Settings & Participants | Modals on `/events/[id]` | `(app)/event/[id]/settings.tsx`, `participants.tsx` | `d3`, `d5`, `d16`, `d19`, `m7`–`m10` | **Implemented** |
| Favourites | `/favourites` | `(app)/(tabs)/favourites.tsx` | *(Shared gallery pattern)* | **Implemented (No Bulk Download)** |
| Face Match & Family Faces | `/events/[id]` (`Photos of You`), `/profile` | `(app)/event/[id]/face-match.tsx`, `(app)/family-faces.tsx` | `d8`, `d10`, `d15`, `d17`, `m11`, `m12`, `m17`, `m18` | **Mocked UI (No InsightFace / Naming)** |
| Profile & Appearance | `/profile` | `(app)/(tabs)/profile.tsx` | `d7`, `m6` | **Implemented** |
| Studio Console (Overview, Approvals, Events, Uploads, Users, Audit) | `/admin` (6 tabs) | `(app)/studio-console.tsx` (4 tabs) | `a1`–`a6`, `am1`–`am6` | **Implemented (Mock/D1, Unverified Role)** |

---

## 5. Service Responsibility Diagram

> **Locked Architecture:** Target **Next.js API + Supabase Postgres 17 (`pgvector` + Clerk JWT RLS) + Cloudflare R2 + Studio NAS**. The prototype Cloudflare Worker + D1 (`apps/api`) is **retired** once Slice 8 migrates off the demo URL.

```mermaid
flowchart LR
  subgraph Clients["Client Surfaces"]
    Web["apps/web (Next.js 16 + Tailwind 4)"]
    Mobile["apps/mobile (Expo SDK 58)"]
  end

  subgraph Shared["Workspace Packages"]
    Tokens["packages/tokens"]
    SharedPkg["packages/shared (Planned: Types, Zod, Permissions, Repo)"]
  end

  subgraph Auth["Identity"]
    Clerk["Clerk (Email OTP + Google SSO, JWT)"]
  end

  subgraph Backend["API & Data Layer"]
    NextAPI["Next.js Route Handlers / BFF (Planned)"]
    CFWorker["apps/api Cloudflare Worker (Prototype D1 — To Retire)"]
    Supabase["Supabase Postgres 17 + pgvector + RLS (Target Schema)"]
  end

  subgraph Storage["Hybrid Media Storage"]
    R2["Cloudflare R2 (pending/, thumbs/, selfies/)"]
    NAS["Studio NAS + cloudflared Tunnel (Originals)"]
  end

  subgraph Workers["Studio PC Worker (Target)"]
    PyWorker["Python InsightFace + Thumb + NAS Sync Worker"]
  end

  Web --> Tokens
  Mobile --> Tokens
  Web -.-> SharedPkg
  Mobile -.-> SharedPkg
  Web --> Clerk
  Mobile --> Clerk
  Web --> CFWorker
  Mobile --> CFWorker
  Web -.-> NextAPI
  NextAPI -.-> Supabase
  NextAPI -.-> R2
  CFWorker --> R2
  PyWorker -.-> Supabase
  PyWorker -.-> R2
  PyWorker -.-> NAS
```

---

## 6. Data Entity Inventory

| Entity | Target Postgres (`supabase/migrations/`) | Prototype D1 (`apps/api/schema.sql`) | Client Store (`studio-store.tsx` / `studio-context.tsx`) | Key Fields & Rules |
| :--- | :--- | :--- | :--- | :--- |
| **StudioPolicy** | `studio_policies` (singleton) | `policies` (KV) | Context booleans | `enforce_upload_limits` (`false` default), `default_guest_quota_bytes` (`2 GB`), `auto_approve_staff`, `quarantine_retention_days` (`30`). *(Legacy `default_full_quota_bytes` to be removed.)* |
| **Profile** | `profiles` | *Missing* | Clerk `useUser()` + `demoRole` | `id` (Clerk `sub`), `studio_role`, `font_theme`, `storage_quota_bytes`, `status`. |
| **Event** | `events` | `events` | `WebEvent` / `StudioEvent` | `id`, `slug`, `invite_code` (6-char uppercase), `allow_guest_uploads`, `status` (`live`/`indexing`/`delivered`/`archived`), `is_public` *(add to SQL)*. |
| **EventFolder** | `event_folders` | *Missing (category string)* | Category string | `event_id`, `name`, `sort_order`, `is_public_highlight`. |
| **EventMember** | `event_members` | `participants` | `WebParticipant` | `event_id`, `user_id`, `role`, `muted`, `usedMb`/`quotaMb` (in client/D1). |
| **Photo** | `photos` | `photos` | `WebPhoto` / `EventPhoto` | `moderation_status` (`pending`/`approved`/`rejected`), `original_location` (`r2_pending`/`nas_synced`/`purged`), `counts_toward_user_quota`, `quality_flag`, `ai_status`. |
| **Favourite** | `favourites` | `favourites` | `favouriteIds`, `albumPickIds` | `(user_id, photo_id)`, `is_album_pick`. |
| **FaceProfile** | `face_profiles` | *Missing* | `WebFamilyFace` / `FamilyFace` | `owner_user_id`, `label`, `relation`, `is_primary`, `selfie_storage_key`, `embedding` (`vector(512)`). |
| **FaceDetection / FaceMatch** | `face_detections`, `face_matches` | *Missing* | `matchedFace` boolean | `bbox`, `embedding`, `confidence`. |
| **Notification** | `notifications` | `notifications` | `WebNotification` / `NotificationItem` | `user_id`, `event_id`, `type`, `title`, `read_at` / `unread`. |
| **BackgroundJob** | `background_jobs` | *Missing* | `uploadQueue` (mobile) | `job_type` (`generate_thumb`, `nas_pull`, `ai_face_index`, `purge_expired`, `archive_event`), `status`. |
| **AuditLog** | `audit_logs` (append-only trigger) | `audit_logs` | `WebAuditLog` / `AuditLogEntry` | `actor_id`, `action`, `target_type`, `target_id`, `metadata`, `created_at`. |

---

## 7. Dependencies Between Features

```mermaid
flowchart TD
  S1["Shared Tokens, Schemas & Auth (Clerk)"] --> S2["Events Dashboard & Join by Code"]
  S1 --> S3["Profile, Appearance & Family Faces"]
  S2 --> S4["Event Gallery, Folders & Lightbox"]
  S4 --> S5["Favourites, Album Picks & Bulk Download"]
  S2 --> S6["Event Sharing (Code, QR, Link) & Participants"]
  S4 --> S7["Guest/Client Uploads & Moderation Quarantine"]
  S6 --> S7
  S7 --> S8["Studio Console (Approvals, Quotas, Audit Logs)"]
  S3 --> S9["AI Face Matching & Optional Face Naming"]
  S7 --> S9
  S8 --> S10["Live Backend, R2 Signed Uploads, NAS & InsightFace Worker"]
  S9 --> S10
```

Key hard dependencies:
- **Moderation Quarantine before Gallery & AI:** Guest uploads cannot appear in Event Gallery (`S4`) or trigger AI Face Matching (`S9`) until approved in Studio Console (`S8`).
- **Shared Package (`packages/shared`) before Backend Swap:** Role guards, Zod validation, and repository interfaces must be unified before replacing `MockRepository` with Supabase (`S10`).
- **Clerk JWT Verification before Multi-User Production:** Real RLS and per-user quotas cannot be enforced while `apps/api` trusts an unverified `x-actor-role` header.

---

## 8. Revised Proposed Slice Sequence

Reconciles [docs/06-BUILD-ROADMAP.md](file:///E:/Projects/purusharth-studio/docs/06-BUILD-ROADMAP.md) with the actual codebase and locked product decisions:

| Slice | Focus | What Exists Today | Remaining Work |
| :--- | :--- | :--- | :--- |
| **1** | **Shared Foundation, 4-Role Model & Test Harness** | `packages/tokens`, Clerk UI on Web/Mobile | Create `packages/shared` (types, Zod schemas, 4-role permissions for `Guest`/`Admin`/`Studio Staff`/`Studio Admin`, `Repository` interface + `MockRepository`); add `typographyThemes` to `packages/tokens` with `quiet-luxury` default; link `@purusharth/tokens` (`*`) in Mobile & Web; set up `Vitest`, `Playwright`, `Jest`, and root `verify` scripts. |
| **2** | **Public Discovery, Onboarding & Events Dashboard** | Web `PublicLanding` + `/`, Mobile `(tabs)/index` + `join-event` + `notifications` | Wire Web & Mobile dashboards to `packages/shared` `MockRepository`; support `is_public` portfolio flag; ensure real state persistence and unread notification badge sync. |
| **3** | **Gallery, Lightbox, Favourites & Bulk Download** | Gallery filters, Lightbox, single/bulk Favourite & Album Pick | Implement **Bulk Download** (multi-select ZIP/batch download on Web & native share/save on Mobile) respecting Original HD vs WebP preference. |
| **4** | **Sharing, QR, Event Settings & Participants** | `LuxuryQR`, Event Settings, Participants modals/screens | Enforce 4-role invite/participant guards (`Guest` cannot issue `Admin`/`Studio Staff` invites); wire `audit_logs` writes on every role/event mutation. |
| **5** | **Uploads, Quarantine & Studio Moderation** | Upload modals, Studio Console Approvals tab, Mobile queue | Unify upload validation, enforce `pending` quarantine across all views, add rejection reason persistence, batch approve/reject, and Studio Console event creation/assignment. |
| **6** | **AI Face Match, Family Faces & Optional Face Naming** | `Family Faces` UI, simulated `Photos of You` scan | Add distinct-face validation, skeleton-shimmer states, and evaluate/implement **optional shared face naming** (persisted in `MockRepository` before AI worker integration). |
| **7** | **Studio Console: Users, Quotas, Policies & Audit Logs** | Admin KPIs, Users/Quotas UI, Policy toggles, Audit tab | Enforce `counts_toward_user_quota` math (personal uploads only), ≥80% quota warnings, `enforce_upload_limits` blocking check, and `Studio Staff` assigned-event scoping. |
| **8** | **Supabase + R2/NAS Cutover & Retire `apps/api` (D1)** | `apps/api` (D1+R2) AND `supabase/migrations/` (unconnected) | Add `is_public` & 4-role cleanup to `supabase/migrations/`; build Next.js API + Clerk webhook + R2 presigned uploads; deploy Python InsightFace + NAS sync worker; retire `apps/api` (D1); run full E2E verification. |

---

## 9. Locked Decisions & Remaining Open Product Decisions

### 9.1 Locked Decisions
1. **4-Role Model:** Strictly `Guest`, `Admin`, `Studio Staff`, `Studio Admin`. Retire `Guest Access` vs `Full Access` split.
2. **Backend Consolidation:** Retire `apps/api` (Cloudflare D1) in favour of **Next.js API + Supabase Postgres (`pgvector` + Clerk JWT RLS) + Cloudflare R2 + Studio NAS**.
3. **Public Portfolio Flag:** Add `is_public` boolean to `events` so future portfolio events can be published directly from Studio Console.

### 9.2 Remaining Open Product Decisions
1. **`Admin` Deletion & Moderation Scope:** Can event-level `Admin` (couple/host) approve/reject or delete `Guest`-uploaded photos in their event, or only manage participants?
2. **`Studio Staff` Auto-Approve Precedence:** `auto_approve_staff` exists both globally (`studio_policies`) and per-user (`profiles.staff_auto_approve`). Confirm which takes precedence and how `Studio Staff` event assignments are edited in Studio Console.
3. **Bulk Download Mechanics & Limits:** Confirm maximum photo count / size per bulk ZIP download on Web and whether `Guest` can bulk-download all event photos or only `Favourites`.
4. **Optional Face Naming Feasibility (Provisional):** Shared face naming across an event is desired tentatively, pending a feasibility, UX, and privacy check before Slice 6.

---

## 10. Acceptance Criteria Per Slice

- **Slice 1 (Foundation & Harness):** `packages/shared` exports types, Zod schemas, 4-role permission helpers (`Guest`, `Admin`, `Studio Staff`, `Studio Admin`), and `MockRepository`. Both `apps/web` and `apps/mobile` resolve `@purusharth/tokens` and `@purusharth/shared` via `"*"`. `npm run verify` runs `typecheck`, `lint`, and unit tests (`Vitest` / `Jest`) with 0 errors.
- **Slice 2 (Discovery, Onboarding & Dashboard):** Signed-out visitor sees public portfolio (`is_public`); Clerk sign-in unlocks personal dashboard; joining via 6-char `Event Code` (`OXSUB0`) persists across reload; `Mark all read` clears bell badge count.
- **Slice 3 (Gallery, Lightbox, Favourites & Bulk Download):** Folder tabs, sort, and date groups filter approved photos only; Lightbox supports keyboard/swipe navigation and Favourite toggle synced with `/favourites`; multi-select **Bulk Download** exports selected photos (Web ZIP / Mobile save) and respects Original vs WebP setting.
- **Slice 4 (Sharing, QR, Settings & Participants):** QR code and copyable link/code work for current event; `Guest` cannot access `Admin` / `Studio Staff` invite or participant management controls; editing event or changing participant role persists and appends an `audit_logs` row.
- **Slice 5 (Uploads & Moderation Quarantine):** `Guest` upload enters `moderation_status = 'pending'` and is **invisible** in event gallery and `/favourites`; Studio Console displays pending count, approves/rejects (with reason) single or batch, and approved photos immediately appear in gallery with `audit_logs` entries.
- **Slice 6 (AI Face Match & Optional Face Naming):** Primary selfie enrollment rejects duplicate/invalid faces with friendly guidance; adding/naming a family face persists across reload; `Photos of You` shows skeleton-shimmer loading state and filters matched photos.
- **Slice 7 (Studio Console: Users, Quotas, Policies & Audit):** KPI counts compute live from state; quota bar counts **only** `counts_toward_user_quota = true` uploads (excludes studio photos) and warns at ≥80%; enabling `enforce_upload_limits` blocks uploads exceeding quota; `Studio Staff` sees only assigned events; `audit_logs` is read-only and complete.
- **Slice 8 (Live Backend, R2/NAS & Production):** `apps/api` (D1) is retired; zero unverified `x-actor-role` headers; Clerk JWT verified end-to-end; R2 presigned uploads land in `pending/`; Python worker generates WebP thumbs, syncs originals to NAS, and indexes 512-d InsightFace vectors; full Playwright E2E suite passes against staging.

---

## 11. Contradictions Found Against `AGENTS.md` & Legacy `docs/`

These existing repo files still contain superseded terminology/settings and should be aligned in Slice 1 (or Slice 8 for SQL):

1. **`AGENTS.md` & `docs/01-PRODUCT-RULES.md`:** Still define `Event Admin`, `Full Access`, `Guest Access`, and `Owner Admin`, and require locking the `Full Access` invite tab. Superseded by the locked 4-role model (`Guest`, `Admin`, `Studio Staff`, `Studio Admin`).
2. **`docs/05-TESTING-AND-QUALITY-BAR.md`:** References `Bodoni Moda` / `Plus Jakarta Sans` and standalone `purusharth-web` / `purusharth-mobile` repos, whereas `AGENTS.md` & `docs/03-DESIGN-SYSTEM.md` specify `Instrument Serif` + `DM Sans` (default) inside the `npm` workspaces monorepo.
3. **`apps/web/src/app/layout.tsx` & `apps/mobile/src/constants/font-themes.ts`:** Default font is currently `bricolage` (`Bricolage Grotesque + DM Sans`), whereas `AGENTS.md` & `docs/03-DESIGN-SYSTEM.md` specify `instrument` (`quiet-luxury`: `Instrument Serif + DM Sans`) as default.
4. **`supabase/migrations/20261228000001_initial_schema.sql` & `02_rls_policies.sql`:** Still define `studio_role` (`'owner_admin'`, `'staff'`), `event_role` (`'admin'`, `'full'`, `'guest'`, `'staff'`), `event_access_mode` (`'guest_selfie'`, `'full_access'`), `default_full_quota_bytes`, and lack `events.is_public`.
