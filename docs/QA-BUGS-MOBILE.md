# QA Bug & Change Log — Client App (Guest & Event Admin)

**Scope:** Client-side Guest, Full Access, and Event Admin flows on `apps/mobile` (Studio Console excluded for now).
**Rule:** Log all defects during full walkthrough first; fix in batch after walkthrough & recording are complete.

---

## Logged Issues

| ID | Screen / Area | Issue / Requested Change | Status |
| :--- | :--- | :--- | :--- |
| **BUG-001** | Home (Unauthenticated) | Without login, nothing shows on the home screen. It should show the public events (`is_public = true`). | Fixed |
| **BUG-002** | Profile Tab | Demo role switcher is visible in the Profile tab — must not appear in a live app. | Fixed |
| **BUG-003** | Profile Tab / Typography | Keep the font selector visible in Profile → Appearance and set **Bricolage Grotesque** (`modern-studio`) as the default font. | Fixed |
| **BUG-004** | Join Event (`Event Code`) | Entering a valid private event code (`6HNBDN` for `Admin Live Event v2`, `is_public = false`, `status = live`) fails with "Could not find an event matching that event code." **Root cause:** `mobileSupabaseData.joinEventByCodeRecord` (`apps/mobile/src/lib/supabase.ts`) queries `events` directly with PostgREST; Supabase RLS hides non-public events from non-members, returning `null`. **Fix:** Create a `SECURITY DEFINER` RPC `join_event_by_code(p_invite_code)` in Supabase to look up the event by `invite_code` and upsert `event_members`. | Fixed |
| **BUG-005** | Home (Portfolio / Unauthenticated) | Portfolio only shows 1 event (`Purusharth Studio Showcase`), making it look empty. **Fix:** Seed 3–4 more `is_public = true` portfolio events with approved photos in Supabase. | Fixed |
| **BUG-006** | Home (`(tabs)/index.tsx`) | `Wedding` filter circle sometimes shows a placeholder icon instead of an image. **Root cause:** `categories` uses `event.coverUrl`; if `cover_photo_id` is `null` in Supabase, `coverUrl` is empty. **Fix:** Fallback to the first approved photo's URL for that event when `coverUrl` is empty. | Fixed |
| **BUG-007** | Home (`(tabs)/index.tsx`) | Replace the `Find My Photos` quick-action button with `Create Event` so Admins can create events directly from Home. **Fix:** Swap button label/icon/route in `(tabs)/index.tsx` and wire to an event creation modal/screen. | Fixed |
| **BUG-008** | Join Event (`join-event.tsx`) | `Scan QR Code` button only shows a static text hint (`setQrHint`). **Fix:** Install `expo-camera` (`CameraView` with `barcodeScannerSettings={{ barcodeTypes: ['qr'] }}`) and render an embedded in-app scanner (Paytm/GPay style) that parses the event code / URL automatically. | Fixed |
| **BUG-009** | Global Keyboard Handling | Keyboard covers input fields across Login (`sign-in.tsx`), Join Event (`join-event.tsx`), Participants (`participants.tsx`), Event Settings (`settings.tsx`), and modals. **Root cause:** `KeyboardAvoidingView` uses `behavior={Platform.OS === 'ios' ? 'padding' : undefined}` (no-op on Android) and modals lack `KeyboardAvoidingView` + `ScrollView`. **Fix:** Use `behavior="padding"` on both iOS/Android (or `react-native-keyboard-controller`) + `ScrollView keyboardShouldPersistTaps="handled"` on every form & modal. | Fixed |
| **BUG-010** | Login (`(auth)/sign-in.tsx`) | Add glassmorphism effect on the login card and an animated gradient background. **Fix:** Use `GlassView` (`expo-glass-effect`) / `BlurView` and animated `LinearGradient` (`react-native-reanimated`). | Fixed |
| **BUG-011** | Bottom Navigation (`floating-tab-bar.tsx`) | Bottom tab pill is solid (`colors.surface`) instead of glassmorphism. **Fix:** Use `GlassView` from `expo-glass-effect` (already installed) with translucent fallback on unsupported Android versions. | Fixed |
| **BUG-012** | Global Footer (`BrandAttribution`) | Remove the bottom `Purusharth Studio` footer marking from screens (`index.tsx`, `event/[id].tsx`, `favourites.tsx`, `profile.tsx`, `participants.tsx`, etc.). | Fixed |
| **BUG-013** | Event Gallery (`event/[id].tsx`) | `My Photos` tab appears on public showcase events where it isn't needed; `Show All Photos` button also appears in empty state even when `activeFilter === 'All Photos'`; `Photos of You` card looks off (often missing `avatarUrl`). **Fix:** Hide `My Photos` on public/logged-out showcase, only show `Show All Photos` when `activeFilter !== 'All Photos'`, and polish `Photos of You` card + avatar fallback. | Fixed |
| **BUG-014** | Download / Quality Labels (`photo/[id].tsx`, `favourites.tsx`, `profile.tsx`) | Remove `HD` / `Original HD` / `Preview` labels and the `Download Original Quality` toggle in Profile — everyone should always download original quality without quality badges. | Fixed |
| **BUG-015** | Photo Share (`photo/[id].tsx`) | Share button only shares text on Android. **Root cause:** RN `Share.share({ message, url })` ignores `url` on Android. **Fix:** Download/cache the image locally via `expo-file-system` (optionally with studio branding/caption) and share the actual image file via `expo-sharing` (`Sharing.shareAsync`). | Fixed |
| **BUG-016** | Photo Lightbox (`photo/[id].tsx`) | Add a small horizontal photo thumbnail ribbon at the bottom for quick navigation; replace generic `Alert.alert` delete dialog with a custom themed modal matching app design. | Fixed |
| **BUG-017** | Event Gallery (`event/[id].tsx`) | Long-press on any photo should enable multi-select; add a **Delete** button to the multi-select bar with an explicit warning that deletion is **permanent (not trash-binned)**. | Fixed |
| **BUG-018** | Upload & Moderation (`event/[id].tsx`, `settings.tsx`) | (1) Remove green `Owner/Staff upload...` info box; (2) Rename `Publish Photo` → `Upload` (or `Upload Photos`); (3) Add `No Tag` option and evaluate if caption is needed; (4) Support background multi-photo upload (e.g. 50 photos) with live progress UI + completion notification instead of generic popup; (5) Allow Event Admins to approve/reject pending guest uploads inside the Event view (not only in Studio Console). | Fixed |
| **BUG-019** | Event Settings (`settings.tsx`) | (1) Ensure Event Admins can access Event Settings; (2) Add Cover Photo selector (`updateEvent` in `studio-context.tsx` currently blocks `coverUrl`); (3) Add per-event custom Tag creation/removal (currently `FILTERS` is hardcoded in `event/[id].tsx`) and expose those tags in Event Gallery & Upload. | Fixed |
| **BUG-020** | Participants (`participants.tsx` & `supabase.ts`) | (1) Shows raw `user_id` instead of name/email/avatar (`supabase.ts` maps `name: String(m.user_id), email: ''` without joining a `profiles` table); (2) Event Admins should only assign `Guest` or `Admin` (hide `Studio Staff` / `Studio Admin` from non-studio users), and `Guest` must not be able to change roles; (3) Adding a participant (`addParticipant` in `studio-context.tsx`) only updates local state and never sends an invitation email — persist to Supabase + send real invite email. | Fixed |
| **BUG-021** | Event Screen (`event/[id].tsx`) | Missing direct/clear navigation to Participants and Event Settings for Event Admins. **Fix:** Add Participants & Settings entry points in the Event header/action bar for Admins. | Fixed |
| **BUG-022** | Profile (`profile.tsx`) | (1) **Appearance:** Keep Font Theme selector visible (`BUG-003`) and add `System` alongside `Light` / `Dark` using `useColorScheme()`; (2) **Storage Quota:** Render personal upload storage usage (`usedMb` / `quotaMb`, `counts_toward_user_quota = true`) in Profile; (3) **Close Friends & Family Faces:** `Close Friends` is a hardcoded link to `Parth & Prashansha` and `Family & Friends` (`family-faces.tsx`) is local-only without Supabase persistence or AI matching. | Fixed |
| **BUG-023** | Favourites (`favourites.tsx`) | Favourites should be grouped/organized by event (with event headers), remove the `Original HD` / `Preview` pill, and add event/tag filters. | Fixed |
| **BUG-024** | Invite & QR (`invite.tsx`) | **Decision confirmed:** Use a **Single QR code** for now (remove the Guest/Admin segmented toggle in `invite.tsx` and encode only the Event Code/link; Admins promote co-hosts via the Participants screen). | Fixed |

