# Mobile QA Fix Report — Purusharth Studio

**Bug Log:** [QA-BUGS-MOBILE.md](file:///e:/Projects/purusharth-studio/docs/QA-BUGS-MOBILE.md) (all 24 items `BUG-001`–`BUG-024` marked **Fixed**)

---

## 1. Supabase Migration (`mobile_qa_fixes_v1`)
Applied to active project `itdswucorblqtscnptiy`:
- **`join_event_by_code(p_invite_code)`** (`SECURITY DEFINER` RPC): Fixes `BUG-004` where RLS hid private events (`6HNBDN`) from non-members.
- **Per-event tags & cover photo & push token:** Added `events.tags`, `photos.tag`, `photos.caption`, `profiles.push_token`, and `event_invitations` table with RLS.
- **Event Admin RLS:** Event Admins (`event_members.role = 'admin'`) can now update event settings/cover/tags, approve/reject/delete guest photos, and manage `guest`/`admin` roles.
- **Co-member profile visibility:** Added `profiles_select_event_comembers` policy so Participants shows real names, emails, and avatars instead of raw `user_id`s.
- **Portfolio Seed:** Added 3 additional `is_public = true` portfolio events (`Rajkot Royal Heritage`, `Meera & Aarav Sangeet`, `Udaipur Palace Reception`) with approved photos (`BUG-005`).

---

## 2. Native Modules & App Configuration
Installed in `apps/mobile/package.json` and configured in `apps/mobile/app.json`:
- `expo-camera` (in-app QR scanner)
- `expo-sharing` (native image file sharing)
- `expo-notifications` (push token registration + local upload completion alerts)
- `expo-blur` + `expo-glass-effect` (glassmorphism bottom tab bar & login card)
- `expo-image-picker` + `"userInterfaceStyle": "automatic"` (`System` theme support)

---

## 3. Screen & Flow Fixes
- **Auth (`(auth)/sign-in.tsx`):** Animated gradient background, `BlurView` glassmorphism card, `KeyboardAvoidingView` (`behavior="padding"` on iOS & Android), removed footer attribution.
- **Bottom Nav (`floating-tab-bar.tsx`):** Liquid glass (`GlassView` on iOS 26+) with `BlurView` fallback on Android/web.
- **Home (`(tabs)/index.tsx`):** Replaced `Find My Photos` with `Create Event` modal, added approved-photo fallback for category circles (`Wedding`), removed footer attribution.
- **Join Event (`join-event.tsx`):** Embedded `CameraView` QR scanner (Paytm/GPay style), `KeyboardAvoidingView` + `ScrollView`, wired to `join_event_by_code` RPC.
- **Event Gallery (`event/[id].tsx`):** Dynamic per-event tag filters (`No Tag` supported), hid `My Photos` on public showcase, hid `Show All Photos` when `activeFilter === 'All Photos'`, long-press multi-select + custom permanent-delete confirmation modal, background multi-photo upload queue with live progress banner & completion notification, and in-event `Approve` / `Reject` buttons for Event Admins.
- **Photo Lightbox (`photo/[id].tsx`):** Real image file sharing via `expo-sharing` + `File.downloadFileAsync`, horizontal bottom thumbnail ribbon, custom permanent-delete modal, removed `HD` / `Original HD` labels.
- **Event Settings (`settings.tsx`):** Cover photo selector, per-event tag add/remove manager, keyboard-safe scrolling.
- **Invite & Participants (`invite.tsx`, `participants.tsx`):** Single Guest QR pass (`BUG-024`), real profile names/emails/avatars, Event Admin restricted to `Guest`/`Admin` roles, `event_invitations` persistence, keyboard-safe modals.
- **Favourites (`favourites.tsx`):** Grouped by event with event filter pills, removed `Original HD` / `Preview` toggle.
- **Profile (`(tabs)/profile.tsx`):** Removed Demo Role switcher (`BUG-002`), kept Font Theme with `Bricolage Grotesque` default (`BUG-003`), added `Light | Dark | System` theme toggle, removed `Download Original Quality` toggle, added Personal Upload Storage meter, wired `Close Friends` to real public events and `Family & Friends` to `face_profiles`.

---

## 4. Verification Results (`apps/mobile`)
- `npm run typecheck`: **Passed** (`0` errors)
- `npm run lint`: **Passed** (`0` errors, `20` pre-existing warnings)
- `npm run test`: **Passed** (`13` suites, `33` tests passed)

---

## 5. Before Testing on Your Physical Device
1. **Rebuild native dev client / APK** (`npx expo run:android` or EAS build) because `expo-camera`, `expo-sharing`, `expo-notifications`, `expo-blur`, and `expo-image-picker` require updated native code.
2. **Invite Emails (`BUG-020`):** Invitations now save to `public.event_invitations` and appear in Participants immediately; sending outbound emails requires wiring a Supabase Edge Function with your email provider (e.g., Resend) key.
