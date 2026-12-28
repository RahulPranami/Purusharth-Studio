# 06 — Feature-by-Feature Build Roadmap (8 Vertical Slices)

Build **one vertical slice at a time**. Recommended rhythm: **Web Slice N (`purusharth-web`) → `npm run verify` → mirror Mobile Slice N (`purusharth-mobile`) → `npm run verify`**. Phase 1 runs on persistent **`MockRepository`** (`localStorage` / `AsyncStorage`); Phase 2 swaps in **`SupabaseRepository`**.

| Slice | Feature / Flow | Screens Used | Core Working Behavior | Test Gate |
| :--- | :--- | :--- | :--- | :--- |
| **1** | **Foundation, Tokens & Auth** | `m1`, `m13`, `d11`, `d12` | `src/lib/tokens.ts`, `permissions.ts`, `schemas.ts`, fonts, `logo.jpg`, test harness (`Vitest` + `Playwright` / `Jest`), `+91` phone + mock OTP login (`123456`), role switcher (`Owner` / `Staff` / `Client`) | Unit tests for phone/OTP/roles + Playwright login flow |
| **2** | **Events Home, Join Code & Notifications** | `m2`, `m14`, `m15`, `d1`, `d13`, `d14` | Event list/grid toggle, search, filter, live `OXSUB0` code lookup + Join, mark-all-read notifications updating bell badge count | Join event persists across reload; bell badge decrements |
| **3** | **Event Gallery, Lightbox & Favourites** | `m3`, `m4`, `m16`, `d2`, `d6`, `d18` | Folder tabs (`All`, `Highlights`, `Wedding`, `Kanku Pagla`, `Favourites`), date grouping, sort, multi-select bulk Favourite / Album Pick, dark Espresso Lightbox (`←`/`→`/`F`/`Esc` on web, swipe on mobile) | Toggle favourite syncs to Favourites tab & lightbox |
| **4** | **Sharing, QR, Settings & Participants** | `m5`, `m7`, `m8`, `m9`, `m10`, `d3`, `d4`, `d5`, `d16`, `d19` | Copyable link & `OXSUB0` code, real generated QR code (`qrcode`), role-locked `Full Access` invite tab, Edit Event name/date/cover, Add Guest, Change Role action sheet | Guest cannot open Full Access invite; role change writes audit log |
| **5** | **Uploads & Moderation Quarantine** | `a5`, `am2`, `am4`, `a4` | Guest/Full Access uploads enter `pending` (hidden from gallery!). Studio Console shows Pending Approvals (`18`), `Approve`/`Reject` (single + batch + reason), `Auto-approve Staff` toggle, venue Live Upload queue (`Pause`/`Resume`) | Playwright: Guest uploads → invisible in gallery → Admin approves → visible! |
| **6** | **AI Face Match & Family Faces** | `m11`, `m12`, `m17`, `m18`, `d8`, `d10`, `d15`, `d17` | Selfie enrollment, distinct-face validation (with friendly error), Add Family Face, progressive skeleton scanning state, filtered `Photos of You` grid | Rejects duplicate selfie; family face persists across reload |
| **7** | **Studio Console: Users, Quotas & Staff** | `a1`, `a2`, `a3`, `a6`, `am1`, `am3`, `am5`, `am6` | Admin KPI overview computed live from state, Events table filters, Users directory + Quota Inspector drawer (`2 GB / 5 GB / Unlimited`, warns ≥80%), Staff assignments, `Enforce Limits` policy toggle + Audit Log viewer | Quota change updates progress bar; enforcing limit blocks oversized guest upload |
| **8** | **Live Backend, NAS Agent & Production** | *(All routes)* | Swap `MockRepository` → `SupabaseRepository` (Auth OTP, Postgres + RLS), **Cloudflare R2** signed uploads + WebP thumbs, Python InsightFace worker, lightweight NAS watch-folder sync daemon (`rclone`/Node), **Vercel** + **Expo EAS** deploy | Full E2E against staging + backup/restore check |

## Suggested Cadence
When starting a slice, simply say:
> **"Build Slice `<N>` following `AGENTS.md` and `docs/06-BUILD-ROADMAP.md`. Run `npm run verify` before replying."**