---

## Research & Answers (From Codebase & Market Check)

1. **How Filters / Tags Currently Work (`event/[id].tsx`):**
   - `FILTERS` is hardcoded (`['All Photos', 'My Photos', 'Favourites', 'Highlights', 'Wedding', 'Engagement']`) and filters `photo.category` (which can only be picked during upload). There is no per-event tag table yet — moving tags to Event Settings (`event_tags` / `events.tags`) + adding a `No Tag` option will solve this cleanly.
2. **What "Album Pick" Does (`event/[id].tsx` & `supabase.ts`):**
   - `is_album_pick` in Supabase `favourites` lets couples/guests mark specific photos for **wedding album selection / printing** (separate from general `Favourites`). It is a core studio workflow feature, though we can hide or label it clearly (`Select for Print Album`) if not needed yet.
3. **Dual QR (Guest + Admin) vs Single QR (`invite.tsx`):**
   - **Market best practice:** Casual/client-managed events work best with a **Single QR** (everyone scans the same code as Guest, and Admins promote co-hosts via the **Participants** screen) — simpler, zero risk of printing/leaking an Admin QR on public tables. **Dual QR** is only useful for large managed events if the Admin QR uses a **separate, unguessable `admin_invite_token`** verified by Supabase RLS/RPC (never `?role=admin` query params).
