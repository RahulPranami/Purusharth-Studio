# Push Notifications Setup & Client Account Handoff

This document records every step required to reproduce Android (free via FCM + Expo Push) and optional iOS push notifications when moving **Purusharth Studio** to a client's own Expo, Firebase, and Supabase accounts.

## Architecture

1. **In-app Realtime (already wired):**
   - `public.notifications` is published to `supabase_realtime` (migration `enable_realtime_notifications`).
   - `apps/mobile/src/context/studio-context.tsx` subscribes to `postgres_changes` (`INSERT` on `public.notifications` filtered by `user_id=eq.${userId}`) and updates the bell badge immediately while the app is open.
2. **Background / Closed-App Push (free on Android):**
   - `apps/mobile/src/lib/notifications.ts` registers an Expo push token on physical devices (`Device.isDevice === true`) and saves it to `public.profiles.push_token`.
   - A Supabase Database Webhook on `public.notifications` (`INSERT`) calls the Edge Function `supabase/functions/send-push-notification/index.ts`.
   - The Edge Function looks up `profiles.push_token` and sends to `https://exp.host/--/api/v2/push/send` (free; no paid EAS plan required).

---

## Step-by-Step Setup on a New / Client Account

### 1. Firebase (Free — Android FCM v1)
1. Go to [Firebase Console](https://console.firebase.google.com/) under the client's Google account and create a project (e.g. `purusharth-studio`).
2. Add an **Android app** with package name `com.purusharthstudio.app` (matches `apps/mobile/app.json` -> `expo.android.package`).
3. Download `google-services.json` and place it at `apps/mobile/google-services.json` (gitignored if private, or committed per client repo policy).
4. In `apps/mobile/app.json`, set:
   ```json
   "android": {
     "package": "com.purusharthstudio.app",
     "googleServicesFile": "./google-services.json"
   }
   ```
5. In Firebase Console -> **Project Settings -> Service accounts -> Generate new private key**, download the JSON key.

### 2. Expo / EAS Project (Free)
1. Log in to the client's Expo account (`npx eas login`) and initialize/link the project in `apps/mobile/`:
   ```bash
   npx eas init
   ```
   Confirm `apps/mobile/app.json` -> `expo.extra.eas.projectId` and `expo.owner` match the client's Expo account.
2. Upload the Firebase Service Account JSON key to Expo:
   - Run `npx eas credentials` -> **Android -> Google Service Account -> Manage your Google Service Account Key for Push Notifications (FCM V1)**, or upload it in the Expo dashboard under **Project -> Credentials -> Android -> FCM V1 service account key**.
3. Rebuild the Android dev/release APK (`eas build --platform android` or local `npm run android:release --workspace=apps/mobile`) so `google-services.json` is baked into the native binary.

### 3. Supabase Edge Function (`send-push-notification`)
1. Link the Supabase CLI to the client's Supabase project (`supabase link --project-ref <PROJECT_ID>`), or deploy via MCP `deploy_edge_function`.
2. Deploy `supabase/functions/send-push-notification/index.ts`:
   ```bash
   supabase functions deploy send-push-notification --no-verify-jwt
   ```
   *(JWT verification is off because Supabase Database Webhooks invoke it; secure it with `PUSH_WEBHOOK_SECRET` below.)*
3. Set a webhook secret in Supabase Edge Function secrets:
   ```bash
   supabase secrets set PUSH_WEBHOOK_SECRET=<random-32-char-secret>
   ```

### 4. Supabase Database Webhook
In Supabase Dashboard -> **Database -> Webhooks -> Create a new hook**:
- **Name:** `send_push_on_notification_insert`
- **Table:** `public.notifications`
- **Events:** `Insert`
- **Type:** `Supabase Edge Functions`
- **Edge Function:** `send-push-notification`
- **HTTP Headers:** `x-webhook-secret: <same PUSH_WEBHOOK_SECRET>`

### 5. Verify End-to-End
1. Install the rebuilt APK on a **physical Android device** (emulators without Play Services / `!Device.isDevice` skip push token registration), sign in, and allow notifications.
2. Confirm `profiles.push_token` is populated in Supabase:
   ```sql
   SELECT id, full_name, push_token FROM public.profiles WHERE push_token IS NOT NULL;
   ```
3. Close/swipe away the app completely, then insert a test notification:
   ```sql
   INSERT INTO public.notifications (user_id, event_id, type, title, body)
   VALUES ('<clerk_user_id>', '11111111-1111-4111-8111-111111111111', 'upload', 'New Photos Ready', 'Your gallery has been updated.');
   ```
4. Confirm the Android system notification pops up while the app is closed.

---

## Current Project Reference (Dev)
- **Supabase Project ID:** `itdswucorblqtscnptiy`
- **Edge Function:** `send-push-notification` (`verify_jwt: false`)
- **Android Channel ID:** `purusharth-alerts` (`AndroidImportance.HIGH`)
- **Android Package:** `com.purusharthstudio.app`
