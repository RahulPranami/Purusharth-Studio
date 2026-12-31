# QA Bug & Change Log — Client App (Guest & Event Admin)

**Scope:** Client-side Guest, Full Access, and Event Admin flows on `apps/mobile` (Studio Console excluded for now).
**Rule:** Log all defects during full walkthrough first; fix in batch after walkthrough & recording are complete.

**Before-Fix Artifacts:**
- Recordings: `qa-artifacts/before/before_walkthrough_1.mp4`, `qa-artifacts/before/before_walkthrough_2.mp4`
- Screenshots: `qa-artifacts/before/01_loaded.png` through `12b_event_detail.png`
- Test Account: `psqa26324@maildrop.cc` (`Aarav Mehta`)

---

## Logged Issues

| ID | Screen / Area | Issue / Requested Change | Status |
| :--- | :--- | :--- | :--- |
| **BUG-001** | Home (Unauthenticated) | Without login, only 1 event (`Purusharth Studio Showcase`, `1 Photos`) shows — should show multiple curated **public events** with high-res `@purusharth_studio_` photos, plus fix `1 Photos` -> `1 Photo`. | Open |
| **BUG-002** | Profile Tab | `DEMO ROLE` (`Owner` / `Staff` / `Client`) switcher and `Open Studio Console` are visible in the Profile tab — must not appear in a live client app. | Open |
| **BUG-003** | Profile Tab / Typography | Hide the `App Font` selector option in Profile (keep code/flag accessible to re-enable in the future) and set **Bricolage Grotesque** (`modern-studio`) as the default font. | Open |
| **BUG-004** | Brand Logo (`PS` circle) | Logo image on Sign In & Home header shows `"SINCE 1999"` beneath the monogram — violates `AGENTS.md` Rule 5 (never mention founding/brand year). | Open |
| **BUG-005** | Auth (`sign-in.tsx`) | **Forgot / Reset Password** flow is completely missing when using `Use password instead`. | Open |
| **BUG-006** | Home & Events (Signed-in) | Signed-in Home shows `6 EVENTS` all with **`0 Photos`** and broken cover placeholders. **Root cause:** Supabase `photos_select_approved_or_mod` / `can_view_approved_photo()` does NOT allow `authenticated` users to read `events.is_public = true` photos (only `anon` has `photos_select_anon`), and `'guest'` members with `folder_id IS NULL` are also blocked. | Open |
| **BUG-007** | Event Detail (`[id].tsx`) | Signed-in `Purusharth Studio Showcase` shows `"No photos in this view"` (`0` photos), whereas logged-out Portfolio showed `1` photo. | Open |
| **BUG-008** | Face Match (`face-match.tsx`) | Copy says `"Prototype Consent: ..."` and `"match against R2"` — remove `"Prototype"` and internal infra jargon (`R2`) from client-facing UI. | Open |
| **BUG-009** | Media / Instagram Assets | `Brand/instagram/media/posts/` only has low-res `360x640` / `640x640` thumbnails; need to pull newer high-res `@purusharth_studio_` images and organize Public + Private base events. | Open |
| **BUG-010** | Android Build (Dev Infra) | Multi-ABI Gradle build (`armeabi-v7a`) fails on Windows `ninja.exe` 260-char path limit (`react-native-reanimated`); shorten subproject `buildDir` in `apps/mobile/android/build.gradle`. | Open |
| **BUG-011** | Profile Tab (`Sign Out`) | Tapping `Sign Out` shows `"Sign Out Failed — Please try again."` alert instead of signing out cleanly. | Open |
| **FEAT-001** | Media / Video Support | Support `.mp4` / `video/*` in `packages/shared` schemas & mappers, gallery video badges, and native video playback in `photo/[id].tsx` (`expo-video`), seeded with `@purusharth_studio_` Reels. | Implemented (Typecheck Pass; Rebuild APK to Test) |

---

## Walkthrough Checklist (Before Fixes)
- [x] Auth: Sign Up (`psqa26324@maildrop.cc` + Maildrop OTP `542925`) — **Passed**
- [x] Auth: Forgot / Reset Password — **Missing (`BUG-005`)**
- [ ] Auth: Sign In (Email OTP + Password) — *Pending verification*
- [ ] Auth: Google SSO — *Pending verification*
- [x] Home: Unauthenticated Portfolio — **Checked (`BUG-001`, `BUG-004`)**
- [x] Home: Signed-in Galleries — **Checked (`BUG-006`)**
- [x] Join Event (`Event Code` / QR modal) — **Checked** (QR scanner & code join still to test once Private base event exists)
- [x] Event Gallery (`[id].tsx`) — **Checked (`BUG-007`)**
- [x] Find My Photos (`face-match.tsx`) — **Checked (`BUG-008`)**
- [x] Favourites Tab — **Checked** (empty state renders; photo heart sync pending photos)
- [x] Profile Tab — **Checked (`BUG-002`, `BUG-003`)**
- [ ] Event Invite / QR, Participants, Settings — *Blocked by Dev Menu gear icon overlap at `(915, 200)`; will inspect next*