4. **Close Friends & Family & Friends (`profile.tsx`, `family-faces.tsx`):**
   - `Close Friends` is currently a static mock card pointing to `/event/parth-prashansha`.
   - `Family & Friends` (`family-faces.tsx`) only stores names in React state (`addFamilyFace`) with no photo/selfie upload, no Supabase persistence, and no AI face matching yet.
5. **How to Test Notifications (`notifications.tsx`):**
   - Currently `notifications.tsx` reads from the Supabase `notifications` table (plus local mock items). You can test it today by inserting a row into `public.notifications` for your `user_id` in Supabase Dashboard; real push alerts will require `expo-notifications` + an Edge Function trigger on upload/approval events.

---

## Walkthrough Checklist (Before Fixes)
- [ ] Auth: Sign Up (temp email + OTP)
- [ ] Auth: Sign In (Email OTP + Password)
- [ ] Auth: Forgot / Reset Password
- [ ] Auth: Google SSO (verify entry & redirect)
- [ ] Home: Public events (logged out & logged in) + Private events
- [ ] Join Event (`Event Code` / QR)
- [ ] Notifications
- [ ] Event Gallery (Folders, Date grouping, Sort, Multi-select, Bulk Save)
- [ ] Photo Lightbox (Swipe, Favourite, Download)
- [ ] Favourites Tab
- [ ] Event Invite & QR (Guest lock vs Event Admin)
- [ ] Event Participants & Role Management
- [ ] Event Settings (Edit name/date/cover/`is_public`)
- [ ] Face Match & Family Faces
- [ ] Profile Tab
